import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatRupiah } from '../utils/format';
import { DishImage } from './DishImage';

interface CartDrawerProps {
  onProceedToCheckout: () => void;
}

export function CartDrawer({ onProceedToCheckout }: CartDrawerProps) {
  const {
    items,
    notes,
    setNotes,
    appliedPromo,
    promoError,
    isCartOpen,
    setIsCartOpen,
    subtotal,
    discountAmount,
    taxAmount,
    totalAmount,
    updateQuantity,
    removeItem,
    applyPromoCode,
    removePromo,
  } = useCart();

  const [promoInput, setPromoInput] = useState('');
  const [applyingPromo, setApplyingPromo] = useState(false);

  if (!isCartOpen) return null;

  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    setApplyingPromo(true);
    const ok = await applyPromoCode(promoInput);
    if (ok) {
      setPromoInput('');
    }
    setApplyingPromo(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white h-full flex flex-col border-l border-neutral-200 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-orange-500" />
            <h2 className="font-display text-lg font-bold text-neutral-950">
              Keranjang Belanja
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Tutup keranjang"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-2xl bg-neutral-100 flex items-center justify-center mb-4">
                <ShoppingBag className="w-7 h-7 text-neutral-400" />
              </div>
              <h3 className="font-display text-base font-bold text-neutral-900">
                Keranjang Anda masih kosong
              </h3>
              <p className="text-sm text-neutral-500 mt-1 max-w-xs">
                Pilih hidangan favorit Anda dari halaman menu untuk mulai memesan.
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-neutral-200">
                {items.map(({ menuItem, quantity }) => {
                  const unitPrice = menuItem.promoPrice ?? menuItem.price;
                  return (
                    <div key={menuItem.id} className="py-4 first:pt-0 flex gap-3.5">
                      <DishImage
                        src={menuItem.imageUrl}
                        alt={menuItem.name}
                        className="w-20 h-16 rounded-xl object-cover shrink-0 border border-neutral-200"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold text-neutral-950 line-clamp-1">
                            {menuItem.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() => removeItem(menuItem.id)}
                            aria-label={`Hapus ${menuItem.name}`}
                            className="text-neutral-400 hover:text-red-600 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="text-xs text-neutral-500 mt-0.5 tabular-nums font-mono">
                          {formatRupiah(unitPrice)}
                        </div>
                        <div className="flex items-center justify-between mt-2.5">
                          <div className="inline-flex items-center border border-neutral-200 rounded-lg bg-neutral-50">
                            <button
                              type="button"
                              onClick={() => updateQuantity(menuItem.id, -1)}
                              aria-label="Kurangi jumlah"
                              className="w-8 h-8 flex items-center justify-center text-neutral-700 hover:bg-neutral-200 rounded-l-lg cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-semibold tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(menuItem.id, 1)}
                              aria-label="Tambah jumlah"
                              className="w-8 h-8 flex items-center justify-center text-neutral-700 hover:bg-neutral-200 rounded-r-lg cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-bold text-neutral-950 tabular-nums font-mono">
                            {formatRupiah(unitPrice * quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Special Notes */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Catatan Khusus Pesanan
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Level pedas sedang, sambal dipisah, tanpa bawang..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500 resize-none"
                />
              </div>

              {/* Promo Code */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Kode Promo
                </label>
                {appliedPromo ? (
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-orange-50 border border-orange-200 text-xs">
                    <div className="flex items-center gap-2 text-orange-800 font-semibold">
                      <Tag className="w-4 h-4 text-orange-600" />
                      <span>
                        {appliedPromo.code} · Diskon {appliedPromo.discountPercent}%
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={removePromo}
                      className="text-orange-700 hover:text-orange-900 font-semibold cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="Masukkan kode (mis. RESTO15)"
                      className="flex-1 px-3.5 py-2 rounded-xl border border-neutral-300 text-sm uppercase focus:outline-none focus:border-orange-500"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      disabled={applyingPromo || !promoInput.trim()}
                      className="px-4 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      {applyingPromo ? 'Cek...' : 'Pakai'}
                    </button>
                  </div>
                )}
                {promoError && (
                  <p className="text-xs text-red-600 mt-1.5">{promoError}</p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && (
          <div className="border-t border-neutral-200 px-6 py-5 bg-neutral-50 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-mono">{formatRupiah(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-orange-600 font-medium">
                  <span>Diskon Promo ({appliedPromo?.code})</span>
                  <span className="tabular-nums font-mono">-{formatRupiah(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>Pajak Restoran (10%)</span>
                <span className="tabular-nums font-mono">{formatRupiah(taxAmount)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-neutral-950 pt-2 border-t border-neutral-200">
                <span>Total Pembayaran</span>
                <span className="tabular-nums font-mono text-orange-600">
                  {formatRupiah(totalAmount)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsCartOpen(false);
                onProceedToCheckout();
              }}
              className="w-full py-3.5 px-5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold transition-colors cursor-pointer"
            >
              Lanjut ke Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
