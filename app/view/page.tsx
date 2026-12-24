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

  // Default date to today (local timezone) if not provided in URL
  useEffect(() => {
    if (!searchParams.get('date')) {
      setDate(new Date().toLocaleDateString('en-CA'));
    }
  }, [searchParams]);

  // Load branches and default to the first branch if not provided in URL
  useEffect(() => {
    async function loadBranches() {
      const { data } = await supabase.from('branches').select('*').order('name');
      if (data && data.length > 0) {
        setBranches(data);
        if (!searchParams.get('branch')) {
          setSelectedBranch(data[0].id);
        }
      }
    }
    loadBranches();
  }, [searchParams]);

  // Fetch stock data whenever branch or date changes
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
        <Link href="/" className="text-sm text-gray-600 hover:text-gray-900 font-medium">
          ← Home
        </Link>
        <h1 className="text-xl font-bold">Branch Stock Summary</h1>
        <Link
          href={`/upload?branch=${selectedBranch}&date=${date}`}
          className="text-sm text-blue-600 hover:underline font-medium"
        >
          Upload / Edit →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 bg-white p-4 rounded-xl shadow">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Hotel Branch</label>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="w-full border border-gray-300 rounded-lg p-2.5 bg-white"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full border border-gray-300 rounded-lg p-2.5 bg-white"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="p-3.5 text-sm font-semibold text-gray-700">Grocery Item</th>
              <th className="p-3.5 text-sm font-semibold text-gray-700 text-right">Quantity</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={2} className="p-6 text-center text-gray-500">
                  Loading stock data...
                </td>
              </tr>
            ) : stockData.length === 0 ? (
              <tr>
                <td colSpan={2} className="p-6 text-center text-gray-500">
                  No stock updated for this branch on {date}.
                </td>
              </tr>
            ) : (
              stockData.map((row, index) => (
                <tr key={index} className="border-b last:border-b-0 hover:bg-gray-50">
                  <td className="p-3.5 text-gray-800">{row.grocery_items?.name}</td>
                  <td className="p-3.5 text-right font-semibold text-gray-900">
                    {row.quantity}{' '}
                    <span className="text-sm font-normal text-gray-500">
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
    <Suspense fallback={<div className="p-6 text-center">Loading report...</div>}>
      <StockReport />
    </Suspense>
  );
}
