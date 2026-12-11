import React from 'react';
import BarChart from '../components/BarChart';
import { formatINR } from '../utils/currency';

export default function DashboardPage({
  t,
  aiInsights,
  insightIdx,
  onNextInsight,
  validOrders,
  ordersCount,
  lowStockProducts,
  customerCount,
  dailySeries,
  forecasts,
  movingAvgRev,
  onNavigate,
}) {
  return (
    <section className="space-y-4">
      <div className="p-4 rounded-2xl grad-wine-rose flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <span className="px-2 py-0.5 rounded badge-peach text-xs font-extrabold shrink-0">{t.dashboard.aiInsight}</span>
          <p className="text-xs sm:text-sm font-medium">{aiInsights[insightIdx % aiInsights.length]}</p>
        </div>
        <button type="button" onClick={onNextInsight} className="px-3 py-1 rounded-lg btn-coral text-xs font-bold shrink-0">
          {t.dashboard.nextInsight}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm">
          <div className="text-xs text-[#873B5D] font-bold">{t.dashboard.totalRevenue}</div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#2B1F24] mt-1">{formatINR(validOrders.reduce((s, o) => s + Number(o.total || 0), 0))}</div>
          <div className="text-[11px] text-[#6B535D] mt-0.5">7-day avg: {formatINR(movingAvgRev)}/day</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm">
          <div className="text-xs text-[#873B5D] font-bold">{t.dashboard.totalOrders}</div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#2B1F24] mt-1">{ordersCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm">
          <div className="text-xs text-[#873B5D] font-bold">{t.dashboard.lowStockAlerts}</div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#E66B72] mt-1">{lowStockProducts.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm">
          <div className="text-xs text-[#873B5D] font-bold">{t.dashboard.customers}</div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#2B1F24] mt-1">{customerCount}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-[#54243F]">{t.dashboard.salesTrend}</h3>
            <button type="button" onClick={() => onNavigate('reports')} className="text-xs font-bold text-[#E66B72] hover:underline">{t.dashboard.salesReportsLink}</button>
          </div>
          <div className="h-52 w-full"><BarChart labels={dailySeries.labels} values={dailySeries.values} colorTop="#E66B72" colorBottom="#F2A36F" /></div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-[#54243F]">{t.dashboard.lowStockAlerts}</h3>
            <button type="button" onClick={() => onNavigate('inventory')} className="text-xs font-bold text-[#E66B72] hover:underline">{t.dashboard.restockLink}</button>
          </div>
          <div className="space-y-2">
            {lowStockProducts.length === 0 ? (
              <p className="text-xs text-[#6B535D] py-4 text-center">{t.dashboard.none}</p>
            ) : (
              lowStockProducts.map((p) => {
                const fc = forecasts[p.id];
                return (
                  <div key={p.id} className="p-2.5 rounded-xl bg-[#FFF7F2] border border-[#F2A36F]/50 flex justify-between items-center text-xs gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#2B1F24] truncate">{p.name}</div>
                      {fc && <div className="text-[11px] text-[#6B535D]">Stock will last ~{fc.daysLeft} days</div>}
                    </div>
                    <strong className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold shrink-0">{p.stock} {t.dashboard.left}</strong>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
