import React, { useState } from 'react';
import { formatINR } from '../utils/currency';

export default function ExpansionPage({
  shops,
  activeShopId,
  onSelectShop,
  onCreateShop,
  onUpdateShop,
  onDeleteShop,
  products,
  orders,
  gatewayConfig,
  transactions,
  onSaveGatewayConfig,
  onRefreshTransactions,
  whatsappConfig,
  whatsappLogs,
  onSaveWhatsappConfig,
  onSendWhatsapp,
  suppliers,
  purchaseOrders,
  onCreateSupplier,
  onUpdateSupplier,
  onDeleteSupplier,
  onCreatePO,
  onPayPO,
  onReceivePO,
}) {
  const [activeTab, setActiveTab] = useState('shops');

  // Shop form
  const [editingShop, setEditingShop] = useState(null);
  const [shopForm, setShopForm] = useState({ name: '', location: '', manager: '', phone: '' });

  // Razorpay config form
  const [rzpForm, setRzpForm] = useState({
    keyId: gatewayConfig?.keyId || 'rzp_test_salestrack',
    keySecret: '',
    mode: gatewayConfig?.mode || 'test',
  });

  // WhatsApp config & test form
  const [waForm, setWaForm] = useState({
    phoneNumberId: whatsappConfig?.phoneNumberId || '',
    accessToken: '',
    businessPhone: whatsappConfig?.businessPhone || '+91 98765 00000',
    defaultRecipient: whatsappConfig?.defaultRecipient || '+91 98765 43210',
    enabled: whatsappConfig?.enabled ?? true,
  });
  const [waTestMsg, setWaTestMsg] = useState('Order confirmation & low-stock alert from SalesTrack Pro.');
  const [waRecipient, setWaRecipient] = useState('');

  // Supplier form
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [supForm, setSupForm] = useState({
    name: '',
    category: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
  });

  // Purchase order form
  const [poForm, setPoForm] = useState({
    supplierId: suppliers[0]?.id || '',
    productId: products[0]?.id || '',
    qty: 10,
    unitCost: products[0]?.costPrice || 1000,
    paidAmount: 0,
  });

  const handleShopSubmit = async (e) => {
    e.preventDefault();
    if (editingShop) {
      await onUpdateShop(editingShop.id, shopForm);
      setEditingShop(null);
    } else {
      await onCreateShop(shopForm);
    }
    setShopForm({ name: '', location: '', manager: '', phone: '' });
  };

  const handleSupplierSubmit = async (e) => {
    e.preventDefault();
    if (editingSupplier) {
      await onUpdateSupplier(editingSupplier.id, supForm);
      setEditingSupplier(null);
    } else {
      await onCreateSupplier(supForm);
    }
    setSupForm({ name: '', category: '', contactPerson: '', phone: '', email: '', address: '' });
  };

  const handlePoSubmit = async (e) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === poForm.productId);
    await onCreatePO({
      supplierId: poForm.supplierId || suppliers[0]?.id,
      shopId: activeShopId,
      productId: poForm.productId,
      productName: prod?.name || 'Custom Stock Item',
      qty: Number(poForm.qty),
      unitCost: Number(poForm.unitCost),
      paidAmount: Number(poForm.paidAmount || 0),
    });
  };

  return (
    <section className="space-y-4">
      <div className="p-4 rounded-2xl grad-wine-rose flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div>
          <h3 className="text-sm font-extrabold">Phase C – Expansion Hub</h3>
          <p className="text-xs text-rose-100">Multi-Shop, Razorpay Payments, WhatsApp Cloud API &amp; Supplier POs</p>
        </div>
        <span className="px-2.5 py-0.5 rounded-full badge-peach text-xs font-bold">Live Backend</span>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-white border border-[#F2A36F]/40 text-xs">
        {[
          { id: 'shops', label: `1. Multi-Shop (${shops.length})` },
          { id: 'razorpay', label: `2. Razorpay (${transactions.length})` },
          { id: 'whatsapp', label: `3. WhatsApp (${whatsappLogs.length})` },
          { id: 'suppliers', label: `4. Suppliers & POs (${purchaseOrders.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeTab === tab.id ? 'font-bold btn-coral' : 'font-semibold text-[#54243F] hover:bg-[#FFF7F2]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'shops' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {shops.map((s) => {
              const sProds = products.filter((p) => (p.shopId || 'shop_1') === s.id);
              const sOrders = orders.filter((o) => (o.shopId || 'shop_1') === s.id && o.status !== 'Cancelled');
              const sRev = sOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
              const isCurrent = s.id === activeShopId;
              return (
                <div
                  key={s.id}
                  className={`p-4 rounded-2xl bg-white border shadow-sm space-y-2 ${
                    isCurrent ? 'border-[#E66B72] ring-2 ring-[#E66B72]/25' : 'border-[#F2A36F]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-sm text-[#54243F]">{s.name}</div>
                      <div className="text-[11px] text-[#6B535D]">{s.location || 'No location'}</div>
                    </div>
                    {isCurrent && <span className="px-2 py-0.5 rounded-full badge-peach font-bold text-[10px]">Active</span>}
                  </div>
                  <div className="text-[11px] text-[#6B535D]">
                    Manager: <strong>{s.manager || '—'}</strong> &bull; {s.phone || '—'}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 pt-1 text-center">
                    <div className="p-1.5 rounded-lg bg-[#FFF7F2]">
                      <div className="text-[10px] text-[#6B535D]">Products</div>
                      <div className="font-bold text-[#54243F]">{sProds.length}</div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-[#FFF7F2]">
                      <div className="text-[10px] text-[#6B535D]">Orders</div>
                      <div className="font-bold text-[#54243F]">{sOrders.length}</div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-[#FFF7F2]">
                      <div className="text-[10px] text-[#6B535D]">Sales</div>
                      <div className="font-bold text-[#873B5D]">{formatINR(sRev)}</div>
                    </div>
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectShop(s.id)}
                      disabled={isCurrent}
                      className="flex-1 py-1.5 rounded-lg btn-coral font-bold disabled:opacity-40"
                    >
                      {isCurrent ? 'Current Shop' : 'Switch'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingShop(s);
                        setShopForm({ name: s.name, location: s.location, manager: s.manager, phone: s.phone });
                      }}
                      className="px-2.5 py-1.5 rounded-lg badge-peach font-bold"
                    >
                      Edit
                    </button>
                    {shops.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteShop(s.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#54243F] text-white font-bold"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleShopSubmit} className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm space-y-3">
            <div className="font-bold text-sm text-[#54243F]">
              {editingShop ? `Edit Shop: ${editingShop.name}` : '+ Add New Shop'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input required placeholder="Shop Name" value={shopForm.name} onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })} className="px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
              <input placeholder="Location" value={shopForm.location} onChange={(e) => setShopForm({ ...shopForm, location: e.target.value })} className="px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
              <input placeholder="Manager Name" value={shopForm.manager} onChange={(e) => setShopForm({ ...shopForm, manager: e.target.value })} className="px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
              <input placeholder="Phone" value={shopForm.phone} onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })} className="px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-1.5 rounded-lg btn-coral font-bold">
                {editingShop ? 'Save Shop' : 'Create Shop'}
              </button>
              {editingShop && (
                <button type="button" onClick={() => { setEditingShop(null); setShopForm({ name: '', location: '', manager: '', phone: '' }); }} className="px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 font-semibold">
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {activeTab === 'razorpay' && (
        <div className="space-y-4 text-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveGatewayConfig(rzpForm);
            }}
            className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm text-[#54243F]">Razorpay Gateway Configuration</div>
              <span className="px-2 py-0.5 rounded-full badge-peach font-bold uppercase text-[10px]">
                {rzpForm.mode} mode
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                placeholder="Razorpay Key ID (e.g. rzp_test_...)"
                value={rzpForm.keyId}
                onChange={(e) => setRzpForm({ ...rzpForm, keyId: e.target.value })}
                className="px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50"
              />
              <input
                type="password"
                placeholder={gatewayConfig?.hasSecret ? 'Key Secret (saved)' : 'Razorpay Key Secret'}
                value={rzpForm.keySecret}
                onChange={(e) => setRzpForm({ ...rzpForm, keySecret: e.target.value })}
                className="px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50"
              />
              <select
                value={rzpForm.mode}
                onChange={(e) => setRzpForm({ ...rzpForm, mode: e.target.value })}
                className="px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50"
              >
                <option value="test">Test / Sandbox Mode</option>
                <option value="live">Live Mode</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-1.5 rounded-lg btn-coral font-bold">Save Razorpay Config</button>
              <button type="button" onClick={onRefreshTransactions} className="px-3 py-1.5 rounded-lg badge-peach font-bold">Refresh Transactions</button>
            </div>
          </form>

          <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm overflow-x-auto">
            <div className="font-bold text-sm text-[#54243F] mb-2">Payment Transaction History</div>
            {transactions.length === 0 ? (
              <p className="text-center text-[#6B535D] py-6">No payment transactions yet. Place an order via Razorpay in Shop &amp; Checkout.</p>
            ) : (
              <table className="w-full min-w-[640px] text-left">
                <thead>
                  <tr className="border-b border-[#F2A36F]/30 text-[#54243F]">
                    <th className="py-2 pr-3">Txn ID</th>
                    <th className="py-2 pr-3">Order</th>
                    <th className="py-2 pr-3">Razorpay Order</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-[#FFF0E6]">
                      <td className="py-2 pr-3 font-bold">{tx.id}</td>
                      <td className="py-2 pr-3">{tx.orderId || '—'}</td>
                      <td className="py-2 pr-3 font-mono text-[11px]">{tx.razorpayOrderId}</td>
                      <td className="py-2 pr-3 font-semibold text-[#873B5D]">{formatINR(tx.amount)}</td>
                      <td className="py-2 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold ${
                            tx.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : tx.status === 'failed'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {tx.status}
                        </span>
                        {tx.errorReason && <div className="text-[10px] text-rose-600 mt-0.5">{tx.errorReason}</div>}
                      </td>
                      <td className="py-2 text-[#6B535D]">{new Date(tx.createdAt).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {activeTab === 'whatsapp' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveWhatsappConfig(waForm);
              }}
              className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm space-y-2.5"
            >
              <div className="font-bold text-sm text-[#54243F]">WhatsApp Business Cloud API</div>
              <input placeholder="Meta Phone Number ID" value={waForm.phoneNumberId} onChange={(e) => setWaForm({ ...waForm, phoneNumberId: e.target.value })} className="w-full px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
              <input type="password" placeholder={whatsappConfig?.hasToken ? 'Access Token (saved)' : 'Permanent Access Token'} value={waForm.accessToken} onChange={(e) => setWaForm({ ...waForm, accessToken: e.target.value })} className="w-full px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
              <input placeholder="Default Recipient (+91...)" value={waForm.defaultRecipient} onChange={(e) => setWaForm({ ...waForm, defaultRecipient: e.target.value })} className="w-full px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
              <label className="flex items-center gap-2 font-semibold text-[#54243F]">
                <input type="checkbox" checked={waForm.enabled} onChange={(e) => setWaForm({ ...waForm, enabled: e.target.checked })} />
                Auto-send on orders, payments &amp; low stock
              </label>
              <button type="submit" className="px-4 py-1.5 rounded-lg btn-coral font-bold">Save API Settings</button>
            </form>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSendWhatsapp({
                  eventType: 'manual_alert',
                  recipient: waRecipient || waForm.defaultRecipient,
                  message: waTestMsg,
                });
              }}
              className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm space-y-2.5"
            >
              <div className="font-bold text-sm text-[#54243F]">Send WhatsApp Notification</div>
              <input placeholder={`Recipient (${waForm.defaultRecipient})`} value={waRecipient} onChange={(e) => setWaRecipient(e.target.value)} className="w-full px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
              <textarea rows={3} required value={waTestMsg} onChange={(e) => setWaTestMsg(e.target.value)} className="w-full px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
              <button type="submit" className="px-4 py-1.5 rounded-lg btn-coral font-bold">Send WhatsApp Message</button>
            </form>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm overflow-x-auto">
            <div className="font-bold text-sm text-[#54243F] mb-2">WhatsApp Notification History</div>
            {whatsappLogs.length === 0 ? (
              <p className="text-center text-[#6B535D] py-6">No WhatsApp messages dispatched yet.</p>
            ) : (
              <table className="w-full min-w-[600px] text-left">
                <thead>
                  <tr className="border-b border-[#F2A36F]/30 text-[#54243F]">
                    <th className="py-2 pr-3">Event</th>
                    <th className="py-2 pr-3">Recipient</th>
                    <th className="py-2 pr-3">Message</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {whatsappLogs.map((log) => (
                    <tr key={log.id} className="border-b border-[#FFF0E6]">
                      <td className="py-2 pr-3 font-bold uppercase text-[11px]">{log.eventType}</td>
                      <td className="py-2 pr-3">{log.recipient}</td>
                      <td className="py-2 pr-3">{log.message}</td>
                      <td className="py-2 pr-3">
                        <span className={`px-2 py-0.5 rounded-full font-bold ${log.status === 'sent' ? 'bg-emerald-100 text-emerald-800' : log.status === 'failed' ? 'bg-rose-100 text-rose-800' : 'badge-peach'}`}>
                          {log.status}
                        </span>
                      </td>
                      <td className="py-2 text-[#6B535D]">{new Date(log.createdAt).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {activeTab === 'suppliers' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form onSubmit={handleSupplierSubmit} className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm space-y-2.5">
              <div className="font-bold text-sm text-[#54243F]">{editingSupplier ? `Edit Supplier: ${editingSupplier.name}` : '+ Add Supplier'}</div>
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Supplier Name" value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} className="px-2.5 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
                <input placeholder="Category" value={supForm.category} onChange={(e) => setSupForm({ ...supForm, category: e.target.value })} className="px-2.5 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
                <input placeholder="Contact Person" value={supForm.contactPerson} onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })} className="px-2.5 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
                <input placeholder="Phone" value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} className="px-2.5 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
                <input placeholder="Email" value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} className="px-2.5 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
                <input placeholder="Address" value={supForm.address} onChange={(e) => setSupForm({ ...supForm, address: e.target.value })} className="px-2.5 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="px-3.5 py-1.5 rounded-lg btn-coral font-bold">{editingSupplier ? 'Save Supplier' : 'Add Supplier'}</button>
                {editingSupplier && (
                  <button type="button" onClick={() => { setEditingSupplier(null); setSupForm({ name: '', category: '', contactPerson: '', phone: '', email: '', address: '' }); }} className="px-3 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50">Cancel</button>
                )}
              </div>
            </form>

            <form onSubmit={handlePoSubmit} className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm space-y-2.5">
              <div className="font-bold text-sm text-[#54243F]">Create Purchase Order</div>
              <div className="grid grid-cols-2 gap-2">
                <select value={poForm.supplierId} onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })} className="px-2.5 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50">
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select
                  value={poForm.productId}
                  onChange={(e) => {
                    const prod = products.find((p) => p.id === e.target.value);
                    setPoForm({ ...poForm, productId: e.target.value, unitCost: prod?.costPrice || 1000 });
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50"
                >
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input type="number" min="1" required placeholder="Qty" value={poForm.qty} onChange={(e) => setPoForm({ ...poForm, qty: e.target.value })} className="px-2.5 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
                <input type="number" min="1" required placeholder="Unit Cost (₹)" value={poForm.unitCost} onChange={(e) => setPoForm({ ...poForm, unitCost: e.target.value })} className="px-2.5 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <input type="number" min="0" placeholder="Initial Paid (₹)" value={poForm.paidAmount} onChange={(e) => setPoForm({ ...poForm, paidAmount: e.target.value })} className="w-40 px-2.5 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50" />
                <span className="font-bold text-[#54243F]">Total: {formatINR(Number(poForm.qty || 0) * Number(poForm.unitCost || 0))}</span>
                <button type="submit" className="px-3.5 py-1.5 rounded-lg btn-coral font-bold">Create PO</button>
              </div>
            </form>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm overflow-x-auto">
            <div className="font-bold text-sm text-[#54243F] mb-2">Suppliers &amp; Balances</div>
            <table className="w-full min-w-[660px] text-left">
              <thead>
                <tr className="border-b border-[#F2A36F]/30 text-[#54243F]">
                  <th className="py-2 pr-3">Supplier</th>
                  <th className="py-2 pr-3">Contact</th>
                  <th className="py-2 pr-3">Total Billed</th>
                  <th className="py-2 pr-3">Paid</th>
                  <th className="py-2 pr-3">Pending</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((s) => (
                  <tr key={s.id} className="border-b border-[#FFF0E6]">
                    <td className="py-2 pr-3">
                      <div className="font-bold">{s.name}</div>
                      <div className="text-[11px] text-[#6B535D]">{s.category}</div>
                    </td>
                    <td className="py-2 pr-3">
                      <div>{s.contactPerson || '—'}</div>
                      <div className="text-[11px] text-[#6B535D]">{s.phone} {s.email ? `• ${s.email}` : ''}</div>
                    </td>
                    <td className="py-2 pr-3 font-semibold">{formatINR(s.totalBilled || 0)}</td>
                    <td className="py-2 pr-3 text-emerald-700 font-semibold">{formatINR(s.totalPaid || 0)}</td>
                    <td className="py-2 pr-3 text-[#E66B72] font-bold">{formatINR(s.pendingAmount || 0)}</td>
                    <td className="py-2 space-x-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSupplier(s);
                          setSupForm({
                            name: s.name,
                            category: s.category,
                            contactPerson: s.contactPerson,
                            phone: s.phone,
                            email: s.email,
                            address: s.address,
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg badge-peach font-bold"
                      >
                        Edit
                      </button>
                      <button type="button" onClick={() => onDeleteSupplier(s.id)} className="px-2.5 py-1 rounded-lg bg-[#54243F] text-white font-bold">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm overflow-x-auto">
            <div className="font-bold text-sm text-[#54243F] mb-2">Purchase Order History</div>
            {purchaseOrders.length === 0 ? (
              <p className="text-center text-[#6B535D] py-6">No purchase orders created yet.</p>
            ) : (
              <table className="w-full min-w-[700px] text-left">
                <thead>
                  <tr className="border-b border-[#F2A36F]/30 text-[#54243F]">
                    <th className="py-2 pr-3">PO ID</th>
                    <th className="py-2 pr-3">Supplier</th>
                    <th className="py-2 pr-3">Item &amp; Qty</th>
                    <th className="py-2 pr-3">Total / Pending</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseOrders.map((po) => (
                    <tr key={po.id} className="border-b border-[#FFF0E6]">
                      <td className="py-2 pr-3 font-bold">{po.id}</td>
                      <td className="py-2 pr-3">{po.supplierName}</td>
                      <td className="py-2 pr-3">{po.productName} &times; {po.qty}</td>
                      <td className="py-2 pr-3">
                        <div className="font-semibold">{formatINR(po.totalAmount)}</div>
                        <div className="text-[11px] text-[#E66B72]">Pending: {formatINR(po.pendingAmount)}</div>
                      </td>
                      <td className="py-2 pr-3 space-x-1">
                        <span className={`px-2 py-0.5 rounded-full font-bold ${po.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'badge-peach'}`}>{po.paymentStatus}</span>
                        <span className={`px-2 py-0.5 rounded-full font-bold ${po.status === 'Received' ? 'bg-sky-100 text-sky-800' : 'bg-[#FFF7F2] text-[#54243F]'}`}>{po.status}</span>
                      </td>
                      <td className="py-2 space-x-1 whitespace-nowrap">
                        {po.pendingAmount > 0 && (
                          <button type="button" onClick={() => onPayPO(po.id, po.pendingAmount)} className="px-2.5 py-1 rounded-lg btn-coral font-bold">Pay Balance</button>
                        )}
                        {po.status !== 'Received' && (
                          <button type="button" onClick={() => onReceivePO(po)} className="px-2.5 py-1 rounded-lg badge-peach font-bold">Mark Received</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
