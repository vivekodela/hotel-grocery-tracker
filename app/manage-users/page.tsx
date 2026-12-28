'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function ManageUsersPage() {
  const [authorized, setAuthorized] = useState(false);
  const [token, setToken] = useState('');
  const [users, setUsers] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  // Add new user states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  // Edit user states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<'user' | 'admin'>('user');
  const [editPassword, setEditPassword] = useState('');
  const [editBranchIds, setEditBranchIds] = useState<string[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    async function init() {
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

      setToken(session.access_token);
      setAuthorized(true);

      const { data: bData } = await supabase.from('branches').select('*').order('name');
      setBranches(bData || []);

      await fetchUsers(session.access_token);
    }

    init();
  }, []);

  async function fetchUsers(accessToken: string) {
    setLoadingList(true);
    const res = await fetch('/api/admin/users', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await res.json();
    if (res.ok) {
      setUsers(data.users || []);
    } else {
      alert('Failed to load users: ' + (data.error || 'Unknown error'));
    }
    setLoadingList(false);
  }

  const toggleBranch = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((b) => b !== id) : [...list, id]);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);

    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        email,
        password,
        role,
        branch_ids: role === 'admin' ? [] : selectedBranchIds,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      alert('Error creating user: ' + data.error);
    } else {
      setEmail('');
      setPassword('');
      setRole('user');
      setSelectedBranchIds([]);
      await fetchUsers(token);
    }
    setCreating(false);
  };

  const handleSaveEdit = async (user: any) => {
    if (savingEdit) return;
    setSavingEdit(true);

    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        userId: user.id,
        email: user.email,
        role: editRole,
        password: editPassword,
        branch_ids: editRole === 'admin' ? [] : editBranchIds,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      alert('Error updating user: ' + data.error);
    } else {
      setEditingId(null);
      setEditPassword('');
      await fetchUsers(token);
    }
    setSavingEdit(false);
  };

  const handleDeleteUser = async (userId: string, userEmail: string) => {
    if (!confirm(`Delete user "${userEmail}"? They will immediately lose access to the app.`)) {
      return;
    }

    const res = await fetch('/api/admin/users', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ userId }),
    });

    const data = await res.json();
    if (!res.ok) {
      alert('Error deleting user: ' + data.error);
    } else {
      await fetchUsers(token);
    }
  };

  const getBranchNames = (ids: string[]) => {
    if (!ids || ids.length === 0) return 'None assigned';
    return ids
      .map((id) => branches.find((b) => b.id === id)?.name)
      .filter(Boolean)
      .join(', ');
  };

  if (!authorized) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center text-gray-500 dark:text-gray-400">
        Verifying admin access...
      </div>
    );
  }

  return (
    <main className="max-w-3xl mx-auto p-6 space-y-6">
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
        <h1 className="text-xl font-bold dark:text-white">Manage Users</h1>
        <span className="text-xs px-2.5 py-1 rounded bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-semibold">
          Admin
        </span>
      </div>

      {/* Add New Staff User Form */}
      <form
        onSubmit={handleCreateUser}
        className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-6 rounded-xl shadow space-y-4"
      >
        <h2 className="font-semibold text-gray-800 dark:text-gray-200">Create New Staff Account</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="email"
            placeholder="Email (e.g., staff@hotel.com)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
            required
          />
          <input
            type="password"
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
            minLength={6}
            required
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'user' | 'admin')}
            className="border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
          >
            <option value="user">Role: User</option>
            <option value="admin">Role: Admin</option>
          </select>
        </div>

        {/* Multi-Branch Assignment Checkboxes */}
        {role === 'user' && (
          <div className="space-y-2 pt-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Assign Editable Branches
            </label>
            <div className="flex flex-wrap gap-2">
              {branches.map((b) => {
                const checked = selectedBranchIds.includes(b.id);
                return (
                  <label
                    key={b.id}
                    className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg border cursor-pointer transition ${
                      checked
                        ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-200 font-semibold'
                        : 'bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBranch(selectedBranchIds, setSelectedBranchIds, b.id)}
                      className="accent-amber-600"
                    />
                    <span>{b.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={creating}
          className="w-full bg-rose-600 hover:bg-rose-700 text-white font-semibold py-2.5 rounded-lg transition disabled:bg-gray-400 cursor-pointer"
        >
          {creating ? 'Creating User...' : '+ Add User'}
        </button>
      </form>

      {/* Existing Users Table */}
      <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700">
            <tr>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300">Email</th>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300">Role</th>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300">Assigned Branches</th>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loadingList ? (
              <tr>
                <td colSpan={4} className="p-6 text-center text-gray-500 dark:text-gray-400">
                  Loading users...
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isEditing = editingId === u.id;
                return (
                  <tr
                    key={u.id}
                    className="border-b dark:border-neutral-800 last:border-b-0 hover:bg-gray-50 dark:hover:bg-neutral-800/50 align-top"
                  >
                    <td className="p-3.5 text-gray-800 dark:text-gray-200 text-sm">
                      <div>{u.email}</div>
                      {isEditing && (
                        <input
                          type="password"
                          placeholder="New password (optional)"
                          value={editPassword}
                          onChange={(e) => setEditPassword(e.target.value)}
                          className="mt-2 w-full border border-gray-300 dark:border-neutral-700 rounded p-1.5 text-xs bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
                        />
                      )}
                    </td>

                    <td className="p-3.5 text-sm">
                      {isEditing ? (
                        <select
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value as 'user' | 'admin')}
                          className="border border-gray-300 dark:border-neutral-700 rounded p-1.5 text-xs bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
                        >
                          <option value="user">user</option>
                          <option value="admin">admin</option>
                        </select>
                      ) : (
                        <span
                          className={`text-xs px-2 py-0.5 rounded font-semibold uppercase ${
                            u.role === 'admin'
                              ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                              : 'bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-300'
                          }`}
                        >
                          {u.role}
                        </span>
                      )}
                    </td>

                    <td className="p-3.5 text-sm text-gray-600 dark:text-gray-300">
                      {isEditing ? (
                        editRole === 'admin' ? (
                          <span className="text-xs italic text-gray-400">All branches (Admin)</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {branches.map((b) => {
                              const checked = editBranchIds.includes(b.id);
                              return (
                                <label
                                  key={b.id}
                                  className="flex items-center gap-1 text-xs px-2 py-1 rounded border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      toggleBranch(editBranchIds, setEditBranchIds, b.id)
                                    }
                                    className="accent-amber-600"
                                  />
                                  <span>{b.name}</span>
                                </label>
                              );
                            })}
                          </div>
                        )
                      ) : u.role === 'admin' ? (
                        <span className="text-xs italic text-gray-400">All branches</span>
                      ) : (
                        <span className="text-xs">{getBranchNames(u.branch_ids)}</span>
                      )}
                    </td>

                    <td className="p-3.5 text-right space-x-3 whitespace-nowrap">
                      {isEditing ? (
                        <>
                          <button
                            onClick={() => handleSaveEdit(u)}
                            disabled={savingEdit}
                            className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {savingEdit ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            onClick={() => {
                              setEditingId(null);
                              setEditPassword('');
                            }}
                            className="text-xs text-gray-500 dark:text-gray-400 hover:underline font-medium cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => {
                              setEditingId(u.id);
                              setEditRole(u.role);
                              setEditBranchIds(u.branch_ids || []);
                              setEditPassword('');
                            }}
                            className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u.id, u.email)}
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
