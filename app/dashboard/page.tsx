'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Message } from '@/components/Message';
import { apiRequest } from '@/lib/api';

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  twoFactorEnabled: boolean;
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [disableCode, setDisableCode] = useState('');
  const [showDisableForm, setShowDisableForm] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadUser() {
    try {
      const data = await apiRequest<{ user: User }>('/api/auth/me');
      setUser(data.user);
    } catch {
      localStorage.removeItem('token');
      router.push('/login');
    }
  }

  useEffect(() => {
    loadUser();
  }, []);

  async function disable2fa(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const data = await apiRequest<{ message: string; user: User }>('/api/auth/disable-2fa', {
        method: 'POST',
        body: JSON.stringify({ code: disableCode }),
      });
      setUser(data.user);
      setDisableCode('');
      setShowDisableForm(false);
      setMessage(data.message);
    } catch (e: any) {
      setError(e.message);
    }
  }

  function logout() {
    localStorage.removeItem('token');
    router.push('/login');
  }

  if (!user) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-screen items-center justify-center bg-slate-100 pt-16">
          <p className="text-slate-500">Завантаження...</p>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-100 px-4 pt-16">
        <div className="mx-auto mt-10 w-full max-w-[900px]">
          <div className="rounded-2xl bg-white px-10 py-10 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-4xl font-bold leading-tight text-slate-900">
                  Захищений кабінет користувача
                </h1>
                <p className="mt-2 text-[15px] text-slate-500">
                  Доступ надано після успішної авторизації
                </p>
              </div>
              <button
                onClick={logout}
                className="rounded-xl border border-slate-200 px-5 py-2 text-sm text-slate-600 transition hover:bg-slate-50"
              >
                Вийти
              </button>
            </div>

            {message && (
              <div className="mt-6">
                <Message type="success">{message}</Message>
              </div>
            )}
            {error && (
              <div className="mt-4">
                <Message type="error">{error}</Message>
              </div>
            )}

            <div className="mt-8 overflow-hidden rounded-xl border border-slate-200 divide-y divide-slate-200">
              <div className="flex items-center justify-between px-5 py-4">
                <span className="text-sm font-semibold text-slate-900">Email</span>
                <span className="text-sm text-slate-700">{user.email}</span>
              </div>
              <div className="flex items-center justify-between px-5 py-4">
                <span className="text-sm font-semibold text-slate-900">JWT-токен</span>
                <span className="text-sm font-semibold text-green-600">активний</span>
              </div>
              <div className="flex items-center justify-between px-5 py-4">
                <span className="text-sm font-semibold text-slate-900">2FA</span>
                <span
                  className={`text-sm font-semibold ${
                    user.twoFactorEnabled ? 'text-green-600' : 'text-red-500'
                  }`}
                >
                  {user.twoFactorEnabled ? 'увімкнена' : 'вимкнена'}
                </span>
              </div>
            </div>

            <div className="mt-6">
              {!user.twoFactorEnabled && (
                <button
                  onClick={() => router.push('/setup-2fa')}
                  className="rounded-xl bg-blue-600 px-8 py-3.5 text-[15px] font-semibold text-white transition hover:bg-blue-700"
                >
                  Увімкнути 2FA
                </button>
              )}

              {user.twoFactorEnabled && !showDisableForm && (
                <button
                  onClick={() => setShowDisableForm(true)}
                  className="rounded-xl bg-slate-900 px-8 py-3.5 text-[15px] font-semibold text-white transition hover:bg-slate-700"
                >
                  Вимкнути 2FA
                </button>
              )}

              {user.twoFactorEnabled && showDisableForm && (
                <form onSubmit={disable2fa} className="max-w-xs space-y-3">
                  <p className="text-sm text-slate-500">
                    Введіть код із застосунку для вимкнення 2FA
                  </p>
                  <input
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    value={disableCode}
                    onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, ''))}
                  />
                  <div className="flex gap-3">
                    <button
                      disabled={disableCode.length !== 6}
                      className="rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
                    >
                      Вимкнути
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDisableForm(false);
                        setDisableCode('');
                      }}
                      className="rounded-xl border border-slate-200 px-6 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50"
                    >
                      Скасувати
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
