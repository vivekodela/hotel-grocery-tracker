'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useUploadController, StockEntry } from '@/controllers/useUploadController';

const EMPTY_ENTRY: StockEntry = { unitPrice: '', quantity: '', totalPrice: '', supplier: '' };

const DESKTOP_HEADERS = [
  { label: 'Item / Sub-type', span: 'col-span-3' },
  { label: 'Price / Unit', span: 'col-span-2 text-right' },
  { label: 'Qty', span: 'col-span-2 text-right' },
  { label: 'Total Price', span: 'col-span-2 text-right' },
  { label: 'Supplier', span: 'col-span-3' },
];

const INPUT_CLS =
  'w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white text-sm disabled:opacity-50';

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
        <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-6 rounded-xl shadow">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Hotel Branch</label>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
                required
              >
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Stock Date</label>
              <input
                type="date"
                value={date}
                min={minAllowedDate}
                onChange={(e) => setDate(e.target.value)}
                className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white dark:[color-scheme:dark]"
                required
              />
            </div>
          </div>

          {isDateLocked && (
            <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl p-3.5 text-xs text-red-700 dark:text-red-300">
              Entries on or before <strong>{lockDate}</strong> have been locked by Admin.
            </div>
          )}

          <div className="hidden lg:grid lg:grid-cols-12 gap-2.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 px-2 pb-2 border-b dark:border-neutral-800">
            {DESKTOP_HEADERS.map((h) => <div key={h.label} className={h.span}>{h.label}</div>)}
          </div>

          <div className="space-y-6">
            {Object.entries(groupedItems).map(([categoryName, categoryItems]) => (
              <div key={categoryName} className="space-y-2">
                <div className="px-3 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/50 text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                  {categoryName}
                </div>

                {categoryItems.map((item) => {
                  const id = item.id!;
                  const entry = entries[id] || EMPTY_ENTRY;
                  return (
                    <div key={id} className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center py-2 px-1 border-b border-gray-100 dark:border-neutral-800/80 last:border-b-0">
                      <div className="lg:col-span-3 text-gray-800 dark:text-gray-200 font-medium text-sm">
                        {item.name || item.category}{' '}
                        <span className="text-gray-500 dark:text-gray-400 text-xs font-normal">({item.unit})</span>
                      </div>

                      <div className="lg:col-span-2">
                        <label className="block lg:hidden text-xs text-gray-500 mb-0.5">Price / Unit</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="0.00"
                          disabled={isDateLocked}
                          value={entry.unitPrice}
                          onChange={(e) => handleFieldChange(id, 'unitPrice', e.target.value)}
                          className={`${INPUT_CLS} text-right`}
                        />
                      </div>

                      <div className="lg:col-span-2">
                        <label className="block lg:hidden text-xs text-gray-500 mb-0.5">Qty</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="0"
                          disabled={isDateLocked}
                          value={entry.quantity}
                          onChange={(e) => handleFieldChange(id, 'quantity', e.target.value)}
                          className={`${INPUT_CLS} text-right`}
                        />
                      </div>

                      <div className="lg:col-span-2">
                        <label className="block lg:hidden text-xs text-gray-500 mb-0.5">Total Price</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="0.00"
                          disabled={isDateLocked}
                          value={entry.totalPrice}
                          onChange={(e) => handleFieldChange(id, 'totalPrice', e.target.value)}
                          className={`${INPUT_CLS} text-right font-semibold !bg-gray-50 dark:!bg-neutral-800/90`}
                        />
                      </div>

                      <div className="lg:col-span-3">
                        <label className="block lg:hidden text-xs text-gray-500 mb-0.5">Supplier</label>
                        <input
                          type="text"
                          placeholder="Supplier name"
                          disabled={isDateLocked}
                          value={entry.supplier}
                          onChange={(e) => handleFieldChange(id, 'supplier', e.target.value)}
                          className={INPUT_CLS}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-4 border-t border-gray-200 dark:border-neutral-800">
            <span className="text-sm font-bold text-gray-700 dark:text-gray-300">Total Stock Value</span>
            <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
              ₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <button
            type="submit"
            disabled={loading || fetchingExisting || isDateLocked}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 dark:disabled:bg-neutral-700 transition cursor-pointer"
          >
            {isDateLocked ? 'Date Locked by Admin' : loading ? 'Saving...' : 'Save & View Report'}
          </button>
        </form>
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
