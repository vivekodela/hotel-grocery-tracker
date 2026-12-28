'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function ManageBranchesPage() {
  const [authorized, setAuthorized] = useState(false);
  const [branches, setBranches] = useState<any[]>([]);
  const [branchName, setBranchName] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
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
      await loadBranches();
    }

    verifyAdminAndLoad();
  }, []);

  async function loadBranches() {
    const { data } = await supabase.from('branches').select('*').order('name');
    setBranches(data || []);
  }

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim() || saving) return;
    setSaving(true);

    const { error } = await supabase
      .from('branches')
      .insert([{ name: branchName.trim() }]);

    if (error) {
      alert('Error adding branch: ' + error.message);
    } else {
      setBranchName('');
      await loadBranches();
    }
    setSaving(false);
  };

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim() || updatingId) return;
    setUpdatingId(id);

    const { error } = await supabase
      .from('branches')
      .update({ name: editName.trim() })
      .eq('id', id);

    if (error) {
      alert('Error updating branch: ' + error.message);
    } else {
      setEditingId(null);
      await loadBranches();
    }
    setUpdatingId(null);
  };

  const handleDeleteBranch = async (id: string, name: string) => {
    if (!confirm(`Delete branch "${name}"? Note: Branches with existing daily stock records cannot be deleted.`)) {
      return;
    }

    const { error } = await supabase.from('branches').delete().eq('id', id);
    if (error) {
      alert('Cannot delete branch: ' + error.message);
    } else {
      await loadBranches();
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
        <h1 className="text-xl font-bold dark:text-white">Manage Branches</h1>
        <span className="text-xs px-2.5 py-1 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-semibold">
          Admin
        </span>
      </div>

      <form
        onSubmit={handleAddBranch}
        className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-6 rounded-xl shadow space-y-4"
      >
        <h2 className="font-semibold text-gray-800 dark:text-gray-200">Add New Hotel Branch</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Branch name (e.g., Banjara Hills Branch)"
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
            className="flex-1 border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
            required
          />
          <button
            type="submit"
            disabled={saving}
            className="bg-amber-600 hover:bg-amber-700 text-white font-semibold px-6 py-2.5 rounded-lg transition disabled:bg-gray-400 cursor-pointer"
          >
            {saving ? 'Adding...' : '+ Add Branch'}
          </button>
        </div>
      </form>

      <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700">
            <tr>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Branch Name
              </th>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {branches.length === 0 ? (
              <tr>
                <td colSpan={2} className="p-6 text-center text-gray-500 dark:text-gray-400">
                  No branches added yet.
                </td>
              </tr>
            ) : (
              branches.map((branch) => {
                const isEditing = editingId === branch.id;
                return (
                  <tr
                    key={branch.id}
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
                        branch.name
                      )}
                    </td>

                    <td className="p-3.5 text-right space-x-3 whitespace-nowrap">
                      {isEditing ? (
                        <>
                          <button
                            onClick={() => handleSaveEdit(branch.id)}
                            disabled={updatingId === branch.id}
                            className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {updatingId === branch.id ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="text-xs text-gray-500 dark:text-gray-400 hover:underline font-medium cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => {
                              setEditingId(branch.id);
                              setEditName(branch.name);
                            }}
                            className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteBranch(branch.id, branch.name)}
                            className="text-xs text-red-600 dark:text-red-400 hover:underline font-medium cursor-pointer"
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
