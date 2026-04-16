import { NextResponse } from 'next/server';
import speakeasy from 'speakeasy';
import { codeSchema } from '@/lib/validation';
import { publicUser, requireUser } from '@/lib/auth';

export async function POST(request: Request) {
  const result = await requireUser(request);
  if ('error' in result) return result.error;

  const { code } = codeSchema.parse(await request.json());
  const user = result.user;

  if (!user.twoFactorEnabled || !user.twoFactorSecret) {
    return NextResponse.json({ message: '2FA вже вимкнено' });
  }

  const verified = speakeasy.totp.verify({
    secret: user.twoFactorSecret,
    encoding: 'base32',
    token: code,
    window: 1
  });

  if (!verified) {
    return NextResponse.json({ message: 'Невірний 2FA-код' }, { status: 401 });
  }

  user.twoFactorEnabled = false;
  user.twoFactorSecret = null;
  user.pendingTwoFactorSecret = null;
  await user.save();

  return NextResponse.json({ message: '2FA вимкнено', user: publicUser(user) });
}
