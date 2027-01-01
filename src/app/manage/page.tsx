'use client';

import { Fragment, useCallback } from 'react';
import Link from 'next/link';
import { useManageGroceriesController } from '@/controllers/useManageGroceriesController';
import { useCategorySearch } from '@/hooks/useCategorySearch';
import {
  SearchInput,
  CategoryListToolbar,
} from '@/views/components/shared/CategoryListControls';

export default function ManageGroceriesPage() {
  const {
    authorized,
    items,
    existingCategories,
    itemCode,
    setItemCode,
    category,
    setCategory,
    name,
    setName,
    unit,
    setUnit,
    saving,
    editingId,
    setEditingId,
    editItemCode,
    setEditItemCode,
    editCategory,
    setEditCategory,
    editName,
    setEditName,
    editUnit,
    setEditUnit,
    updatingId,
    handleAddItem,
    startEditing,
    handleSaveEdit,
    handleDeleteItem,
  } = useManageGroceriesController();

  const getCategory = useCallback(
    (item: (typeof items)[number]) => item.category || 'General',
    []
  );
  const getSortLabel = useCallback(
    (item: (typeof items)[number]) => item.name || item.item_code || '',
    []
  );
  const getSearchText = useCallback(
    (item: (typeof items)[number]) =>
      `${item.item_code || ''} ${item.name || ''} ${item.unit || ''}`,
    []
  );

  const {
    searchQuery,
    setSearchQuery,
    isSearching,
    groups: groupedItems,
    multiItemCats,
    allExpanded,
    isCategoryOpen,
    toggleCategory,
    toggleAll,
  } = useCategorySearch({ items, getCategory, getSortLabel, getSearchText });

  const renderItemRow = (item: (typeof items)[number], singleCategory?: string) => {
    const id = item.id!;
    const isEditing = editingId === id;
    const isSubItem = !singleCategory;
    const displayLabel = `${item.item_code ? `[${item.item_code}] ` : ''}${
      item.name ? `${item.category} - ${item.name}` : item.category
    }`;

    return (
      <tr
        key={id}
        className={`border-b dark:border-neutral-800 last:border-b-0 text-sm transition-colors ${
          isSubItem
            ? 'bg-gray-50/70 dark:bg-neutral-800/40 hover:bg-gray-100/70 dark:hover:bg-neutral-800/60'
            : 'hover:bg-gray-50 dark:hover:bg-neutral-800/50'
        }`}
      >
        <td className={`p-3 whitespace-nowrap ${isSubItem ? 'pl-8' : ''}`}>
          {isEditing ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={editItemCode}
                onChange={(e) => setEditItemCode(e.target.value.toUpperCase())}
                pattern="[A-Za-z0-9-]+"
                placeholder="Code"
                className="w-28 border border-gray-300 dark:border-neutral-700 rounded p-1.5 text-xs font-mono uppercase bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
              />
              <input
                type="text"
                list="category-suggestions"
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                placeholder="Category"
                className="w-40 border border-gray-300 dark:border-neutral-700 rounded p-1.5 text-xs bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
              />
            </div>
          ) : (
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
          )}
        </td>

        <td className="p-3 font-medium text-gray-800 dark:text-gray-200">
          {isEditing ? (
            <input
              type="text"
              placeholder="Sub-type / Item Name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full border border-gray-300 dark:border-neutral-700 rounded p-1.5 text-sm bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
            />
          ) : (
            item.name || <span className="text-xs italic text-gray-400">—</span>
          )}
        </td>

        <td className="p-3 text-gray-500 dark:text-gray-400 text-sm">
          {isEditing ? (
            <input
              type="text"
              value={editUnit}
              onChange={(e) => setEditUnit(e.target.value)}
              className="w-24 border border-gray-300 dark:border-neutral-700 rounded p-1.5 text-sm bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
            />
          ) : (
            item.unit
          )}
        </td>

        <td className="p-3 text-right space-x-3 whitespace-nowrap">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={() => handleSaveEdit(id)}
                disabled={updatingId === id}
                className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer disabled:opacity-50"
              >
                {updatingId === id ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="text-xs text-gray-500 dark:text-gray-400 hover:underline font-medium cursor-pointer"
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => startEditing(item)}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDeleteItem(id, displayLabel)}
                className="text-xs text-red-600 dark:text-red-400 hover:underline font-medium cursor-pointer"
              >
                Delete
              </button>
            </>
          )}
        </td>
      </tr>
    );
  };
  if (!authorized) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center text-gray-500 dark:text-gray-400">
        Verifying admin access...
      </div>
    );
  }

  return (
    <main className="max-w-5xl mx-auto p-6 space-y-6">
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
        <h1 className="text-xl font-bold dark:text-white">Manage Grocery List</h1>
        <span className="text-xs px-2.5 py-1 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-semibold">
          Admin • {items.length} Items
        </span>
      </div>

      {/* Add New Grocery Item Form */}
      <form
        onSubmit={handleAddItem}
        className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-6 rounded-xl shadow space-y-4"
      >
        <h2 className="font-semibold text-gray-800 dark:text-gray-200">Add New Grocery Item</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Item Code * (e.g., MILK-001)"
            value={itemCode}
            onChange={(e) => setItemCode(e.target.value.toUpperCase())}
            pattern="[A-Za-z0-9-]+"
            title="Alphanumeric characters and hyphens only (e.g., MILK-001)"
            className="border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white font-mono text-sm uppercase"
            required
          />
          <div>
            <input
              type="text"
              list="category-suggestions"
              placeholder="Category * (e.g., Chicken)"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
              required
            />
            <datalist id="category-suggestions">
              {[...existingCategories]
                .sort((a, b) => a.localeCompare(b))
                .map((cat) => (
                  <option key={cat} value={cat} />
                ))}
            </datalist>
          </div>
          <input
            type="text"
            placeholder="Sub-type / Item Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
          />
          <input
            type="text"
            placeholder="Unit * (e.g., kg, liters)"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
            required
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2.5 rounded-lg transition disabled:bg-gray-400 cursor-pointer"
        >
          {saving ? 'Adding...' : '+ Add Grocery Item'}
        </button>
      </form>

      {/* Search & Expand All / Collapse All Controls */}
      <div className="space-y-2">
        <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-4 rounded-xl shadow">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by item code, item name, unit, or category..."
          />
        </div>

        <CategoryListToolbar
          categoryCount={groupedItems.length}
          multiItemCount={multiItemCats.length}
          isSearching={isSearching}
          allExpanded={allExpanded}
          onToggleAll={toggleAll}
        />
      </div>

      {/* Grouped Grocery Items Table */}
      <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow overflow-hidden overflow-x-auto">
        {groupedItems.length === 0 ? (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400 text-sm">
            {items.length === 0
              ? 'No grocery items added yet.'
              : `No items or categories match "${searchQuery}".`}
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700">
              <tr>
                <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">
                  Category / Item Code
                </th>
                <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">
                  Sub-type / Item
                </th>
                <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">
                  Unit
                </th>
                <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {groupedItems.map(({ category: catName, items: catItems }) => {
                if (catItems.length === 1) {
                  return renderItemRow(catItems[0], catName);
                }

                const isOpen = isCategoryOpen(catName);
                return (
                  <Fragment key={catName}>
                    <tr
                      onClick={() => toggleCategory(catName)}
                      className="cursor-pointer border-b dark:border-neutral-800 bg-purple-50/50 dark:bg-purple-950/20 hover:bg-purple-100/60 dark:hover:bg-purple-950/40 transition select-none"
                    >
                      <td
                        colSpan={3}
                        className="p-3 text-sm font-bold text-purple-600 dark:text-purple-400 whitespace-nowrap"
                      >
                        <span className="inline-flex items-center gap-2">
                          <span
                            className={`text-xs text-gray-400 transition-transform ${
                              isOpen ? 'rotate-90 text-purple-600' : ''
                            }`}
                          >
                            ▶
                          </span>
                          {catName}
                        </span>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-100/80 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                          {catItems.length} items
                        </span>
                      </td>
                    </tr>

                    {isOpen && catItems.map((item) => renderItemRow(item))}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
