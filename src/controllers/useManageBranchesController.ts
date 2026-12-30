'use client';

import { useState, useEffect, useCallback } from 'react';
import { AuthService } from '@/services/AuthService';
import { BranchesCollection } from '@/models/collections/BranchesCollection';
import { Branch } from '@/models/entities/Branch';

export function useManageBranchesController() {
  const [authorized, setAuthorized] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchName, setBranchName] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadBranches = useCallback(async () => {
    const allBranches = await BranchesCollection.getAll();
    setBranches(allBranches);
  }, []);

  useEffect(() => {
    async function verifyAdminAndLoad() {
      const session = await AuthService.getCurrentSession();
      if (!session) {
        window.location.href = '/login';
        return;
      }
      if (!session.isAdmin) {
        window.location.href = '/';
        return;
      }
      setAuthorized(true);
      await loadBranches();
    }
    verifyAdminAndLoad();
  }, [loadBranches]);

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim() || saving) return;
    setSaving(true);
    try {
      await BranchesCollection.upsert(new Branch({ name: branchName.trim() }));
      setBranchName('');
      await loadBranches();
    } catch (err: any) {
      alert('Error adding branch: ' + (err?.message || 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim() || updatingId) return;
    setUpdatingId(id);
    try {
      await BranchesCollection.upsert(new Branch({ id, name: editName.trim() }));
      setEditingId(null);
      await loadBranches();
    } catch (err: any) {
      alert('Error updating branch: ' + (err?.message || 'Unknown error'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteBranch = async (id: string, name: string) => {
    if (
      !confirm(
        `Delete branch "${name}"? Note: Branches with existing daily stock records cannot be deleted.`
      )
    ) {
      return;
    }
    try {
      await BranchesCollection.deleteById(id);
      await loadBranches();
    } catch (err: any) {
      alert('Cannot delete branch: ' + (err?.message || 'Unknown error'));
    }
  };

  return {
    authorized,
    branches,
    branchName,
    setBranchName,
    saving,
    editingId,
    setEditingId,
    editName,
    setEditName,
    updatingId,
    handleAddBranch,
    handleSaveEdit,
    handleDeleteBranch,
  };
}
