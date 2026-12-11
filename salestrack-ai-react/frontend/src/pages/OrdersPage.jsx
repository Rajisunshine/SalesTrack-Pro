import React from 'react';
import { formatINR } from '../utils/currency';

const ORDER_STATUS_BADGE = {
  Delivered: 'bg-emerald-100 text-emerald-800',
  Shipped: 'bg-sky-100 text-sky-800',
  Processing: 'bg-amber-100 text-amber-800',
  Pending: 'bg-orange-100 text-orange-800',
  Cancelled: 'bg-rose-100 text-rose-800',
};

export default function OrdersPage({
  t,
  pagedOrders,
  filteredCount,
  orderSearch,
  orderStatusFilter,
  safeOrderPage,
  orderTotalPages,
  itemsPerPage,
  onSearchChange,
  onStatusFilterChange,
  onStatusChange,
  onTrack,
  onDownloadInvoice,
  onPageChange,
}) {
  return (
    <section className="space-y-4">
      <div className="p-4 rounded-2xl grad-wine-rose flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div><h3 className="text-sm font-extrabold">{t.orders.title}</h3></div>
        <div className="flex flex-wrap gap-2">
          <input type="search" placeholder={t.orders.searchPlaceholder} value={orderSearch} onChange={(e) => onSearchChange(e.target.value)} className="px-3 py-1.5 rounded-lg bg-white text-[#2B1F24] text-xs w-44" />
          <select value={orderStatusFilter} onChange={(e) => onStatusFilterChange(e.target.value)} className="px-3 py-1.5 rounded-lg bg-white text-[#2B1F24] text-xs">
            <option value="all">{t.orders.allStatuses}</option>
            {['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((s) => <option key={s} value={s}>{t.orders.statuses[s] || s}</option>)}
          </select>
        </div>
      </div>
      <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm overflow-x-auto">
        {pagedOrders.length === 0 ? (
          <p className="text-xs text-[#6B535D] text-center py-6">{t.common.noOrders}</p>
        ) : (
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#F2A36F]/30 text-[#54243F]">
                <th className="py-2 pr-3">{t.orders.orderId}</th>
                <th className="py-2 pr-3">{t.orders.customer}</th>
                <th className="py-2 pr-3">{t.orders.total}</th>
                <th className="py-2 pr-3">{t.orders.status}</th>
                <th className="py-2">{t.orders.updateTrack}</th>
              </tr>
            </thead>
            <tbody>
              {pagedOrders.map((o) => (
                <tr key={o.id} className="border-b border-[#FFF0E6]">
                  <td className="py-2.5 pr-3 font-bold">{o.id}</td>
                  <td className="py-2.5 pr-3">{o.customerName}</td>
                  <td className="py-2.5 pr-3 font-semibold text-[#873B5D]">{formatINR(o.total)}</td>
                  <td className="py-2.5 pr-3">
                    <span className={`px-2 py-0.5 rounded-full font-bold ${ORDER_STATUS_BADGE[o.status] || 'bg-amber-100 text-amber-800'}`}>
                      {t.orders.statuses[o.status] || o.status}
                    </span>
                  </td>
                  <td className="py-2.5 flex gap-1.5 whitespace-nowrap">
                    <select
                      value={o.status}
                      onChange={(e) => onStatusChange(o.id, e.target.value)}
                      className="px-2 py-1 rounded bg-[#FFF7F2] border border-[#F2A36F]/50"
                    >
                      {['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((s) => <option key={s} value={s}>{t.orders.statuses[s] || s}</option>)}
                    </select>
                    <button type="button" onClick={() => onTrack(o)} className="px-2.5 py-1 rounded-lg btn-coral font-bold">{t.orders.track}</button>
                    <button type="button" onClick={() => onDownloadInvoice(o)} className="px-2.5 py-1 rounded-lg badge-peach font-bold">Download Invoice</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {filteredCount > itemsPerPage && (
          <div className="flex items-center justify-between pt-3 mt-2 border-t border-[#FFF0E6] text-xs">
            <button type="button" disabled={safeOrderPage <= 1} onClick={() => onPageChange(Math.max(1, safeOrderPage - 1))} className="px-2.5 py-1 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 font-semibold disabled:opacity-40">{t.common.prev}</button>
            <span className="text-[#6B535D] font-semibold">{t.common.page} {safeOrderPage} {t.common.of} {orderTotalPages}</span>
            <button type="button" disabled={safeOrderPage >= orderTotalPages} onClick={() => onPageChange(Math.min(orderTotalPages, safeOrderPage + 1))} className="px-2.5 py-1 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 font-semibold disabled:opacity-40">{t.common.next}</button>
          </div>
        )}
      </div>
    </section>
  );
}
