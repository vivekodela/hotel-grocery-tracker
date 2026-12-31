'use client';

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

  if (!authorized) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center text-gray-500 dark:text-gray-400">
        Verifying admin access...
      </div>
    );
  }

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-6">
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
          Admin
        </span>
      </div>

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
            placeholder="Sub-type (optional)"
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

      <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow overflow-hidden overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700">
            <tr>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300">Item Code</th>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300">Category</th>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300">Sub-type (Optional)</th>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300">Unit</th>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const id = item.id!;
              const isEditing = editingId === id;
              const displayLabel = `${item.item_code ? `[${item.item_code}] ` : ''}${item.name ? `${item.category} - ${item.name}` : item.category}`;
              return (
                <tr key={id} className="border-b dark:border-neutral-800 last:border-b-0 hover:bg-gray-50 dark:hover:bg-neutral-800/50">
                  <td className="p-3.5 text-sm">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editItemCode}
                        onChange={(e) => setEditItemCode(e.target.value.toUpperCase())}
                        pattern="[A-Za-z0-9-]+"
                        className="w-32 border border-gray-300 dark:border-neutral-700 rounded p-1.5 text-xs font-mono uppercase bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
                      />
                    ) : (
                      <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-300">
                        {item.item_code || '—'}
                      </span>
                    )}
                  </td>
                  <td className="p-3.5 text-sm">
                    {isEditing ? (
                      <input
                        type="text"
                        list="category-suggestions"
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="w-full border border-gray-300 dark:border-neutral-700 rounded p-1.5 text-sm bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
                      />
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                        {item.category}
                      </span>
                    )}
                  </td>
                  <td className="p-3.5 text-gray-800 dark:text-gray-200 font-medium">
                    {isEditing ? (
                      <input
                        type="text"
                        placeholder="Optional"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full border border-gray-300 dark:border-neutral-700 rounded p-1.5 text-sm bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
                      />
                    ) : item.name || <span className="text-xs italic text-gray-400">—</span>}
                  </td>
                  <td className="p-3.5 text-gray-500 dark:text-gray-400 text-sm">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editUnit}
                        onChange={(e) => setEditUnit(e.target.value)}
                        className="w-24 border border-gray-300 dark:border-neutral-700 rounded p-1.5 text-sm bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
                      />
                    ) : item.unit}
                  </td>
                  <td className="p-3.5 text-right space-x-3 whitespace-nowrap">
                    {isEditing ? (
                      <>
                        <button onClick={() => handleSaveEdit(id)} disabled={updatingId === id} className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer disabled:opacity-50">
                          {updatingId === id ? 'Saving...' : 'Save'}
                        </button>
                        <button onClick={() => setEditingId(null)} className="text-xs text-gray-500 dark:text-gray-400 hover:underline font-medium cursor-pointer">
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => startEditing(item)} className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer">
                          Edit
                        </button>
                        <button onClick={() => handleDeleteItem(id, displayLabel)} className="text-xs text-red-600 dark:text-red-400 hover:underline font-medium cursor-pointer">
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
