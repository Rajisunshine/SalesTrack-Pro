import React from 'react';
import { formatINR } from '../utils/currency';

export default function ProductsPage({
  t,
  userRole,
  pagedProducts,
  filteredCount,
  categories,
  prodSearch,
  prodCat,
  safeProdPage,
  prodTotalPages,
  itemsPerPage,
  onSearchChange,
  onCatChange,
  onPageChange,
  onAdd,
  onEdit,
  onDelete,
}) {
  const canEdit = userRole === 'admin' || userRole === 'owner' || userRole === 'manager';
  const canDelete = userRole === 'admin' || userRole === 'owner';

  return (
    <section className="space-y-4">
      <div className="p-4 rounded-2xl grad-wine-rose flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div><h3 className="text-sm font-extrabold">{t.products.title}</h3></div>
        {canEdit && (
          <button type="button" onClick={onAdd} className="px-3.5 py-1.5 rounded-lg btn-coral text-xs font-bold">{t.products.addProduct}</button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <input type="search" placeholder={t.products.searchPlaceholder} value={prodSearch} onChange={(e) => onSearchChange(e.target.value)} className="px-3 py-1.5 rounded-lg bg-white border border-[#F2A36F]/50 text-xs w-48" />
        <select value={prodCat} onChange={(e) => onCatChange(e.target.value)} className="px-3 py-1.5 rounded-lg bg-white border border-[#F2A36F]/50 text-xs">
          <option value="all">{t.products.allCategories}</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm overflow-x-auto">
        {pagedProducts.length === 0 ? (
          <p className="text-xs text-[#6B535D] text-center py-6">{t.common.noProducts}</p>
        ) : (
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#F2A36F]/30 text-[#54243F]">
                <th className="py-2 pr-3">{t.products.product}</th>
                <th className="py-2 pr-3">{t.products.sku}</th>
                <th className="py-2 pr-3">{t.products.category}</th>
                <th className="py-2 pr-3">{t.products.price}</th>
                <th className="py-2 pr-3">Cost</th>
                <th className="py-2 pr-3">{t.products.stock}</th>
                {(canEdit || canDelete) && <th className="py-2">{t.products.actions}</th>}
              </tr>
            </thead>
            <tbody>
              {pagedProducts.map((p) => (
                <tr key={p.id} className="border-b border-[#FFF0E6]">
                  <td className="py-2.5 pr-3 font-bold">
                    <div className="flex items-center gap-2.5">
                      {p.image ? (
                        <img src={p.image} alt={p.name} className="w-9 h-9 rounded-lg object-cover border border-[#F2A36F]/40 shrink-0" />
                      ) : (
                        <span className="w-9 h-9 rounded-lg bg-[#FFF7F2] flex items-center justify-center text-base shrink-0">{p.icon}</span>
                      )}
                      <span>{p.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3">{p.sku}</td>
                  <td className="py-2.5 pr-3">{p.category}</td>
                  <td className="py-2.5 pr-3 font-semibold text-[#873B5D]">{formatINR(p.price)}</td>
                  <td className="py-2.5 pr-3 text-[#6B535D]">{formatINR(p.costPrice ?? Math.round(p.price * 0.65))}</td>
                  <td className="py-2.5 pr-3">
                    <span className={`px-2 py-0.5 rounded-full font-bold ${p.stock <= 5 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {p.stock}
                    </span>
                  </td>
                  {(canEdit || canDelete) && (
                    <td className="py-2.5 space-x-1 whitespace-nowrap">
                      {canEdit && <button type="button" onClick={() => onEdit(p)} className="px-2.5 py-1 rounded-lg btn-coral font-bold">{t.products.edit}</button>}
                      {canDelete && <button type="button" onClick={() => onDelete(p)} className="px-2.5 py-1 rounded-lg bg-[#54243F] text-white font-bold">{t.products.delete}</button>}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {filteredCount > itemsPerPage && (
          <div className="flex items-center justify-between pt-3 mt-2 border-t border-[#FFF0E6] text-xs">
            <button type="button" disabled={safeProdPage <= 1} onClick={() => onPageChange(Math.max(1, safeProdPage - 1))} className="px-2.5 py-1 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 font-semibold disabled:opacity-40">{t.common.prev}</button>
            <span className="text-[#6B535D] font-semibold">{t.common.page} {safeProdPage} {t.common.of} {prodTotalPages}</span>
            <button type="button" disabled={safeProdPage >= prodTotalPages} onClick={() => onPageChange(Math.min(prodTotalPages, safeProdPage + 1))} className="px-2.5 py-1 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 font-semibold disabled:opacity-40">{t.common.next}</button>
          </div>
        )}
      </div>
    </section>
  );
}
