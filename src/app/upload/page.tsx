'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useUploadController, StockEntry } from '@/controllers/useUploadController';

const EMPTY_ENTRY: StockEntry = { unitPrice: '', quantity: '', totalPrice: '', supplier: '' };

const HEADERS = [
  { label: 'Item Code', span: 'col-span-2' },
  { label: 'Item / Sub-type', span: 'col-span-3' },
  { label: 'Supplier', span: 'col-span-2' },
  { label: 'Price / Unit', span: 'col-span-2 text-right' },
  { label: 'Qty', span: 'col-span-1 text-right' },
  { label: 'Total Price', span: 'col-span-2 text-right' },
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
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-4 rounded-xl shadow">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Hotel Branch</label>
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
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Date</label>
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

          <form onSubmit={handleSubmit} className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow overflow-hidden">
            {isDateLocked && (
              <div className="m-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl p-3.5 text-xs text-red-700 dark:text-red-300">
                Entries on or before <strong>{lockDate}</strong> have been locked by Admin.
              </div>
            )}

            <div className="hidden lg:grid lg:grid-cols-12 gap-3 bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700 px-4 py-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">
              {HEADERS.map((h) => <div key={h.label} className={h.span}>{h.label}</div>)}
            </div>

            <div>
              {Object.entries(groupedItems).map(([categoryName, categoryItems]) => (
                <div key={categoryName} className="border-b dark:border-neutral-800 last:border-b-0">
                  <div className="px-4 py-2 bg-purple-50/70 dark:bg-purple-950/30 border-b dark:border-neutral-800 text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400">
                    {categoryName}
                  </div>

                  {categoryItems.map((item) => {
                    const id = item.id!;
                    const entry = entries[id] || EMPTY_ENTRY;
                    return (
                      <div key={id} className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center px-4 py-2.5 border-b border-gray-100 dark:border-neutral-800/70 last:border-b-0 hover:bg-gray-50/70 dark:hover:bg-neutral-800/40 text-sm">
                        <div className="lg:col-span-2">
                          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-300">
                            {item.item_code || '—'}
                          </span>
                        </div>

                        <div className="lg:col-span-3 font-medium text-gray-800 dark:text-gray-200">
                          {item.name || item.category}{' '}
                          <span className="text-gray-500 dark:text-gray-400 text-xs font-normal">({item.unit})</span>
                        </div>

                        <div className="lg:col-span-2">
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

                        <div className="lg:col-span-1">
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
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="bg-gray-50 dark:bg-neutral-800/80 border-t dark:border-neutral-700 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-gray-700 dark:text-gray-300">Grand Total:</span>
                <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                  ₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              <button
                type="submit"
                disabled={loading || fetchingExisting || isDateLocked}
                className="sm:w-auto w-full px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:bg-gray-400 dark:disabled:bg-neutral-700 transition cursor-pointer"
              >
                {isDateLocked ? 'Date Locked by Admin' : loading ? 'Saving...' : 'Save & View Report'}
              </button>
            </div>
          </form>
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
