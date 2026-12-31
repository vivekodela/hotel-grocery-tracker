'use client';

import { useState } from 'react';

interface Branch {
  id?: string;
  name: string;
}

interface MonthOption {
  value: string;
  label: string;
}

interface CompareFiltersCardProps {
  branches: Branch[];
  selectedBranchIds: string[];
  selectedBranches: Branch[];
  past12Months: MonthOption[];
  selectedMonths: string[];
  periodSummary: string;
  toggleBranch: (id: string) => void;
  toggleMonth: (value: string) => void;
  toggleAllMonths: () => void;
}

export function CompareFiltersCard({
  branches,
  selectedBranchIds,
  selectedBranches,
  past12Months,
  selectedMonths,
  periodSummary,
  toggleBranch,
  toggleMonth,
  toggleAllMonths,
}: CompareFiltersCardProps) {
  const [minimized, setMinimized] = useState(false);

  return (
    <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow overflow-hidden">
      <div className="px-4 py-2.5 bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700 flex flex-wrap justify-between items-center gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
            Filters ({selectedBranchIds.length} Branches)
          </span>
          {minimized && (
            <span className="text-gray-500 dark:text-gray-400">
              • <strong className="text-indigo-600 dark:text-indigo-400">{selectedBranches.map((b) => b.name).join(', ') || 'None'}</strong>
              {' '}• <strong className="text-emerald-600 dark:text-emerald-400">{periodSummary}</strong>
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMinimized(!minimized)}
          className="text-xs px-2.5 py-1 rounded-md border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-700 font-medium transition cursor-pointer"
        >
          {minimized ? '+ Expand Filters' : '− Minimize Filters'}
        </button>
      </div>

      {!minimized && (
        <div className="p-4 space-y-4">
          <div>
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Select Branches to Compare
            </span>
            <div className="flex flex-wrap gap-2 mt-2">
              {branches.map((b) => {
                const id = b.id!;
                const isSelected = selectedBranchIds.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleBranch(id)}
                    className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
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
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Choose Months ({selectedMonths.length} selected)
              </span>
              <button
                type="button"
                onClick={toggleAllMonths}
                className="text-xs text-purple-600 dark:text-purple-400 hover:underline font-semibold cursor-pointer"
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
  );
}
