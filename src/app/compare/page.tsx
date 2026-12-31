'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCompareController } from '@/controllers/useCompareController';
import { BranchComparisonCharts } from '@/views/components/branch-comparison-charts';

export default function CompareBranchesPage() {
  const {
    branches,
    items,
    selectedBranchIds,
    past12Months,
    selectedMonths,
    stockRows,
    selectedBranches,
    branchTotals,
    maxBranchTotal,
    periodSummary,
    loading,
    toggleBranch,
    toggleMonth,
    toggleAllMonths,
  } = useCompareController();

  const [cardsMinimized, setCardsMinimized] = useState(false);
  const [filtersMinimized, setFiltersMinimized] = useState(false);

  const chronologicalMonths = [...past12Months].reverse();

  return (
    <main className="w-full px-4 sm:px-8 py-4 sm:py-6 space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <Link
          href="/"
          aria-label="Home"
          title="Home"
          className="p-2 rounded-lg border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-700 shadow-sm transition"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
        </Link>
        <h1 className="text-xl font-bold dark:text-white">Compare Branches</h1>
        <Link href="/view" className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium">
          Single Branch View →
        </Link>
      </div>

      {/* Collapsible Filters Card */}
      <div className="bg-white dark:bg-neutral-900 border border-gray-200/80 dark:border-neutral-800 rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 bg-gray-50 dark:bg-neutral-800/60 border-b border-gray-100 dark:border-neutral-800 flex flex-wrap justify-between items-center gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
              Filters ({selectedBranchIds.length}/5 Branches)
            </span>
            {filtersMinimized && (
              <span className="text-gray-500 dark:text-gray-400">
                • <strong className="text-indigo-600 dark:text-indigo-400">{selectedBranches.map((b) => b.name).join(', ') || 'None'}</strong>
                {' '}• <strong className="text-emerald-600 dark:text-emerald-400">{periodSummary}</strong>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setFiltersMinimized(!filtersMinimized)}
            className="text-xs px-2.5 py-1 rounded-md border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-700 font-medium transition cursor-pointer"
          >
            {filtersMinimized ? '+ Expand Filters' : '− Minimize Filters'}
          </button>
        </div>

        {!filtersMinimized && (
          <div className="p-4 space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Select Branches to Compare
              </span>
              <div className="flex flex-wrap gap-2 mt-2">
                {branches.map((b) => {
                  const id = b.id!;
                  const isSelected = selectedBranchIds.includes(id);
                  //const disabled = !isSelected && selectedBranchIds.length >= 5;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleBranch(id)}
                      className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                          : true
                          ? 'bg-gray-100 dark:bg-neutral-800/40 border-gray-200 dark:border-neutral-800 text-gray-400 dark:text-gray-600 cursor-not-allowed'
                          : 'bg-gray-50 dark:bg-neutral-800 border-gray-300 dark:border-neutral-700 text-gray-700 dark:text-gray-200 hover:border-indigo-400'
                      }`}
                    >
                      {isSelected ? '✓ ' : '+ '}{b.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 dark:border-neutral-800 space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  CHOOSE MONTHS ({selectedMonths.length} selected)
                </span>
                <button
                  type="button"
                  onClick={toggleAllMonths}
                  className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-semibold cursor-pointer"
                >
                  {selectedMonths.length === past12Months.length ? 'Clear' : 'Select All 12'}
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {past12Months.map((m) => {
                  const isSelected = selectedMonths.includes(m.value);
                  return (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => toggleMonth(m.value)}
                      className={`text-xs py-2 px-2.5 rounded-lg border font-medium transition cursor-pointer text-center ${
                        isSelected
                          ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                          : 'bg-gray-50 dark:bg-neutral-800 border-gray-300 dark:border-neutral-700 text-gray-700 dark:text-gray-200 hover:border-blue-400'
                      }`}
                    >
                      {isSelected ? '✓ ' : ''}{m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Branch Spend & Monthly Sparkline Cards */}
      {selectedBranches.length > 0 && (
        <div className="bg-white dark:bg-neutral-900 border border-gray-200/80 dark:border-neutral-800 rounded-xl shadow-sm overflow-hidden">
          <div className="px-4 py-2.5 bg-gray-50 dark:bg-neutral-800/60 border-b border-gray-100 dark:border-neutral-800 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
                Branch Spend Overview ({selectedMonths.length} {selectedMonths.length === 1 ? 'Month' : 'Months'})
              </span>
              {cardsMinimized && (
                <div className="hidden md:flex items-center gap-3 text-xs">
                  {selectedBranches.map((b) => {
                    const tot = branchTotals.find((t) => t.id === b.id)?.total || 0;
                    return (
                      <span key={b.id} className="text-gray-600 dark:text-gray-300">
                        {b.name}: <strong className="text-emerald-600 dark:text-emerald-400">₹{tot.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</strong>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCardsMinimized(!cardsMinimized)}
              className="text-xs px-2.5 py-1 rounded-md border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-700 font-medium transition cursor-pointer"
            >
              {cardsMinimized ? '+ Expand Cards' : '− Minimize Cards'}
            </button>
          </div>

          {!cardsMinimized && (
            <div className="flex flex-nowrap gap-4 overflow-x-auto pb-2">
              {selectedBranches.map((branch) => {
                const totalSpend = branchTotals.find((t) => t.id === branch.id)?.total || 0;
                const pctOfMax = Math.round((totalSpend / maxBranchTotal) * 100);
                const branchRows = stockRows.filter((r) => r.branchId === branch.id);
                const monthlyTotals = chronologicalMonths.map((m) =>
                  branchRows
                    .filter((r) => r.stockDate.startsWith(m.value))
                    .reduce((s, r) => s + r.totalPrice, 0)
                );
                const maxMonth = Math.max(...monthlyTotals, 1);

                return (
                  <div key={branch.id} className="min-w-[250px] flex-1 shrink-0 bg-white dark:bg-slate-800 rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm">
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <h2 className="font-bold text-sm text-gray-900 dark:text-white truncate">{branch.name}</h2>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 font-semibold shrink-0">
                          {selectedMonths.length}m Total
                        </span>
                      </div>
                      <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                        ₹{totalSpend.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </div>
                      <div className="w-full bg-gray-200/70 dark:bg-neutral-800 h-1.5 rounded-full mt-1.5 overflow-hidden">
                        <div className="bg-indigo-600 h-full rounded-full transition-all" style={{ width: `${totalSpend > 0 ? Math.max(pctOfMax, 6) : 0}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-end gap-1 h-7 pt-1">
                        {monthlyTotals.map((val, i) => (
                          <div
                            key={chronologicalMonths[i].value}
                            title={`${chronologicalMonths[i].label}: ₹${val.toFixed(0)}`}
                            className={`flex-1 rounded-t transition-all ${val > 0 ? 'bg-emerald-500/80 dark:bg-emerald-500' : 'bg-gray-200 dark:bg-neutral-800'}`}
                            style={{ height: `${val > 0 ? Math.max(Math.round((val / maxMonth) * 100), 15) : 6}%` }}
                          />
                        ))}
                      </div>
                      <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                        <span>{chronologicalMonths[0]?.label}</span>
                        <span>{chronologicalMonths[chronologicalMonths.length - 1]?.label}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ✅ Place the chart block right here, on the same level: */}
      {selectedBranches.length > 0 && (
        <BranchComparisonCharts
          data={selectedBranches.map((branch, idx) => ({
            id: branch.id ?? `${branch.name}-${idx}`,
            name: branch.name,
            totalSpend: branchTotals.find((t) => t.id === branch.id)?.total || 0,
          }))}
          monthCount={selectedMonths.length}
        />
      )}


      {/* Side-by-Side Comparison Matrix Table */}
      <div className="bg-white dark:bg-neutral-900 border border-gray-200/80 dark:border-neutral-800 rounded-xl shadow overflow-hidden">
        {selectedBranches.length === 0 || selectedMonths.length === 0 || loading ? (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400 text-sm">
            {selectedBranches.length === 0
              ? 'Select at least 1 branch above to compare stock.'
              : selectedMonths.length === 0
              ? 'Select at least 1 month above to compare stock.'
              : 'Loading monthly comparison...'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700">
                <tr>
                  <th className="py-2.5 px-3 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 sticky left-0 bg-gray-100 dark:bg-neutral-800 z-10">
                    Grocery Item
                  </th>
                  {selectedBranches.map((b) => (
                    <th key={b.id} className="py-2.5 px-3 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-200 text-right border-l border-gray-200 dark:border-neutral-700 whitespace-nowrap">
                      <div>{b.name}</div>
                      <div className="text-[10px] font-normal text-gray-400 normal-case">Qty • Rate • Total</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-neutral-800">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/80 dark:hover:bg-neutral-800/40 transition-colors">
                    <td className="py-2 px-3 text-sm font-medium text-gray-800 dark:text-gray-200 sticky left-0 bg-white dark:bg-neutral-900 z-10 whitespace-nowrap">
                      {item.name ? `${item.category} - ${item.name}` : item.category}{' '}
                      <span className="text-xs font-normal text-gray-400">({item.unit})</span>
                    </td>
                    {selectedBranches.map((b) => {
                      const matching = stockRows.filter((r) => r.branchId === b.id && r.itemId === item.id);
                      const totalQty = matching.reduce((s, r) => s + r.quantity, 0);
                      const totalCost = matching.reduce((s, r) => s + r.totalPrice, 0);
                      const ratePerUnit = totalQty > 0 ? totalCost / totalQty : matching[0]?.unitPrice ?? 0;

                      return (
                        <td key={b.id} className="py-2 px-3 text-right border-l border-gray-100 dark:border-neutral-800/80 whitespace-nowrap">
                          {matching.length === 0 || (totalQty === 0 && totalCost === 0) ? (
                            <span className="text-xs text-gray-300 dark:text-neutral-700">—</span>
                          ) : (
                            <div className="inline-flex items-center justify-end gap-1.5 text-xs">
                              <span className="font-bold text-gray-900 dark:text-white">{totalQty} {item.unit}</span>
                              <span className="text-gray-300 dark:text-neutral-700">•</span>
                              <span className="text-gray-500 dark:text-gray-400">₹{ratePerUnit.toFixed(0)}/{item.unit}</span>
                              <span className="text-gray-300 dark:text-neutral-700">•</span>
                              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                ₹{totalCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                              </span>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
