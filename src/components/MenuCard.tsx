import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import type { MenuItem } from '../types/restoku';
import { formatRupiah } from '../utils/format';
import { DishImage } from './DishImage';

interface MenuCardProps {
  item: MenuItem;
}

export function MenuCard({ item }: MenuCardProps) {
  const { addToCart } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const handleAdd = () => {
    if (!item.isAvailable) return;
    addToCart(item, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 900);
  };

  const effectivePrice = item.promoPrice ?? item.price;

  return (
    <article className="group bg-white rounded-2xl border border-neutral-200 overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] bg-neutral-100 overflow-hidden">
        <DishImage
          src={item.imageUrl}
          alt={item.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {!item.isAvailable && (
          <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
            <span className="px-3 py-1 rounded-lg bg-neutral-950 text-white text-xs font-semibold">
              Stok Habis
            </span>
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center gap-2 text-xs text-neutral-500 font-medium mb-1.5">
          <span>{item.category}</span>
          <span aria-hidden="true">·</span>
          <span className={item.isAvailable ? 'text-emerald-700' : 'text-red-600'}>
            {item.isAvailable ? 'Tersedia' : 'Habis'}
          </span>
          {item.isPopular && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-orange-600 font-semibold">Populer</span>
            </>
          )}
        </div>

        <h3 className="font-display text-base font-bold text-neutral-950 leading-snug line-clamp-1">
          {item.name}
        </h3>

        <p className="text-sm text-neutral-600 mt-1.5 line-clamp-2 flex-1 leading-relaxed">
          {item.description}
        </p>

        <div className="pt-4 mt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono text-base font-bold text-neutral-950 tabular-nums">
              {formatRupiah(effectivePrice)}
            </div>
            {item.promoPrice && (
              <div className="font-mono text-xs text-neutral-400 line-through tabular-nums">
                {formatRupiah(item.price)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!item.isAvailable}
            onClick={handleAdd}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:bg-neutral-200 disabled:text-neutral-500 disabled:cursor-not-allowed ${
              justAdded
                ? 'bg-neutral-950 text-white'
                : 'bg-orange-500 hover:bg-orange-600 text-white'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Ditambahkan</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Keranjang</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
