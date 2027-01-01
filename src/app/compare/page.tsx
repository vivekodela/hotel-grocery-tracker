'use client';

import Link from 'next/link';
import { useCompareController } from '@/controllers/useCompareController';
import { BranchComparisonCharts } from '@/views/components/branch-comparison-charts';
import { CompareFiltersCard } from '@/views/components/compare/CompareFiltersCard';
import { BranchSpendCards } from '@/views/components/compare/BranchSpendCards';
import { CompareMatrixTable } from '@/views/components/compare/CompareMatrixTable';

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

  const chronologicalMonths = [...past12Months].reverse();

  return (
    <main className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex justify-between items-center">
        <Link
          href="/"
          aria-label="Home"
          title="Home"
          className="p-2 rounded-lg border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-gray-600 dark:text-gray-300 hover:text-blue-600 shadow-sm transition"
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

      <CompareFiltersCard
        branches={branches}
        selectedBranchIds={selectedBranchIds}
        selectedBranches={selectedBranches}
        past12Months={past12Months}
        selectedMonths={selectedMonths}
        periodSummary={periodSummary}
        toggleBranch={toggleBranch}
        toggleMonth={toggleMonth}
        toggleAllMonths={toggleAllMonths}
      />

      <BranchSpendCards
        selectedBranches={selectedBranches}
        selectedMonths={selectedMonths}
        chronologicalMonths={chronologicalMonths}
        branchTotals={branchTotals}
        maxBranchTotal={maxBranchTotal}
        stockRows={stockRows}
      />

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

      <CompareMatrixTable
        items={items}
        selectedBranches={selectedBranches}
        selectedMonths={selectedMonths}
        stockRows={stockRows}
        branchTotals={branchTotals}
        loading={loading}
      />
    </main>
  );
}
