import React, { useState } from 'react';
import { getTranslations } from '../data/translations';
import { formatINR } from '../utils/currency';

export default function CartDrawer({
  open,
  onClose,
  cart,
  products,
  appliedCoupon,
  onUpdateQty,
  onApplyCoupon,
  onCheckout,
  onCheckoutRazorpay,
  lang,
}) {
  const [couponInput, setCouponInput] = useState('');
  const t = getTranslations(lang);

  if (!open) return null;

  const subtotal = cart.reduce((sum, ci) => {
    const prod = products.find((p) => p.id === ci.productId);
    return sum + (prod ? prod.price * ci.qty : 0);
  }, 0);
  const discount = appliedCoupon ? subtotal * (appliedCoupon.pct / 100) : 0;
  const taxable = Math.max(0, subtotal - discount);
  const tax = Math.round(taxable * 0.18);
  const total = taxable + tax;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#54243F]/40 backdrop-blur-sm">
      <div className="w-full max-w-sm bg-white border-l border-[#F2A36F]/40 h-full flex flex-col shadow-2xl text-[#2B1F24]">
        <div className="p-4 border-b border-[#F2A36F]/30 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#54243F]">{t.cart.title}</h3>
          <button type="button" onClick={onClose} className="text-lg leading-none">
            &times;
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2 text-xs">
          {cart.length === 0 ? (
            <p className="text-[#6B535D] text-center mt-6">{t.cart.empty}</p>
          ) : (
            cart.map((ci) => {
              const p = products.find((x) => x.id === ci.productId);
              if (!p) return null;
              return (
                <div key={p.id} className="p-2.5 rounded-xl bg-[#FFF7F2] border border-[#F2A36F]/40 flex justify-between items-center gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {p.image ? (
                      <img src={p.image} alt={p.name} className="w-9 h-9 rounded-lg object-cover border border-[#F2A36F]/40 shrink-0" />
                    ) : (
                      <span className="w-9 h-9 rounded-lg bg-white flex items-center justify-center text-base shrink-0">{p.icon}</span>
                    )}
                    <div className="min-w-0">
                      <div className="font-bold truncate">{p.name}</div>
                      <div>{formatINR(p.price)} &times; {ci.qty}</div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(p.id, -1)}
                      className="w-6 h-6 rounded bg-[#F2A36F]/30 text-[#2B1F24] font-bold"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(p.id, 1)}
                      className="w-6 h-6 rounded btn-coral font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-4 border-t border-[#F2A36F]/30 space-y-2 text-xs bg-[#FFF7F2]">
          <div className="flex gap-1.5">
            <input
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder={t.cart.couponPlaceholder}
              className="flex-1 px-2.5 py-1.5 rounded bg-white border border-[#F2A36F]/50 uppercase"
            />
            <button
              type="button"
              onClick={() => onApplyCoupon(couponInput)}
              className="px-3 py-1.5 rounded btn-coral font-bold"
            >
              {t.cart.apply}
            </button>
          </div>
          <div className="flex justify-between">
            <span>{t.cart.subtotal}</span>
            <strong>{formatINR(subtotal)}</strong>
          </div>
          <div className="flex justify-between text-[#873B5D] font-semibold">
            <span>{t.cart.discount}{appliedCoupon ? ` (${appliedCoupon.code})` : ''}</span>
            <span>-{formatINR(discount)}</span>
          </div>
          <div className="flex justify-between text-[#6B535D]">
            <span>Tax (18% GST)</span>
            <span>{formatINR(tax)}</span>
          </div>
          <div className="flex justify-between text-sm font-extrabold pt-1 border-t border-[#F2A36F]/30">
            <span>{t.cart.total}</span>
            <span>{formatINR(total)}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => (onCheckoutRazorpay ? onCheckoutRazorpay() : onCheckout())}
              className="py-2 rounded-lg btn-coral font-bold"
            >
              Pay with Razorpay
            </button>
            <button
              type="button"
              onClick={onCheckout}
              className="py-2 rounded-lg badge-peach font-bold"
            >
              Cash / Offline
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
