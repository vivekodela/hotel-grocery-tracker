'use client';

import { Fragment, Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useViewStockController } from '@/controllers/useViewStockController';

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

function StockRow({ row, category, isSubItem = false }: { row: any; category?: string; isSubItem?: boolean }) {
  return (
    <tr className={`border-b dark:border-neutral-800 last:border-b-0 text-sm ${isSubItem ? 'bg-gray-50/70 dark:bg-neutral-800/40' : 'hover:bg-gray-50 dark:hover:bg-neutral-800/50'}`}>
      <td className={isSubItem ? 'p-3 pl-8 text-xs text-gray-400' : 'p-3 text-sm font-bold text-purple-600 dark:text-purple-400'}>
        {isSubItem ? '↳' : category}
      </td>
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
  const { branches, selectedBranch, setSelectedBranch, date, setDate, stockData, loading, noBranchesAssigned, grandTotal } =
    useViewStockController();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');

  const groups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<string, { category: string; items: typeof stockData; total: number }>();

    for (const row of stockData) {
      const cat = row.grocery_items?.category || 'General';
      if (q) {
        const matchesCat = cat.toLowerCase().includes(q);
        const matchesRow =
          (row.grocery_items?.item_code || '').toLowerCase().includes(q) ||
          (row.grocery_items?.name || '').toLowerCase().includes(q) ||
          (row.supplier || '').toLowerCase().includes(q);
        if (!matchesCat && !matchesRow) continue;
      }

      const entry = map.get(cat) ?? { category: cat, items: [], total: 0 };
      entry.items.push(row);
      entry.total += Number(row.total_price || 0);
      map.set(cat, entry);
    }

    return Array.from(map.values())
      .sort((a, b) => a.category.localeCompare(b.category))
      .map((g) => ({
        ...g,
        items: [...g.items].sort((a, b) =>
          (a.grocery_items?.name || a.grocery_items?.item_code || '').localeCompare(
            b.grocery_items?.name || b.grocery_items?.item_code || ''
          )
        ),
      }));
  }, [stockData, searchQuery]);

  const isSearching = searchQuery.trim().length > 0;
  const filteredTotal = useMemo(
    () => (isSearching ? groups.reduce((sum, g) => sum + g.total, 0) : grandTotal),
    [groups, isSearching, grandTotal]
  );

  const multiItemCats = groups.filter((g) => g.items.length > 1).map((g) => g.category);
  const allExpanded = multiItemCats.length > 0 && multiItemCats.every((c) => expanded[c]);

  const toggleAll = () =>
    setExpanded(allExpanded ? {} : Object.fromEntries(multiItemCats.map((c) => [c, true])));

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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-4 rounded-xl shadow">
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
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Search Item / Category</label>
              <div className="relative">
                <svg
                  className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z" />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Code, item, supplier, category..."
                  className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg pl-9 pr-8 py-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white text-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          </div>

          {!loading && groups.length > 0 && (
            <div className="flex justify-between items-center mb-2 px-1 text-xs">
              <span className="font-medium text-gray-500 dark:text-gray-400">
                {groups.length} {groups.length === 1 ? 'Category' : 'Categories'}
                {!isSearching && multiItemCats.length > 0 && ' • Click multi-item rows to expand'}
              </span>
              {!isSearching && multiItemCats.length > 0 && (
                <button type="button" onClick={toggleAll} className="font-semibold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer">
                  {allExpanded ? 'Collapse All' : 'Expand All'}
                </button>
              )}
            </div>
          )}

          <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow overflow-hidden overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700">
                <tr>
                  {HEADERS.map((h) => (
                    <th
                      key={h.label}
                      className={`p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300 ${h.align}`}
                    >
                      {h.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading || groups.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-gray-500 dark:text-gray-400">
                      {loading
                        ? 'Loading stock data...'
                        : stockData.length === 0
                        ? `No stock updated for this branch on ${date}.`
                        : `No items or categories match "${searchQuery}".`}
                    </td>
                  </tr>
                ) : (
                  groups.map(({ category, items, total }) => {
                    if (items.length === 1) {
                      return <StockRow key={category} row={items[0]} category={category} />;
                    }
                    const isOpen = isSearching || !!expanded[category];
                    return (
                      <Fragment key={category}>
                        <tr
                          onClick={() => setExpanded((p) => ({ ...p, [category]: !p[category] }))}
                          className="cursor-pointer border-b dark:border-neutral-800 hover:bg-purple-50/50 dark:hover:bg-neutral-800/70 transition select-none"
                        >
                          <td className="p-3 text-sm font-bold text-purple-600 dark:text-purple-400">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className={`text-xs text-gray-400 transition-transform ${
                                  isOpen ? 'rotate-90 text-purple-600' : ''
                                }`}
                              >
                                ▶
                              </span>
                              {category}
                            </span>
                          </td>
                          <td className="p-3 text-xs text-gray-500 dark:text-gray-400" colSpan={5}>
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                              {items.length} items
                            </span>
                            <span className="ml-2 text-gray-400">
                              {isOpen ? 'Click to collapse' : 'Click to expand'}
                            </span>
                          </td>
                          <td className="p-3 text-right text-sm font-bold text-gray-900 dark:text-white">
                            {formatINR(total)}
                          </td>
                        </tr>
                        {isOpen &&
                          items.map((row, i) => <StockRow key={`${category}-${i}`} row={row} isSubItem />)}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
              {groups.length > 0 && (
                <tfoot className="bg-gray-50 dark:bg-neutral-800/80 border-t dark:border-neutral-700">
                  <tr>
                    <td colSpan={6} className="p-3 text-sm font-bold text-gray-700 dark:text-gray-300 text-right">
                      {isSearching ? 'Filtered Total:' : 'Grand Total:'}
                    </td>
                    <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                      {formatINR(filteredTotal)}
                    </td>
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
