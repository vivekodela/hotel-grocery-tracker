'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { AuthService } from '@/services/AuthService';
import { GroceryItemsCollection } from '@/models/collections/GroceryItemsCollection';
import { GroceryItem } from '@/models/entities/GroceryItem';

const normalizeItemCode = (value: string) =>
  value.toUpperCase().replace(/[^A-Z0-9-]/g, '').trim();

export function useManageGroceriesController() {
  const [authorized, setAuthorized] = useState(false);
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [itemCode, setItemCode] = useState('');
  const [category, setCategory] = useState('');
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editItemCode, setEditItemCode] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editName, setEditName] = useState('');
  const [editUnit, setEditUnit] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    const allItems = await GroceryItemsCollection.getAll();
    const sorted = [...allItems].sort(
      (a, b) =>
        (a.item_code || '').localeCompare(b.item_code || '') ||
        a.category.localeCompare(b.category) ||
        (a.name || '').localeCompare(b.name || '')
    );
    setItems(sorted);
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
      await loadItems();
    }
    verifyAdminAndLoad();
  }, [loadItems]);

  const existingCategories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category).filter(Boolean))),
    [items]
  );

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = normalizeItemCode(itemCode);
    if (!cleanCode || !category.trim() || !unit.trim() || saving) return;

    if (items.some((i) => (i.item_code || '').toUpperCase() === cleanCode)) {
      alert(`Item Code "${cleanCode}" already exists. Please enter a unique code.`);
      return;
    }

    setSaving(true);
    try {
      await GroceryItemsCollection.upsert(
        new GroceryItem({
          item_code: cleanCode,
          category: category.trim(),
          name: name.trim() || null,
          brand: null,
          unit: unit.trim(),
        })
      );
      setItemCode('');
      setName('');
      setUnit('');
      await loadItems();
    } catch (err: any) {
      alert('Error adding item: ' + (err?.message || 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (item: GroceryItem) => {
    setEditingId(item.id ?? null);
    setEditItemCode(item.item_code || '');
    setEditCategory(item.category || '');
    setEditName(item.name || '');
    setEditUnit(item.unit);
  };

  const handleSaveEdit = async (id: string) => {
    const cleanEditCode = normalizeItemCode(editItemCode);
    if (!cleanEditCode || !editCategory.trim() || !editUnit.trim() || updatingId) return;

    if (items.some((i) => i.id !== id && (i.item_code || '').toUpperCase() === cleanEditCode)) {
      alert(`Item Code "${cleanEditCode}" is already assigned to another item.`);
      return;
    }

    setUpdatingId(id);
    try {
      await GroceryItemsCollection.upsert(
        new GroceryItem({
          id,
          item_code: cleanEditCode,
          category: editCategory.trim(),
          name: editName.trim() || null,
          brand: null,
          unit: editUnit.trim(),
        })
      );
      setEditingId(null);
      await loadItems();
    } catch (err: any) {
      alert('Error updating item: ' + (err?.message || 'Unknown error'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteItem = async (id: string, label: string) => {
    if (!confirm(`Delete "${label}"? Items used in existing stock records cannot be deleted.`)) {
      return;
    }
    try {
      await GroceryItemsCollection.deleteById(id);
      await loadItems();
    } catch (err: any) {
      alert('Cannot delete item: ' + (err?.message || 'Unknown error'));
    }
  };

  return {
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
  };
}
