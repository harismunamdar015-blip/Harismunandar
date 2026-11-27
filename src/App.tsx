/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { HomePage } from './components/HomePage';
import { MenuPage } from './components/MenuPage';
import { Navbar, type AppView } from './components/Navbar';
import { OrdersPage } from './components/OrdersPage';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import type { OrderRecord } from './types/restoku';

function RestoKuShell() {
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [menuCategory, setMenuCategory] = useState('Semua');
  const [menuSearch, setMenuSearch] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [latestOrder, setLatestOrder] = useState<OrderRecord | null>(null);

  const handleNavigate = (view: AppView, sectionId?: string) => {
    setCurrentView(view);
    if (sectionId) {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenMenu = (category = 'Semua', searchQuery = '') => {
    setMenuCategory(category);
    setMenuSearch(searchQuery);
    setCurrentView('menu');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-neutral-900">
      <Navbar
        currentView={currentView}
        onNavigate={handleNavigate}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="flex-1">
        {currentView === 'home' && <HomePage onOpenMenu={handleOpenMenu} />}
        {currentView === 'menu' && (
          <MenuPage initialCategory={menuCategory} initialSearch={menuSearch} />
        )}
        {currentView === 'orders' && (
          <OrdersPage
            onOpenAuth={() => setAuthModalOpen(true)}
            recentOrder={latestOrder}
          />
        )}
        {currentView === 'admin' && (
          <AdminDashboard
            onOpenAuth={() => setAuthModalOpen(true)}
            onBackToStore={() => handleNavigate('home')}
          />
        )}
      </main>

      <CartDrawer onProceedToCheckout={() => setCheckoutOpen(true)} />

      <CheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onOrderCreated={(order) => setLatestOrder(order)}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onGoToAdmin={() => handleNavigate('admin')}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <RestoKuShell />
      </CartProvider>
    </AuthProvider>
  );
}
