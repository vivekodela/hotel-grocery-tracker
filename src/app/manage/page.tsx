'use client';

import { Fragment, useMemo, useState } from 'react';
import Link from 'next/link';
import { useManageGroceriesController } from '@/controllers/useManageGroceriesController';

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

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');

  const groupedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<string, typeof items>();

    for (const item of items) {
      const cat = item.category || 'General';
      if (q) {
        const matchesCat = cat.toLowerCase().includes(q);
        const matchesItem =
          (item.item_code || '').toLowerCase().includes(q) ||
          (item.name || '').toLowerCase().includes(q) ||
          (item.unit || '').toLowerCase().includes(q);
        if (!matchesCat && !matchesItem) continue;
      }
      const list = map.get(cat) ?? [];
      list.push(item);
      map.set(cat, list);
    }

    return Array.from(map.entries());
  }, [items, searchQuery]);

  const isSearching = searchQuery.trim().length > 0;
  const allExpanded =
    groupedItems.length > 0 && groupedItems.every(([cat]) => expanded[cat]);

  const toggleCategory = (cat: string) =>
    setExpanded((prev) => ({ ...prev, [cat]: !prev[cat] }));

  const toggleAllCategories = () =>
    setExpanded(
      allExpanded ? {} : Object.fromEntries(groupedItems.map(([cat]) => [cat, true]))
    );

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
      <form onSubmit={handleAddItem} className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-6 rounded-xl shadow space-y-4">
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
              {existingCategories.map((cat) => <option key={cat} value={cat} />)}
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
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            Search Item / Category
          </label>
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
              placeholder="Search by item code, item name, unit, or category..."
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

        {groupedItems.length > 0 && (
          <div className="flex justify-between items-center px-1 text-xs">
            <span className="font-medium text-gray-500 dark:text-gray-400">
              {groupedItems.length} {groupedItems.length === 1 ? 'Category' : 'Categories'}
              {!isSearching && ' • Click any category to expand'}
            </span>
            {!isSearching && (
              <button
                type="button"
                onClick={toggleAllCategories}
                className="font-semibold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
              >
                {allExpanded ? 'Collapse All' : 'Expand All'}
              </button>
            )}
          </div>
        )}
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
                <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">Category / Item Code</th>
                <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">Sub-type / Item</th>
                <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">Unit</th>
                <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {groupedItems.map(([catName, catItems]) => {
                const isOpen = isSearching || !!expanded[catName];
                return (
                  <Fragment key={catName}>
                    {/* Category Header Row */}
                    <tr
                      onClick={() => toggleCategory(catName)}
                      className="cursor-pointer border-b dark:border-neutral-800 bg-purple-50/50 dark:bg-purple-950/20 hover:bg-purple-100/60 dark:hover:bg-purple-950/40 transition select-none"
                    >
                      <td colSpan={3} className="p-3 text-sm font-bold text-purple-600 dark:text-purple-400 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          <span className={`text-xs text-gray-400 transition-transform ${isOpen ? 'rotate-90 text-purple-600' : ''}`}>
                            ▶
                          </span>
                          {catName}
                        </span>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-100/80 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                          {catItems.length} {catItems.length === 1 ? 'item' : 'items'}
                        </span>
                      </td>
                    </tr>

                    {/* Expanded Item Rows */}
                    {isOpen &&
                      catItems.map((item) => {
                        const id = item.id!;
                        const isEditing = editingId === id;
                        const displayLabel = `${item.item_code ? `[${item.item_code}] ` : ''}${
                          item.name ? `${item.category} - ${item.name}` : item.category
                        }`;

                        return (
                          <tr
                            key={id}
                            className="border-b dark:border-neutral-800 last:border-b-0 bg-gray-50/70 dark:bg-neutral-800/40 hover:bg-gray-100/70 dark:hover:bg-neutral-800/60 text-sm transition-colors"
                          >
                            <td className="p-3 pl-8 whitespace-nowrap">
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
                                  <span className="text-xs text-gray-400">↳</span>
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
                      })}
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
