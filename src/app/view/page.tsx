'use client';

import { Fragment, Suspense, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useViewStockController } from '@/controllers/useViewStockController';
import { useCategorySearch } from '@/hooks/useCategorySearch';
import {
  SearchInput,
  CategoryListToolbar,
} from '@/views/components/shared/CategoryListControls';

const HEADERS = [
  { label: 'Category', align: '' },
  { label: 'Item Code', align: '' },
  { label: 'Item', align: '' },
  { label: 'Supplier', align: '' },
  { label: 'Price / Unit', align: 'text-right' },
  { label: 'Qty', align: 'text-right' },
  { label: 'Total', align: 'text-right' },
];

const formatINR = (val: unknown) =>
  `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function StockRow({ row, category, isSubItem = false, showDate = false }: { row: any; category?: string; isSubItem?: boolean; showDate?: boolean }) {
  return (
    <tr className={`border-b dark:border-neutral-800 last:border-b-0 text-sm ${isSubItem ? 'bg-gray-50/70 dark:bg-neutral-800/40' : 'hover:bg-gray-50 dark:hover:bg-neutral-800/50'}`}>
      <td className={isSubItem ? 'p-3 pl-8 text-xs text-gray-400' : 'p-3 text-sm font-bold text-purple-600 dark:text-purple-400'}>
        {isSubItem ? '↳' : category}
      </td>
      {showDate && <td className="p-3 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">{row.stock_date}</td>}
      <td className="p-3">
        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-300">
          {row.grocery_items?.item_code || '—'}
        </span>
      </td>
      <td className="p-3 font-medium text-gray-800 dark:text-gray-200">{row.grocery_items?.name || '—'}</td>
      <td className="p-3 text-xs text-gray-600 dark:text-gray-300">{row.supplier || '—'}</td>
      <td className="p-3 text-right text-gray-600 dark:text-gray-300">{formatINR(row.unit_price)}</td>
      <td className="p-3 text-right font-medium text-gray-900 dark:text-white">
        {row.quantity} <span className="text-xs font-normal text-gray-500">{row.grocery_items?.unit}</span>
      </td>
      <td className={`p-3 text-right text-gray-900 dark:text-white ${isSubItem ? 'font-semibold' : 'font-bold'}`}>
        {formatINR(row.total_price)}
      </td>
    </tr>
  );
}

function StockReport() {
  const { branches, selectedBranch, setSelectedBranch, date, setDate, showFullMonth, setShowFullMonth, stockData, loading, noBranchesAssigned, grandTotal } =
    useViewStockController();

  const getCategory = useCallback((row: any) => row.grocery_items?.category || 'General', []);
  const getSortLabel = useCallback((row: any) => row.grocery_items?.name || row.grocery_items?.item_code || '', []);
  const getSearchText = useCallback(
    (row: any) => `${row.grocery_items?.item_code || ''} ${row.grocery_items?.name || ''} ${row.supplier || ''}`,
    []
  );

  const {
    searchQuery,
    setSearchQuery,
    isSearching,
    groups: rawGroups,
    multiItemCats,
    allExpanded,
    isCategoryOpen,
    toggleCategory,
    toggleAll,
  } = useCategorySearch({ items: stockData, getCategory, getSortLabel, getSearchText });

  const groups = useMemo(
    () =>
      rawGroups.map((g) => ({
        ...g,
        total: g.items.reduce((sum, r) => sum + Number(r.total_price || 0), 0),
      })),
    [rawGroups]
  );

  const filteredTotal = useMemo(
    () => (isSearching ? groups.reduce((sum, g) => sum + g.total, 0) : grandTotal),
    [groups, isSearching, grandTotal]
  );

  return (
    <main className="max-w-5xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <Link href="/" aria-label="Home" className="p-2 rounded-lg border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-gray-600 dark:text-gray-300 hover:text-blue-600 shadow-sm transition">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
        </Link>
        <h1 className="text-xl font-bold dark:text-white">Branch Stock Summary</h1>
        <Link href={`/upload?branch=${selectedBranch}&date=${date}`} className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium">
          Upload / Edit →
        </Link>
      </div>

      {noBranchesAssigned ? (
        <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl p-6 text-center space-y-2">
          <h2 className="font-semibold text-amber-800 dark:text-amber-300">No Branches Assigned</h2>
          <p className="text-sm text-amber-700 dark:text-amber-400">Your account does not have any branches assigned yet. Ask an Admin to assign branches in Manage Users.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-4 rounded-xl shadow">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Hotel Branch</label>
              <select value={selectedBranch} onChange={(e) => setSelectedBranch(e.target.value)} className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white">
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white dark:[color-scheme:dark]" />
            </div>
            <div className="flex items-end">
              <label className="flex w-full items-center justify-between gap-3 rounded-lg border border-gray-200 dark:border-neutral-700 px-3 py-2.5 cursor-pointer">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Show full month records</span>
                <span className="relative inline-flex items-center">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label="Show full month records"
                    checked={showFullMonth}
                    onChange={(e) => setShowFullMonth(e.target.checked)}
                    className="peer sr-only"
                  />
                  <span className="h-6 w-11 rounded-full bg-gray-300 transition-colors peer-checked:bg-blue-600 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600 dark:bg-neutral-600" />
                  <span className="pointer-events-none absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                </span>
              </label>
            </div>
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Code, item, supplier, category..."
            />
          </div>

          {!loading && (
            <CategoryListToolbar
              categoryCount={groups.length}
              multiItemCount={multiItemCats.length}
              isSearching={isSearching}
              allExpanded={allExpanded}
              onToggleAll={toggleAll}
            />
          )}

          <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow overflow-hidden overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700">
                <tr>
                  {HEADERS.map((h, index) => (
                    <Fragment key={h.label}>
                      <th className={`p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300 ${h.align}`}>{h.label}</th>
                      {index === 0 && showFullMonth && (
                        <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">Date</th>
                      )}
                    </Fragment>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading || groups.length === 0 ? (
                  <tr>
                    <td colSpan={showFullMonth ? 8 : 7} className="p-6 text-center text-gray-500 dark:text-gray-400">
                      {loading
                        ? 'Loading stock data...'
                        : stockData.length === 0
                        ? `No stock updated for this branch on ${date}.`
                        : `No items or categories match "${searchQuery}".`}
                    </td>
                  </tr>
                ) : (
                  groups.map(({ category, items, total }) => {
                    if (items.length === 1) return <StockRow key={`${category}-${items[0].stock_date}`} row={items[0]} category={category} showDate={showFullMonth} />;
                    const isOpen = isCategoryOpen(category);
                    return (
                      <Fragment key={category}>
                        <tr onClick={() => toggleCategory(category)} className="cursor-pointer border-b dark:border-neutral-800 hover:bg-purple-50/50 dark:hover:bg-neutral-800/70 transition select-none">
                          <td className="p-3 text-sm font-bold text-purple-600 dark:text-purple-400">
                            <span className="inline-flex items-center gap-2">
                              <span className={`text-xs text-gray-400 transition-transform ${isOpen ? 'rotate-90 text-purple-600' : ''}`}>▶</span>
                              {category}
                            </span>
                          </td>
                          <td className="p-3 text-xs text-gray-500 dark:text-gray-400" colSpan={showFullMonth ? 6 : 5}>
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">{items.length} items</span>
                            <span className="ml-2 text-gray-400">{isOpen ? 'Click to collapse' : 'Click to expand'}</span>
                          </td>
                          <td className="p-3 text-right text-sm font-bold text-gray-900 dark:text-white">{formatINR(total)}</td>
                        </tr>
                        {isOpen && items.map((row, i) => <StockRow key={`${category}-${row.stock_date}-${i}`} row={row} isSubItem showDate={showFullMonth} />)}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
              {groups.length > 0 && (
                <tfoot className="bg-gray-50 dark:bg-neutral-800/80 border-t dark:border-neutral-700">
                  <tr>
                    <td colSpan={showFullMonth ? 7 : 6} className="p-3 text-sm font-bold text-gray-700 dark:text-gray-300 text-right">
                      {isSearching ? 'Filtered Total:' : showFullMonth ? 'Month Total:' : 'Grand Total:'}
                    </td>
                    <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400">{formatINR(filteredTotal)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </>
      )}
    </main>
  );
}

export default function ViewStockPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center dark:text-gray-400">Loading report...</div>}>
      <StockReport />
    </Suspense>
  );
}
