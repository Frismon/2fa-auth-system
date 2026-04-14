'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthCard } from '@/components/AuthCard';
import { Message } from '@/components/Message';
import { apiRequest } from '@/lib/api';

type VerifyResponse = { token: string };

export default function Verify2FaPage() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const tempToken = sessionStorage.getItem('tempToken');
      const data = await apiRequest<VerifyResponse>('/api/auth/verify-2fa', {
        method: 'POST',
        body: JSON.stringify({ tempToken, code }),
      });
      localStorage.setItem('token', data.token);
      sessionStorage.removeItem('tempToken');
      sessionStorage.removeItem('pendingEmail');
      router.push('/dashboard');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function sendEmailCode() {
    const email = sessionStorage.getItem('pendingEmail');
    if (!email) {
      setError('Email не знайдено. Увійдіть знову.');
      return;
    }
    try {
      await apiRequest('/api/auth/send-email-code', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      router.push('/email-verify');
    } catch (e: any) {
      setError(e.message);
    }
  }

  return (
    <AuthCard title="Підтвердження входу" subtitle="Введіть одноразовий TOTP-код із застосунку">
      <form onSubmit={submit} className="space-y-5">
        {error && <Message type="error">{error}</Message>}

        <div className="space-y-1">
          <label className="block text-sm font-medium text-slate-900">6-значний код</label>
          <input
            inputMode="numeric"
            maxLength={6}
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
        </div>

        <button
          disabled={loading || code.length !== 6}
          className="w-full rounded-xl bg-slate-900 py-3.5 text-[15px] font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
        >
          Підтвердити вхід
        </button>

        <Message type="success">Після правильної перевірки сервер видає JWT-токен.</Message>

        <p className="text-center text-sm text-slate-500">
          Немає доступу до застосунку?{' '}
          <button
            type="button"
            onClick={sendEmailCode}
            className="font-medium text-slate-900 underline"
          >
            Отримати код на email
          </button>
        </p>
      </form>
    </AuthCard>
  );
}
