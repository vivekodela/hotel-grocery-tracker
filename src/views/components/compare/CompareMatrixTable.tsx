'use client';

import { Fragment, useCallback, useMemo } from 'react';
import { useCategorySearch } from '@/hooks/useCategorySearch';
import {
  SearchInput,
  CategoryListToolbar,
} from '@/views/components/shared/CategoryListControls';

interface Branch {
  id?: string;
  name: string;
}

interface GroceryItem {
  id?: string;
  item_code?: string | null;
  category: string;
  name?: string | null;
  unit: string;
}

interface StockRow {
  branchId: string;
  itemId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

interface CompareMatrixTableProps {
  items: GroceryItem[];
  selectedBranches: Branch[];
  selectedMonths: string[];
  stockRows: StockRow[];
  branchTotals: { id: string; total: number }[];
  loading: boolean;
}

const formatINR = (val: number) =>
  `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export function CompareMatrixTable({
  items,
  selectedBranches,
  selectedMonths,
  stockRows,
  branchTotals,
  loading,
}: CompareMatrixTableProps) {
  const getCategory = useCallback(
    (item: GroceryItem) => item.category || 'General',
    []
  );
  const getSortLabel = useCallback(
    (item: GroceryItem) => item.name || item.item_code || '',
    []
  );
  const getSearchText = useCallback(
    (item: GroceryItem) => `${item.item_code || ''} ${item.name || ''}`,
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
  } = useCategorySearch({ items, getCategory, getSortLabel, getSearchText });

  const groupedItems = useMemo(
    () =>
      rawGroups.map(({ category, items: sortedItems }) => {
        const branchSums: Record<string, number> = {};
        for (const b of selectedBranches) {
          const bId = b.id!;
          branchSums[bId] = stockRows
            .filter(
              (r) =>
                r.branchId === bId && sortedItems.some((it) => it.id === r.itemId)
            )
            .reduce((sum, r) => sum + r.totalPrice, 0);
        }
        return { category, items: sortedItems, branchSums };
      }),
    [rawGroups, selectedBranches, stockRows]
  );

  const renderItemRow = (item: GroceryItem, singleCategory?: string) => {
    const isSubItem = !singleCategory;

    return (
      <tr
        key={item.id}
        className={`border-b dark:border-neutral-800 last:border-b-0 text-sm transition-colors ${
          isSubItem
            ? 'bg-gray-50/70 dark:bg-neutral-800/40 hover:bg-gray-100/70 dark:hover:bg-neutral-800/60'
            : 'hover:bg-gray-50 dark:hover:bg-neutral-800/50'
        }`}
      >
        <td
          className={`p-3 sticky left-0 z-10 whitespace-nowrap ${
            isSubItem
              ? 'pl-8 bg-gray-50 dark:bg-neutral-900'
              : 'bg-white dark:bg-neutral-900'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {singleCategory ? (
              <span className="text-sm font-bold text-purple-600 dark:text-purple-400">
                {singleCategory}
              </span>
            ) : (
              <span className="text-xs text-gray-400">↳</span>
            )}
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-300">
              {item.item_code || '—'}
            </span>
          </span>
        </td>
        <td className="p-3 font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">
          {item.name || item.category}{' '}
          <span className="text-xs font-normal text-gray-500">({item.unit})</span>
        </td>
        {selectedBranches.map((b) => {
          const matching = stockRows.filter(
            (r) => r.branchId === b.id && r.itemId === item.id
          );
          const totalQty = matching.reduce((s, r) => s + r.quantity, 0);
          const totalCost = matching.reduce((s, r) => s + r.totalPrice, 0);
          const ratePerUnit =
            totalQty > 0 ? totalCost / totalQty : matching[0]?.unitPrice ?? 0;

          return (
            <td
              key={b.id}
              className="p-3 text-right border-l border-gray-100 dark:border-neutral-800/80 whitespace-nowrap"
            >
              {matching.length === 0 || (totalQty === 0 && totalCost === 0) ? (
                <span className="text-xs text-gray-300 dark:text-neutral-700">—</span>
              ) : (
                <div className="inline-flex items-center justify-end gap-1.5 text-xs">
                  <span className="font-bold text-gray-900 dark:text-white">
                    {totalQty} {item.unit}
                  </span>
                  <span className="text-gray-300 dark:text-neutral-700">•</span>
                  <span className="text-gray-500 dark:text-gray-400">
                    ₹{ratePerUnit.toFixed(0)}/{item.unit}
                  </span>
                  <span className="text-gray-300 dark:text-neutral-700">•</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {formatINR(totalCost)}
                  </span>
                </div>
              )}
            </td>
          );
        })}
      </tr>
    );
  };
  if (selectedBranches.length === 0 || selectedMonths.length === 0 || loading) {
    return (
      <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow p-8 text-center text-gray-500 dark:text-gray-400 text-sm">
        {selectedBranches.length === 0
          ? 'Select at least 1 branch above to compare stock.'
          : selectedMonths.length === 0
          ? 'Select at least 1 month above to compare stock.'
          : 'Loading monthly comparison...'}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-4 rounded-xl shadow">
        <SearchInput value={searchQuery} onChange={setSearchQuery} />
      </div>

      <CategoryListToolbar
        categoryCount={groupedItems.length}
        multiItemCount={multiItemCats.length}
        isSearching={isSearching}
        allExpanded={allExpanded}
        onToggleAll={toggleAll}
      />

      <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow overflow-hidden">
        {groupedItems.length === 0 ? (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400 text-sm">
            No items or categories match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700">
                <tr>
                  <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300 sticky left-0 bg-gray-100 dark:bg-neutral-800 z-10">
                    Category / Item Code
                  </th>
                  <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">
                    Item
                  </th>
                  {selectedBranches.map((b) => (
                    <th
                      key={b.id}
                      className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300 text-right border-l border-gray-200 dark:border-neutral-700 whitespace-nowrap"
                    >
                      <div>{b.name}</div>
                      <div className="text-[10px] font-normal text-gray-400 normal-case">
                        Qty • Rate • Total
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groupedItems.map(({ category, items: catItems, branchSums }) => {
                  if (catItems.length === 1) {
                    return renderItemRow(catItems[0], category);
                  }

                  const isOpen = isCategoryOpen(category);
                  return (
                    <Fragment key={category}>
                      <tr
                        onClick={() => toggleCategory(category)}
                        className="cursor-pointer border-b dark:border-neutral-800 bg-purple-50/50 dark:bg-purple-950/20 hover:bg-purple-100/60 dark:hover:bg-purple-950/40 transition select-none"
                      >
                        <td className="p-3 text-sm font-bold text-purple-600 dark:text-purple-400 sticky left-0 bg-purple-50/90 dark:bg-neutral-900 z-10 whitespace-nowrap">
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
                        <td className="p-3 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-100/80 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                            {catItems.length} items
                          </span>
                        </td>
                        {selectedBranches.map((b) => {
                          const sum = branchSums[b.id!] || 0;
                          return (
                            <td
                              key={b.id}
                              className="p-3 text-right border-l border-gray-200/70 dark:border-neutral-800 whitespace-nowrap"
                            >
                              {sum > 0 ? (
                                <span className="text-xs font-bold text-gray-900 dark:text-white">
                                  {formatINR(sum)}
                                </span>
                              ) : (
                                <span className="text-xs text-gray-300 dark:text-neutral-700">
                                  —
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>

                      {isOpen && catItems.map((item) => renderItemRow(item))}
                    </Fragment>
                  );
                })}
              </tbody>
              <tfoot className="bg-gray-50 dark:bg-neutral-800/80 border-t dark:border-neutral-700">
                <tr>
                  <td
                    colSpan={2}
                    className="p-3 text-sm font-bold text-gray-700 dark:text-gray-300 text-right sticky left-0 bg-gray-50 dark:bg-neutral-800 z-10"
                  >
                    Grand Total:
                  </td>
                  {selectedBranches.map((b) => {
                    const tot = branchTotals.find((t) => t.id === b.id)?.total || 0;
                    return (
                      <td
                        key={b.id}
                        className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400 border-l border-gray-200 dark:border-neutral-700 whitespace-nowrap"
                      >
                        {formatINR(tot)}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
