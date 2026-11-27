import React, { useCallback, useEffect, useState } from 'react';
import { Clock, PackageSearch, RefreshCw, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { OrderRecord } from '../types/restoku';
import {
  ORDER_STATUS_META,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  formatDateTime,
  formatRupiah,
} from '../utils/format';

interface OrdersPageProps {
  onOpenAuth: () => void;
  recentOrder?: OrderRecord | null;
}

export function OrdersPage({ onOpenAuth, recentOrder }: OrdersPageProps) {
  const { dbUser, getIdToken } = useAuth();
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Guest / manual order lookup
  const [lookupNumber, setLookupNumber] = useState(recentOrder?.orderNumber || '');
  const [lookupPhone, setLookupPhone] = useState(recentOrder?.customerPhone || '');
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(recentOrder || null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [tracking, setTracking] = useState(false);

  const fetchMyOrders = useCallback(async () => {
    if (!dbUser) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch('/api/orders/my', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat riwayat pesanan.');
      setMyOrders(data.orders || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat riwayat pesanan.');
    } finally {
      setLoading(false);
    }
  }, [dbUser, getIdToken]);

  useEffect(() => {
    if (dbUser) {
      fetchMyOrders();
    } else {
      setMyOrders([]);
    }
  }, [dbUser, fetchMyOrders]);

  useEffect(() => {
    if (recentOrder) {
      setTrackedOrder(recentOrder);
      setLookupNumber(recentOrder.orderNumber);
      setLookupPhone(recentOrder.customerPhone);
    }
  }, [recentOrder]);

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError(null);
    if (!lookupNumber.trim()) {
      setTrackError('Masukkan nomor pesanan (contoh: RK-20261127-103).');
      return;
    }

    setTracking(true);
    try {
      const token = await getIdToken();
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(
        `/api/orders/track/${encodeURIComponent(lookupNumber.trim())}?phone=${encodeURIComponent(
          lookupPhone.trim()
        )}`,
        { headers }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Pesanan tidak ditemukan.');
      }
      setTrackedOrder(data.order);
    } catch (err: unknown) {
      setTrackedOrder(null);
      setTrackError(err instanceof Error ? err.message : 'Gagal melacak pesanan.');
    } finally {
      setTracking(false);
    }
  };

  const renderOrderCard = (order: OrderRecord) => {
    const orderMeta = ORDER_STATUS_META[order.orderStatus] || ORDER_STATUS_META.pending;
    const payMeta = PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.pending;

    return (
      <div
        key={order.id}
        className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-100">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono text-sm font-bold text-neutral-950">
                {order.orderNumber}
              </span>
              <span aria-hidden="true" className="text-neutral-300">
                ·
              </span>
              <span className="text-xs text-neutral-500">
                {formatDateTime(order.createdAt)}
              </span>
            </div>
            <div className="text-xs text-neutral-600 mt-1">
              {ORDER_TYPE_LABELS[order.orderType]}
              {order.tableNumber ? ` (${order.tableNumber})` : ''} ·{' '}
              {PAYMENT_METHOD_LABELS[order.paymentMethod]}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <span
              className={`px-3 py-1 rounded-lg border text-xs font-semibold ${orderMeta.colorClass}`}
            >
              {orderMeta.label}
            </span>
            <span
              className={`px-3 py-1 rounded-lg border text-xs font-semibold ${payMeta.colorClass}`}
            >
              {payMeta.label}
            </span>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between text-neutral-700">
              <span>
                {item.quantity}x {item.menuName}
              </span>
              <span className="font-mono tabular-nums text-neutral-900">
                {formatRupiah(item.subtotal)}
              </span>
            </div>
          ))}
        </div>

        {order.notes && (
          <div className="text-xs text-neutral-600 bg-neutral-50 px-3 py-2 rounded-lg border border-neutral-200">
            Catatan: {order.notes}
          </div>
        )}

        <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
          <span className="text-xs text-neutral-500">
            Pemesan: <strong className="text-neutral-800">{order.customerName}</strong>
          </span>
          <div className="text-right">
            <span className="text-xs text-neutral-500 mr-2">Total</span>
            <span className="font-mono text-base font-bold text-orange-600 tabular-nums">
              {formatRupiah(order.totalAmount)}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-neutral-950 tracking-tight">
          Status & Riwayat Pesanan
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Pantau progres dapur dan status konfirmasi pembayaran pesanan Anda secara real-time.
        </p>
      </div>

      {/* Order Lookup */}
      <section className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-neutral-950">
          <PackageSearch className="w-4 h-4 text-orange-500" />
          <span>Lacak Pesanan dengan Nomor Order</span>
        </div>

        <form onSubmit={handleTrackOrder} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            value={lookupNumber}
            onChange={(e) => setLookupNumber(e.target.value.toUpperCase())}
            placeholder="Nomor Order (mis. RK-20261127-103)"
            className="sm:col-span-5 px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-mono uppercase focus:outline-none focus:border-orange-500"
          />
          <input
            type="tel"
            value={lookupPhone}
            onChange={(e) => setLookupPhone(e.target.value)}
            placeholder="No. HP / 4 digit terakhir"
            className="sm:col-span-4 px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
          />
          <button
            type="submit"
            disabled={tracking}
            className="sm:col-span-3 px-4 py-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{tracking ? 'Mencari...' : 'Lacak Pesanan'}</span>
          </button>
        </form>

        {trackError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {trackError}
          </div>
        )}

        {trackedOrder && <div className="pt-2">{renderOrderCard(trackedOrder)}</div>}
      </section>

      {/* Authenticated User History */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-neutral-950">
            Riwayat Pesanan Akun Saya
          </h2>
          {dbUser && (
            <button
              type="button"
              onClick={fetchMyOrders}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 hover:text-neutral-950 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
          )}
        </div>

        {!dbUser ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-8 text-center space-y-3">
            <Clock className="w-8 h-8 text-orange-500 mx-auto" />
            <h3 className="font-display text-base font-bold text-neutral-950">
              Masuk untuk melihat semua riwayat pesanan Anda
            </h3>
            <p className="text-sm text-neutral-600 max-w-md mx-auto">
              Pesanan yang dibuat saat masuk akan tersimpan otomatis di akun Anda.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold cursor-pointer"
            >
              Masuk dengan Google
            </button>
          </div>
        ) : loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-36 rounded-2xl border border-neutral-200 bg-white animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl border border-red-200 bg-red-50 text-sm text-red-700">
            {error}
          </div>
        ) : myOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-8 text-center text-sm text-neutral-500">
            Belum ada pesanan yang tercatat pada akun ini.
          </div>
        ) : (
          <div className="space-y-4">{myOrders.map((order) => renderOrderCard(order))}</div>
        )}
      </section>
    </div>
  );
}
