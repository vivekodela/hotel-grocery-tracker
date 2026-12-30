'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuthService } from '@/services/AuthService';
import { BranchesCollection } from '@/models/collections/BranchesCollection';
import {
  DailyStockCollection,
  DetailedStockRow,
} from '@/models/collections/DailyStockCollection';
import { Branch } from '@/models/entities/Branch';

export function useViewStockController() {
  const searchParams = useSearchParams();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [stockData, setStockData] = useState<DetailedStockRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [noBranchesAssigned, setNoBranchesAssigned] = useState(false);

  useEffect(() => {
    if (!searchParams.get('date')) {
      setDate(new Date().toLocaleDateString('en-CA'));
    }
  }, [searchParams]);

  useEffect(() => {
    async function loadBranchesAndRole() {
      const session = await AuthService.getCurrentSession();
      if (!session) return;

      const allBranches = await BranchesCollection.getAll();
      const allowedIds = session.userRole?.branchIds ?? [];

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
    }
    loadBranchesAndRole();
  }, [searchParams]);

  useEffect(() => {
    if (!selectedBranch || !date) return;

    async function loadStock() {
      setLoading(true);
      try {
        const rows = await DailyStockCollection.getDetailedByBranchAndDate(selectedBranch, date);
        setStockData(rows);
      } finally {
        setLoading(false);
      }
    }
    loadStock();
  }, [selectedBranch, date]);

  const grandTotal = useMemo(
    () => stockData.reduce((sum, row) => sum + (Number(row.total_price) || 0), 0),
    [stockData]
  );

  return {
    branches,
    selectedBranch,
    setSelectedBranch,
    date,
    setDate,
    stockData,
    loading,
    noBranchesAssigned,
    grandTotal,
  };
}
