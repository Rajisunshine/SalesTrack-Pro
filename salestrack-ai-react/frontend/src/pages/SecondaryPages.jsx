import React from 'react';

export function NotificationsPage({ t, notifFilter, onFilterChange, filteredNotifs, onMarkAllRead, onClearAll, onMarkRead }) {
  return (
    <section className="space-y-4">
      <div className="p-4 rounded-2xl grad-wine-rose flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div><h3 className="text-sm font-extrabold">{t.notifications.title}</h3></div>
        <div className="flex gap-2">
          <button type="button" onClick={onMarkAllRead} className="px-3 py-1.5 rounded-lg btn-coral text-xs font-bold">{t.notifications.markAllRead}</button>
          <button type="button" onClick={onClearAll} className="px-3 py-1.5 rounded-lg badge-peach text-xs font-bold">{t.notifications.clearAll}</button>
        </div>
      </div>
      <select value={notifFilter} onChange={(e) => onFilterChange(e.target.value)} className="px-3 py-1.5 rounded-lg bg-white border border-[#F2A36F]/50 text-xs font-semibold">
        <option value="all">{t.notifications.all}</option>
        <option value="order">{t.notifications.orders}</option>
        <option value="inventory">{t.notifications.inventory}</option>
        <option value="whatsapp">{t.notifications.whatsapp}</option>
      </select>
      <div className="space-y-2.5">
        {filteredNotifs.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white border border-[#F2A36F]/40 text-xs text-[#6B535D] text-center">{t.common.noNotifications}</div>
        ) : (
          filteredNotifs.map((n) => (
            <div key={n.id} className={`p-3.5 rounded-2xl bg-white border-l-4 border-l-[#E66B72] border border-[#F2A36F]/40 flex justify-between gap-2 text-xs shadow-sm ${n.read ? 'opacity-65' : ''}`}>
              <div><div className="font-extrabold text-[#54243F]">{n.title}</div><div className="text-[#6B535D] mt-0.5">{n.message}</div></div>
              {!n.read && (
                <button type="button" onClick={() => onMarkRead(n.id)} className="px-2.5 py-1 rounded-lg btn-coral font-bold self-start shrink-0">
                  {t.notifications.markRead}
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export function CouponsPage({ t, coupons, onOpenCreate, onToggleActive, onDelete }) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-[#54243F]">{t.coupons.title}</h3>
        <button type="button" onClick={onOpenCreate} className="px-3.5 py-1.5 rounded-lg btn-coral text-xs font-bold">{t.coupons.createCoupon}</button>
      </div>
      <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 overflow-x-auto">
        {coupons.length === 0 ? (
          <p className="text-xs text-[#6B535D] text-center py-6">{t.common.noCoupons}</p>
        ) : (
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead><tr className="border-b border-[#F2A36F]/30 text-[#54243F]"><th className="py-2 pr-3">{t.coupons.code}</th><th className="py-2 pr-3">{t.coupons.discount}</th><th className="py-2 pr-3">{t.coupons.status}</th><th className="py-2 pr-3">{t.coupons.uses}</th><th className="py-2">{t.coupons.actions}</th></tr></thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.code} className="border-b border-[#FFF0E6]">
                  <td className="py-2.5 pr-3 font-extrabold text-[#873B5D]">{c.code}</td>
                  <td className="py-2.5 pr-3 font-bold">{c.pct}% {t.coupons.off}</td>
                  <td className="py-2.5 pr-3">{c.active ? t.coupons.active : t.coupons.paused}</td>
                  <td className="py-2.5 pr-3">{c.uses}</td>
                  <td className="py-2.5 space-x-1 whitespace-nowrap">
                    <button type="button" onClick={() => onToggleActive(c.code)} className="px-2.5 py-1 rounded-lg btn-coral font-bold">{c.active ? t.coupons.pause : t.coupons.activate}</button>
                    <button type="button" onClick={() => onDelete(c)} className="px-2.5 py-1 rounded-lg bg-[#54243F] text-white font-bold">{t.coupons.delete}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}

export function ExpansionPage({ t, activeShop, suppliers }) {
  return (
    <section className="space-y-4">
      <div className="p-4 rounded-2xl grad-wine-rose flex items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold">{t.expansion.title}</h3>
        <span className="px-2.5 py-0.5 rounded-full badge-peach text-xs font-bold">{t.expansion.comingSoon}</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 space-y-2 opacity-80">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-[#54243F]">{t.expansion.multiShop}</div>
            <span className="px-2 py-0.5 rounded-full badge-peach text-[11px] font-bold">{t.expansion.comingSoon}</span>
          </div>
          <select disabled value={activeShop} className="w-full px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 opacity-60 cursor-not-allowed">
            <option value="Main Flagship">Main Flagship</option>
            <option value="Downtown Hub">Downtown Hub</option>
            <option value="Airport Kiosk">Airport Kiosk</option>
          </select>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 space-y-2 opacity-80">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-[#54243F]">{t.expansion.paymentGateway}</div>
            <span className="px-2 py-0.5 rounded-full badge-peach text-[11px] font-bold">{t.expansion.comingSoon}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {['Stripe', 'Razorpay', 'PayPal'].map((gw) => (
              <button key={gw} type="button" disabled className="px-3 py-1.5 rounded-lg bg-[#FFF7F2] text-[#54243F] border border-[#F2A36F]/40 opacity-50 cursor-not-allowed">
                {gw}
              </button>
            ))}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 space-y-2 opacity-80">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-[#54243F]">{t.expansion.whatsappNotifs}</div>
            <span className="px-2 py-0.5 rounded-full badge-peach text-[11px] font-bold">{t.expansion.comingSoon}</span>
          </div>
          <button type="button" disabled className="px-3.5 py-1.5 rounded-lg btn-coral font-bold opacity-50 cursor-not-allowed">
            {t.expansion.sendTestWhatsapp}
          </button>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 space-y-2 opacity-80">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-[#54243F]">{t.expansion.supplierMgmt}</div>
            <span className="px-2 py-0.5 rounded-full badge-peach text-[11px] font-bold">{t.expansion.comingSoon}</span>
          </div>
          <div className="space-y-1.5">
            {suppliers.map((s) => (
              <div key={s.id} className="p-2.5 rounded-xl bg-[#FFF7F2] border border-[#F2A36F]/40 flex justify-between items-center">
                <span><strong>{s.name}</strong> ({s.category})</span>
                <button type="button" disabled className="px-2.5 py-1 rounded-lg btn-coral font-bold opacity-50 cursor-not-allowed">
                  {t.expansion.sendPo}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
