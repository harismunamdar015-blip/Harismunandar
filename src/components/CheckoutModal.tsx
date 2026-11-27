import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Building2,
  Clock,
  QrCode,
  RefreshCw,
  Utensils,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import type { OrderRecord } from '../types/restoku';
import {
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  formatRupiah,
} from '../utils/format';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderCreated: (order: OrderRecord) => void;
}

export function CheckoutModal({ isOpen, onClose, onOrderCreated }: CheckoutModalProps) {
  const { dbUser, getIdToken } = useAuth();
  const {
    items,
    notes,
    appliedPromo,
    subtotal,
    discountAmount,
    taxAmount,
    totalAmount,
    clearCart,
  } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway' | 'delivery'>('dine_in');
  const [tableNumber, setTableNumber] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'bank_transfer' | 'cash'>('qris');
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [checkingPayment, setCheckingPayment] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setOrderNotes(notes);
      if (dbUser) {
        setCustomerName((prev) => prev || dbUser.name || '');
        setCustomerPhone((prev) => prev || dbUser.phone || '');
        setDeliveryAddress((prev) => prev || dbUser.address || '');
      }
    }
  }, [isOpen, dbUser, notes]);

  if (!isOpen) return null;

  const handleClose = () => {
    setCreatedOrder(null);
    setError(null);
    onClose();
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (customerName.trim().length < 2) {
      setError('Nama pelanggan wajib diisi minimal 2 karakter.');
      return;
    }
    if (!/^[0-9+\-\s]{8,20}$/.test(customerPhone.trim())) {
      setError('Masukkan nomor telepon yang valid (8-20 digit).');
      return;
    }
    if (orderType === 'delivery' && deliveryAddress.trim().length < 10) {
      setError('Mohon isi alamat pengantaran lengkap (minimal 10 karakter).');
      return;
    }
    if (items.length === 0) {
      setError('Keranjang belanja Anda kosong.');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getIdToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: dbUser?.email || '',
          orderType,
          tableNumber: orderType === 'dine_in' ? tableNumber.trim() : '',
          deliveryAddress: orderType === 'delivery' ? deliveryAddress.trim() : '',
          notes: orderNotes.trim(),
          paymentMethod,
          promoCode: appliedPromo?.code || '',
          items: items.map((entry) => ({
            menuItemId: entry.menuItem.id,
            quantity: entry.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat pesanan.');
      }

      setCreatedOrder(data.order);
      clearCart();
      onOrderCreated(data.order);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshPaymentStatus = async () => {
    if (!createdOrder) return;
    setCheckingPayment(true);
    try {
      const token = await getIdToken();
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(
        `/api/orders/track/${encodeURIComponent(createdOrder.orderNumber)}?phone=${encodeURIComponent(
          createdOrder.customerPhone
        )}`,
        { headers }
      );
      if (res.ok) {
        const data = await res.json();
        setCreatedOrder(data.order);
      }
    } finally {
      setCheckingPayment(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl bg-white rounded-2xl border border-neutral-200 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 shrink-0">
          <div>
            <h2 className="font-display text-lg font-bold text-neutral-950">
              {createdOrder ? 'Pesanan Diterima' : 'Checkout & Pembayaran'}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              {createdOrder
                ? `Nomor Pesanan: ${createdOrder.orderNumber}`
                : 'Lengkapi detail pemesanan dan pilih metode pembayaran.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup checkout"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {createdOrder ? (
            <div className="space-y-5">
              {/* Honest Gateway Status Notice */}
              <div
                className={`p-4 rounded-xl border ${
                  PAYMENT_STATUS_META[createdOrder.paymentStatus]?.colorClass ||
                  'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold">
                      Status Pembayaran:{' '}
                      {PAYMENT_STATUS_META[createdOrder.paymentStatus]?.label ||
                        'Menunggu Konfirmasi Gateway'}
                    </p>
                    <p className="text-xs leading-relaxed">
                      {createdOrder.paymentStatus === 'confirmed'
                        ? 'Pembayaran telah dikonfirmasi oleh sistem/gateway. Pesanan Anda sedang diteruskan ke dapur.'
                        : 'Pesanan telah tercatat di sistem kami. Pembayaran belum dianggap berhasil sebelum ada konfirmasi resmi dari payment gateway atau verifikasi kasir.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Payment Method Instructions */}
              {createdOrder.paymentStatus !== 'confirmed' && (
                <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2.5">
                  <h3 className="text-sm font-bold text-neutral-950">
                    Instruksi Pembayaran ({PAYMENT_METHOD_LABELS[createdOrder.paymentMethod]})
                  </h3>
                  {createdOrder.paymentMethod === 'qris' && (
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                      <div className="w-28 h-28 rounded-xl bg-white border border-neutral-300 flex flex-col items-center justify-center text-neutral-700 shrink-0">
                        <QrCode className="w-16 h-16 text-neutral-950" />
                        <span className="text-[10px] font-mono mt-1">QRIS RESTOKU</span>
                      </div>
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        Silakan pindai kode QRIS di atas atau di meja kasir sebesar{' '}
                        <strong className="text-neutral-950 font-mono">
                          {formatRupiah(createdOrder.totalAmount)}
                        </strong>
                        . Status akan diperbarui otomatis setelah konfirmasi payment gateway diterima.
                      </p>
                    </div>
                  )}
                  {createdOrder.paymentMethod === 'bank_transfer' && (
                    <div className="text-xs text-neutral-700 space-y-1">
                      <p>
                        Transfer ke Rekening Virtual Account BCA RestoKu:{' '}
                        <strong className="font-mono text-neutral-950">8801-2026-8899-01</strong>
                      </p>
                      <p>
                        Nominal tepat:{' '}
                        <strong className="font-mono text-orange-600">
                          {formatRupiah(createdOrder.totalAmount)}
                        </strong>
                      </p>
                      <p className="text-neutral-500">
                        Pembayaran diverifikasi setelah gateway menerima dana masuk.
                      </p>
                    </div>
                  )}
                  {createdOrder.paymentMethod === 'cash' && (
                    <p className="text-xs text-neutral-700 leading-relaxed">
                      Siapkan uang tunai sebesar{' '}
                      <strong className="font-mono text-neutral-950">
                        {formatRupiah(createdOrder.totalAmount)}
                      </strong>{' '}
                      untuk dibayarkan langsung di kasir atau kepada kurir saat pesanan tiba.
                    </p>
                  )}
                </div>
              )}

              {/* Order Summary */}
              <div className="rounded-xl border border-neutral-200 divide-y divide-neutral-200">
                <div className="p-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-neutral-600">
                  <span>
                    Pelanggan: <strong className="text-neutral-950">{createdOrder.customerName}</strong>
                  </span>
                  <span>
                    Tipe: <strong className="text-neutral-950">{ORDER_TYPE_LABELS[createdOrder.orderType]}</strong>
                  </span>
                  {createdOrder.tableNumber && (
                    <span>
                      Meja: <strong className="text-neutral-950">{createdOrder.tableNumber}</strong>
                    </span>
                  )}
                  {createdOrder.deliveryAddress && (
                    <span className="w-full">
                      Alamat: <strong className="text-neutral-950">{createdOrder.deliveryAddress}</strong>
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-2 text-sm">
                  {createdOrder.items.map((item) => (
                    <div key={item.id} className="flex justify-between">
                      <span className="text-neutral-700">
                        {item.quantity}x {item.menuName}
                      </span>
                      <span className="font-mono tabular-nums text-neutral-900">
                        {formatRupiah(item.subtotal)}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-neutral-200 flex justify-between font-bold text-neutral-950">
                    <span>Total Tagihan</span>
                    <span className="font-mono tabular-nums text-orange-600">
                      {formatRupiah(createdOrder.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleRefreshPaymentStatus}
                  disabled={checkingPayment}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-neutral-300 hover:bg-neutral-50 text-sm font-semibold text-neutral-900 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${checkingPayment ? 'animate-spin' : ''}`} />
                  <span>Periksa Status Pembayaran</span>
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="py-2.5 px-5 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-sm font-semibold cursor-pointer"
                >
                  Selesai
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitOrder} className="space-y-5">
              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Customer Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Nama Pelanggan *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nama lengkap"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Nomor Telepon / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Order Type */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-2">
                  Pilihan Layanan *
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'dine_in', label: 'Makan di Tempat' },
                      { id: 'takeaway', label: 'Takeaway' },
                      { id: 'delivery', label: 'Pesan Antar' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setOrderType(opt.id)}
                      className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        orderType === opt.id
                          ? 'bg-neutral-950 text-white border-neutral-950'
                          : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {orderType === 'dine_in' && (
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Nomor Meja (Opsional)
                  </label>
                  <input
                    type="text"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder="Contoh: Meja 05"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
              )}

              {orderType === 'delivery' && (
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Alamat Pengantaran Lengkap *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Nama jalan, nomor gedung/rumah, patokan pengantaran..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500 resize-none"
                  />
                </div>
              )}

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-2">
                  Metode Pembayaran *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'qris', label: 'QRIS', icon: QrCode },
                      { id: 'bank_transfer', label: 'Transfer Bank', icon: Building2 },
                      { id: 'cash', label: 'Tunai', icon: Banknote },
                    ] as const
                  ).map((method) => {
                    const Icon = method.icon;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setPaymentMethod(method.id)}
                        className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                          paymentMethod === method.id
                            ? 'border-orange-500 bg-orange-50 text-neutral-950'
                            : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            paymentMethod === method.id ? 'text-orange-600' : 'text-neutral-500'
                          }`}
                        />
                        <span className="text-sm font-semibold">{method.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Catatan Pesanan
                </label>
                <input
                  type="text"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Permintaan khusus untuk dapur..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              {/* Order Summary Box */}
              <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-neutral-900">
                  <Utensils className="w-4 h-4 text-orange-500" />
                  <span>Ringkasan Pesanan ({items.length} item)</span>
                </div>
                <div className="space-y-1.5 text-xs text-neutral-600">
                  {items.map(({ menuItem, quantity }) => {
                    const unit = menuItem.promoPrice ?? menuItem.price;
                    return (
                      <div key={menuItem.id} className="flex justify-between">
                        <span>
                          {quantity}x {menuItem.name}
                        </span>
                        <span className="tabular-nums font-mono text-neutral-900">
                          {formatRupiah(unit * quantity)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="border-t border-neutral-200 pt-2 space-y-1 text-xs">
                  <div className="flex justify-between text-neutral-600">
                    <span>Subtotal</span>
                    <span className="tabular-nums font-mono">{formatRupiah(subtotal)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-orange-600">
                      <span>Diskon ({appliedPromo?.code})</span>
                      <span className="tabular-nums font-mono">-{formatRupiah(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-neutral-600">
                    <span>Pajak Restoran (10%)</span>
                    <span className="tabular-nums font-mono">{formatRupiah(taxAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-neutral-950 pt-1">
                    <span>Total Pembayaran</span>
                    <span className="tabular-nums font-mono text-orange-600">
                      {formatRupiah(totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
              >
                {submitting ? 'Memproses Pesanan...' : 'Konfirmasi Pesanan'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
