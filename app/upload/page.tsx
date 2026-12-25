'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type StockEntry = {
  unitPrice: string;
  quantity: string;
  totalPrice: string;
};

function UploadStockForm() {
  const searchParams = useSearchParams();
  const [branches, setBranches] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [entries, setEntries] = useState<{ [key: string]: StockEntry }>({});
  const [loading, setLoading] = useState(false);
  const [fetchingExisting, setFetchingExisting] = useState(false);
  const [noBranchesAssigned, setNoBranchesAssigned] = useState(false);

  useEffect(() => {
    if (!searchParams.get('date')) {
      setDate(new Date().toLocaleDateString('en-CA'));
    }

    async function fetchInitialData() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Check user's role and assigned branch_ids
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role, branch_ids')
        .eq('user_id', session.user.id)
        .maybeSingle();

      const isAdmin = roleData?.role === 'admin';
      const allowedBranchIds: string[] = roleData?.branch_ids || [];

      const { data: bData } = await supabase.from('branches').select('*').order('name');
      const { data: iData } = await supabase.from('grocery_items').select('*').order('name');

      const filteredBranches = isAdmin
        ? bData || []
        : (bData || []).filter((b) => allowedBranchIds.includes(b.id));

      setBranches(filteredBranches);

      if (filteredBranches.length === 0) {
        setNoBranchesAssigned(true);
      } else {
        const paramBranch = searchParams.get('branch');
        const validParam = filteredBranches.some((b) => b.id === paramBranch);
        setSelectedBranch(validParam && paramBranch ? paramBranch : filteredBranches[0].id);
      }

      if (iData) setItems(iData);
    }
    fetchInitialData();
  }, [searchParams]);

  useEffect(() => {
    if (!selectedBranch || !date) return;

    async function loadExistingStock() {
      setFetchingExisting(true);
      try {
        const { data } = await supabase
          .from('daily_stock')
          .select('item_id, quantity, unit_price, total_price')
          .eq('branch_id', selectedBranch)
          .eq('stock_date', date);

        const existingMap: { [key: string]: StockEntry } = {};
        if (data) {
          data.forEach((row) => {
            existingMap[row.item_id] = {
              unitPrice: row.unit_price ? String(row.unit_price) : '',
              quantity: row.quantity !== null ? String(row.quantity) : '',
              totalPrice: row.total_price ? String(row.total_price) : '',
            };
          });
        }
        setEntries(existingMap);
      } finally {
        setFetchingExisting(false);
      }
    }

    loadExistingStock();
  }, [selectedBranch, date]);

  const handleFieldChange = (
    itemId: string,
    field: 'unitPrice' | 'quantity' | 'totalPrice',
    value: string
  ) => {
    setEntries((prev) => {
      const current = prev[itemId] || { unitPrice: '', quantity: '', totalPrice: '' };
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

  const grandTotal = items.reduce((sum, item) => {
    const val = parseFloat(entries[item.id]?.totalPrice || '0');
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !selectedBranch) return;
    setLoading(true);

    try {
      const records = items
        .filter((item) => {
          const entry = entries[item.id];
          return entry && (entry.quantity !== '' || entry.unitPrice !== '' || entry.totalPrice !== '');
        })
        .map((item) => {
          const entry = entries[item.id];
          const qty = parseFloat(entry.quantity || '0') || 0;
          const price = parseFloat(entry.unitPrice || '0') || 0;
          const total =
            entry.totalPrice !== '' ? parseFloat(entry.totalPrice) || 0 : price * qty;

          return {
            branch_id: selectedBranch,
            item_id: item.id,
            unit_price: price,
            quantity: qty,
            total_price: total,
            stock_date: date,
          };
        });

      if (records.length === 0) {
        alert('Please enter at least one item before saving.');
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
    <main className="max-w-3xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <Link
          href="/"
          className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white font-medium"
        >
          ← Home
        </Link>
        <h1 className="text-xl font-bold dark:text-white">Upload / Edit Stock</h1>
        <Link
          href={`/view?branch=${selectedBranch}&date=${date}`}
          className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium"
        >
          View Stock →
        </Link>
      </div>

      {noBranchesAssigned ? (
        <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl p-6 text-center space-y-2">
          <h2 className="font-semibold text-amber-800 dark:text-amber-300">
            No Branches Assigned
          </h2>
          <p className="text-sm text-amber-700 dark:text-amber-400">
            Your account does not have any branches assigned for stock entry yet. Please ask an Admin to assign your branch(es) in Manage Users.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-6 bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-6 rounded-xl shadow"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Hotel Branch
              </label>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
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
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white dark:[color-scheme:dark]"
                required
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center border-b dark:border-neutral-800 pb-2">
              <h2 className="font-semibold text-gray-800 dark:text-gray-200">
                Stock &amp; Cost Details
              </h2>
              {fetchingExisting && (
                <span className="text-xs text-blue-600 dark:text-blue-400">
                  Checking existing records...
                </span>
              )}
            </div>

            <div className="hidden sm:grid sm:grid-cols-12 gap-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 px-1">
              <div className="col-span-5">Grocery Item</div>
              <div className="col-span-2 text-right">Price / Unit</div>
              <div className="col-span-2 text-right">Quantity</div>
              <div className="col-span-3 text-right">Total Price</div>
            </div>

            {items.map((item) => {
              const entry = entries[item.id] || { unitPrice: '', quantity: '', totalPrice: '' };
              return (
                <div
                  key={item.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 items-center py-2 border-b border-gray-100 dark:border-neutral-800/80 last:border-b-0"
                >
                  <div className="sm:col-span-5 text-gray-800 dark:text-gray-200 font-medium">
                    {item.name}{' '}
                    <span className="text-gray-500 dark:text-gray-400 text-xs font-normal">
                      ({item.unit})
                    </span>
                  </div>

                  {/* 1. Price per Unit */}
                  <div className="sm:col-span-2">
                    <label className="block sm:hidden text-xs text-gray-500 mb-0.5">
                      Price / Unit
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={entry.unitPrice}
                      onChange={(e) => handleFieldChange(item.id, 'unitPrice', e.target.value)}
                      className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2 text-right bg-white dark:bg-neutral-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* 2. Quantity */}
                  <div className="sm:col-span-2">
                    <label className="block sm:hidden text-xs text-gray-500 mb-0.5">
                      Quantity ({item.unit})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0"
                      value={entry.quantity}
                      onChange={(e) => handleFieldChange(item.id, 'quantity', e.target.value)}
                      className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2 text-right bg-white dark:bg-neutral-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* 3. Total Price (Auto-calculated & Editable) */}
                  <div className="sm:col-span-3">
                    <label className="block sm:hidden text-xs text-gray-500 mb-0.5">
                      Total Price
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={entry.totalPrice}
                      onChange={(e) => handleFieldChange(item.id, 'totalPrice', e.target.value)}
                      className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2 text-right font-semibold bg-gray-50 dark:bg-neutral-800/90 text-gray-900 dark:text-white text-sm focus:bg-white dark:focus:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              );
            })}

            {/* Grand Total Summary Bar */}
            <div className="flex justify-between items-center pt-3 border-t border-gray-200 dark:border-neutral-800">
              <span className="text-sm font-bold text-gray-700 dark:text-gray-300">
                Total Stock Value
              </span>
              <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                ₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || fetchingExisting}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 dark:disabled:bg-neutral-700 transition cursor-pointer"
          >
            {loading ? 'Saving...' : 'Save & View Report'}
          </button>
        </form>
      )}
    </main>
  );
}

export default function UploadStockPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center dark:text-gray-400">Loading form...</div>}>
      <UploadStockForm />
    </Suspense>
  );
}
