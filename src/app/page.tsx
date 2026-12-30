'use client';

import Link from 'next/link';
import { useHomeController } from '@/controllers/useHomeController';

type NavItem = {
  href: string;
  label: string;
  hoverCard: string;
  iconBg: string;
  hoverText: string;
  hoverArrow: string;
  icon: React.ReactNode;
};

const DAILY_LINKS: NavItem[] = [
  {
    href: '/view',
    label: 'View Stock',
    hoverCard: 'hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 hover:border-emerald-300 dark:hover:border-emerald-800',
    iconBg: 'bg-emerald-600',
    hoverText: 'group-hover:text-emerald-700 dark:group-hover:text-emerald-400',
    hoverArrow: 'group-hover:text-emerald-600',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />,
  },
  {
    href: '/upload',
    label: 'Upload Stock',
    hoverCard: 'hover:bg-blue-50/60 dark:hover:bg-blue-950/30 hover:border-blue-300 dark:hover:border-blue-800',
    iconBg: 'bg-blue-600',
    hoverText: 'group-hover:text-blue-700 dark:group-hover:text-blue-400',
    hoverArrow: 'group-hover:text-blue-600',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />,
  },
  {
    href: '/compare',
    label: 'Compare Branches',
    hoverCard: 'hover:bg-indigo-50/60 dark:hover:bg-indigo-950/30 hover:border-indigo-300 dark:hover:border-indigo-800',
    iconBg: 'bg-indigo-600',
    hoverText: 'group-hover:text-indigo-700 dark:group-hover:text-indigo-400',
    hoverArrow: 'group-hover:text-indigo-600',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />,
  },
  {
    href: '/reports',
    label: 'Reports',
    hoverCard: 'hover:bg-teal-50/60 dark:hover:bg-teal-950/30 hover:border-teal-300 dark:hover:border-teal-800',
    iconBg: 'bg-teal-600',
    hoverText: 'group-hover:text-teal-700 dark:group-hover:text-teal-400',
    hoverArrow: 'group-hover:text-teal-600',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />,
  },
];

const ADMIN_LINKS: NavItem[] = [
  {
    href: '/manage-branches',
    label: 'Manage Branches',
    hoverCard: 'hover:bg-amber-50/60 dark:hover:bg-amber-950/30 hover:border-amber-300 dark:hover:border-amber-800',
    iconBg: 'bg-amber-600',
    hoverText: 'group-hover:text-amber-700 dark:group-hover:text-amber-400',
    hoverArrow: 'group-hover:text-amber-600',
    icon: (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </>
    ),
  },
  {
    href: '/manage',
    label: 'Manage Groceries',
    hoverCard: 'hover:bg-purple-50/60 dark:hover:bg-purple-950/30 hover:border-purple-300 dark:hover:border-purple-800',
    iconBg: 'bg-purple-600',
    hoverText: 'group-hover:text-purple-700 dark:group-hover:text-purple-400',
    hoverArrow: 'group-hover:text-purple-600',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />,
  },
  {
    href: '/manage-users',
    label: 'Manage Users',
    hoverCard: 'hover:bg-rose-50/60 dark:hover:bg-rose-950/30 hover:border-rose-300 dark:hover:border-rose-800',
    iconBg: 'bg-rose-600',
    hoverText: 'group-hover:text-rose-700 dark:group-hover:text-rose-400',
    hoverArrow: 'group-hover:text-rose-600',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />,
  },
];

function NavCard({ item }: { item: NavItem }) {
  return (
    <Link
      href={item.href}
      className={`group flex items-center gap-4 p-4 rounded-xl border border-gray-200 dark:border-neutral-800 bg-gray-50/70 dark:bg-neutral-800/50 ${item.hoverCard} transition-all shadow-sm hover:shadow`}
    >
      <div className={`w-11 h-11 rounded-xl ${item.iconBg} text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-sm`}>
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          {item.icon}
        </svg>
      </div>
      <div className={`flex-1 text-left font-semibold text-gray-900 dark:text-white ${item.hoverText} transition-colors`}>
        {item.label}
      </div>
      <span className={`text-gray-400 ${item.hoverArrow} group-hover:translate-x-0.5 transition-all`}>→</span>
    </Link>
  );
}

export default function HomePage() {
  const { isAdmin, userEmail, lockDate, savingLock, handleSaveLockDate } = useHomeController();

  return (
    <main className="min-h-[86vh] flex items-center justify-center p-6">
      <div className={`${isAdmin ? 'max-w-3xl' : 'max-w-lg'} w-full bg-white dark:bg-neutral-900 border border-gray-200/80 dark:border-neutral-800 rounded-2xl shadow-xl overflow-hidden transition-all`}>
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600 px-8 py-6 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 bg-white/15 backdrop-blur-sm rounded-xl flex items-center justify-center shrink-0 shadow-inner">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <h1 className="text-xl font-bold tracking-tight">Hotel Grocery Inventory</h1>
          </div>

          {userEmail && (
            <div className="flex items-center gap-2 bg-black/20 backdrop-blur-sm px-3 py-1.5 rounded-lg text-xs self-start sm:self-center">
              <span className="truncate max-w-[160px] text-white/90">{userEmail}</span>
              <span className="px-2 py-0.5 rounded bg-white/20 font-semibold uppercase tracking-wide text-[10px]">
                {isAdmin ? 'Admin' : 'Staff'}
              </span>
            </div>
          )}
        </div>

        <div className="p-8 space-y-6">
          <div className={`grid grid-cols-1 ${isAdmin ? 'md:grid-cols-2' : ''} gap-8`}>
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-1 border-b border-gray-100 dark:border-neutral-800">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Daily Operations</h2>
              </div>
              {DAILY_LINKS.map((item) => <NavCard key={item.href} item={item} />)}
            </div>

            {isAdmin && (
              <div className="space-y-4 md:border-l md:border-gray-100 md:dark:border-neutral-800 md:pl-8">
                <div className="flex items-center gap-2 pb-1 border-b border-gray-100 dark:border-neutral-800">
                  <span className="w-2 h-2 rounded-full bg-purple-500" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Admin Management</h2>
                </div>
                {ADMIN_LINKS.map((item) => <NavCard key={item.href} item={item} />)}
              </div>
            )}
          </div>

          {isAdmin && (
            <div className="pt-5 border-t border-gray-100 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50/80 dark:bg-neutral-800/40 p-4 rounded-xl">
              <div className="flex items-start gap-2.5">
                <span className="text-amber-600 dark:text-amber-400 mt-0.5">🔒</span>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-200">Lock Past Stock Edits</div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {lockDate ? `Staff cannot add or edit stock on or before ${lockDate}.` : 'No lock date set. Staff can edit any date.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={lockDate}
                  disabled={savingLock}
                  onChange={(e) => handleSaveLockDate(e.target.value)}
                  className="text-xs border border-gray-300 dark:border-neutral-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white dark:[color-scheme:dark]"
                />
                {lockDate && (
                  <button
                    type="button"
                    disabled={savingLock}
                    onClick={() => handleSaveLockDate('')}
                    className="text-xs px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-neutral-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-neutral-700 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
