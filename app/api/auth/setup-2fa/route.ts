import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import speakeasy from 'speakeasy';
import { requireUser } from '@/lib/auth';

export async function POST(request: Request) {
  const result = await requireUser(request);
  if ('error' in result) return result.error;

  const user = result.user;
  const appName = process.env.APP_NAME || '2FA System';
  const secret = speakeasy.generateSecret({
    name: `${appName} (${user.email})`,
    issuer: appName,
    length: 20
  });

  user.pendingTwoFactorSecret = secret.base32;
  await user.save();

  const qrCode = await QRCode.toDataURL(secret.otpauth_url || '');
  return NextResponse.json({ qrCode, manualKey: secret.base32 });
}
