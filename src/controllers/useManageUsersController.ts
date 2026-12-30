'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { AuthService } from '@/services/AuthService';
import { BranchesCollection } from '@/models/collections/BranchesCollection';
import { Branch } from '@/models/entities/Branch';

export interface ManagedUser {
  id: string;
  email: string;
  role: 'user' | 'admin';
  branch_ids: string[];
}

export function useManageUsersController() {
  const [authorized, setAuthorized] = useState(false);
  const [token, setToken] = useState('');
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<'user' | 'admin'>('user');
  const [editPassword, setEditPassword] = useState('');
  const [editBranchIds, setEditBranchIds] = useState<string[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchUsers = useCallback(async (accessToken: string) => {
    setLoadingList(true);
    try {
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users || []);
      } else {
        alert('Failed to load users: ' + (data.error || 'Unknown error'));
      }
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    async function init() {
      const sessionState = await AuthService.getCurrentSession();
      if (!sessionState) {
        window.location.href = '/login';
        return;
      }
      if (!sessionState.isAdmin) {
        window.location.href = '/';
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token ?? '';
      setToken(accessToken);
      setAuthorized(true);

      const allBranches = await BranchesCollection.getAll();
      setBranches(allBranches);
      await fetchUsers(accessToken);
    }
    init();
  }, [fetchUsers]);

  const toggleBranch = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((b) => b !== id) : [...list, id]);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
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
    } finally {
      setCreating(false);
    }
  };

  const handleSaveEdit = async (user: ManagedUser) => {
    if (savingEdit) return;
    setSavingEdit(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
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
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteUser = async (userId: string, userEmail: string) => {
    if (!confirm(`Delete user "${userEmail}"? They will immediately lose access to the app.`)) return;
    const res = await fetch('/api/admin/users', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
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
    return ids.map((id) => branches.find((b) => b.id === id)?.name).filter(Boolean).join(', ');
  };

  return {
    authorized,
    users,
    branches,
    loadingList,
    email,
    setEmail,
    password,
    setPassword,
    role,
    setRole,
    selectedBranchIds,
    setSelectedBranchIds,
    creating,
    editingId,
    setEditingId,
    editRole,
    setEditRole,
    editPassword,
    setEditPassword,
    editBranchIds,
    setEditBranchIds,
    savingEdit,
    toggleBranch,
    handleCreateUser,
    handleSaveEdit,
    handleDeleteUser,
    getBranchNames,
  };
}
