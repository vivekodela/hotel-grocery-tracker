'use client';

import { useState } from 'react';

interface Branch {
  id?: string;
  name: string;
}

interface StockRow {
  branchId: string;
  stockDate: string;
  totalPrice: number;
}

interface BranchSpendCardsProps {
  selectedBranches: Branch[];
  selectedMonths: string[];
  chronologicalMonths: { value: string; label: string }[];
  branchTotals: { id: string; total: number }[];
  maxBranchTotal: number;
  stockRows: StockRow[];
}

const formatINR = (val: number) =>
  `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export function BranchSpendCards({
  selectedBranches,
  selectedMonths,
  chronologicalMonths,
  branchTotals,
  maxBranchTotal,
  stockRows,
}: BranchSpendCardsProps) {
  const [minimized, setMinimized] = useState(false);

  if (selectedBranches.length === 0) return null;

  return (
    <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow overflow-hidden">
      <div className="px-4 py-2.5 bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
            Branch Spend Overview ({selectedMonths.length} {selectedMonths.length === 1 ? 'Month' : 'Months'})
          </span>
          {minimized && (
            <div className="hidden md:flex items-center gap-3 text-xs">
              {selectedBranches.map((b) => {
                const tot = branchTotals.find((t) => t.id === b.id)?.total || 0;
                return (
                  <span key={b.id} className="text-gray-600 dark:text-gray-300">
                    {b.name}: <strong className="text-emerald-600 dark:text-emerald-400">{formatINR(tot)}</strong>
                  </span>
                );
              })}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMinimized(!minimized)}
          className="text-xs px-2.5 py-1 rounded-md border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-700 font-medium transition cursor-pointer"
        >
          {minimized ? '+ Expand Cards' : '− Minimize Cards'}
        </button>
      </div>

      {!minimized && (
        <div className="p-4 flex flex-nowrap gap-4 overflow-x-auto">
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
              <div
                key={branch.id}
                className="min-w-[250px] flex-1 shrink-0 bg-gray-50/70 dark:bg-neutral-800/60 rounded-xl p-4 border border-gray-200 dark:border-neutral-700"
              >
                <div className="flex justify-between items-start gap-2">
                  <h2 className="font-bold text-sm text-gray-900 dark:text-white truncate">{branch.name}</h2>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 font-semibold shrink-0">
                    {selectedMonths.length}m Total
                  </span>
                </div>
                <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                  {formatINR(totalSpend)}
                </div>
                <div className="w-full bg-gray-200/70 dark:bg-neutral-700 h-1.5 rounded-full mt-1.5 overflow-hidden">
                  <div
                    className="bg-indigo-600 h-full rounded-full transition-all"
                    style={{ width: `${totalSpend > 0 ? Math.max(pctOfMax, 6) : 0}%` }}
                  />
                </div>

                <div className="mt-2">
                  <div className="flex items-end gap-1 h-7 pt-1">
                    {monthlyTotals.map((val, i) => (
                      <div
                        key={chronologicalMonths[i].value}
                        title={`${chronologicalMonths[i].label}: ${formatINR(val)}`}
                        className={`flex-1 rounded-t transition-all ${
                          val > 0 ? 'bg-emerald-500/80 dark:bg-emerald-500' : 'bg-gray-200 dark:bg-neutral-700'
                        }`}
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
  );
}
