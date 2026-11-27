import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  ClipboardList,
  Lock,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AdminAnalytics } from '../types/restoku';
import {
  ORDER_STATUS_META,
  formatDateTime,
  formatRupiah,
} from '../utils/format';
import { AdminCustomersTab } from './admin/AdminCustomersTab';
import { AdminMenuTab } from './admin/AdminMenuTab';
import { AdminOrdersTab } from './admin/AdminOrdersTab';
import { SalesChart } from './admin/SalesChart';

type AdminTab = 'overview' | 'menu' | 'orders' | 'customers';

interface AdminDashboardProps {
  onOpenAuth: () => void;
  onBackToStore: () => void;
}

export function AdminDashboard({ onOpenAuth, onBackToStore }: AdminDashboardProps) {
  const { dbUser, loading: authLoading, getIdToken } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    if (!dbUser || dbUser.role !== 'admin') return;
    setLoading(true);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat dashboard admin.');
      setAnalytics(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dashboard.');
    } finally {
      setLoading(false);
    }
  }, [dbUser, getIdToken]);

  useEffect(() => {
    if (dbUser?.role === 'admin') {
      fetchAnalytics();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [dbUser, authLoading, fetchAnalytics]);

  if (authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="h-64 rounded-2xl bg-white border border-neutral-200 animate-pulse" />
      </div>
    );
  }

  if (!dbUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-neutral-950 text-white flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6 text-orange-500" />
        </div>
        <h1 className="font-display text-2xl font-bold text-neutral-950">
          Login Admin Diperlukan
        </h1>
        <p className="text-sm text-neutral-600">
          Halaman ini dilindungi otentikasi. Masuk dengan akun Google Admin RestoKu untuk mengelola menu, pesanan, dan laporan penjualan.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold cursor-pointer"
          >
            Masuk Sekarang
          </button>
          <button
            type="button"
            onClick={onBackToStore}
            className="px-5 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-800 text-sm font-semibold cursor-pointer"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  if (dbUser.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-neutral-950">
          Akses Ditolak
        </h1>
        <p className="text-sm text-neutral-600">
          Akun <strong>{dbUser.email}</strong> terdaftar sebagai Customer dan tidak memiliki izin akses Dashboard Admin.
        </p>
        <button
          type="button"
          onClick={onBackToStore}
          className="px-5 py-2.5 rounded-xl bg-neutral-950 text-white text-sm font-semibold cursor-pointer"
        >
          Kembali ke Menu Restoran
        </button>
      </div>
    );
  }

  const sidebarItems: Array<{
    id: AdminTab;
    label: string;
    icon: typeof BarChart3;
  }> = [
    { id: 'overview', label: 'Ringkasan', icon: BarChart3 },
    { id: 'orders', label: 'Manajemen Pesanan', icon: ClipboardList },
    { id: 'menu', label: 'Manajemen Menu', icon: UtensilsCrossed },
    { id: 'customers', label: 'Manajemen Pelanggan', icon: Users },
  ];

  const topMenu = analytics?.topMenuItems?.[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <aside className="lg:w-64 shrink-0 space-y-2">
          <div className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-1">
            <div className="px-3 py-2 text-xs font-semibold text-neutral-500 border-b border-neutral-100 mb-2">
              Admin Console · RestoKu
            </div>
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-neutral-950 text-white'
                      : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-orange-400' : 'text-neutral-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 min-w-0">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-extrabold text-neutral-950 tracking-tight">
                    Dashboard Admin RestoKu
                  </h1>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Ringkasan performa penjualan, pesanan aktif, menu terlaris, dan pelanggan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fetchAnalytics}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-800 self-start sm:self-auto cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Segarkan Data</span>
                </button>
              </div>

              {error && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              {loading && !analytics ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-28 rounded-2xl bg-white border border-neutral-200 animate-pulse"
                    />
                  ))}
                </div>
              ) : analytics ? (
                <>
                  {/* 4 KPI Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-neutral-500">
                        <span>Total Pendapatan</span>
                        <TrendingUp className="w-4 h-4 text-orange-500" />
                      </div>
                      <div className="font-mono text-2xl font-bold text-neutral-950 tabular-nums">
                        {formatRupiah(analytics.totalRevenue)}
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        Pesanan non-batal terakumulasi
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-neutral-500">
                        <span>Total Pesanan</span>
                        <ShoppingBag className="w-4 h-4 text-orange-500" />
                      </div>
                      <div className="font-mono text-2xl font-bold text-neutral-950 tabular-nums">
                        {analytics.totalOrders}
                      </div>
                      <div className="text-[11px] text-orange-600 font-semibold">
                        {analytics.activeOrders} pesanan sedang aktif
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-neutral-500">
                        <span>Total Pelanggan</span>
                        <Users className="w-4 h-4 text-orange-500" />
                      </div>
                      <div className="font-mono text-2xl font-bold text-neutral-950 tabular-nums">
                        {analytics.totalCustomers}
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        Akun terdaftar di PostgreSQL
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-neutral-500">
                        <span>Menu Terlaris</span>
                        <UtensilsCrossed className="w-4 h-4 text-orange-500" />
                      </div>
                      <div className="font-display text-base font-bold text-neutral-950 line-clamp-1">
                        {topMenu ? topMenu.menuName : 'Belum ada data'}
                      </div>
                      <div className="text-[11px] text-neutral-500 font-mono tabular-nums">
                        {topMenu ? `${topMenu.totalSold} porsi terjual` : '0 terjual'}
                      </div>
                    </div>
                  </div>

                  {/* Chart + Top Selling List */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    <div className="xl:col-span-8">
                      <SalesChart
                        dailySales={analytics.dailySales}
                        monthlySales={analytics.monthlySales}
                      />
                    </div>

                    <div className="xl:col-span-4 bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
                      <div>
                        <h3 className="font-display text-base font-bold text-neutral-950">
                          Peringkat Menu Terlaris
                        </h3>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          Berdasarkan jumlah porsi terjual
                        </p>
                      </div>

                      {analytics.topMenuItems.length === 0 ? (
                        <div className="text-sm text-neutral-500 py-8 text-center">
                          Belum ada data penjualan menu.
                        </div>
                      ) : (
                        <div className="divide-y divide-neutral-100">
                          {analytics.topMenuItems.map((item, idx) => (
                            <div
                              key={item.menuItemId}
                              className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="font-mono text-xs font-bold text-neutral-400 w-5">
                                  0{idx + 1}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-neutral-950 truncate">
                                    {item.menuName}
                                  </div>
                                  <div className="text-xs text-neutral-500 font-mono tabular-nums">
                                    {formatRupiah(item.totalRevenue)}
                                  </div>
                                </div>
                              </div>
                              <span className="font-mono text-xs font-bold text-orange-600 tabular-nums shrink-0">
                                {item.totalSold}x
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Recent Orders Table */}
                  <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
                      <div>
                        <h3 className="font-display text-base font-bold text-neutral-950">
                          Daftar Pesanan Terbaru
                        </h3>
                        <p className="text-xs text-neutral-500">
                          Transaksi terkini yang masuk ke dapur RestoKu
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
                      >
                        Kelola Semua Pesanan →
                      </button>
                    </div>

                    {analytics.recentOrders.length === 0 ? (
                      <div className="p-8 text-center text-sm text-neutral-500">
                        Belum ada pesanan masuk.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600">
                              <th className="py-3 px-4">Order</th>
                              <th className="py-3 px-4">Pelanggan</th>
                              <th className="py-3 px-4">Waktu</th>
                              <th className="py-3 px-4 text-right">Total</th>
                              <th className="py-3 px-4">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-100 text-sm">
                            {analytics.recentOrders.map((order) => {
                              const meta =
                                ORDER_STATUS_META[order.orderStatus] ||
                                ORDER_STATUS_META.pending;
                              return (
                                <tr key={order.id} className="hover:bg-neutral-50/70">
                                  <td className="py-3 px-4 font-mono text-xs font-bold text-neutral-950 whitespace-nowrap">
                                    {order.orderNumber}
                                  </td>
                                  <td className="py-3 px-4 font-medium text-neutral-800">
                                    {order.customerName}
                                  </td>
                                  <td className="py-3 px-4 text-xs text-neutral-500 whitespace-nowrap">
                                    {formatDateTime(order.createdAt)}
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono font-bold text-neutral-950 tabular-nums whitespace-nowrap">
                                    {formatRupiah(order.totalAmount)}
                                  </td>
                                  <td className="py-3 px-4 whitespace-nowrap">
                                    <span
                                      className={`inline-block px-2.5 py-0.5 rounded-lg border text-xs font-semibold ${meta.colorClass}`}
                                    >
                                      {meta.label}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          )}

          {activeTab === 'menu' && <AdminMenuTab onMenuMutated={fetchAnalytics} />}
          {activeTab === 'orders' && <AdminOrdersTab onOrderMutated={fetchAnalytics} />}
          {activeTab === 'customers' && <AdminCustomersTab />}
        </main>
      </div>
    </div>
  );
}
