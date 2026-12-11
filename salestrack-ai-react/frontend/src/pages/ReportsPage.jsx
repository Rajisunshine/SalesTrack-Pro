import React from 'react';
import BarChart from '../components/BarChart';
import { formatINR } from '../utils/currency';

export default function ReportsPage({
  t,
  reportPeriod,
  onPeriodChange,
  reportSeries,
  rankedProducts,
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
  onResetDates,
  profitSummary,
  onExportCSV,
  onExportPDF,
}) {
  return (
    <section className="space-y-4">
      <div className="p-4 rounded-2xl grad-wine-rose flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div><h3 className="text-sm font-extrabold">{t.reports.title}</h3></div>
        <div className="flex gap-2">
          <button type="button" onClick={onExportCSV} className="px-3 py-1.5 rounded-lg btn-coral text-xs font-bold">{t.reports.exportCsv}</button>
          <button type="button" onClick={onExportPDF} className="px-3 py-1.5 rounded-lg badge-peach text-xs font-bold">{t.reports.exportPdf}</button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex p-1 rounded-xl bg-white border border-[#F2A36F]/40">
          {['daily', 'weekly', 'monthly'].map((per) => (
            <button
              key={per}
              type="button"
              onClick={() => onPeriodChange(per)}
              className={`px-3 py-1 rounded-lg text-xs ${reportPeriod === per ? 'font-bold btn-coral' : 'font-semibold text-[#54243F]'}`}
            >
              {t.reports[per]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1 font-semibold text-[#54243F]">
            From:
            <input type="date" value={dateFrom} onChange={(e) => onDateFromChange(e.target.value)} className="px-2.5 py-1 rounded-lg bg-white border border-[#F2A36F]/50" />
          </label>
          <label className="flex items-center gap-1 font-semibold text-[#54243F]">
            To:
            <input type="date" value={dateTo} onChange={(e) => onDateToChange(e.target.value)} className="px-2.5 py-1 rounded-lg bg-white border border-[#F2A36F]/50" />
          </label>
          {(dateFrom || dateTo) && (
            <button type="button" onClick={onResetDates} className="px-2.5 py-1 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 font-semibold text-[#54243F]">
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm">
          <div className="text-xs text-[#873B5D] font-bold">Filtered Revenue</div>
          <div className="text-xl font-extrabold text-[#2B1F24] mt-1">{formatINR(profitSummary.revenue)}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm">
          <div className="text-xs text-[#873B5D] font-bold">Total Profit</div>
          <div className="text-xl font-extrabold text-emerald-700 mt-1">{formatINR(profitSummary.profit)}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm">
          <div className="text-xs text-[#873B5D] font-bold">Profit Margin</div>
          <div className="text-xl font-extrabold text-[#E66B72] mt-1">{profitSummary.marginPct}%</div>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm">
        <h3 className="text-sm font-bold text-[#54243F] mb-2">{reportSeries.title}</h3>
        <div className="h-56 w-full"><BarChart labels={reportSeries.labels} values={reportSeries.values} colorTop="#E66B72" colorBottom="#F2A36F" /></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm">
          <h4 className="text-sm font-bold text-[#54243F] mb-2">{t.reports.bestSelling}</h4>
          <div className="space-y-2 text-xs">
            {rankedProducts.slice(0, 3).map((p, i) => (
              <div key={p.name} className="p-2.5 rounded-xl bg-[#FFF7F2] flex justify-between">
                <span>#{i + 1} {p.name}</span>
                <strong className="text-[#873B5D]">{p.units} {t.reports.sold} ({formatINR(p.rev)} &bull; Profit {formatINR(p.profit)})</strong>
              </div>
            ))}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm">
          <h4 className="text-sm font-bold text-[#873B5D] mb-2">{t.reports.worstSelling}</h4>
          <div className="space-y-2 text-xs">
            {rankedProducts.slice(-3).reverse().map((p) => (
              <div key={p.name} className="p-2.5 rounded-xl bg-[#FFF7F2] flex justify-between">
                <span>{p.name}</span>
                <span className="text-[#E66B72] font-semibold">{p.units} {t.reports.sold} ({formatINR(p.rev)} &bull; Profit {formatINR(p.profit)})</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
