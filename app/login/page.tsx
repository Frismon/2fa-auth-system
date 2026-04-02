'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthCard } from '@/components/AuthCard';
import { Message } from '@/components/Message';
import { apiRequest } from '@/lib/api';
import { loginSchema } from '@/lib/validation';

type FormData = z.infer<typeof loginSchema>;
type LoginResponse = { token?: string; tempToken?: string; requires2fa?: boolean; message?: string };

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: FormData) {
    setError(null);
    try {
      const data = await apiRequest<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      if (data.requires2fa && data.tempToken) {
        sessionStorage.setItem('tempToken', data.tempToken);
        sessionStorage.setItem('pendingEmail', values.email);
        router.push('/verify-2fa');
        return;
      }
      if (data.token) {
        localStorage.setItem('token', data.token);
        router.push('/dashboard');
      }
    } catch (e: any) {
      setError(e.message);
    }
  }

  return (
    <AuthCard title="Вхід у систему" subtitle="Авторизація за email та паролем">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {error && <Message type="error">{error}</Message>}

        <div className="space-y-1">
          <label className="block text-sm font-medium text-slate-900">Email</label>
          <input type="email" placeholder="vasyl@example.com" {...register('email')} />
          {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium text-slate-900">Пароль</label>
          <input type="password" placeholder="••••••••" {...register('password')} />
          {errors.password && <p className="text-xs text-red-500">{errors.password.message}</p>}
        </div>

        <button
          disabled={isSubmitting}
          className="mt-1 w-full rounded-xl bg-slate-900 py-3.5 text-[15px] font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
        >
          Увійти
        </button>

        <p className="text-center text-sm text-slate-500">
          Якщо 2FA активована, система попросить одноразовий код.
        </p>

        <p className="text-center text-sm text-slate-500">
          Немає акаунту?{' '}
          <Link className="font-medium text-slate-900 underline" href="/register">
            Зареєструватися
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
