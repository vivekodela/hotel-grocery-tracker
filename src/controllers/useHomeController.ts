'use client';

import { useEffect, useState } from 'react';
import { AuthService } from '@/services/AuthService';
import { AppSettingsCollection } from '@/models/collections/AppSettingsCollection';

export function useHomeController() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [lockDate, setLockDate] = useState('');
  const [savingLock, setSavingLock] = useState(false);

  useEffect(() => {
    async function init() {
      const session = await AuthService.getCurrentSession();
      if (!session) return;

      setUserEmail(session.email);
      setIsAdmin(session.isAdmin);

      const savedLock = await AppSettingsCollection.getValue('stock_lock_date');
      if (savedLock) {
        setLockDate(savedLock);
      }
    }
    init();
  }, []);

  const handleSaveLockDate = async (newDate: string) => {
    if (!newDate) {
      const confirmedClear = window.confirm(
        'Are you sure you want to clear the lock date? Staff will be able to add or edit stock for any date.'
      );
      if (!confirmedClear) return;
    } else {
      const today = new Date().toLocaleDateString('en-CA');
      if (newDate >= today) {
        const confirmedFuture = window.confirm(
          `You selected ${newDate} (today or a future date). This will block staff from adding or editing stock today${
            newDate > today ? ' and on future dates up to ' + newDate : ''
          }. Continue?`
        );
        if (!confirmedFuture) return;
      }
    }

    setSavingLock(true);
    try {
      await AppSettingsCollection.setValue('stock_lock_date', newDate);
      setLockDate(newDate);
    } catch (err: any) {
      alert('Failed to update lock date: ' + (err.message || 'Unknown error'));
    } finally {
      setSavingLock(false);
    }
  };

  return { isAdmin, userEmail, lockDate, savingLock, handleSaveLockDate };
}
