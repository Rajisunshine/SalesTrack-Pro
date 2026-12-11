import React, { useEffect, useRef, useState } from 'react';
import { formatINR } from '../utils/currency';

export default function GlobalSearchModal({ open, onClose, products, orders, customers, onNavigate }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matchedProducts = products
    .filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
    .slice(0, 4);
  const matchedOrders = orders
    .filter((o) => !q || o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q))
    .slice(0, 4);
  const matchedCustomers = customers
    .filter((c) => !q || c.name.toLowerCase().includes(q))
    .slice(0, 4);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 p-4 bg-[#54243F]/50 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg bg-white border border-[#F2A36F]/40 rounded-2xl p-4 shadow-2xl space-y-3 text-xs text-[#2B1F24]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-[#F2A36F]/30 pb-2.5">
          <span className="text-sm">🔍</span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, orders, or customers..."
            className="flex-1 bg-transparent outline-none text-sm"
          />
          <button type="button" onClick={onClose} className="px-2 py-0.5 rounded bg-[#FFF7F2] border border-[#F2A36F]/40 text-[11px] font-semibold">ESC</button>
        </div>

        <div className="max-h-72 overflow-y-auto space-y-3">
          {matchedProducts.length > 0 && (
            <div>
              <div className="text-[11px] font-bold uppercase text-[#873B5D] mb-1">Products</div>
              <div className="space-y-1">
                {matchedProducts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => { onNavigate('products'); onClose(); }}
                    className="w-full text-left p-2 rounded-xl hover:bg-[#FFF7F2] flex justify-between items-center"
                  >
                    <span className="font-semibold">{p.name} <span className="text-[#6B535D]">({p.sku})</span></span>
                    <strong className="text-[#54243F]">{formatINR(p.price)}</strong>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedOrders.length > 0 && (
            <div>
              <div className="text-[11px] font-bold uppercase text-[#873B5D] mb-1">Orders</div>
              <div className="space-y-1">
                {matchedOrders.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => { onNavigate('orders'); onClose(); }}
                    className="w-full text-left p-2 rounded-xl hover:bg-[#FFF7F2] flex justify-between items-center"
                  >
                    <span className="font-semibold">{o.id} &bull; {o.customerName}</span>
                    <strong className="text-[#54243F]">{formatINR(o.total)}</strong>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedCustomers.length > 0 && (
            <div>
              <div className="text-[11px] font-bold uppercase text-[#873B5D] mb-1">Customers</div>
              <div className="space-y-1">
                {matchedCustomers.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => { onNavigate('customers'); onClose(); }}
                    className="w-full text-left p-2 rounded-xl hover:bg-[#FFF7F2] flex justify-between items-center"
                  >
                    <span className="font-semibold">{c.name}</span>
                    <strong className="text-[#54243F]">{formatINR(c.spent)}</strong>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedProducts.length === 0 && matchedOrders.length === 0 && matchedCustomers.length === 0 && (
            <p className="text-center text-[#6B535D] py-4">No matching results found.</p>
          )}
        </div>
      </div>
    </div>
  );
}
