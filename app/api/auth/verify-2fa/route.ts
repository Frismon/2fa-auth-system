import { NextResponse } from 'next/server';
import speakeasy from 'speakeasy';
import { connectDb } from '@/lib/db';
import { codeSchema } from '@/lib/validation';
import { signAuthToken, verifyToken } from '@/lib/jwt';
import { User } from '@/models/User';
import { publicUser } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    await connectDb();
    const body = await request.json();
    const { code } = codeSchema.parse({ code: body.code });
    const payload = verifyToken(body.tempToken || '');

    if (payload.purpose !== '2fa_pending') {
      return NextResponse.json({ message: 'Невірний тимчасовий токен' }, { status: 401 });
    }

    const user = await User.findById(payload.userId);
    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      return NextResponse.json({ message: '2FA не налаштовано' }, { status: 400 });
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

    const token = signAuthToken({ userId: String(user._id), email: user.email });
    return NextResponse.json({ token, user: publicUser(user) });
  } catch {
    return NextResponse.json({ message: 'Невірний або прострочений 2FA-запит' }, { status: 401 });
  }
}
