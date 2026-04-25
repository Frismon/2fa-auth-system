'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AuthCard } from '@/components/AuthCard';
import { Message } from '@/components/Message';
import { apiRequest } from '@/lib/api';

type VerifyResponse = { token: string };

export default function EmailVerifyPage() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem('pendingEmail');
    if (stored) setEmail(stored);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const tempToken = sessionStorage.getItem('tempToken');
      const data = await apiRequest<VerifyResponse>('/api/auth/verify-email-code', {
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

  return (
    <AuthCard title="Email-підтвердження" subtitle="Резервний спосіб перевірки користувача">
      <form onSubmit={submit} className="space-y-5">
        {error && <Message type="error">{error}</Message>}

        {email && (
          <div className="rounded-xl bg-slate-50 px-5 py-4">
            <p className="text-sm font-medium text-slate-900">Код надіслано на:</p>
            <p className="mt-1 text-sm text-slate-500">{email}</p>
          </div>
        )}

        <div className="space-y-1">
          <label className="block text-sm font-medium text-slate-900">Email-код</label>
          <input
            inputMode="numeric"
            maxLength={6}
            placeholder="842193"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
        </div>

        <button
          disabled={loading || code.length !== 6}
          className="w-full rounded-xl bg-slate-900 py-3.5 text-[15px] font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
        >
          Підтвердити email-код
        </button>
      </form>
    </AuthCard>
  );
}
