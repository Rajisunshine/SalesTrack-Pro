import React, { useState } from 'react';
import { formatINR } from '../utils/currency';

export default function ShopPage({
  t,
  products,
  categories,
  shopSearch,
  shopCat,
  cartQty,
  onSearchChange,
  onCatChange,
  onOpenCart,
  onAddToCart,
}) {
  const [selectedProductId, setSelectedProductId] = useState(null);

  const visibleProducts = products.filter(
    (p) =>
      (!shopSearch || p.name.toLowerCase().includes(shopSearch.toLowerCase())) &&
      (shopCat === 'all' || p.category === shopCat)
  );

  const selectedProduct = products.find((p) => p.id === selectedProductId) || null;
  const similarProducts = selectedProduct
    ? products
        .filter((p) => {
          if (p.id === selectedProduct.id) return false;
          const sameCategory = p.category === selectedProduct.category;
          const minPrice = selectedProduct.price * 0.55;
          const maxPrice = selectedProduct.price * 1.6;
          const similarPrice = p.price >= minPrice && p.price <= maxPrice;
          return sameCategory || similarPrice;
        })
        .slice(0, 3)
    : [];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <input type="search" placeholder={t.shop.searchPlaceholder} value={shopSearch} onChange={(e) => onSearchChange(e.target.value)} className="px-3 py-1.5 rounded-lg bg-white border border-[#F2A36F]/50 text-xs w-48" />
          <select value={shopCat} onChange={(e) => onCatChange(e.target.value)} className="px-3 py-1.5 rounded-lg bg-white border border-[#F2A36F]/50 text-xs">
            <option value="all">{t.shop.allCategories}</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button type="button" onClick={onOpenCart} className="px-3.5 py-1.5 rounded-lg btn-coral text-xs font-bold">{t.shop.cart} ({cartQty})</button>
      </div>

      {visibleProducts.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white border border-[#F2A36F]/40 text-xs text-[#6B535D] text-center">{t.common.noProducts}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleProducts.map((p) => {
            const isSelected = selectedProduct?.id === p.id;
            return (
              <div
                key={p.id}
                onClick={() => setSelectedProductId(p.id)}
                className={`p-4 rounded-2xl bg-white border shadow-sm flex flex-col gap-2.5 cursor-pointer transition ${
                  isSelected ? 'border-[#E66B72] ring-2 ring-[#E66B72]/25' : 'border-[#F2A36F]/40 hover:border-[#E66B72]/60'
                }`}
              >
                {p.image ? (
                  <img src={p.image} alt={p.name} className="h-32 w-full rounded-xl object-cover border border-[#F2A36F]/30" />
                ) : (
                  <div className="h-32 rounded-xl grad-wine-rose flex items-center justify-center text-4xl">{p.icon}</div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-extrabold text-[#2B1F24] truncate">{p.name}</div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${p.stock <= 5 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
                    {p.stock <= 5 ? t.inventory.lowStock : t.inventory.healthy}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <strong className="text-base text-[#54243F]">{formatINR(p.price)}</strong>
                  <button
                    type="button"
                    disabled={p.stock <= 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddToCart(p.id);
                    }}
                    className="px-3 py-1.5 rounded-lg btn-coral text-xs font-bold disabled:opacity-40"
                  >
                    {p.stock <= 0 ? t.shop.soldOut : t.shop.addToCart}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedProduct && (
        <div className="p-4 rounded-2xl bg-white border border-[#E66B72]/40 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-[#54243F]">Similar Products to {selectedProduct.name}</h4>
            <button type="button" onClick={() => setSelectedProductId(null)} className="text-xs font-bold text-[#873B5D]">Close</button>
          </div>
          {similarProducts.length === 0 ? (
            <p className="text-xs text-[#6B535D]">No similar products found.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {similarProducts.map((sp) => (
                <div key={sp.id} onClick={() => setSelectedProductId(sp.id)} className="p-3 rounded-xl bg-[#FFF7F2] border border-[#F2A36F]/40 flex items-center gap-3 cursor-pointer hover:border-[#E66B72]">
                  {sp.image ? (
                    <img src={sp.image} alt={sp.name} className="w-12 h-12 rounded-lg object-cover border border-[#F2A36F]/40 shrink-0" />
                  ) : (
                    <span className="w-12 h-12 rounded-lg bg-white flex items-center justify-center text-xl shrink-0">{sp.icon}</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#2B1F24] truncate">{sp.name}</div>
                    <div className="text-xs font-extrabold text-[#873B5D]">{formatINR(sp.price)}</div>
                  </div>
                  <button
                    type="button"
                    disabled={sp.stock <= 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddToCart(sp.id);
                    }}
                    className="px-2.5 py-1 rounded-lg btn-coral text-[11px] font-bold shrink-0"
                  >
                    +
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
