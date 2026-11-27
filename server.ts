import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  createMenuItemRecord,
  createOrderTransaction,
  deleteMenuItemRecord,
  findPromoByCode,
  getAdminCustomers,
  getAdminDashboardAnalytics,
  getAllAdminOrders,
  getOrderByNumber,
  getOrdersByUserId,
  listActivePromos,
  listMenuItems,
  updateAdminOrderStatus,
  updateMenuItemRecord,
} from './src/db/queries.ts';
import { updateUserProfile } from './src/db/users.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';

dotenv.config();

const ALLOWED_CATEGORIES = new Set([
  'Makanan utama',
  'Makanan ringan',
  'Minuman',
  'Dessert',
  'Paket hemat',
]);

const ALLOWED_ORDER_TYPES = new Set(['dine_in', 'takeaway', 'delivery']);
const ALLOWED_PAYMENT_METHODS = new Set(['cash', 'bank_transfer', 'qris']);
const ALLOWED_ORDER_STATUSES = new Set([
  'pending',
  'accepted',
  'preparing',
  'ready',
  'completed',
  'rejected',
  'cancelled',
]);
const ALLOWED_PAYMENT_STATUSES = new Set([
  'pending',
  'awaiting_verification',
  'confirmed',
  'failed',
]);

const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/images/') || trimmed.startsWith('/uploads/')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  const port = 3000;

  app.use(express.json({ limit: '4mb' }));
  app.use('/uploads', express.static(uploadsDir));

  // Public Menu & Promos
  app.get('/api/menu', async (req, res) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;
      const popularOnly = req.query.popular === 'true';
      const availableOnly = req.query.availableOnly === 'true';

      const items = await listMenuItems({ category, search, popularOnly, availableOnly });
      res.json({ items });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal memuat menu.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/promos', async (_req, res) => {
    try {
      const promoList = await listActivePromos();
      res.json({ promos: promoList });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal memuat promo.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/promos/validate', async (req, res) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
      const subtotal = Number(req.body?.subtotal ?? 0);

      if (!code) {
        return res.status(400).json({ error: 'Masukkan kode promo terlebih dahulu.' });
      }

      const promo = await findPromoByCode(code);
      if (!promo) {
        return res.status(404).json({ error: 'Kode promo tidak ditemukan atau sudah berakhir.' });
      }

      if (subtotal < promo.minOrder) {
        return res.status(400).json({
          error: `Minimal belanja Rp ${promo.minOrder.toLocaleString('id-ID')} untuk menggunakan promo ini.`,
        });
      }

      const discountAmount = Math.round((subtotal * promo.discountPercent) / 100);
      res.json({ promo, discountAmount });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal memvalidasi promo.';
      res.status(500).json({ error: message });
    }
  });

  // Auth & Profile Sync
  app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
    res.json({ user: req.dbUser });
  });

  app.put('/api/auth/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
      const address = typeof req.body?.address === 'string' ? req.body.address.trim() : '';

      if (name.length < 2) {
        return res.status(400).json({ error: 'Nama lengkap minimal 2 karakter.' });
      }
      if (phone && !/^[0-9+\-\s]{8,20}$/.test(phone)) {
        return res.status(400).json({ error: 'Format nomor telepon tidak valid.' });
      }

      const updated = await updateUserProfile(req.dbUser!.uid, { name, phone, address });
      res.json({ user: updated });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal menyimpan profil.';
      res.status(500).json({ error: message });
    }
  });

  // Customer Orders
  app.post('/api/orders', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
      const customerPhone = typeof req.body?.customerPhone === 'string' ? req.body.customerPhone.trim() : '';
      const customerEmail =
        typeof req.body?.customerEmail === 'string'
          ? req.body.customerEmail.trim()
          : req.dbUser?.email || '';
      const orderType = typeof req.body?.orderType === 'string' ? req.body.orderType : '';
      const tableNumber = typeof req.body?.tableNumber === 'string' ? req.body.tableNumber.trim() : '';
      const deliveryAddress =
        typeof req.body?.deliveryAddress === 'string' ? req.body.deliveryAddress.trim() : '';
      const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 500) : '';
      const paymentMethod = typeof req.body?.paymentMethod === 'string' ? req.body.paymentMethod : '';
      const promoCode = typeof req.body?.promoCode === 'string' ? req.body.promoCode.trim() : '';
      const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

      if (customerName.length < 2) {
        return res.status(400).json({ error: 'Nama pelanggan wajib diisi minimal 2 karakter.' });
      }
      if (!/^[0-9+\-\s]{8,20}$/.test(customerPhone)) {
        return res.status(400).json({ error: 'Nomor telepon tidak valid (8-20 digit).' });
      }
      if (!ALLOWED_ORDER_TYPES.has(orderType)) {
        return res.status(400).json({ error: 'Jenis pemesanan tidak valid.' });
      }
      if (orderType === 'delivery' && deliveryAddress.length < 10) {
        return res.status(400).json({
          error: 'Alamat pengantaran lengkap wajib diisi untuk pesanan antar.',
        });
      }
      if (!ALLOWED_PAYMENT_METHODS.has(paymentMethod)) {
        return res.status(400).json({ error: 'Metode pembayaran tidak valid.' });
      }
      if (rawItems.length === 0) {
        return res.status(400).json({ error: 'Keranjang belanja masih kosong.' });
      }

      const items: Array<{ menuItemId: number; quantity: number }> = [];
      for (const entry of rawItems) {
        const menuItemId = Number(entry?.menuItemId);
        const quantity = Number(entry?.quantity);
        if (!Number.isInteger(menuItemId) || menuItemId <= 0 || !Number.isInteger(quantity) || quantity <= 0 || quantity > 99) {
          return res.status(400).json({ error: 'Item pesanan atau jumlah tidak valid.' });
        }
        items.push({ menuItemId, quantity });
      }

      const created = await createOrderTransaction({
        userId: req.dbUser?.id ?? null,
        customerName,
        customerPhone,
        customerEmail,
        orderType,
        tableNumber,
        deliveryAddress,
        notes,
        paymentMethod,
        promoCode,
        items,
      });

      res.status(201).json({ order: created });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal memproses pesanan.';
      res.status(400).json({ error: message });
    }
  });

  app.get('/api/orders/my', requireAuth, async (req: AuthRequest, res) => {
    try {
      const list = await getOrdersByUserId(req.dbUser!.id);
      res.json({ orders: list });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal memuat riwayat pesanan.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/orders/track/:orderNumber', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const orderNumber = String(req.params.orderNumber || '');
      const phoneParam = typeof req.query.phone === 'string' ? req.query.phone.replace(/\D/g, '') : '';
      const order = await getOrderByNumber(orderNumber);

      if (!order) {
        return res.status(404).json({ error: 'Nomor pesanan tidak ditemukan.' });
      }

      const isAdmin = req.dbUser?.role === 'admin';
      const isOwner = req.dbUser && order.userId === req.dbUser.id;
      const orderPhoneDigits = order.customerPhone.replace(/\D/g, '');
      const phoneMatches = phoneParam.length >= 4 && orderPhoneDigits.endsWith(phoneParam.slice(-4));

      if (!isAdmin && !isOwner && !phoneMatches) {
        return res.status(403).json({
          error: 'Masukkan 4 digit terakhir nomor telepon pemesan untuk melihat detail pesanan.',
        });
      }

      res.json({ order });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal melacak pesanan.';
      res.status(500).json({ error: message });
    }
  });

  // Admin Protected Routes
  app.post('/api/upload', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : '';
      const base64Data = typeof req.body?.base64 === 'string' ? req.body.base64 : '';

      const extMap: Record<string, string> = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
      };

      const ext = extMap[mimeType];
      if (!ext) {
        return res.status(400).json({ error: 'Format gambar harus JPG, PNG, atau WEBP.' });
      }

      const cleanedBase64 = base64Data.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(cleanedBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 2.5 * 1024 * 1024) {
        return res.status(400).json({ error: 'Ukuran gambar maksimal 2,5 MB.' });
      }

      const fileName = `menu-${crypto.randomUUID()}${ext}`;
      const targetPath = path.resolve(uploadsDir, fileName);
      if (!targetPath.startsWith(uploadsDir + path.sep)) {
        return res.status(400).json({ error: 'Lokasi penyimpanan file tidak valid.' });
      }

      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({ imageUrl: `/uploads/${fileName}` });
    } catch (error: unknown) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'Gagal mengunggah gambar makanan.' });
    }
  });

  app.get('/api/admin/dashboard', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const stats = await getAdminDashboardAnalytics();
      res.json(stats);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal memuat analitik.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/admin/menu', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const items = await listMenuItems();
      res.json({ items });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal memuat menu.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/admin/menu', requireAuth, requireAdmin, async (req, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
      const price = Number(req.body?.price);
      const promoPriceRaw = req.body?.promoPrice;
      const promoPrice =
        promoPriceRaw !== null && promoPriceRaw !== undefined && promoPriceRaw !== ''
          ? Number(promoPriceRaw)
          : null;
      const category = typeof req.body?.category === 'string' ? req.body.category : '';
      const imageUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : '';
      const isAvailable = Boolean(req.body?.isAvailable ?? true);
      const isPopular = Boolean(req.body?.isPopular ?? false);

      if (name.length < 2) {
        return res.status(400).json({ error: 'Nama menu minimal 2 karakter.' });
      }
      if (description.length < 5) {
        return res.status(400).json({ error: 'Deskripsi menu minimal 5 karakter.' });
      }
      if (!Number.isFinite(price) || price < 1000) {
        return res.status(400).json({ error: 'Harga menu minimal Rp 1.000.' });
      }
      if (promoPrice !== null && (!Number.isFinite(promoPrice) || promoPrice <= 0 || promoPrice >= price)) {
        return res.status(400).json({ error: 'Harga promo harus lebih kecil dari harga normal.' });
      }
      if (!ALLOWED_CATEGORIES.has(category)) {
        return res.status(400).json({ error: 'Kategori menu tidak valid.' });
      }
      if (!isSafeImageUrl(imageUrl)) {
        return res.status(400).json({ error: 'Foto makanan atau URL gambar valid wajib diisi.' });
      }

      const created = await createMenuItemRecord({
        name,
        description,
        price: Math.round(price),
        promoPrice: promoPrice ? Math.round(promoPrice) : null,
        category,
        imageUrl,
        isAvailable,
        isPopular,
      });
      res.status(201).json({ item: created });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal menambah menu.';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/admin/menu/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID menu tidak valid.' });
      }

      const updates: Record<string, unknown> = {};
      if (typeof req.body?.name === 'string') {
        const name = req.body.name.trim();
        if (name.length < 2) return res.status(400).json({ error: 'Nama menu minimal 2 karakter.' });
        updates.name = name;
      }
      if (typeof req.body?.description === 'string') {
        const desc = req.body.description.trim();
        if (desc.length < 5) return res.status(400).json({ error: 'Deskripsi minimal 5 karakter.' });
        updates.description = desc;
      }
      if (req.body?.price !== undefined) {
        const price = Number(req.body.price);
        if (!Number.isFinite(price) || price < 1000) {
          return res.status(400).json({ error: 'Harga menu minimal Rp 1.000.' });
        }
        updates.price = Math.round(price);
      }
      if (req.body?.promoPrice !== undefined) {
        const p = req.body.promoPrice;
        updates.promoPrice = p === null || p === '' ? null : Math.round(Number(p));
      }
      if (typeof req.body?.category === 'string') {
        if (!ALLOWED_CATEGORIES.has(req.body.category)) {
          return res.status(400).json({ error: 'Kategori menu tidak valid.' });
        }
        updates.category = req.body.category;
      }
      if (typeof req.body?.imageUrl === 'string') {
        if (!isSafeImageUrl(req.body.imageUrl)) {
          return res.status(400).json({ error: 'URL gambar tidak valid.' });
        }
        updates.imageUrl = req.body.imageUrl.trim();
      }
      if (typeof req.body?.isAvailable === 'boolean') {
        updates.isAvailable = req.body.isAvailable;
      }
      if (typeof req.body?.isPopular === 'boolean') {
        updates.isPopular = req.body.isPopular;
      }

      const updated = await updateMenuItemRecord(id, updates);
      if (!updated) {
        return res.status(404).json({ error: 'Menu tidak ditemukan.' });
      }
      res.json({ item: updated });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal memperbarui menu.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/admin/menu/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID menu tidak valid.' });
      }
      const deleted = await deleteMenuItemRecord(id);
      if (!deleted) {
        return res.status(404).json({ error: 'Menu tidak ditemukan.' });
      }
      res.json({ deleted });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal menghapus menu.';
      res.status(400).json({ error: message });
    }
  });

  app.get('/api/admin/orders', requireAuth, requireAdmin, async (req, res) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status : undefined;
      const orderList = await getAllAdminOrders(status);
      res.json({ orders: orderList });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal memuat daftar pesanan.';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/admin/orders/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID pesanan tidak valid.' });
      }

      const orderStatus =
        typeof req.body?.orderStatus === 'string' ? req.body.orderStatus : undefined;
      const paymentStatus =
        typeof req.body?.paymentStatus === 'string' ? req.body.paymentStatus : undefined;

      if (orderStatus && !ALLOWED_ORDER_STATUSES.has(orderStatus)) {
        return res.status(400).json({ error: 'Status pesanan tidak valid.' });
      }
      if (paymentStatus && !ALLOWED_PAYMENT_STATUSES.has(paymentStatus)) {
        return res.status(400).json({ error: 'Status pembayaran tidak valid.' });
      }

      const updated = await updateAdminOrderStatus(id, { orderStatus, paymentStatus });
      if (!updated) {
        return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      }
      res.json({ order: updated });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal memperbarui status pesanan.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/admin/customers', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const customers = await getAdminCustomers();
      res.json({ customers });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal memuat data pelanggan.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/admin/customers/:id/orders', requireAuth, requireAdmin, async (req, res) => {
    try {
      const userId = Number(req.params.id);
      if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: 'ID pelanggan tidak valid.' });
      }
      const customerOrders = await getOrdersByUserId(userId);
      res.json({ orders: customerOrders });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal memuat riwayat pelanggan.';
      res.status(500).json({ error: message });
    }
  });

  // Frontend Serving (Vite middleware in dev, dist/ in production)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`RestoKu server running on http://0.0.0.0:${port}`);
  });
}

startServer();
