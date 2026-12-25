'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function HomePage() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    async function checkRole() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (data?.role === 'admin') {
        setIsAdmin(true);
      }
    }
    checkRole();
  }, []);

  return (
    <main className="min-h-[85vh] flex items-center justify-center p-6">
      <div
        className={`${
          isAdmin ? 'max-w-2xl' : 'max-w-md'
        } w-full bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 rounded-xl shadow-md p-8 space-y-6`}
      >
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Hotel Grocery Inventory
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Select an option to continue
          </p>
        </div>

        <div className={`grid grid-cols-1 ${isAdmin ? 'md:grid-cols-2' : ''} gap-6`}>
          {/* Left Column: Daily Operations */}
          <div className="space-y-4">
            {isAdmin && (
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 text-center">
                Daily Operations
              </h2>
            )}

            <Link
              href="/view"
              className="block w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-4 px-6 rounded-lg shadow transition text-center"
            >
              View Stock
              <span className="block text-xs font-normal text-emerald-100 mt-1">
                View daily stock reports by branch
              </span>
            </Link>

            <Link
              href="/upload"
              className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg shadow transition text-center"
            >
              Upload Stock
              <span className="block text-xs font-normal text-blue-100 mt-1">
                Enter new or edit existing daily stock
              </span>
            </Link>
          </div>

          {/* Right Column: Admin Management */}
          {isAdmin && (
            <div className="space-y-4 md:border-l md:dark:border-neutral-800 md:pl-6">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 text-center">
                Admin Management
              </h2>

              <Link
                href="/manage-branches"
                className="block w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-4 px-6 rounded-lg shadow transition text-center"
              >
                Manage Branches
                <span className="block text-xs font-normal text-amber-100 mt-1">
                  Add, edit, or delete hotel branches
                </span>
              </Link>

              <Link
                href="/manage"
                className="block w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-4 px-6 rounded-lg shadow transition text-center"
              >
                Manage Groceries
                <span className="block text-xs font-normal text-purple-100 mt-1">
                  Add, edit, or delete grocery items
                </span>
              </Link>

              <Link
                href="/manage-users"
                className="block w-full bg-rose-600 hover:bg-rose-700 text-white font-semibold py-4 px-6 rounded-lg shadow transition text-center"
              >
                Manage Users
                <span className="block text-xs font-normal text-rose-100 mt-1">
                  Add, edit roles, or remove staff users
                </span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
