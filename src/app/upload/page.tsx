'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useUploadController } from '@/controllers/useUploadController';
import { UploadFiltersBar } from '@/views/components/upload/UploadFiltersBar';
import { BulkCsvImportBar } from '@/views/components/upload/BulkCsvImportBar';
import { StockEntryTable } from '@/views/components/upload/StockEntryTable';

function UploadStockForm() {
  const {
    branches,
    selectedBranch,
    setSelectedBranch,
    date,
    setDate,
    entries,
    loading,
    fetchingExisting,
    noBranchesAssigned,
    lockDate,
    isDateLocked,
    minAllowedDate,
    groupedItems,
    grandTotal,
    handleFieldChange,
    handleSubmit,
  } = useUploadController();

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <main className="max-w-5xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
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
        <h1 className="text-xl font-bold dark:text-white">Upload / Edit Stock</h1>
        <Link href={`/view?branch=${selectedBranch}&date=${date}`} className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium">
          View Stock →
        </Link>
      </div>

      {noBranchesAssigned ? (
        <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl p-6 text-center space-y-2">
          <h2 className="font-semibold text-amber-800 dark:text-amber-300">No Branches Assigned</h2>
          <p className="text-sm text-amber-700 dark:text-amber-400">
            Please ask an Admin to assign your branch(es) in Manage Users.
          </p>
        </div>
      ) : (
        <>
          <UploadFiltersBar
            branches={branches}
            selectedBranch={selectedBranch}
            setSelectedBranch={setSelectedBranch}
            date={date}
            setDate={setDate}
            minAllowedDate={minAllowedDate}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
          />

          <BulkCsvImportBar
            date={date}
            groupedItems={groupedItems}
            entries={entries}
            isDateLocked={isDateLocked}
            fetchingExisting={fetchingExisting}
            handleFieldChange={handleFieldChange}
            onCategoriesImported={(cats) => setExpanded((prev) => ({ ...prev, ...cats }))}
          />

          <StockEntryTable
            groupedItems={groupedItems}
            searchQuery={searchQuery}
            expanded={expanded}
            setExpanded={setExpanded}
            entries={entries}
            grandTotal={grandTotal}
            loading={loading}
            fetchingExisting={fetchingExisting}
            lockDate={lockDate}
            isDateLocked={isDateLocked}
            handleFieldChange={handleFieldChange}
            handleSubmit={handleSubmit}
          />
        </>
      )}
    </main>
  );
}

export default function UploadStockPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center dark:text-gray-400">Loading form...</div>}>
      <UploadStockForm />
    </Suspense>
  );
}
