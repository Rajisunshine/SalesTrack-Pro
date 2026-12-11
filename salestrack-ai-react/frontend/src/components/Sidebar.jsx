import React from 'react';
import { getTranslations } from '../data/translations';

const OWNER_NAV_ITEMS = [
  'dashboard',
  'products',
  'customers',
  'orders',
  'inventory',
  'reports',
  'shop',
  'visualSearch',
  'coupons',
  'expansion',
];

const MANAGER_NAV_ITEMS = [
  'dashboard',
  'products',
  'customers',
  'orders',
  'inventory',
  'reports',
  'shop',
  'visualSearch',
];

const CASHIER_NAV_ITEMS = ['shop', 'visualSearch', 'orders', 'notifications'];

export default function Sidebar({
  activeView,
  onSelectView,
  activeShop,
  user,
  onLogout,
  pendingOrders,
  unreadNotifs,
  lang,
  mobileOpen = false,
  onCloseMobile,
}) {
  const t = getTranslations(lang);
  const labels = t.nav;
  const navItems =
    user?.role === 'cashier' || user?.role === 'customer'
      ? CASHIER_NAV_ITEMS
      : user?.role === 'manager'
      ? MANAGER_NAV_ITEMS
      : OWNER_NAV_ITEMS;

  const sidebarContent = (
    <aside className="vibrant-sidebar w-60 shrink-0 h-full flex flex-col p-4 justify-between shadow-xl">
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2.5 px-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl btn-coral flex items-center justify-center font-extrabold text-xs shadow-md">
              ST
            </div>
            <div>
              <div className="font-extrabold text-sm leading-tight">SalesTrack Pro</div>
              <div className="text-xs text-[#F2A36F] font-semibold">{activeShop}</div>
            </div>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="md:hidden text-white/90 hover:text-white text-lg leading-none px-1"
              aria-label="Close menu"
            >
              &times;
            </button>
          )}
        </div>

        <nav className="space-y-1 text-xs">
          {navItems.map((view) => (
            <button
              key={view}
              type="button"
              onClick={() => {
                onSelectView(view);
                if (onCloseMobile) onCloseMobile();
              }}
              className={`w-full text-left px-3 py-2 rounded-xl flex justify-between items-center transition ${
                activeView === view
                  ? 'nav-active'
                  : 'text-white/95 font-medium hover:bg-white/15'
              }`}
            >
              <span>{labels[view]}</span>
              {view === 'orders' && pendingOrders > 0 && (
                <span className="px-1.5 py-0.5 rounded-full badge-peach text-[11px] font-extrabold">
                  {pendingOrders}
                </span>
              )}
              {view === 'notifications' && unreadNotifs > 0 && (
                <span className="px-1.5 py-0.5 rounded-full badge-peach text-[11px] font-extrabold">
                  {unreadNotifs}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      <div className="pt-3 border-t border-white/20 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="font-semibold text-white/95 truncate">{user?.name}</span>
          <span className="px-2 py-0.5 rounded-full badge-peach text-[10px] font-extrabold uppercase shrink-0">
            {user?.role || 'owner'}
          </span>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold"
        >
          {t.signOut}
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden md:flex shrink-0">{sidebarContent}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden bg-[#54243F]/50 backdrop-blur-sm">
          {sidebarContent}
          <div className="flex-1" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
}
