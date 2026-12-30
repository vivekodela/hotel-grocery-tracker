'use client';

import { useState, useEffect, useMemo } from 'react';
import { AuthService } from '@/services/AuthService';
import { BranchesCollection } from '@/models/collections/BranchesCollection';
import { GroceryItemsCollection } from '@/models/collections/GroceryItemsCollection';
import { DailyStockCollection } from '@/models/collections/DailyStockCollection';
import { Branch } from '@/models/entities/Branch';
import { GroceryItem } from '@/models/entities/GroceryItem';
import { DailyStock } from '@/models/entities/DailyStock';

export function useCompareController() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
  const [past30Days, setPast30Days] = useState<string[]>([]);
  const [dateFilter, setDateFilter] = useState<string>('ALL_30_DAYS');
  const [stockRows, setStockRows] = useState<DailyStock[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const days: string[] = [];
    for (let i = 0; i < 30; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d.toLocaleDateString('en-CA'));
    }
    setPast30Days(days);

    async function init() {
      const session = await AuthService.getCurrentSession();
      if (!session) return;

      const [allBranches, allItems] = await Promise.all([
        BranchesCollection.getAll(),
        GroceryItemsCollection.getAll(),
      ]);

      const allowedIds = session.userRole?.branchIds ?? [];
      const accessibleBranches = session.isAdmin
        ? allBranches
        : allBranches.filter((b) => b.id && allowedIds.includes(b.id));

      setBranches(accessibleBranches);
      setItems(allItems);
      setSelectedBranchIds(
        accessibleBranches.slice(0, 5).map((b) => b.id!).filter(Boolean)
      );
    }
    init();
  }, []);

  useEffect(() => {
    if (selectedBranchIds.length === 0 || past30Days.length === 0) {
      setStockRows([]);
      return;
    }

    async function loadComparisonData() {
      setLoading(true);
      try {
        const oldestDate = past30Days[past30Days.length - 1];
        const newestDate = past30Days[0];
        const rows = await DailyStockCollection.getByDateRange(
          oldestDate,
          newestDate,
          selectedBranchIds
        );
        setStockRows(rows);
      } finally {
        setLoading(false);
      }
    }
    loadComparisonData();
  }, [selectedBranchIds, past30Days]);

  const toggleBranch = (id: string) => {
    if (selectedBranchIds.includes(id)) {
      setSelectedBranchIds(selectedBranchIds.filter((b) => b !== id));
    } else {
      if (selectedBranchIds.length >= 5) {
        alert('You can compare a maximum of 5 branches at once.');
        return;
      }
      setSelectedBranchIds([...selectedBranchIds, id]);
    }
  };

  const activeRows = useMemo(
    () =>
      dateFilter === 'ALL_30_DAYS'
        ? stockRows
        : stockRows.filter((r) => r.stockDate === dateFilter),
    [stockRows, dateFilter]
  );

  const selectedBranches = useMemo(
    () =>
      selectedBranchIds
        .map((id) => branches.find((b) => b.id === id))
        .filter((b): b is Branch => Boolean(b)),
    [selectedBranchIds, branches]
  );

  const branchTotals = useMemo(
    () =>
      selectedBranches.map((b) => ({
        id: b.id!,
        total: activeRows
          .filter((r) => r.branchId === b.id)
          .reduce((sum, r) => sum + r.totalPrice, 0),
      })),
    [selectedBranches, activeRows]
  );

  const maxBranchTotal = useMemo(
    () => Math.max(...branchTotals.map((b) => b.total), 1),
    [branchTotals]
  );

  return {
    branches,
    items,
    selectedBranchIds,
    past30Days,
    dateFilter,
    setDateFilter,
    stockRows,
    activeRows,
    selectedBranches,
    branchTotals,
    maxBranchTotal,
    loading,
    toggleBranch,
  };
}
