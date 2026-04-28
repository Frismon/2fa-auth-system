'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Message } from '@/components/Message';
import { apiRequest } from '@/lib/api';

type SetupResponse = { qrCode: string; manualKey: string };

export default function Setup2FAPage() {
  const router = useRouter();
  const [qr, setQr] = useState<SetupResponse | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiRequest<SetupResponse>('/api/auth/setup-2fa', { method: 'POST' })
      .then(setQr)
      .catch((e) => {
        if (e.message?.includes('401') || e.message?.includes('token')) {
          router.push('/login');
        } else {
          setError(e.message);
        }
      });
  }, []);

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiRequest('/api/auth/confirm-2fa', {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      router.push('/dashboard');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-100 px-4 pt-16">
        <div className="mx-auto mt-10 w-full max-w-[880px]">
          <div className="rounded-2xl bg-white px-10 py-10 shadow-sm">
            <h1 className="text-4xl font-bold leading-tight text-slate-900">
              Налаштування двофакторної автентифікації
            </h1>
            <p className="mt-2 text-[15px] text-slate-500">
              Сканування QR-коду у Google Authenticator
            </p>

            {error && (
              <div className="mt-6">
                <Message type="error">{error}</Message>
              </div>
            )}

            {!qr && !error && (
              <p className="mt-8 text-slate-500">Завантаження QR-коду...</p>
            )}

            {qr && (
              <form onSubmit={confirm} className="mt-10 flex items-start gap-12">
                <div className="shrink-0">
                  <img
                    src={qr.qrCode}
                    alt="QR код для 2FA"
                    className="h-56 w-56 rounded-xl border border-slate-200 bg-white p-2"
                  />
                </div>

                <div className="flex-1 space-y-6">
                  <div className="space-y-3">
                    <p className="font-bold text-slate-900">1.&nbsp; Відкрийте Google Authenticator</p>
                    <p className="font-bold text-slate-900">2.&nbsp; Відскануйте QR-код</p>
                    <p className="font-bold text-slate-900">3.&nbsp; Введіть перший 6-значний код</p>
                  </div>

                  <p className="font-mono text-sm text-slate-400">
                    Manual key:&nbsp;&nbsp; {qr.manualKey}
                  </p>

                  <div className="space-y-1">
                    <label className="block text-sm font-medium text-slate-900">
                      Код підтвердження
                    </label>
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
                    className="rounded-xl bg-slate-900 px-8 py-3.5 text-[15px] font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
                  >
                    Підтвердити код
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
