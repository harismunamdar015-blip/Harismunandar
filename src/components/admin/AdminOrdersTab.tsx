import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Eye, RefreshCw, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { OrderRecord } from '../../types/restoku';
import {
  ORDER_STATUS_META,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  formatDateTime,
  formatRupiah,
} from '../../utils/format';

interface AdminOrdersTabProps {
  onOrderMutated: () => void;
}

const FILTER_TABS = [
  { id: 'all', label: 'Semua' },
  { id: 'pending', label: 'Masuk' },
  { id: 'accepted', label: 'Diterima' },
  { id: 'preparing', label: 'Diproses' },
  { id: 'ready', label: 'Siap Disajikan' },
  { id: 'completed', label: 'Selesai' },
  { id: 'cancelled', label: 'Dibatalkan' },
  { id: 'rejected', label: 'Ditolak' },
];

export function AdminOrdersTab({ onOrderMutated }: AdminOrdersTabProps) {
  const { getIdToken } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/orders?status=${statusFilter}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar pesanan.');
      setOrders(data.orders || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat pesanan.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleUpdateOrder = async (
    orderId: number,
    updates: { orderStatus?: string; paymentStatus?: string }
  ) => {
    setUpdatingId(orderId);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        const data = await res.json();
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, ...data.order } : o))
        );
        if (selectedOrder?.id === orderId) {
          setSelectedOrder((prev) => (prev ? { ...prev, ...data.order } : null));
        }
        onOrderMutated();
      }
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-950">
            Manajemen Pesanan
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Terima atau tolak pesanan masuk, perbarui progres dapur, dan konfirmasi pembayaran.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchOrders}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-800 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-neutral-950 text-white'
                : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-14 bg-neutral-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500">
            Belum ada pesanan dengan status ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600">
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Pelanggan</th>
                  <th className="py-3 px-4">Layanan & Bayar</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4">Status Pesanan</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {orders.map((order) => {
                  const statusMeta =
                    ORDER_STATUS_META[order.orderStatus] || ORDER_STATUS_META.pending;
                  const payMeta =
                    PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.pending;

                  return (
                    <tr key={order.id} className="hover:bg-neutral-50/70">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-neutral-950">
                          {order.orderNumber}
                        </div>
                        <div className="text-[11px] text-neutral-500">
                          {formatDateTime(order.createdAt)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-neutral-950">
                          {order.customerName}
                        </div>
                        <div className="text-xs text-neutral-500 font-mono">
                          {order.customerPhone}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs font-medium text-neutral-800">
                          {ORDER_TYPE_LABELS[order.orderType]} ·{' '}
                          {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                        </div>
                        <div className="text-[11px] text-neutral-500 mt-0.5">
                          {payMeta.label}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-neutral-950 tabular-nums whitespace-nowrap">
                        {formatRupiah(order.totalAmount)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-lg border text-xs font-semibold ${statusMeta.colorClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {order.orderStatus === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={updatingId === order.id}
                                onClick={() =>
                                  handleUpdateOrder(order.id, { orderStatus: 'accepted' })
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                              >
                                Terima
                              </button>
                              <button
                                type="button"
                                disabled={updatingId === order.id}
                                onClick={() =>
                                  handleUpdateOrder(order.id, { orderStatus: 'rejected' })
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                              >
                                Tolak
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-300 hover:bg-neutral-100 text-xs font-semibold text-neutral-800 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detail</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail & Status Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-xl bg-white rounded-2xl border border-neutral-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
              <div>
                <h3 className="font-display text-lg font-bold text-neutral-950">
                  Detail Pesanan {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {formatDateTime(selectedOrder.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-5">
              {/* Customer Metadata */}
              <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Pelanggan</span>
                  <span className="font-semibold text-neutral-950">
                    {selectedOrder.customerName} ({selectedOrder.customerPhone})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Layanan</span>
                  <span className="font-semibold text-neutral-950">
                    {ORDER_TYPE_LABELS[selectedOrder.orderType]}
                    {selectedOrder.tableNumber ? ` · ${selectedOrder.tableNumber}` : ''}
                  </span>
                </div>
                {selectedOrder.deliveryAddress && (
                  <div className="flex justify-between gap-4">
                    <span className="text-neutral-500 shrink-0">Alamat</span>
                    <span className="font-medium text-neutral-900 text-right">
                      {selectedOrder.deliveryAddress}
                    </span>
                  </div>
                )}
                {selectedOrder.notes && (
                  <div className="flex justify-between gap-4">
                    <span className="text-neutral-500 shrink-0">Catatan</span>
                    <span className="font-medium text-orange-700 text-right">
                      {selectedOrder.notes}
                    </span>
                  </div>
                )}
              </div>

              {/* Items */}
              <div className="border border-neutral-200 rounded-xl divide-y divide-neutral-100">
                <div className="p-3.5 space-y-2 text-sm">
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="flex justify-between">
                      <span>
                        {item.quantity}x {item.menuName}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatRupiah(item.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="p-3.5 bg-neutral-50 space-y-1 text-xs">
                  <div className="flex justify-between text-neutral-600">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">
                      {formatRupiah(selectedOrder.subtotal)}
                    </span>
                  </div>
                  {selectedOrder.discountAmount > 0 && (
                    <div className="flex justify-between text-orange-600">
                      <span>Diskon ({selectedOrder.promoCode})</span>
                      <span className="font-mono tabular-nums">
                        -{formatRupiah(selectedOrder.discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-neutral-600">
                    <span>Pajak Restoran (10%)</span>
                    <span className="font-mono tabular-nums">
                      {formatRupiah(selectedOrder.taxAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-neutral-950 pt-1">
                    <span>Total</span>
                    <span className="font-mono tabular-nums text-orange-600">
                      {formatRupiah(selectedOrder.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment Confirmation Controls */}
              <div className="p-4 rounded-xl border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-neutral-500">
                    Pembayaran ({PAYMENT_METHOD_LABELS[selectedOrder.paymentMethod]})
                  </div>
                  <div className="text-xs font-bold text-neutral-950 mt-0.5">
                    {PAYMENT_STATUS_META[selectedOrder.paymentStatus]?.label}
                  </div>
                </div>
                {selectedOrder.paymentStatus !== 'confirmed' && (
                  <button
                    type="button"
                    disabled={updatingId === selectedOrder.id}
                    onClick={() =>
                      handleUpdateOrder(selectedOrder.id, { paymentStatus: 'confirmed' })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Konfirmasi Pembayaran</span>
                  </button>
                )}
              </div>

              {/* Order Status Controls */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-neutral-700">
                  Ubah Status Pesanan
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'accepted', label: 'Terima Pesanan' },
                      { id: 'preparing', label: 'Diproses' },
                      { id: 'ready', label: 'Siap Disajikan' },
                      { id: 'completed', label: 'Selesai' },
                      { id: 'rejected', label: 'Tolak' },
                      { id: 'cancelled', label: 'Dibatalkan' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      disabled={updatingId === selectedOrder.id}
                      onClick={() =>
                        handleUpdateOrder(selectedOrder.id, { orderStatus: st.id })
                      }
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                        selectedOrder.orderStatus === st.id
                          ? 'bg-neutral-950 text-white border-neutral-950'
                          : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
