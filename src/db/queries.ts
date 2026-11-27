import { and, desc, eq, ilike, ne, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { menuItems, orderItems, orders, promos, users } from './schema.ts';

export async function listMenuItems(filters?: {
  category?: string;
  search?: string;
  popularOnly?: boolean;
  availableOnly?: boolean;
}) {
  try {
    const conditions = [];
    if (filters?.category && filters.category !== 'Semua') {
      conditions.push(eq(menuItems.category, filters.category));
    }
    if (filters?.popularOnly) {
      conditions.push(eq(menuItems.isPopular, true));
    }
    if (filters?.availableOnly) {
      conditions.push(eq(menuItems.isAvailable, true));
    }
    if (filters?.search && filters.search.trim()) {
      const pattern = `%${filters.search.trim()}%`;
      conditions.push(
        or(
          ilike(menuItems.name, pattern),
          ilike(menuItems.description, pattern),
          ilike(menuItems.category, pattern)
        )
      );
    }

    return await db
      .select()
      .from(menuItems)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(menuItems.isPopular), menuItems.id);
  } catch (error) {
    console.error('Database query failed in listMenuItems:', error);
    throw new Error('Gagal memuat daftar menu.', { cause: error });
  }
}

export async function listActivePromos() {
  try {
    return await db
      .select()
      .from(promos)
      .where(eq(promos.isActive, true))
      .orderBy(promos.id);
  } catch (error) {
    console.error('Database query failed in listActivePromos:', error);
    throw new Error('Gagal memuat daftar promo.', { cause: error });
  }
}

export async function findPromoByCode(code: string) {
  try {
    const rows = await db
      .select()
      .from(promos)
      .where(and(eq(promos.code, code.trim().toUpperCase()), eq(promos.isActive, true)))
      .limit(1);
    return rows[0] || null;
  } catch (error) {
    console.error('Database query failed in findPromoByCode:', error);
    throw new Error('Gagal memeriksa kode promo.', { cause: error });
  }
}

