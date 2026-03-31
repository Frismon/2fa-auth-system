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
import { registerSchema } from '@/lib/validation';

type FormData = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(values: FormData) {
    setError(null);
    setMessage(null);
    try {
      await apiRequest('/api/auth/register', { method: 'POST', body: JSON.stringify(values) });
      setMessage('Акаунт створено. Тепер можна увійти.');
      setTimeout(() => router.push('/login'), 800);
    } catch (e: any) {
      setError(e.message);
    }
  }

  return (
    <AuthCard title="Створення облікового запису" subtitle="Введіть дані для реєстрації в системі">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {message && <Message type="success">{message}</Message>}
        {error && <Message type="error">{error}</Message>}

        <div className="space-y-1">
          <label className="block text-sm font-medium text-slate-900">Ім'я</label>
          <input placeholder="Василь" {...register('firstName')} />
          {errors.firstName && <p className="text-xs text-red-500">{errors.firstName.message}</p>}
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium text-slate-900">Прізвище</label>
          <input placeholder="Бурдай" {...register('lastName')} />
          {errors.lastName && <p className="text-xs text-red-500">{errors.lastName.message}</p>}
        </div>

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
          Зареєструватися
        </button>

        <p className="text-center text-sm text-slate-500">
          Вже маєте акаунт?{' '}
          <Link className="font-medium text-slate-900 underline" href="/login">
            Увійти
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
