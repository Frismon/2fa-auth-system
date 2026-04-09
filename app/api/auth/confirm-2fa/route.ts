import { NextResponse } from 'next/server';
import speakeasy from 'speakeasy';
import { codeSchema } from '@/lib/validation';
import { publicUser, requireUser } from '@/lib/auth';

export async function POST(request: Request) {
  const result = await requireUser(request);
  if ('error' in result) return result.error;

  const { code } = codeSchema.parse(await request.json());
  const user = result.user;

  if (!user.pendingTwoFactorSecret) {
    return NextResponse.json({ message: 'Спочатку згенеруйте QR-код для 2FA' }, { status: 400 });
  }

  const verified = speakeasy.totp.verify({
    secret: user.pendingTwoFactorSecret,
    encoding: 'base32',
    token: code,
    window: 1
  });

  if (!verified) {
    return NextResponse.json({ message: 'Невірний 2FA-код' }, { status: 401 });
  }

  user.twoFactorSecret = user.pendingTwoFactorSecret;
  user.pendingTwoFactorSecret = null;
  user.twoFactorEnabled = true;
  await user.save();

  return NextResponse.json({ message: '2FA успішно увімкнено', user: publicUser(user) });
}
