import { useState } from 'react';
import { Menu, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export type AppView = 'home' | 'menu' | 'orders' | 'admin';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onOpenAuth: () => void;
}

export function Navbar({ currentView, onNavigate, onOpenAuth }: NavbarProps) {
  const { dbUser } = useAuth();
  const { itemCount, setIsCartOpen } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ label: string; view: AppView; sectionId?: string }> = [
    { label: 'Beranda', view: 'home' },
    { label: 'Menu', view: 'menu' },
    { label: 'Promo', view: 'home', sectionId: 'promo-section' },
    { label: 'Pesanan', view: 'orders' },
  ];

  if (dbUser?.role === 'admin') {
    navItems.push({ label: 'Admin', view: 'admin' });
  }

  const handleNavClick = (view: AppView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="font-display text-xl font-extrabold tracking-tight text-neutral-950 whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-orange-500 rounded"
        >
          <span className="inline-flex w-7 h-7 rounded-lg bg-orange-500 text-white items-center justify-center text-sm font-bold">
            R
          </span>
          <span>RestoKu</span>
        </button>

        {/* Zone 2: 4–5 Clean Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600">
          {navItems.map((item) => {
            const isActive =
              currentView === item.view && !item.sectionId;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item.view, item.sectionId)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-neutral-950 border-orange-500 font-semibold'
                    : 'border-transparent hover:text-neutral-950 hover:border-neutral-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action Cluster */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label="Buka Keranjang Belanja"
            className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-900 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-orange-500" />
            <span className="hidden sm:inline">Keranjang</span>
            <span className="tabular-nums font-mono text-xs font-semibold px-1.5 py-0.5 rounded-md bg-neutral-950 text-white">
              {itemCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserIcon className="w-4 h-4" />
            <span className="max-w-[110px] truncate">
              {dbUser ? dbUser.name.split(' ')[0] : 'Masuk'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle Menu Navigasi"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-neutral-200 text-neutral-900 hover:bg-neutral-50 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-neutral-200 bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNavClick(item.view, item.sectionId)}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-neutral-800 hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
