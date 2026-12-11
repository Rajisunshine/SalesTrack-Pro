import React from 'react';
import BarChart from '../components/BarChart';
import { formatINR } from '../utils/currency';

export default function CustomersPage({ t, custSearch, onSearchChange, filteredCustomers, customerStats, onSelectCustomer }) {
  return (
    <section className="space-y-4">
      <div className="p-4 rounded-2xl grad-wine-rose flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div><h3 className="text-sm font-extrabold">{t.customers.title}</h3></div>
        <input type="search" placeholder={t.customers.searchPlaceholder} value={custSearch} onChange={(e) => onSearchChange(e.target.value)} className="px-3 py-1.5 rounded-lg bg-white text-[#2B1F24] text-xs w-48" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm overflow-x-auto">
          {filteredCustomers.length === 0 ? (
            <p className="text-xs text-[#6B535D] text-center py-6">{t.common.noCustomers}</p>
          ) : (
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#F2A36F]/30 text-[#54243F]">
                  <th className="py-2 pr-3">{t.customers.customer}</th>
                  <th className="py-2 pr-3">{t.customers.orders}</th>
                  <th className="py-2 pr-3">{t.customers.totalSpent}</th>
                  <th className="py-2 pr-3">{t.customers.avgBasket}</th>
                  <th className="py-2">{t.customers.segment}</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((c) => {
                  const isVip = c.spent > 10000;
                  return (
                    <tr
                      key={c.name}
                      onClick={() => onSelectCustomer(c)}
                      className="border-b border-[#FFF0E6] hover:bg-[#FFF7F2] cursor-pointer transition"
                      title="Click to view order history"
                    >
                      <td className="py-2.5 pr-3 font-bold text-[#54243F]">{c.name}</td>
                      <td className="py-2.5 pr-3">{c.orders}</td>
                      <td className="py-2.5 pr-3 font-semibold text-[#873B5D]">{formatINR(c.spent)}</td>
                      <td className="py-2.5 pr-3">{formatINR(c.spent / c.orders)}</td>
                      <td className="py-2.5">
                        <span className={`px-2 py-0.5 rounded-full font-bold ${isVip ? 'badge-peach' : 'bg-[#FFF0E6] text-[#6B535D]'}`}>
                          {isVip ? t.customers.vip : t.customers.regular}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm">
          <h4 className="text-sm font-bold text-[#54243F] mb-2">{t.customers.spendChart}</h4>
          <div className="h-48 w-full">
            <BarChart
              labels={customerStats.slice(0, 5).map((c) => c.name.split(' ')[0])}
              values={customerStats.slice(0, 5).map((c) => c.spent)}
              colorTop="#E66B72"
              colorBottom="#F2A36F"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
