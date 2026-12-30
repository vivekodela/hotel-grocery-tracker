'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { AuthService } from '@/services/AuthService';
import { StockService } from '@/services/StockService';
import { BranchesCollection } from '@/models/collections/BranchesCollection';
import { GroceryItemsCollection } from '@/models/collections/GroceryItemsCollection';
import { AppSettingsCollection } from '@/models/collections/AppSettingsCollection';
import { DailyStockCollection } from '@/models/collections/DailyStockCollection';
import { Branch } from '@/models/entities/Branch';
import { GroceryItem } from '@/models/entities/GroceryItem';
import { DailyStock } from '@/models/entities/DailyStock';

export type StockEntry = {
  unitPrice: string;
  quantity: string;
  totalPrice: string;
  supplier: string;
};

export function useUploadController() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [branches, setBranches] = useState<Branch[]>([]);
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [entries, setEntries] = useState<Record<string, StockEntry>>({});
  const [loading, setLoading] = useState(false);
  const [fetchingExisting, setFetchingExisting] = useState(false);
  const [noBranchesAssigned, setNoBranchesAssigned] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [lockDate, setLockDate] = useState('');

  useEffect(() => {
    if (!searchParams.get('date')) {
      setDate(new Date().toLocaleDateString('en-CA'));
    }

    async function init() {
      const session = await AuthService.getCurrentSession();
      if (!session) return;

      setIsAdmin(session.isAdmin);
      const allowedIds = session.userRole?.branchIds ?? [];

      const [savedLock, allBranches, allItems] = await Promise.all([
        AppSettingsCollection.getValue('stock_lock_date'),
        BranchesCollection.getAll(),
        GroceryItemsCollection.getAll(),
      ]);

      if (savedLock) setLockDate(savedLock);

      const filteredBranches = session.isAdmin
        ? allBranches
        : allBranches.filter((b) => b.id && allowedIds.includes(b.id));

      setBranches(filteredBranches);
      if (filteredBranches.length === 0) {
        setNoBranchesAssigned(true);
      } else {
        const paramBranch = searchParams.get('branch');
        const validParam = filteredBranches.some((b) => b.id === paramBranch);
        setSelectedBranch(
          validParam && paramBranch ? paramBranch : (filteredBranches[0].id ?? '')
        );
      }

      const sortedItems = [...allItems].sort(
        (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)
      );
      setItems(sortedItems);
    }
    init();
  }, [searchParams]);

  useEffect(() => {
    if (!selectedBranch || !date) return;

    async function loadExisting() {
      setFetchingExisting(true);
      try {
        const rows = await DailyStockCollection.getByBranchAndDate(selectedBranch, date);
        const map: Record<string, StockEntry> = {};
        for (const row of rows) {
          map[row.itemId] = {
            unitPrice: row.unitPrice ? String(row.unitPrice) : '',
            quantity: row.quantity !== undefined ? String(row.quantity) : '',
            totalPrice: row.totalPrice ? String(row.totalPrice) : '',
            receiptDate: row.receiptDate || '',
            supplier: row.supplier || '',
          };
        }
        setEntries(map);
      } finally {
        setFetchingExisting(false);
      }
    }
    loadExisting();
  }, [selectedBranch, date]);

  const isDateLocked = !isAdmin && Boolean(lockDate) && Boolean(date) && date <= lockDate;

  const minAllowedDate = useMemo(() => {
    if (isAdmin || !lockDate) return undefined;
    const [y, m, d] = lockDate.split('-').map(Number);
    return new Date(y, m - 1, d + 1).toLocaleDateString('en-CA');
  }, [isAdmin, lockDate]);

  const handleFieldChange = (itemId: string, field: keyof StockEntry, rawValue: string) => {
    if (isDateLocked) return;

    const value =
      field === 'supplier'
        ? rawValue
        : rawValue.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');

    setEntries((prev) => {
      const current = prev[itemId] || {
        unitPrice: '',
        quantity: '',
        totalPrice: '',
        receiptDate: '',
        supplier: '',
      };
      const updated = { ...current, [field]: value };

      if (field === 'unitPrice' || field === 'quantity') {
        const p = parseFloat(field === 'unitPrice' ? value : updated.unitPrice);
        const q = parseFloat(field === 'quantity' ? value : updated.quantity);
        if (!isNaN(p) && !isNaN(q)) {
          updated.totalPrice = (p * q).toFixed(2).replace(/\.00$/, '');
        } else if (value === '') {
          updated.totalPrice = '';
        }
      }
      return { ...prev, [itemId]: updated };
    });
  };

  const groupedItems = useMemo(() => {
    return items.reduce<Record<string, GroceryItem[]>>((acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    }, {});
  }, [items]);

  const grandTotal = useMemo(() => {
    return items.reduce((sum, item) => {
      const val = item.id ? parseFloat(entries[item.id]?.totalPrice || '0') : 0;
      return sum + (isNaN(val) ? 0 : val);
    }, 0);
  }, [items, entries]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !selectedBranch || isDateLocked) return;
    setLoading(true);

    try {
      const records = items
        .filter((item) => {
          if (!item.id) return false;
          const entry = entries[item.id];
          return (
            entry &&
            (entry.quantity !== '' ||
              entry.unitPrice !== '' ||
              entry.totalPrice !== '' ||
              entry.receiptDate !== '' ||
              entry.supplier.trim() !== '')
          );
        })
        .map((item) => {
          const entry = entries[item.id!];
          const qty = parseFloat(entry.quantity || '0') || 0;
          const price = parseFloat(entry.unitPrice || '0') || 0;
          const total =
            entry.totalPrice !== '' ? parseFloat(entry.totalPrice) || 0 : price * qty;

          return new DailyStock({
            branch_id: selectedBranch,
            item_id: item.id!,
            unit_price: price,
            quantity: qty,
            total_price: total,
            receipt_date: entry.receiptDate || null,
            supplier: entry.supplier.trim() || null,
            stock_date: date,
          });
        });

      if (records.length === 0) {
        alert('Please enter at least one item before saving.');
        return;
      }

      await StockService.saveDailyEntries(records, date, isAdmin);
      router.push(`/view?branch=${selectedBranch}&date=${date}`);
    } catch (err: any) {
      alert(err?.message || 'Failed to save stock');
    } finally {
      setLoading(false);
    }
  };

  return {
    branches,
    selectedBranch,
    setSelectedBranch,
    date,
    setDate,
    entries,
    loading,
    fetchingExisting,
    noBranchesAssigned,
    lockDate,
    isDateLocked,
    minAllowedDate,
    groupedItems,
    grandTotal,
    handleFieldChange,
    handleSubmit,
  };
}
