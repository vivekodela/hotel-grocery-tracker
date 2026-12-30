'use client';

import { useState, useEffect, useMemo } from 'react';
import { AuthService } from '@/services/AuthService';
import { BranchesCollection } from '@/models/collections/BranchesCollection';
import { GroceryItemsCollection } from '@/models/collections/GroceryItemsCollection';
import { DailyStockCollection } from '@/models/collections/DailyStockCollection';
import { Branch } from '@/models/entities/Branch';
import { GroceryItem } from '@/models/entities/GroceryItem';
import { DailyStock } from '@/models/entities/DailyStock';

export interface MonthOption {
  value: string;
  label: string;
}

export function useCompareController() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
  const [past12Months, setPast12Months] = useState<MonthOption[]>([]);
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [stockRows, setStockRows] = useState<DailyStock[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const now = new Date();
    const monthsList: MonthOption[] = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      return {
        value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      };
    });

    setPast12Months(monthsList);
    if (monthsList.length > 0) setSelectedMonths([monthsList[0].value]);

    async function init() {
      const session = await AuthService.getCurrentSession();
      if (!session) return;

      const [allBranches, allItems] = await Promise.all([
        BranchesCollection.getAll(),
        GroceryItemsCollection.getAll(),
      ]);

      const allowedIds = session.userRole?.branchIds ?? [];
      const accessible = session.isAdmin
        ? allBranches
        : allBranches.filter((b) => b.id && allowedIds.includes(b.id));

      setBranches(accessible);
      setItems(allItems);
      setSelectedBranchIds(accessible.slice(0, 5).map((b) => b.id!).filter(Boolean));
    }
    init();
  }, []);

  useEffect(() => {
    if (selectedBranchIds.length === 0 || selectedMonths.length === 0) {
      setStockRows([]);
      return;
    }

    async function loadComparisonData() {
      setLoading(true);
      try {
        const sorted = [...selectedMonths].sort();
        const [lastYear, lastMon] = sorted[sorted.length - 1].split('-').map(Number);
        const lastDay = new Date(lastYear, lastMon, 0).getDate();

        const fromDate = `${sorted[0]}-01`;
        const toDate = `${sorted[sorted.length - 1]}-${String(lastDay).padStart(2, '0')}`;

        const rawRows = await DailyStockCollection.getByDateRange(
          fromDate,
          toDate,
          selectedBranchIds
        );
        setStockRows(rawRows.filter((r) => selectedMonths.includes(r.stockDate.slice(0, 7))));
      } finally {
        setLoading(false);
      }
    }
    loadComparisonData();
  }, [selectedBranchIds, selectedMonths]);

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

  const toggleMonth = (monthVal: string) =>
    setSelectedMonths((prev) =>
      prev.includes(monthVal) ? prev.filter((m) => m !== monthVal) : [...prev, monthVal]
    );

  const toggleAllMonths = () =>
    setSelectedMonths(
      selectedMonths.length === past12Months.length ? [] : past12Months.map((m) => m.value)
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
        total: stockRows
          .filter((r) => r.branchId === b.id)
          .reduce((sum, r) => sum + r.totalPrice, 0),
      })),
    [selectedBranches, stockRows]
  );

  const maxBranchTotal = useMemo(
    () => Math.max(...branchTotals.map((b) => b.total), 1),
    [branchTotals]
  );

  const periodSummary = useMemo(() => {
    if (selectedMonths.length === 0) return 'No months selected';
    if (selectedMonths.length === past12Months.length) return 'All 12 Months';
    return [...selectedMonths]
      .sort()
      .map((val) => past12Months.find((m) => m.value === val)?.label || val)
      .join(', ');
  }, [selectedMonths, past12Months]);

  return {
    branches,
    items,
    selectedBranchIds,
    past12Months,
    selectedMonths,
    stockRows,
    selectedBranches,
    branchTotals,
    maxBranchTotal,
    periodSummary,
    loading,
    toggleBranch,
    toggleMonth,
    toggleAllMonths,
  };
}