export async function createOrderTransaction(input: {
  userId: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  orderType: string;
  tableNumber: string;
  deliveryAddress: string;
  notes: string;
  paymentMethod: string;
  promoCode: string;
  items: Array<{ menuItemId: number; quantity: number }>;
}) {
  try {
    return await db.transaction(async (tx) => {
      const resolvedItems: Array<{
        menuItemId: number;
        menuName: string;
        unitPrice: number;
        quantity: number;
        subtotal: number;
      }> = [];

      let subtotal = 0;

      for (const reqItem of input.items) {
        const found = await tx
          .select()
          .from(menuItems)
          .where(eq(menuItems.id, reqItem.menuItemId))
          .limit(1);

        if (found.length === 0) {
          throw new Error(`Menu dengan ID ${reqItem.menuItemId} tidak ditemukan.`);
        }
        const menu = found[0];
        if (!menu.isAvailable) {
          throw new Error(`Menu "${menu.name}" sedang habis dan tidak dapat dipesan.`);
        }

        const unitPrice = menu.promoPrice ?? menu.price;
        const itemSubtotal = unitPrice * reqItem.quantity;
        subtotal += itemSubtotal;

        resolvedItems.push({
          menuItemId: menu.id,
          menuName: menu.name,
          unitPrice,
          quantity: reqItem.quantity,
          subtotal: itemSubtotal,
        });
      }

      let discountAmount = 0;
      let appliedPromoCode = '';

      if (input.promoCode.trim()) {
        const promoRows = await tx
          .select()
          .from(promos)
          .where(
            and(
              eq(promos.code, input.promoCode.trim().toUpperCase()),
              eq(promos.isActive, true)
            )
          )
          .limit(1);

        if (promoRows.length === 0) {
          throw new Error('Kode promo tidak valid atau sudah tidak aktif.');
        }

        const promo = promoRows[0];
        if (subtotal < promo.minOrder) {
          throw new Error(
            `Minimal pembelian untuk promo ${promo.code} adalah Rp ${promo.minOrder.toLocaleString('id-ID')}.`
          );
        }

        discountAmount = Math.round((subtotal * promo.discountPercent) / 100);
        appliedPromoCode = promo.code;
      }

      const discountedSubtotal = Math.max(0, subtotal - discountAmount);
      const taxAmount = Math.round(discountedSubtotal * 0.1);
      const totalAmount = discountedSubtotal + taxAmount;

      const now = new Date();
      const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
        now.getDate()
      ).padStart(2, '0')}`;
      const randomSuffix = String(Math.floor(100 + Math.random() * 900));
      const orderNumber = `RK-${ymd}-${randomSuffix}${String(now.getSeconds()).padStart(2, '0')}`;

      const initialPaymentStatus =
        input.paymentMethod === 'bank_transfer' ? 'awaiting_verification' : 'pending';

      const [createdOrder] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId: input.userId,
          customerName: input.customerName.trim(),
          customerPhone: input.customerPhone.trim(),
          customerEmail: input.customerEmail.trim(),
          orderType: input.orderType,
          tableNumber: input.tableNumber.trim(),
          deliveryAddress: input.deliveryAddress.trim(),
          notes: input.notes.trim(),
          paymentMethod: input.paymentMethod,
          paymentStatus: initialPaymentStatus,
          orderStatus: 'pending',
          promoCode: appliedPromoCode,
          subtotal,
          discountAmount,
          taxAmount,
          totalAmount,
        })
        .returning();

      const insertedItems = await tx
        .insert(orderItems)
        .values(
          resolvedItems.map((item) => ({
            orderId: createdOrder.id,
            menuItemId: item.menuItemId,
            menuName: item.menuName,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            subtotal: item.subtotal,
          }))
        )
        .returning();

      return { ...createdOrder, items: insertedItems };
    });
  } catch (error) {
    console.error('Database transaction failed in createOrderTransaction:', error);
    if (error instanceof Error && error.message && !error.message.includes('Failed query')) {
      throw error;
    }
    throw new Error('Gagal membuat pesanan. Silakan coba lagi.', { cause: error });
  }
}

export async function getOrdersByUserId(userId: number) {
  try {
    return await db.query.orders.findMany({
      where: eq(orders.userId, userId),
      with: { items: true },
      orderBy: [desc(orders.createdAt)],
    });
  } catch (error) {
    console.error('Database query failed in getOrdersByUserId:', error);
    throw new Error('Gagal memuat riwayat pesanan Anda.', { cause: error });
  }
}

export async function getOrderByNumber(orderNumber: string) {
  try {
    return await db.query.orders.findFirst({
      where: eq(orders.orderNumber, orderNumber.trim().toUpperCase()),
      with: { items: true },
    });
  } catch (error) {
    console.error('Database query failed in getOrderByNumber:', error);
    throw new Error('Gagal melacak detail pesanan.', { cause: error });
  }
}

export async function getAdminDashboardAnalytics() {
  try {
    const [summary] = await db
      .select({
        totalRevenue: sql<number>`COALESCE(SUM(CASE WHEN ${orders.orderStatus} NOT IN ('cancelled', 'rejected') THEN ${orders.totalAmount} ELSE 0 END), 0)::int`,
        totalOrders: sql<number>`COUNT(*)::int`,
        activeOrders: sql<number>`COUNT(CASE WHEN ${orders.orderStatus} IN ('pending', 'accepted', 'preparing', 'ready') THEN 1 END)::int`,
      })
      .from(orders);

    const [customerCount] = await db
      .select({
        totalCustomers: sql<number>`COUNT(*)::int`,
      })
      .from(users);

    const topMenuItems = await db
      .select({
        menuItemId: orderItems.menuItemId,
        menuName: orderItems.menuName,
        totalSold: sql<number>`COALESCE(SUM(${orderItems.quantity}), 0)::int`,
        totalRevenue: sql<number>`COALESCE(SUM(${orderItems.subtotal}), 0)::int`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(and(ne(orders.orderStatus, 'cancelled'), ne(orders.orderStatus, 'rejected')))
      .groupBy(orderItems.menuItemId, orderItems.menuName)
      .orderBy(desc(sql`SUM(${orderItems.quantity})`))
      .limit(5);

    const dailySales = await db
      .select({
        label: sql<string>`TO_CHAR(DATE_TRUNC('day', ${orders.createdAt}), 'DD Mon')`,
        dateKey: sql<string>`TO_CHAR(DATE_TRUNC('day', ${orders.createdAt}), 'YYYY-MM-DD')`,
        revenue: sql<number>`COALESCE(SUM(CASE WHEN ${orders.orderStatus} NOT IN ('cancelled', 'rejected') THEN ${orders.totalAmount} ELSE 0 END), 0)::int`,
        orderCount: sql<number>`COUNT(*)::int`,
      })
      .from(orders)
      .where(sql`${orders.createdAt} >= NOW() - INTERVAL '7 days'`)
      .groupBy(
        sql`DATE_TRUNC('day', ${orders.createdAt})`,
        sql`TO_CHAR(DATE_TRUNC('day', ${orders.createdAt}), 'DD Mon')`,
        sql`TO_CHAR(DATE_TRUNC('day', ${orders.createdAt}), 'YYYY-MM-DD')`
      )
      .orderBy(sql`DATE_TRUNC('day', ${orders.createdAt})`);

    const monthlySales = await db
      .select({
        label: sql<string>`TO_CHAR(DATE_TRUNC('month', ${orders.createdAt}), 'Mon YY')`,
        monthKey: sql<string>`TO_CHAR(DATE_TRUNC('month', ${orders.createdAt}), 'YYYY-MM')`,
        revenue: sql<number>`COALESCE(SUM(CASE WHEN ${orders.orderStatus} NOT IN ('cancelled', 'rejected') THEN ${orders.totalAmount} ELSE 0 END), 0)::int`,
        orderCount: sql<number>`COUNT(*)::int`,
      })
      .from(orders)
      .where(sql`${orders.createdAt} >= NOW() - INTERVAL '6 months'`)
      .groupBy(
        sql`DATE_TRUNC('month', ${orders.createdAt})`,
        sql`TO_CHAR(DATE_TRUNC('month', ${orders.createdAt}), 'Mon YY')`,
        sql`TO_CHAR(DATE_TRUNC('month', ${orders.createdAt}), 'YYYY-MM')`
      )
      .orderBy(sql`DATE_TRUNC('month', ${orders.createdAt})`);

    const recentOrders = await db.query.orders.findMany({
      with: { items: true },
      orderBy: [desc(orders.createdAt)],
      limit: 6,
    });

    return {
      totalRevenue: summary?.totalRevenue ?? 0,
      totalOrders: summary?.totalOrders ?? 0,
      activeOrders: summary?.activeOrders ?? 0,
      totalCustomers: customerCount?.totalCustomers ?? 0,
      topMenuItems,
      dailySales,
      monthlySales,
      recentOrders,
    };
  } catch (error) {
    console.error('Database query failed in getAdminDashboardAnalytics:', error);
    throw new Error('Gagal memuat statistik dashboard admin.', { cause: error });
  }
}

export async function createMenuItemRecord(data: {
  name: string;
  description: string;
  price: number;
  promoPrice: number | null;
  category: string;
  imageUrl: string;
  isAvailable: boolean;
  isPopular: boolean;
}) {
  try {
    const baseSlug = data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = `${baseSlug || 'menu'}-${Date.now().toString(36)}`;

    const [created] = await db
      .insert(menuItems)
      .values({
        name: data.name.trim(),
        slug,
        description: data.description.trim(),
        price: data.price,
        promoPrice: data.promoPrice,
        category: data.category,
        imageUrl: data.imageUrl.trim(),
        isAvailable: data.isAvailable,
        isPopular: data.isPopular,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database query failed in createMenuItemRecord:', error);
    throw new Error('Gagal menambahkan menu baru.', { cause: error });
  }
}

export async function updateMenuItemRecord(
  id: number,
  data: Partial<{
    name: string;
    description: string;
    price: number;
    promoPrice: number | null;
    category: string;
    imageUrl: string;
    isAvailable: boolean;
    isPopular: boolean;
  }>
) {
  try {
    const [updated] = await db
      .update(menuItems)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(menuItems.id, id))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database query failed in updateMenuItemRecord:', error);
    throw new Error('Gagal memperbarui menu.', { cause: error });
  }
}

export async function deleteMenuItemRecord(id: number) {
  try {
    const existingOrderItem = await db
      .select({ id: orderItems.id })
      .from(orderItems)
      .where(eq(orderItems.menuItemId, id))
      .limit(1);

    if (existingOrderItem.length > 0) {
      // Preserve order history integrity: mark unavailable instead of breaking FK, or return descriptive error
      throw new Error(
        'Menu ini sudah pernah dipesan dalam riwayat transaksi. Ubah status menjadi Habis agar arsip pesanan tetap terjaga.'
      );
    }

    const [deleted] = await db
      .delete(menuItems)
      .where(eq(menuItems.id, id))
      .returning();
    return deleted || null;
  } catch (error) {
    console.error('Database query failed in deleteMenuItemRecord:', error);
    if (error instanceof Error && error.message.includes('sudah pernah dipesan')) {
      throw error;
    }
    throw new Error('Gagal menghapus menu.', { cause: error });
  }
}

export async function getAllAdminOrders(statusFilter?: string) {
  try {
    return await db.query.orders.findMany({
      where:
        statusFilter && statusFilter !== 'all'
          ? eq(orders.orderStatus, statusFilter)
          : undefined,
      with: { items: true },
      orderBy: [desc(orders.createdAt)],
    });
  } catch (error) {
    console.error('Database query failed in getAllAdminOrders:', error);
    throw new Error('Gagal memuat daftar pesanan masuk.', { cause: error });
  }
}

export async function updateAdminOrderStatus(
  orderId: number,
  updates: { orderStatus?: string; paymentStatus?: string }
) {
  try {
    const [updated] = await db
      .update(orders)
      .set({
        ...(updates.orderStatus ? { orderStatus: updates.orderStatus } : {}),
        ...(updates.paymentStatus ? { paymentStatus: updates.paymentStatus } : {}),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, orderId))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database query failed in updateAdminOrderStatus:', error);
    throw new Error('Gagal memperbarui status pesanan.', { cause: error });
  }
}

export async function getAdminCustomers() {
  try {
    return await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        name: users.name,
        phone: users.phone,
        address: users.address,
        role: users.role,
        createdAt: users.createdAt,
        totalOrders: sql<number>`COUNT(${orders.id})::int`,
        totalSpent: sql<number>`COALESCE(SUM(CASE WHEN ${orders.orderStatus} NOT IN ('cancelled', 'rejected') THEN ${orders.totalAmount} ELSE 0 END), 0)::int`,
        lastOrderAt: sql<Date | null>`MAX(${orders.createdAt})`,
      })
      .from(users)
      .leftJoin(orders, eq(users.id, orders.userId))
      .groupBy(users.id)
      .orderBy(desc(sql`COALESCE(SUM(${orders.totalAmount}), 0)`), desc(users.createdAt));
  } catch (error) {
    console.error('Database query failed in getAdminCustomers:', error);
    throw new Error('Gagal memuat daftar pelanggan.', { cause: error });
  }
}
