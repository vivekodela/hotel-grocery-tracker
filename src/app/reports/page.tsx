'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useReportsController } from '@/controllers/useReportsController';

export default function ReportsPage() {
  const {
    branches,
    selectedBranchIds,
    dateMode,
    setDateMode,
    past12Months,
    selectedMonths,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    generating,
    toggleBranch,
    toggleAllBranches,
    toggleMonth,
    toggleAllMonths,
    handleGeneratePDF,
    handleGenerateExcel,
  } = useReportsController();

  const [exportFormat, setExportFormat] = useState<'pdf' | 'excel'>('pdf');

  const isFormInvalid =
    generating ||
    selectedBranchIds.length === 0 ||
    (dateMode === 'month' && selectedMonths.length === 0);

  const onSubmit = (e: FormEvent) => {
    if (exportFormat === 'excel') {
      handleGenerateExcel(e);
    } else {
      handleGeneratePDF(e);
    }
  };

  return (
    <main className="max-w-2xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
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
        <h1 className="text-xl font-bold dark:text-white">Generate Stock Reports</h1>
        <Link href="/view" className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium">
          View Stock →
        </Link>
      </div>

      <form onSubmit={onSubmit} className="bg-white dark:bg-neutral-900 border border-gray-200/80 dark:border-neutral-800 p-6 rounded-2xl shadow space-y-6">
        {/* 1. Select Branches */}
        <div className="space-y-2.5">
          <div className="flex justify-between items-center">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              1. Select Branches ({selectedBranchIds.length} selected)
            </label>
            {branches.length > 1 && (
              <button type="button" onClick={toggleAllBranches} className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-semibold cursor-pointer">
                {selectedBranchIds.length === branches.length ? 'Deselect All' : 'Select All'}
              </button>
            )}
          </div>

          {branches.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No branches available for your account.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {branches.map((b) => {
                const id = b.id!;
                const isSelected = selectedBranchIds.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleBranch(id)}
                    className={`text-xs px-3.5 py-2 rounded-lg border font-medium transition cursor-pointer ${
                      isSelected
                        ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                        : 'bg-gray-50 dark:bg-neutral-800 border-gray-300 dark:border-neutral-700 text-gray-700 dark:text-gray-200 hover:border-teal-400'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '}{b.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Select Report Period */}
        <div className="space-y-3 pt-4 border-t border-gray-100 dark:border-neutral-800">
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            2. Select Report Period
          </label>

          <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 dark:bg-neutral-800 rounded-xl">
            {(['month', 'range'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setDateMode(mode)}
                className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  dateMode === mode
                    ? 'bg-white dark:bg-neutral-900 text-teal-600 dark:text-teal-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {mode === 'month' ? 'Select Months (Past 12)' : 'Custom Date Range'}
              </button>
            ))}
          </div>

          {dateMode === 'month' ? (
            <div className="space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  Choose months ({selectedMonths.length} selected)
                </span>
                <button type="button" onClick={toggleAllMonths} className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-semibold cursor-pointer">
                  {selectedMonths.length === past12Months.length ? 'Clear' : 'Select All 12'}
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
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
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">From Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full border border-gray-300 dark:border-neutral-700 rounded-xl p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white dark:[color-scheme:dark]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">To Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full border border-gray-300 dark:border-neutral-700 rounded-xl p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white dark:[color-scheme:dark]"
                  required
                />
              </div>
            </div>
          )}
        </div>

        {/* 3. Select Download Format */}
        <div className="space-y-2.5 pt-4 border-t border-gray-100 dark:border-neutral-800">
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            3. Download Format
          </label>
          <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 dark:bg-neutral-800 rounded-xl">
            <button
              type="button"
              onClick={() => setExportFormat('pdf')}
              className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                exportFormat === 'pdf'
                  ? 'bg-white dark:bg-neutral-900 text-rose-600 dark:text-rose-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              PDF Document (.pdf)
            </button>
            <button
              type="button"
              onClick={() => setExportFormat('excel')}
              className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                exportFormat === 'excel'
                  ? 'bg-white dark:bg-neutral-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Excel Spreadsheet (.xlsx)
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isFormInvalid}
          className={`w-full text-white font-semibold py-3.5 rounded-xl shadow-md hover:shadow-lg transition disabled:bg-gray-400 dark:disabled:bg-neutral-700 cursor-pointer flex items-center justify-center gap-2 ${
            exportFormat === 'excel'
              ? 'bg-emerald-600 hover:bg-emerald-700'
              : 'bg-teal-600 hover:bg-teal-700'
          }`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span>
            {generating
              ? `Generating ${exportFormat === 'excel' ? 'Excel' : 'PDF'}...`
              : `Generate ${exportFormat === 'excel' ? 'Excel' : 'PDF'} Report`}
          </span>
        </button>
      </form>
    </main>
  );
}
