import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Coffee,
  Copy,
  Cookie,
  Instagram,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Search,
  Sparkles,
  Tag,
  Utensils,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { MENU_CATEGORIES, type MenuItem, type PromoItem } from '../types/restoku';
import { formatRupiah } from '../utils/format';
import { DishImage } from './DishImage';
import { MenuCard } from './MenuCard';

interface HomePageProps {
  onOpenMenu: (category?: string, searchQuery?: string) => void;
}

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'Makanan utama': Utensils,
  'Makanan ringan': Cookie,
  Minuman: Coffee,
  Dessert: Sparkles,
  'Paket hemat': Package,
};

export function HomePage({ onOpenMenu }: HomePageProps) {
  const { applyPromoCode, setIsCartOpen, items: cartItems } = useCart();
  const [popularItems, setPopularItems] = useState<MenuItem[]>([]);
  const [promos, setPromos] = useState<PromoItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [promoNotice, setPromoNotice] = useState<string | null>(null);

  const fetchHomeData = async () => {
    setLoadingMenu(true);
    setMenuError(null);
    try {
      const [menuRes, promoRes] = await Promise.all([
        fetch('/api/menu?popular=true'),
        fetch('/api/promos'),
      ]);
      if (!menuRes.ok) throw new Error('Gagal memuat menu populer.');
      const menuData = await menuRes.json();
      setPopularItems(menuData.items || []);

      if (promoRes.ok) {
        const promoData = await promoRes.json();
        setPromos(promoData.promos || []);
      }
    } catch (err: unknown) {
      setMenuError(err instanceof Error ? err.message : 'Gagal memuat data.');
    } finally {
      setLoadingMenu(false);
    }
  };

  useEffect(() => {
    fetchHomeData();
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenMenu('Semua', searchTerm.trim());
  };

  const handleUsePromo = async (code: string) => {
    setPromoNotice(null);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1500);

    if (cartItems.length > 0) {
      const applied = await applyPromoCode(code);
      if (applied) {
        setIsCartOpen(true);
      } else {
        setPromoNotice(`Kode ${code} disalin. Pastikan minimal transaksi terpenuhi di keranjang.`);
      }
    } else {
      setPromoNotice(`Kode ${code} disalin! Tambahkan menu ke keranjang untuk menggunakannya.`);
    }
  };

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="bg-[#0A0A0A] text-white border-b border-neutral-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="text-xs font-medium tracking-wide text-orange-400">
                RestoKu Kitchen · Senopati, Jakarta Selatan
              </div>

              <h1
                className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-white max-w-xl"
                style={{ textWrap: 'balance' }}
              >
                Cita Rasa Modern Nusantara, Disajikan Hangat ke Meja Anda.
              </h1>

              <p className="text-base text-neutral-300 leading-relaxed max-w-lg">
                Nikmati hidangan panggang arang pilihan, paket hemat harian, dan minuman artisan yang diracik segar setiap hari untuk makan di tempat, takeaway, maupun pesan antar.
              </p>

              {/* Hero Search Form */}
              <form
                onSubmit={handleHeroSearch}
                className="flex flex-col sm:flex-row gap-2.5 max-w-lg pt-1"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cari nasi bakar, salmon, matcha..."
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-neutral-900 border border-neutral-800 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Cari Menu</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-neutral-400">
                <span>Buka Setiap Hari 10:00 – 22:00 WIB</span>
                <span aria-hidden="true">·</span>
                <span>Dine-in, Takeaway & Delivery</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden border border-neutral-800 aspect-[16/10] lg:h-full bg-neutral-900">
                <DishImage
                  src="/src/assets/images/hero_restoku_feast_1795793933856.jpg"
                  alt="Hidangan signature RestoKu"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-xs text-neutral-200">
                  <span>Menu Signature Dapur RestoKu</span>
                  <button
                    type="button"
                    onClick={() => onOpenMenu('Semua')}
                    className="text-orange-400 hover:text-orange-300 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Lihat Semua Menu</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Kategori Menu */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-neutral-950 tracking-tight">
              Kategori Pilihan
            </h2>
            <p className="text-sm text-neutral-600 mt-1">
              Pilih kategori hidangan sesuai selera Anda hari ini.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenMenu('Semua')}
            className="text-sm font-semibold text-orange-600 hover:text-orange-700 inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <span>Buka Halaman Menu</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {MENU_CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category] || Utensils;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onOpenMenu(category)}
                className="group p-5 rounded-2xl bg-white border border-neutral-200 hover:border-orange-500 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-neutral-100 group-hover:bg-orange-500 text-neutral-800 group-hover:text-white flex items-center justify-center transition-colors mb-3.5">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="font-display text-sm font-bold text-neutral-950">
                  {category}
                </div>
                <div className="text-xs text-neutral-500 mt-1 inline-flex items-center gap-1 group-hover:text-orange-600">
                  <span>Lihat menu</span>
                  <ArrowRight className="w-3 h-3" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Menu Populer */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-neutral-950 tracking-tight">
              Menu Populer
            </h2>
            <p className="text-sm text-neutral-600 mt-1">
              Hidangan favorit pelanggan yang paling sering dipesan di RestoKu.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenMenu('Semua')}
            className="px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-sm font-semibold text-neutral-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Semua Menu
          </button>
        </div>

        {loadingMenu ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-2xl border border-neutral-200 bg-white overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-neutral-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-neutral-200 rounded" />
                  <div className="h-5 w-3/4 bg-neutral-200 rounded" />
                  <div className="h-4 w-full bg-neutral-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : menuError ? (
          <div className="p-8 rounded-2xl border border-red-200 bg-red-50 text-center space-y-3">
            <p className="text-sm text-red-700 font-medium">{menuError}</p>
            <button
              type="button"
              onClick={fetchHomeData}
              className="px-4 py-2 rounded-xl bg-neutral-950 text-white text-xs font-semibold cursor-pointer"
            >
              Muat Ulang
            </button>
          </div>
        ) : popularItems.length === 0 ? (
          <div className="p-10 rounded-2xl border border-neutral-200 bg-white text-center text-sm text-neutral-500">
            Belum ada menu populer yang ditandai.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {popularItems.slice(0, 6).map((item) => (
              <MenuCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Promo & Diskon */}
      <section
        id="promo-section"
        className="bg-white border-y border-neutral-200 py-14"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-neutral-950 tracking-tight">
                Promo & Diskon Aktif
              </h2>
              <p className="text-sm text-neutral-600 mt-1">
                Masukkan kode promo di keranjang belanja sebelum checkout.
              </p>
            </div>
            {promoNotice && (
              <div className="text-xs font-medium text-orange-700 bg-orange-50 border border-orange-200 px-3.5 py-2 rounded-xl">
                {promoNotice}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {promos.map((promo) => (
              <div
                key={promo.id}
                className="p-6 rounded-2xl border border-neutral-200 bg-[#FAFAFA] flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-neutral-500 mb-2">
                    <span className="font-mono font-semibold text-orange-600">
                      Hemat {promo.discountPercent}%
                    </span>
                    <span>Berlaku s/d {promo.validUntil}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-neutral-950">
                    {promo.title}
                  </h3>
                  <p className="text-sm text-neutral-600 mt-1.5 leading-relaxed">
                    {promo.description}
                  </p>
                  {promo.minOrder > 0 && (
                    <p className="text-xs text-neutral-500 mt-2 font-mono tabular-nums">
                      Min. transaksi {formatRupiah(promo.minOrder)}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-neutral-200">
                  <div className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-neutral-950">
                    <Tag className="w-4 h-4 text-orange-500" />
                    <span>{promo.code}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUsePromo(promo.code)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-950 hover:bg-orange-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedCode === promo.code ? 'Tersalin' : 'Pakai Kode'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Lokasi, Jam Operasional & Footer */}
      <footer className="bg-[#0A0A0A] text-neutral-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-neutral-800">
            <div className="md:col-span-5 space-y-4">
              <div className="font-display text-2xl font-extrabold text-white flex items-center gap-2.5">
                <span className="inline-flex w-8 h-8 rounded-lg bg-orange-500 text-white items-center justify-center text-base">
                  R
                </span>
                <span>RestoKu</span>
              </div>
              <p className="text-sm text-neutral-400 leading-relaxed max-w-md">
                Restoran modern dengan kurasi bahan lokal terbaik, teknik panggang arang autentik, serta sistem pemesanan cepat untuk kenyamanan bersantap Anda.
              </p>
            </div>

            <div className="md:col-span-4 space-y-3">
              <h3 className="font-display text-sm font-bold text-white">
                Alamat & Jam Operasional
              </h3>
              <div className="space-y-2.5 text-sm text-neutral-400">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                  <span>Jl. Senopati No. 88, Kebayoran Baru, Jakarta Selatan 12190</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                  <span>Senin – Minggu · 10:00 – 22:00 WIB</span>
                </div>
              </div>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="font-display text-sm font-bold text-white">
                Kontak & Media Sosial
              </h3>
              <div className="space-y-2.5 text-sm text-neutral-400">
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-orange-500 shrink-0" />
                  <span className="font-mono">+62 21 5550 8899</span>
                </div>
                <div className="flex items-center gap-4 pt-1">
                  <a
                    href="#promo-section"
                    aria-label="Instagram RestoKu"
                    className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-orange-400 transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                    <span>@restoku.id</span>
                  </a>
                  <a
                    href="#promo-section"
                    aria-label="WhatsApp RestoKu"
                    className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-orange-400 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
            <span>© {new Date().getFullYear()} RestoKu Culinary Group. Seluruh hak cipta dilindungi.</span>
            <span>Pemesanan Online & Reservasi Meja</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
