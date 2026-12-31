'use client';

import { FormEvent, useMemo } from 'react';
import { StockEntry } from '@/controllers/useUploadController';

interface GroceryItem {
  id?: string;
  item_code?: string | null;
  category: string;
  name?: string | null;
  unit: string;
}

interface StockEntryTableProps {
  groupedItems: Record<string, GroceryItem[]>;
  searchQuery: string;
  expanded: Record<string, boolean>;
  setExpanded: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  entries: Record<string, StockEntry>;
  grandTotal: number;
  loading: boolean;
  fetchingExisting: boolean;
  lockDate: string;
  isDateLocked: boolean;
  handleFieldChange: (itemId: string, field: keyof StockEntry, value: string) => void;
  handleSubmit: (e: FormEvent) => void;
}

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

export function StockEntryTable({
  groupedItems,
  searchQuery,
  expanded,
  setExpanded,
  entries,
  grandTotal,
  loading,
  fetchingExisting,
  lockDate,
  isDateLocked,
  handleFieldChange,
  handleSubmit,
}: StockEntryTableProps) {
  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const result: [string, GroceryItem[]][] = [];

    for (const [categoryName, categoryItems] of Object.entries(groupedItems)) {
      if (!q) {
        result.push([categoryName, categoryItems]);
        continue;
      }
      if (categoryName.toLowerCase().includes(q)) {
        result.push([categoryName, categoryItems]);
      } else {
        const matchedItems = categoryItems.filter(
          (item) =>
            (item.item_code || '').toLowerCase().includes(q) ||
            (item.name || '').toLowerCase().includes(q)
        );
        if (matchedItems.length > 0) {
          result.push([categoryName, matchedItems]);
        }
      }
    }
    return result;
  }, [groupedItems, searchQuery]);

  const isSearching = searchQuery.trim().length > 0;
  const allExpanded =
    filteredGroups.length > 0 && filteredGroups.every(([cat]) => expanded[cat]);

  const toggleCategory = (categoryName: string) =>
    setExpanded((prev) => ({ ...prev, [categoryName]: !prev[categoryName] }));

  const toggleAll = () =>
    setExpanded(
      allExpanded ? {} : Object.fromEntries(filteredGroups.map(([cat]) => [cat, true]))
    );

  return (
    <>
      {filteredGroups.length > 0 && (
        <div className="flex justify-between items-center mb-2 px-1 text-xs">
          <span className="font-medium text-gray-500 dark:text-gray-400">
            {filteredGroups.length} {filteredGroups.length === 1 ? 'Category' : 'Categories'}
            {!isSearching && ' • Click any category to expand'}
          </span>
          {!isSearching && (
            <button
              type="button"
              onClick={toggleAll}
              className="font-semibold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
            >
              {allExpanded ? 'Collapse All' : 'Expand All'}
            </button>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow overflow-hidden"
      >
        {isDateLocked && (
          <div className="m-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl p-3.5 text-xs text-red-700 dark:text-red-300">
            Entries on or before <strong>{lockDate}</strong> have been locked by Admin.
          </div>
        )}

        <div className="hidden lg:grid lg:grid-cols-12 gap-3 bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700 px-4 py-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">
          {HEADERS.map((h) => (
            <div key={h.label} className={h.span}>
              {h.label}
            </div>
          ))}
        </div>

        {filteredGroups.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500 dark:text-gray-400">
            No items or categories match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div>
            {filteredGroups.map(([categoryName, categoryItems]) => {
              const isOpen = isSearching || !!expanded[categoryName];
              const filledCount = categoryItems.filter((item) => {
                const e = entries[item.id!];
                return e && (Number(e.quantity) > 0 || Number(e.totalPrice) > 0);
              }).length;

              return (
                <div key={categoryName} className="border-b dark:border-neutral-800 last:border-b-0">
                  <button
                    type="button"
                    onClick={() => toggleCategory(categoryName)}
                    className="w-full flex items-center justify-between px-4 py-2.5 bg-purple-50/70 dark:bg-purple-950/30 hover:bg-purple-100/70 dark:hover:bg-purple-950/50 border-b dark:border-neutral-800 text-left transition cursor-pointer select-none"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400">
                      <span
                        className={`text-[10px] text-gray-400 transition-transform ${
                          isOpen ? 'rotate-90 text-purple-600' : ''
                        }`}
                      >
                        ▶
                      </span>
                      {categoryName}
                    </span>

                    <span className="inline-flex items-center gap-2">
                      {filledCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
                          {filledCount} entered
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-100/80 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300">
                        {categoryItems.length} {categoryItems.length === 1 ? 'item' : 'items'}
                      </span>
                    </span>
                  </button>

                  {isOpen &&
                    categoryItems.map((item) => {
                      const id = item.id!;
                      const entry = entries[id] || EMPTY_ENTRY;
                      return (
                        <div
                          key={id}
                          className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center px-4 py-2.5 border-b border-gray-100 dark:border-neutral-800/70 last:border-b-0 hover:bg-gray-50/70 dark:hover:bg-neutral-800/40 text-sm"
                        >
                          <div className="lg:col-span-2">
                            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-300">
                              {item.item_code || '—'}
                            </span>
                          </div>

                          <div className="lg:col-span-3 font-medium text-gray-800 dark:text-gray-200">
                            {item.name || item.category}{' '}
                            <span className="text-gray-500 dark:text-gray-400 text-xs font-normal">
                              ({item.unit})
                            </span>
                          </div>

                          <div className="lg:col-span-2">
                            <label className="block lg:hidden text-xs text-gray-500 mb-0.5">
                              Supplier
                            </label>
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
                            <label className="block lg:hidden text-xs text-gray-500 mb-0.5">
                              Price / Unit
                            </label>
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
                            <label className="block lg:hidden text-xs text-gray-500 mb-0.5">
                              Qty
                            </label>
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
                            <label className="block lg:hidden text-xs text-gray-500 mb-0.5">
                              Total Price
                            </label>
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
              );
            })}
          </div>
        )}

        <div className="bg-gray-50 dark:bg-neutral-800/80 border-t dark:border-neutral-700 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-gray-700 dark:text-gray-300">
              Grand Total:
            </span>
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
  );
}
