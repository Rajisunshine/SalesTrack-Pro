import React, { useEffect, useState } from 'react';
import { getTranslations } from '../data/translations';
import { formatINR } from '../utils/currency';
import { parseNumericInput, roundNumeric } from '../utils/numeric';

export function ProductModal({ open, product, onClose, onSave, lang }) {
  const [form, setForm] = useState({
    name: '',
    sku: '',
    category: '',
    icon: '📦',
    image: '',
    price: '',
    costPrice: '',
    stock: '',
  });
  const [formError, setFormError] = useState('');
  const t = getTranslations(lang);

  useEffect(() => {
    setFormError('');
    if (product) {
      setForm({
        name: product.name,
        sku: product.sku,
        category: product.category,
        icon: product.icon || '📦',
        image: product.image || '',
        price: product.price,
        costPrice: product.costPrice ?? '',
        stock: product.stock,
      });
    } else {
      setForm({ name: '', sku: '', category: '', icon: '📦', image: '', price: '', costPrice: '', stock: '' });
    }
  }, [product, open]);

  if (!open) return null;

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFormError('Image size must be under 2 MB.');
      return;
    }
    try {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setForm((prev) => ({ ...prev, image: reader.result }));
          setFormError('');
        }
      };
      reader.onerror = () => setFormError('Failed to read image file.');
      reader.readAsDataURL(file);
    } catch {
      setFormError('Failed to upload image.');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    const parsedPrice = parseNumericInput(form.price);
    const parsedCost = form.costPrice === '' ? { valid: true, value: Math.round(parsedPrice.value * 0.65) } : parseNumericInput(form.costPrice);
    const parsedStock = parseNumericInput(form.stock);
    if (!form.name.trim() || !form.sku.trim() || !form.category.trim()) {
      setFormError('Name, SKU, and Category are required.');
      return;
    }
    if (!parsedPrice.valid) {
      setFormError('Please enter a valid price.');
      return;
    }
    if (!parsedCost.valid) {
      setFormError('Please enter a valid cost price.');
      return;
    }
    if (!parsedStock.valid) {
      setFormError('Please enter a valid stock quantity.');
      return;
    }
    onSave({
      ...(product || {}),
      name: form.name.trim(),
      sku: form.sku.trim(),
      category: form.category.trim(),
      icon: form.icon || '📦',
      image: form.image.trim(),
      price: roundNumeric(parsedPrice.value),
      costPrice: roundNumeric(parsedCost.value),
      stock: roundNumeric(parsedStock.value),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#54243F]/40 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white border border-[#F2A36F]/40 rounded-2xl p-5 space-y-3 text-xs shadow-2xl text-[#2B1F24]">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#54243F]">{product ? t.modals.editProduct : t.modals.addProduct}</h3>
          <button type="button" onClick={onClose} className="text-lg">&times;</button>
        </div>
        <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input required placeholder={t.modals.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-2.5 py-1.5 rounded bg-[#FFF7F2] border border-[#F2A36F]/40" />
            <input required placeholder={t.modals.sku} value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="px-2.5 py-1.5 rounded bg-[#FFF7F2] border border-[#F2A36F]/40" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input required placeholder={t.modals.category} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-2.5 py-1.5 rounded bg-[#FFF7F2] border border-[#F2A36F]/40" />
            <input required type="number" step="any" placeholder={t.modals.stock} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="px-2.5 py-1.5 rounded bg-[#FFF7F2] border border-[#F2A36F]/40" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input required type="number" step="any" placeholder={t.modals.price} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="px-2.5 py-1.5 rounded bg-[#FFF7F2] border border-[#F2A36F]/40" />
            <input type="number" step="any" placeholder="Cost Price (₹)" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} className="px-2.5 py-1.5 rounded bg-[#FFF7F2] border border-[#F2A36F]/40" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <label className="px-3 py-1.5 rounded-lg badge-peach font-bold cursor-pointer inline-block">
                Upload Image
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
              <input placeholder="Or paste Image URL" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="flex-1 px-2.5 py-1.5 rounded bg-[#FFF7F2] border border-[#F2A36F]/40" />
            </div>
            {form.image && (
              <div className="flex items-center gap-2 p-2 rounded-xl bg-[#FFF7F2] border border-[#F2A36F]/30">
                <img src={form.image} alt="Preview" className="w-12 h-12 rounded-lg object-cover border border-[#F2A36F]/40" />
                <span className="text-[11px] text-[#6B535D] flex-1 truncate">Image preview ready</span>
                <button type="button" onClick={() => setForm((prev) => ({ ...prev, image: '' }))} className="text-[11px] font-bold text-[#873B5D]">Remove</button>
              </div>
            )}
          </div>
          {formError && <p className="text-xs text-rose-600 font-semibold">{formError}</p>}
          <button type="submit" className="w-full py-2 rounded-lg btn-coral font-bold">{t.modals.saveProduct}</button>
        </form>
      </div>
    </div>
  );
}

export function CouponModal({ open, onClose, onSave, lang }) {
  const [code, setCode] = useState('');
  const [pct, setPct] = useState('');
  const [formError, setFormError] = useState('');
  const t = getTranslations(lang);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    const pctNum = Number(pct);
    if (!code.trim()) {
      setFormError('Coupon code is required.');
      return;
    }
    if (!Number.isFinite(pctNum) || pctNum < 1 || pctNum > 90) {
      setFormError('Discount must be between 1% and 90%.');
      return;
    }
    onSave({ code: code.trim().toUpperCase(), pct: pctNum, active: true, uses: 0 });
    setCode('');
    setPct('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#54243F]/40 backdrop-blur-sm">
      <div className="w-full max-w-sm bg-white border border-[#F2A36F]/40 rounded-2xl p-5 space-y-3 text-xs shadow-2xl text-[#2B1F24]">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#54243F]">{t.modals.createCoupon}</h3>
          <button type="button" onClick={onClose} className="text-lg">&times;</button>
        </div>
        <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
          <input required placeholder="SAVE15" value={code} onChange={(e) => setCode(e.target.value)} className="w-full px-2.5 py-1.5 rounded bg-[#FFF7F2] border border-[#F2A36F]/40 uppercase" />
          <input required type="number" min="1" max="90" placeholder={t.modals.discountPct} value={pct} onChange={(e) => setPct(e.target.value)} className="w-full px-2.5 py-1.5 rounded bg-[#FFF7F2] border border-[#F2A36F]/40" />
          {formError && <p className="text-xs text-rose-600 font-semibold">{formError}</p>}
          <button type="submit" className="w-full py-2 rounded-lg btn-coral font-bold">{t.modals.saveCoupon}</button>
        </form>
      </div>
    </div>
  );
}

export function ConfirmModal({ open, title, message, cancelLabel, confirmLabel, onCancel, onConfirm }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#54243F]/40 backdrop-blur-sm">
      <div className="w-full max-w-sm bg-white border border-[#F2A36F]/40 rounded-2xl p-5 space-y-3 text-xs shadow-2xl text-[#2B1F24]">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#54243F]">{title}</h3>
          <button type="button" onClick={onCancel} className="text-lg">&times;</button>
        </div>
        <p className="text-xs text-[#6B535D]">{message}</p>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 font-semibold text-[#54243F]">
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} className="px-3 py-1.5 rounded-lg bg-[#54243F] text-white font-bold">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function OrderTrackModal({ order, onClose, onDownloadInvoice, lang }) {
  if (!order) return null;
  const t = getTranslations(lang);
  const statusMap = { Pending: 0, Processing: 1, Shipped: 2, Delivered: 3 };
  const timelineSteps = ['Placed', 'Packed', 'Shipped', 'Delivered'];
  const idx = statusMap[order.status] ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#54243F]/40 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white border border-[#F2A36F]/40 rounded-2xl p-5 space-y-3 shadow-2xl text-[#2B1F24]">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#54243F]">{t.modals.trackOrder} {order.id}</h3>
          <button type="button" onClick={onClose} className="text-lg">&times;</button>
        </div>
        <div className="text-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong>{t.modals.customer}:</strong> {order.customerName} &bull; <strong>{t.modals.total}:</strong> {formatINR(order.total)}
            </div>
            {onDownloadInvoice && (
              <button type="button" onClick={() => onDownloadInvoice(order)} className="px-2.5 py-1 rounded-lg badge-peach font-bold">
                Download Invoice
              </button>
            )}
          </div>
          {order.status === 'Cancelled' ? (
            <div className="p-2 rounded-xl bg-rose-100 text-rose-700 font-bold text-center">{t.modals.orderCancelled}</div>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {timelineSteps.map((label, i) => (
                <div
                  key={label}
                  className={`p-2 rounded-xl text-center border ${
                    i <= idx ? 'btn-coral font-bold border-transparent' : 'bg-[#FFF7F2] border-[#F2A36F]/40 text-[#6B535D]'
                  }`}
                >
                  {label}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProductDetailModal({ product, onClose, onAddToCart }) {
  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#54243F]/40 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white border border-[#F2A36F]/40 rounded-2xl p-5 space-y-3 shadow-2xl text-[#2B1F24]">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#54243F]">Product Details</h3>
          <button type="button" onClick={onClose} className="text-lg">&times;</button>
        </div>
        {product.image ? (
          <img src={product.image} alt={product.name} className="w-full h-44 rounded-xl object-cover border border-[#F2A36F]/40" />
        ) : (
          <div className="w-full h-44 rounded-xl grad-wine-rose flex items-center justify-center text-5xl">{product.icon || '📦'}</div>
        )}
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-base font-extrabold text-[#54243F]">{product.name}</h4>
            <span className={`px-2 py-0.5 rounded-full font-bold ${product.stock <= 0 ? 'bg-rose-100 text-rose-800' : product.stock <= 5 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
              {product.stock <= 0 ? 'Out of Stock' : product.stock <= 5 ? `Low Stock (${product.stock})` : `In Stock (${product.stock})`}
            </span>
          </div>
          <div className="text-[#6B535D]">SKU: <strong>{product.sku}</strong> &bull; Category: <strong>{product.category}</strong></div>
          <div className="text-lg font-extrabold text-[#873B5D] pt-1">{formatINR(product.price)}</div>
          {typeof product.similarityScore === 'number' && (
            <div className="p-2.5 rounded-xl bg-[#FFF7F2] border border-[#F2A36F]/40 flex justify-between items-center">
              <span className="font-semibold text-[#54243F]">Visual Similarity</span>
              <span className="font-extrabold text-[#E66B72]">{product.similarityScore}% (Hash {product.hashScore}% &bull; Colour {product.colorScore}%)</span>
            </div>
          )}
        </div>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose} className="flex-1 py-2 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 text-xs font-bold text-[#54243F]">Close</button>
          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => { onAddToCart(product.id); onClose(); }}
            className="flex-1 py-2 rounded-lg btn-coral text-xs font-bold disabled:opacity-40"
          >
            {product.stock <= 0 ? 'Sold Out' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function RazorpayModal({ session, onClose, onComplete }) {
  if (!session) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#54243F]/50 backdrop-blur-sm">
      <div className="w-full max-w-sm bg-white border border-[#F2A36F]/40 rounded-2xl p-5 space-y-4 shadow-2xl text-[#2B1F24] text-xs">
        <div className="flex items-center justify-between border-b border-[#F2A36F]/30 pb-2.5">
          <div>
            <h3 className="text-sm font-extrabold text-[#54243F]">Razorpay Secure Checkout</h3>
            <div className="text-[11px] text-[#6B535D]">Key: {session.keyId}</div>
          </div>
          <button type="button" onClick={onClose} className="text-lg">&times;</button>
        </div>
        <div className="p-3 rounded-xl bg-[#FFF7F2] border border-[#F2A36F]/40 space-y-1">
          <div className="flex justify-between">
            <span>Razorpay Order ID</span>
            <strong className="font-mono text-[11px]">{session.razorpayOrderId}</strong>
          </div>
          <div className="flex justify-between text-sm font-extrabold text-[#54243F] pt-1">
            <span>Payable Amount</span>
            <span>{formatINR(session.amount)}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onComplete('failed')}
            className="py-2 rounded-lg bg-[#54243F] text-white font-bold"
          >
            Simulate Failure
          </button>
          <button
            type="button"
            onClick={() => onComplete('paid')}
            className="py-2 rounded-lg btn-coral font-bold"
          >
            Pay {formatINR(session.amount)}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CustomerDetailModal({ customer, orders, onClose }) {
  if (!customer) return null;
  const isVip = customer.spent > 10000;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#54243F]/40 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white border border-[#F2A36F]/40 rounded-2xl p-5 space-y-3 shadow-2xl text-[#2B1F24]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[#54243F]">{customer.name}</h3>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${isVip ? 'badge-peach' : 'bg-[#FFF7F2] text-[#6B535D]'}`}>
              {isVip ? 'VIP' : 'Regular'}
            </span>
          </div>
          <button type="button" onClick={onClose} className="text-lg">&times;</button>
        </div>
        <div className="text-xs text-[#6B535D]">
          Orders: <strong className="text-[#54243F]">{customer.orders}</strong> &bull; Total Spent: <strong className="text-[#54243F]">{formatINR(customer.spent)}</strong>
        </div>
        <div className="max-h-60 overflow-y-auto space-y-2 text-xs">
          {orders.length === 0 ? (
            <p className="text-center text-[#6B535D] py-4">No orders found.</p>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="p-2.5 rounded-xl bg-[#FFF7F2] border border-[#F2A36F]/40 flex justify-between items-center">
                <div>
                  <div className="font-bold text-[#54243F]">{o.id}</div>
                  <div className="text-[11px] text-[#6B535D]">{new Date(o.createdAt).toLocaleDateString('en-IN')} &bull; {o.status}</div>
                </div>
                <strong className="text-[#873B5D]">{formatINR(o.total)}</strong>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
