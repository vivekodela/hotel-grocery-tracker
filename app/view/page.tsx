'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

function StockReport() {
  const searchParams = useSearchParams();
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranch, setSelectedBranch] = useState(searchParams.get('branch') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [stockData, setStockData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!searchParams.get('date')) {
      setDate(new Date().toLocaleDateString('en-CA'));
    }
  }, [searchParams]);

  useEffect(() => {
    async function loadBranchesAndRole() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', session.user.id)
          .maybeSingle();
        setIsAdmin(roleData?.role === 'admin');
      }

      const { data } = await supabase.from('branches').select('*').order('name');
      if (data && data.length > 0) {
        setBranches(data);
        if (!searchParams.get('branch')) {
          setSelectedBranch(data[0].id);
        }
      }
    }
    loadBranchesAndRole();
  }, [searchParams]);

  useEffect(() => {
    if (!selectedBranch || !date) return;

    async function loadStock() {
      setLoading(true);
      const { data } = await supabase
        .from('daily_stock')
        .select('quantity, stock_date, grocery_items(name, unit)')
        .eq('branch_id', selectedBranch)
        .eq('stock_date', date);

      setStockData(data || []);
      setLoading(false);
    }
    loadStock();
  }, [selectedBranch, date]);

  return (
    <main className="max-w-2xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <Link
          href="/"
          className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white font-medium"
        >
          ← Home
        </Link>
        <h1 className="text-xl font-bold dark:text-white">Branch Stock Summary</h1>
        <Link
          href={`/upload?branch=${selectedBranch}&date=${date}`}
          className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium"
        >
          Upload / Edit →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-4 rounded-xl shadow">
        <div>
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            Hotel Branch
          </label>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            Date
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white dark:[color-scheme:dark]"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-100 dark:bg-neutral-800 border-b dark:border-neutral-700">
            <tr>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Grocery Item
              </th>
              <th className="p-3.5 text-sm font-semibold text-gray-700 dark:text-gray-300 text-right">
                Quantity
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={2} className="p-6 text-center text-gray-500 dark:text-gray-400">
                  Loading stock data...
                </td>
              </tr>
            ) : stockData.length === 0 ? (
              <tr>
                <td colSpan={2} className="p-6 text-center text-gray-500 dark:text-gray-400">
                  No stock updated for this branch on {date}.
                </td>
              </tr>
            ) : (
              stockData.map((row, index) => (
                <tr
                  key={index}
                  className="border-b dark:border-neutral-800 last:border-b-0 hover:bg-gray-50 dark:hover:bg-neutral-800/50"
                >
                  <td className="p-3.5 text-gray-800 dark:text-gray-200">
                    {row.grocery_items?.name}
                  </td>
                  <td className="p-3.5 text-right font-semibold text-gray-900 dark:text-white">
                    {row.quantity}{' '}
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                      {row.grocery_items?.unit}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}

export default function ViewStockPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center dark:text-gray-400">Loading report...</div>}>
      <StockReport />
    </Suspense>
  );
}
