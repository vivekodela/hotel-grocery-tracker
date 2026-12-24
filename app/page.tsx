'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

function StockReport() {
  const searchParams = useSearchParams();
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranch, setSelectedBranch] = useState(searchParams.get('branch') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [stockData, setStockData] = useState<any[]>([]);

  useEffect(() => {
    if (!searchParams.get('date')) {
      setDate(new Date().toISOString().split('T')[0]);
    }
  }, [searchParams]);

  useEffect(() => {
    async function loadBranches() {
      const { data } = await supabase.from('branches').select('*');
      if (data) {
        setBranches(data);
        if (!selectedBranch && data.length > 0) setSelectedBranch(data[0].id);
      }
    }
    loadBranches();
  }, [selectedBranch]);

  useEffect(() => {
    if (!selectedBranch || !date) return;
    async function loadStock() {
      const { data } = await supabase
        .from('daily_stock')
        .select('quantity, stock_date, grocery_items(name, unit)')
        .eq('branch_id', selectedBranch)
        .eq('stock_date', date);

      setStockData(data || []);
    }
    loadStock();
  }, [selectedBranch, date]);

  return (
    <main className="max-w-2xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Branch Stock Summary</h1>
        <a href="/" className="text-blue-600 underline text-sm">← Update Stock</a>
      </div>

      <div className="flex gap-4 mb-6 bg-white p-4 rounded-lg shadow">
        <select
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          className="border rounded p-2 flex-1"
        >
          {branches.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="border rounded p-2"
        />
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="p-3">Grocery Item</th>
              <th className="p-3 text-right">Quantity</th>
            </tr>
          </thead>
          <tbody>
            {stockData.length === 0 ? (
              <tr>
                <td colSpan={2} className="p-4 text-center text-gray-500">
                  No stock updated for this branch on {date}.
                </td>
              </tr>
            ) : (
              stockData.map((row, index) => (
                <tr key={index} className="border-b">
                  <td className="p-3">{row.grocery_items?.name}</td>
                  <td className="p-3 text-right font-medium">
                    {row.quantity} {row.grocery_items?.unit}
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
    <Suspense fallback={<div className="p-6">Loading report...</div>}>
      <StockReport />
    </Suspense>
  );
}
