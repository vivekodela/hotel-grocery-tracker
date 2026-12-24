'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    async function checkSession() {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session && pathname !== '/login') {
        window.location.href = '/login';
        return;
      }

      if (session && pathname === '/login') {
        window.location.href = '/';
        return;
      }

      setAuthenticated(!!session || pathname === '/login');
      setChecking(false);
    }

    checkSession();
  }, [pathname]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/login';
  };

  if (checking || !authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Checking authentication...
      </div>
    );
  }

  return (
    <>
      {pathname !== '/login' && (
        <div className="max-w-2xl mx-auto pt-4 px-6 flex justify-end">
          <button
            onClick={handleLogout}
            className="text-xs text-gray-500 hover:text-red-600 font-medium cursor-pointer"
          >
            Logout
          </button>
        </div>
      )}
      {children}
    </>
  );
}
