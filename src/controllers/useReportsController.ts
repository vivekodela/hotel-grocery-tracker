'use client';

import { useState, useEffect } from 'react';
import { AuthService } from '@/services/AuthService';
import { PdfReportService } from '@/services/PdfReportService';
import { BranchesCollection } from '@/models/collections/BranchesCollection';
import { GroceryItemsCollection } from '@/models/collections/GroceryItemsCollection';
import { DailyStockCollection } from '@/models/collections/DailyStockCollection';
import { Branch } from '@/models/entities/Branch';
import { GroceryItem } from '@/models/entities/GroceryItem';

export interface MonthOption {
  value: string;
  label: string;
}

export function useReportsController() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
  const [dateMode, setDateMode] = useState<'month' | 'range'>('month');
  const [past12Months, setPast12Months] = useState<MonthOption[]>([]);
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [generating, setGenerating] = useState(false);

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
    setStartDate(`${monthsList[0].value}-01`);
    setEndDate(now.toLocaleDateString('en-CA'));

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
      setSelectedBranchIds(accessible.map((b) => b.id!).filter(Boolean));
    }
    init();
  }, []);

  const toggleBranch = (id: string) =>
    setSelectedBranchIds((prev) =>
      prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id]
    );

  const toggleAllBranches = () =>
    setSelectedBranchIds(
      selectedBranchIds.length === branches.length ? [] : branches.map((b) => b.id!).filter(Boolean)
    );

  const toggleMonth = (monthVal: string) =>
    setSelectedMonths((prev) =>
      prev.includes(monthVal) ? prev.filter((m) => m !== monthVal) : [...prev, monthVal]
    );

  const toggleAllMonths = () =>
    setSelectedMonths(
      selectedMonths.length === past12Months.length ? [] : past12Months.map((m) => m.value)
    );

  const handleGeneratePDF = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generating) return;
    if (selectedBranchIds.length === 0) return alert('Please select at least one branch.');

    let fromDate = '';
    let toDate = '';
    let periodLabel = '';

    if (dateMode === 'month') {
      if (selectedMonths.length === 0) return alert('Please select at least one month.');
      const sorted = [...selectedMonths].sort();
      const [lastYear, lastMon] = sorted[sorted.length - 1].split('-').map(Number);
      const lastDay = new Date(lastYear, lastMon, 0).getDate();
      fromDate = `${sorted[0]}-01`;
      toDate = `${sorted[sorted.length - 1]}-${String(lastDay).padStart(2, '0')}`;
      periodLabel = `Months: ${sorted
        .map((val) => past12Months.find((m) => m.value === val)?.label || val)
        .join(', ')}`;
    } else {
      if (!startDate || !endDate) return alert('Please select both From and To dates.');
      if (startDate > endDate) return alert('From Date cannot be after To Date.');
      fromDate = startDate;
      toDate = endDate;
      periodLabel = `Period: ${fromDate} to ${toDate}`;
    }

    setGenerating(true);
    try {
      const rawRows = await DailyStockCollection.getByDateRange(fromDate, toDate, selectedBranchIds);
      const rows =
        dateMode === 'month'
          ? rawRows.filter((r) => selectedMonths.includes(r.stockDate.slice(0, 7)))
          : rawRows;

      if (rows.length === 0) {
        alert('No stock records found for the selected branch(es) and period.');
        return;
      }

      const fileName =
        dateMode === 'month'
          ? `Grocery-Report-${[...selectedMonths].sort().join('_')}.pdf`
          : `Grocery-Report-${fromDate}-to-${toDate}.pdf`;

      await PdfReportService.generateAndExport({
        rows,
        selectedBranches: branches.filter((b) => b.id && selectedBranchIds.includes(b.id)),
        items,
        periodLabel,
        fileName,
      });
    } catch (err: any) {
      alert('Failed to generate PDF: ' + (err?.message || 'Unknown error'));
    } finally {
      setGenerating(false);
    }
  };

  return {
    branches,
    selectedBranchIds,
    dateMode,
    setDateMode,
    past12Months,
    selectedMonths,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    generating,
    toggleBranch,
    toggleAllBranches,
    toggleMonth,
    toggleAllMonths,
    handleGeneratePDF,
  };
}
