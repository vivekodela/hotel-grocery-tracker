'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function ManageGroceriesPage() {
  const [authorized, setAuthorized] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [saving, setSaving] = useState(false);

  // Inline edit states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editUnit, setEditUnit] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    async function verifyAdminAndLoad() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        window.location.href = '/login';
        return;
      }

      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (roleData?.role !== 'admin') {
        window.location.href = '/';
        return;
      }

      setAuthorized(true);
      loadItems();
    }

    verifyAdminAndLoad();
  }, []);

  async function loadItems() {
    const { data } = await supabase.from('grocery_items').select('*').order('name');
    setItems(data || []);
  }

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !unit.trim() || saving) return;
    setSaving(true);

    const { error } = await supabase
      .from('grocery_items')
      .insert([{ name: name.trim(), unit: unit.trim() }]);

    if (error) {
      alert('Error adding item: ' + error.message);
    } else {
      setName('');
      setUnit('');
      await loadItems();
    }
    setSaving(false);
  };

  const startEditing = (item: any) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditUnit(item.unit);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditName('');
    setEditUnit('');
  };

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim() || !editUnit.trim() || updatingId) return;
    setUpdatingId(id);

    const { error } = await supabase
      .from('grocery_items')
      .update({ name: editName.trim(), unit: editUnit.trim() })
      .eq('id', id);

    if (error) {
      alert('Error updating item: ' + error.message);
    } else {
      setEditingId(null);
      await loadItems();
    }
    setUpdatingId(null);
  };

  const handleDeleteItem = async (id: string, itemName: string) => {
    if (!confirm(`Delete "${itemName}"? Note: Items already used in daily stock records cannot be deleted.`)) {
      return;
    }

    const { error } = await supabase.from('grocery_items').delete().eq('id', id);
    if (error) {
      alert('Cannot delete item: ' + error.message);
    } else {
      await loadItems();
    }
  };

  if (!authorized) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center text-gray-500 dark:text-gray-400">
        Verifying admin access...
      </div>
    );
  }

  return (
    <main className="max-w-2xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <Link
          href="/"
          aria-label="Home"
          title="Home"
          className="p-2 rounded-lg border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-700 shadow-sm transition"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
            />
          </svg>
        </Link>
        <h1 className="text-xl font-bold dark:text-white">Manage Grocery List</h1>
        <span className="text-xs px-2.5 py-1 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-semibold">
          Admin
        </span>
      </div>

      {/* Add New Grocery Item Form */}
      <form
        onSubmit={handleAddItem}
        className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-6 rounded-xl shadow space-y-4"
      >
        <h2 className="font-semibold text-gray-800 dark:text-gray-200">Add New Grocery Item</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Item name (e.g., Wheat Flour)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="md:col-span-2 border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
            required
          />
          <input
            type="text"
            placeholder="Unit (e.g., kg, liters)"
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

      {/* Current Grocery Items List */}
      <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700">
            <tr>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300">Item Name</th>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300">Unit</th>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <tr
                  key={item.id}
                  className="border-b dark:border-neutral-800 last:border-b-0 hover:bg-gray-50 dark:hover:bg-neutral-800/50"
                >
                  <td className="p-3.5 text-gray-800 dark:text-gray-200">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full border border-gray-300 dark:border-neutral-700 rounded p-1.5 text-sm bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
                      />
                    ) : (
                      item.name
                    )}
                  </td>

                  <td className="p-3.5 text-gray-500 dark:text-gray-400 text-sm">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editUnit}
                        onChange={(e) => setEditUnit(e.target.value)}
                        className="w-28 border border-gray-300 dark:border-neutral-700 rounded p-1.5 text-sm bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
                      />
                    ) : (
                      item.unit
                    )}
                  </td>

                  <td className="p-3.5 text-right space-x-3 whitespace-nowrap">
                    {isEditing ? (
                      <>
                        <button
                          onClick={() => handleSaveEdit(item.id)}
                          disabled={updatingId === item.id}
                          className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {updatingId === item.id ? 'Saving...' : 'Save'}
                        </button>
                        <button
                          onClick={cancelEditing}
                          className="text-xs text-gray-500 dark:text-gray-400 hover:underline font-medium cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => startEditing(item)}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteItem(item.id, item.name)}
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
          </tbody>
        </table>
      </div>
    </main>
  );
}
