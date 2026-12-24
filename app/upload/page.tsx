'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

function UploadStockForm() {
  const searchParams = useSearchParams();
  const [branches, setBranches] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [selectedBranch, setSelectedBranch] = useState(searchParams.get('branch') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [quantities, setQuantities] = useState<{ [key: string]: string }>({});
  const [loading, setLoading] = useState(false);
  const [fetchingExisting, setFetchingExisting] = useState(false);

  // Use URL date if passed from /view, otherwise default to today
  useEffect(() => {
    if (!searchParams.get('date')) {
      setDate(new Date().toLocaleDateString('en-CA'));
    }

    async function fetchInitialData() {
      const { data: bData } = await supabase.from('branches').select('*').order('name');
      const { data: iData } = await supabase.from('grocery_items').select('*').order('name');

      if (bData && bData.length > 0) {
        setBranches(bData);
        if (!searchParams.get('branch')) {
          setSelectedBranch(bData[0].id);
        }
      }
      if (iData) setItems(iData);
    }
    fetchInitialData();
  }, [searchParams]);

  // Pre-fill existing stock quantities whenever branch or date changes
  useEffect(() => {
    if (!selectedBranch || !date) return;

    async function loadExistingStock() {
      setFetchingExisting(true);
      try {
        const { data } = await supabase
          .from('daily_stock')
          .select('item_id, quantity')
          .eq('branch_id', selectedBranch)
          .eq('stock_date', date);

        const existingMap: { [key: string]: string } = {};
        if (data) {
          data.forEach((row) => {
            existingMap[row.item_id] = String(row.quantity);
          });
        }
        setQuantities(existingMap);
      } finally {
        setFetchingExisting(false);
      }
    }

    loadExistingStock();
  }, [selectedBranch, date]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);

    try {
      const records = items
        .filter((item) => quantities[item.id] !== undefined && quantities[item.id] !== '')
        .map((item) => ({
          branch_id: selectedBranch,
          item_id: item.id,
          quantity: parseFloat(quantities[item.id]),
          stock_date: date,
        }));

      if (records.length === 0) {
        alert('Please enter at least one quantity before saving.');
        return;
      }

      const { error } = await supabase
        .from('daily_stock')
        .upsert(records, { onConflict: 'branch_id,item_id,stock_date' });

      if (error) {
        alert('Error saving stock: ' + error.message);
        return;
      }

      window.location.href = `/view?branch=${selectedBranch}&date=${date}`;
    } catch (err: any) {
      alert('Unexpected error: ' + (err?.message || 'Failed to save'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-2xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <Link href="/" className="text-sm text-gray-600 hover:text-gray-900 font-medium">
          ← Home
        </Link>
        <h1 className="text-xl font-bold">Upload / Edit Stock</h1>
        <Link
          href={`/view?branch=${selectedBranch}&date=${date}`}
          className="text-sm text-blue-600 hover:underline font-medium"
        >
          View Stock →
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-xl shadow">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Hotel Branch</label>
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2.5 bg-white"
              required
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2.5 bg-white"
              required
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center border-b pb-2">
            <h2 className="font-semibold text-gray-800">Closing Stock Quantities</h2>
            {fetchingExisting && (
              <span className="text-xs text-blue-600">Checking existing records...</span>
            )}
          </div>

          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-1">
              <span className="text-gray-800">
                {item.name} <span className="text-gray-500 text-sm">({item.unit})</span>
              </span>
              <input
                type="number"
                step="0.01"
                placeholder="0"
                value={quantities[item.id] ?? ''}
                onChange={(e) => setQuantities({ ...quantities, [item.id]: e.target.value })}
                className="w-32 border border-gray-300 rounded-lg p-2 text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={loading || fetchingExisting}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 transition cursor-pointer"
        >
          {loading ? 'Saving...' : 'Save & View Report'}
        </button>
      </form>
    </main>
  );
}

export default function UploadStockPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center">Loading form...</div>}>
      <UploadStockForm />
    </Suspense>
  );
}
