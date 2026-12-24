'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function UpdateStockPage() {
  const router = useRouter();
  const [branches, setBranches] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [date, setDate] = useState('');
  const [quantities, setQuantities] = useState<{ [key: string]: string }>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setDate(new Date().toISOString().split('T')[0]);

    async function fetchData() {
      const { data: bData } = await supabase.from('branches').select('*');
      const { data: iData } = await supabase.from('grocery_items').select('*');
      if (bData) {
        setBranches(bData);
        if (bData.length > 0) setSelectedBranch(bData[0].id);
      }
      if (iData) setItems(iData);
    }
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const records = items
      .filter((item) => quantities[item.id] !== undefined && quantities[item.id] !== '')
      .map((item) => ({
        branch_id: selectedBranch,
        item_id: item.id,
        quantity: parseFloat(quantities[item.id]),
        stock_date: date,
      }));

    if (records.length > 0) {
      const { error } = await supabase
        .from('daily_stock')
        .upsert(records, { onConflict: 'branch_id,item_id,stock_date' });

      if (error) {
        alert('Error saving stock: ' + error.message);
        setLoading(false);
        return;
      }
    }

    router.push(`/view?branch=${selectedBranch}&date=${date}`);
  };

  return (
    <main className="max-w-2xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Daily Grocery Stock Update</h1>
        <a href="/view" className="text-blue-600 underline text-sm">View Stock Report →</a>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-lg shadow">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Hotel Branch</label>
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="w-full border rounded p-2"
              required
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border rounded p-2"
              required
            />
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-semibold border-b pb-2">Enter Closing Stock Quantities</h2>
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between">
              <span>{item.name} ({item.unit})</span>
              <input
                type="number"
                step="0.01"
                placeholder="0"
                value={quantities[item.id] || ''}
                onChange={(e) => setQuantities({ ...quantities, [item.id]: e.target.value })}
                className="w-32 border rounded p-2 text-right"
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 rounded font-medium hover:bg-blue-700 disabled:bg-gray-400"
        >
          {loading ? 'Saving...' : 'Save & View Stock'}
        </button>
      </form>
    </main>
  );
}
