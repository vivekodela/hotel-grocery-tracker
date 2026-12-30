'use client';

import { useState } from 'react';
import { AuthService } from '@/services/AuthService';

export function useLoginController() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setErrorMsg('');

    try {
      await AuthService.signIn(email, password);
      window.location.href = '/';
    } catch (err: any) {
      setErrorMsg(err?.message || 'Invalid login credentials');
      setLoading(false);
    }
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    loading,
    errorMsg,
    handleLogin,
  };
}
