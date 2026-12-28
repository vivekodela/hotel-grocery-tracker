'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

function StockReport() {
  const searchParams = useSearchParams();
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [stockData, setStockData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [noBranchesAssigned, setNoBranchesAssigned] = useState(false);

  useEffect(() => {
    if (!searchParams.get('date')) {
      setDate(new Date().toLocaleDateString('en-CA'));
    }
  }, [searchParams]);

  useEffect(() => {
    async function loadBranchesAndRole() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role, branch_ids')
        .eq('user_id', session.user.id)
        .maybeSingle();

      const adminUser = roleData?.role === 'admin';
      const allowedBranchIds: string[] = roleData?.branch_ids || [];
      setIsAdmin(adminUser);

      const { data: bData } = await supabase.from('branches').select('*').order('name');

      const filteredBranches = adminUser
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
    }
    loadBranchesAndRole();
  }, [searchParams]);

  useEffect(() => {
    if (!selectedBranch || !date) return;

    async function loadStock() {
      setLoading(true);
      const { data } = await supabase
        .from('daily_stock')
        .select('quantity, unit_price, total_price, receipt_date, supplier, stock_date, grocery_items(category, name, unit)')
        .eq('branch_id', selectedBranch)
        .eq('stock_date', date);

      setStockData(data || []);
      setLoading(false);
    }
    loadStock();
  }, [selectedBranch, date]);

  const grandTotal = stockData.reduce((sum, row) => sum + (Number(row.total_price) || 0), 0);

  return (
    <main className="max-w-3xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
                <Link
          href="/"
          aria-label="Home"
          title="Home"
          className="p-2 rounded-lg border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-700 shadow-sm transition"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
            />
          </svg>
        </Link>

        <h1 className="text-xl font-bold dark:text-white">Branch Stock Summary</h1>
        <Link
          href={`/upload?branch=${selectedBranch}&date=${date}`}
          className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium"
        >
          Upload / Edit →
        </Link>
      </div>

      {noBranchesAssigned ? (
        <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl p-6 text-center space-y-2">
          <h2 className="font-semibold text-amber-800 dark:text-amber-300">
            No Branches Assigned
          </h2>
          <p className="text-sm text-amber-700 dark:text-amber-400">
            Your account does not have any branches assigned yet. Please ask an Admin to assign your branch(es) in Manage Users.
          </p>
        </div>
      ) : (
        <>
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
                  <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">Category</th>
                  <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">Item</th>
                  <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300 text-right">Price/Unit</th>
                  <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300 text-right">Qty</th>
                  <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300 text-right">Total</th>
                  <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">Receipt Date</th>
                  <th className="p-3 text-xs font-bold uppercase text-gray-700 dark:text-gray-300">Supplier</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-gray-500 dark:text-gray-400">
                      Loading stock data...
                    </td>
                  </tr>
                ) : stockData.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-gray-500 dark:text-gray-400">
                      No stock updated for this branch on {date}.
                    </td>
                  </tr>
                ) : (
                  stockData.map((row, index) => (
                    <tr
                      key={index}
                      className="border-b dark:border-neutral-800 last:border-b-0 hover:bg-gray-50 dark:hover:bg-neutral-800/50 text-sm"
                    >
                      <td className="p-3 text-xs font-semibold text-purple-600 dark:text-purple-400">
                        {row.grocery_items?.category || 'General'}
                      </td>
                      <td className="p-3 font-medium text-gray-800 dark:text-gray-200">
                        {row.grocery_items?.name || '—'}
                      </td>
                      <td className="p-3 text-right text-gray-600 dark:text-gray-300">
                        ₹{Number(row.unit_price || 0).toFixed(2)}
                      </td>
                      <td className="p-3 text-right font-medium text-gray-900 dark:text-white">
                        {row.quantity}{' '}
                        <span className="text-xs font-normal text-gray-500">{row.grocery_items?.unit}</span>
                      </td>
                      <td className="p-3 text-right font-semibold text-gray-900 dark:text-white">
                        ₹{Number(row.total_price || 0).toFixed(2)}
                      </td>
                      <td className="p-3 text-xs text-gray-600 dark:text-gray-300">
                        {row.receipt_date || '—'}
                      </td>
                      <td className="p-3 text-xs text-gray-600 dark:text-gray-300">
                        {row.supplier || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {stockData.length > 0 && (
                <tfoot className="bg-gray-50 dark:bg-neutral-800/80 border-t dark:border-neutral-700">
                  <tr>
                    <td colSpan={4} className="p-3 text-sm font-bold text-gray-700 dark:text-gray-300 text-right">
                      Grand Total:
                    </td>
                    <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                      ₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              )}
            </table>

          </div>
        </>
      )}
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
