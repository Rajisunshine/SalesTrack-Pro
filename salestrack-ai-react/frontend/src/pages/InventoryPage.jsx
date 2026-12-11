import React, { useState } from 'react';

export default function InventoryPage({
  t,
  products,
  forecasts,
  stockHistory,
  stockAdjustInputs,
  onInputChange,
  onAdjustStock,
}) {
  const [tab, setTab] = useState('stock');

  return (
    <section className="space-y-4">
      <div className="p-4 rounded-2xl grad-wine-rose flex flex-wrap justify-between items-center gap-2 shadow-md">
        <div><h3 className="text-sm font-extrabold">{t.inventory.title}</h3></div>
        <span className="text-xs badge-peach px-2.5 py-1 rounded-full font-bold">{t.inventory.threshold}</span>
      </div>

      <div className="inline-flex p-1 rounded-xl bg-white border border-[#F2A36F]/40 text-xs">
        <button
          type="button"
          onClick={() => setTab('stock')}
          className={`px-3 py-1 rounded-lg ${tab === 'stock' ? 'font-bold btn-coral' : 'font-semibold text-[#54243F]'}`}
        >
          Current Stock
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`px-3 py-1 rounded-lg ${tab === 'history' ? 'font-bold btn-coral' : 'font-semibold text-[#54243F]'}`}
        >
          Inventory History ({stockHistory.length})
        </button>
      </div>

      {tab === 'stock' ? (
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#F2A36F]/30 text-[#54243F]">
                <th className="py-2 pr-3">{t.inventory.product}</th>
                <th className="py-2 pr-3">{t.inventory.sku}</th>
                <th className="py-2 pr-3">{t.inventory.stock}</th>
                <th className="py-2 pr-3">Forecast</th>
                <th className="py-2 pr-3">{t.inventory.status}</th>
                <th className="py-2">{t.inventory.quickAdjust}</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const fc = forecasts[p.id];
                return (
                  <tr key={p.id} className="border-b border-[#FFF0E6]">
                    <td className="py-2.5 pr-3 font-bold">
                      <div className="flex items-center gap-2.5">
                        {p.image ? (
                          <img src={p.image} alt={p.name} className="w-8 h-8 rounded-lg object-cover border border-[#F2A36F]/40 shrink-0" />
                        ) : (
                          <span className="w-8 h-8 rounded-lg bg-[#FFF7F2] flex items-center justify-center text-sm shrink-0">{p.icon}</span>
                        )}
                        <span>{p.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3">{p.sku}</td>
                    <td className="py-2.5 pr-3 font-extrabold text-[#873B5D]">{p.stock}</td>
                    <td className="py-2.5 pr-3 text-[#6B535D]">~{fc ? fc.daysLeft : 0} days</td>
                    <td className="py-2.5 pr-3">
                      {p.stock <= 5
                        ? <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold">{t.inventory.lowStock}</span>
                        : <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">{t.inventory.healthy}</span>}
                    </td>
                    <td className="py-2.5">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          onAdjustStock(p.id, stockAdjustInputs[p.id] ?? '');
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="number"
                          step="any"
                          placeholder="+10, -5, 2.5"
                          value={stockAdjustInputs[p.id] ?? ''}
                          onChange={(e) => onInputChange(p.id, e.target.value)}
                          className="w-28 px-2.5 py-1 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 text-xs"
                        />
                        <button type="submit" className="px-2.5 py-1 rounded-lg btn-coral font-bold">
                          {t.inventory.updateBtn}
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm overflow-x-auto">
          {stockHistory.length === 0 ? (
            <p className="text-xs text-[#6B535D] text-center py-6">No stock movements recorded yet. Use Quick Adjust to log changes.</p>
          ) : (
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#F2A36F]/30 text-[#54243F]">
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Product</th>
                  <th className="py-2 pr-3">Change</th>
                  <th className="py-2 pr-3">Stock</th>
                  <th className="py-2">User</th>
                </tr>
              </thead>
              <tbody>
                {stockHistory.map((entry) => (
                  <tr key={entry.id} className="border-b border-[#FFF0E6]">
                    <td className="py-2.5 pr-3 text-[#6B535D]">{new Date(entry.time).toLocaleString('en-IN')}</td>
                    <td className="py-2.5 pr-3 font-bold">{entry.productName}</td>
                    <td className="py-2.5 pr-3">
                      <span className={`px-2 py-0.5 rounded-full font-bold ${entry.delta > 0 ? 'bg-emerald-100 text-emerald-800' : entry.delta < 0 ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}`}>
                        {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-semibold">{entry.previousStock} &rarr; {entry.newStock}</td>
                    <td className="py-2.5">{entry.user}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}
