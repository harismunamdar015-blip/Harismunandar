export const MENU_CATEGORIES = [
  'Makanan utama',
  'Makanan ringan',
  'Minuman',
  'Dessert',
  'Paket hemat',
] as const;

export type MenuCategory = (typeof MENU_CATEGORIES)[number];

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  phone: string;
  address: string;
  role: 'admin' | 'customer';
  createdAt: string;
}

export interface MenuItem {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  promoPrice: number | null;
  category: string;
  imageUrl: string;
  isAvailable: boolean;
  isPopular: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PromoItem {
  id: number;
  code: string;
  title: string;
  description: string;
  discountPercent: number;
  minOrder: number;
  isActive: boolean;
  validUntil: string;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

export interface OrderItemRecord {
  id: number;
  orderId: number;
  menuItemId: number;
  menuName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  userId: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  orderType: 'dine_in' | 'takeaway' | 'delivery';
  tableNumber: string;
  deliveryAddress: string;
  notes: string;
  paymentMethod: 'cash' | 'bank_transfer' | 'qris';
  paymentStatus: 'pending' | 'awaiting_verification' | 'confirmed' | 'failed';
  orderStatus:
    | 'pending'
    | 'accepted'
    | 'preparing'
    | 'ready'
    | 'completed'
    | 'rejected'
    | 'cancelled';
  promoCode: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  items: OrderItemRecord[];
}

export interface CustomerSummary {
  id: number;
  uid: string;
  email: string;
  name: string;
  phone: string;
  address: string;
  role: string;
  createdAt: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt: string | null;
}

export interface SalesPoint {
  label: string;
  revenue: number;
  orderCount: number;
}

export interface TopMenuStat {
  menuItemId: number;
  menuName: string;
  totalSold: number;
  totalRevenue: number;
}

export interface AdminAnalytics {
  totalRevenue: number;
  totalOrders: number;
  activeOrders: number;
  totalCustomers: number;
  topMenuItems: TopMenuStat[];
  dailySales: SalesPoint[];
  monthlySales: SalesPoint[];
  recentOrders: OrderRecord[];
}
