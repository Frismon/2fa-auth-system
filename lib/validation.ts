import { z } from 'zod';

export const registerSchema = z.object({
  firstName: z.string().min(2, 'Вкажіть імʼя'),
  lastName: z.string().min(2, 'Вкажіть прізвище'),
  email: z.string().email('Некоректний email'),
  password: z.string().min(8, 'Пароль має містити мінімум 8 символів')
});

export const loginSchema = z.object({
  email: z.string().email('Некоректний email'),
  password: z.string().min(1, 'Вкажіть пароль')
});

export const codeSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Код має складатися з 6 цифр')
});
