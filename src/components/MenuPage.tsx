import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search, UtensilsCrossed } from 'lucide-react';
import { MENU_CATEGORIES, type MenuItem } from '../types/restoku';
import { MenuCard } from './MenuCard';

interface MenuPageProps {
  initialCategory?: string;
  initialSearch?: string;
}

export function MenuPage({ initialCategory = 'Semua', initialSearch = '' }: MenuPageProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    setSearchQuery(initialSearch);
  }, [initialSearch]);

  const fetchMenu = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== 'Semua') params.set('category', selectedCategory);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (availableOnly) params.set('availableOnly', 'true');

      const res = await fetch(`/api/menu?${params.toString()}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Gagal memuat daftar menu.');
      }
      const data = await res.json();
      setItems(data.items || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat menu.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchQuery, availableOnly]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMenu();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchMenu]);

  const categories = ['Semua', ...MENU_CATEGORIES];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-neutral-950 tracking-tight">
            Daftar Menu RestoKu
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Jelajahi hidangan utama, camilan, minuman artisan, dessert, dan paket hemat.
          </p>
        </div>

        {/* Search + Availability Toggle */}
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative sm:w-72">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau deskripsi menu..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>
          <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-neutral-300 text-xs font-semibold text-neutral-800 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="accent-orange-500 w-4 h-4 rounded"
            />
            <span>Hanya Tersedia</span>
          </label>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-8">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === cat
                ? 'bg-neutral-950 text-white'
                : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="rounded-2xl border border-neutral-200 bg-white overflow-hidden animate-pulse"
            >
              <div className="aspect-[4/3] bg-neutral-200" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-24 bg-neutral-200 rounded" />
                <div className="h-5 w-2/3 bg-neutral-200 rounded" />
                <div className="h-4 w-full bg-neutral-100 rounded" />
                <div className="h-9 w-full bg-neutral-100 rounded-xl mt-2" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="p-10 rounded-2xl border border-red-200 bg-red-50 text-center space-y-3">
          <p className="text-sm font-semibold text-red-700">{error}</p>
          <button
            type="button"
            onClick={fetchMenu}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-950 text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="p-12 rounded-2xl border border-neutral-200 bg-white text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center mx-auto">
            <UtensilsCrossed className="w-6 h-6 text-neutral-400" />
          </div>
          <h3 className="font-display text-lg font-bold text-neutral-950">
            Menu tidak ditemukan
          </h3>
          <p className="text-sm text-neutral-500 max-w-md mx-auto">
            Tidak ada hidangan yang cocok dengan pencarian atau filter kategori yang dipilih.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('Semua');
              setSearchQuery('');
              setAvailableOnly(false);
            }}
            className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <MenuCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
