import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { connectDb } from '@/lib/db';
import { loginSchema } from '@/lib/validation';
import { signAuthToken, signTwoFactorToken } from '@/lib/jwt';
import { User } from '@/models/User';
import { publicUser } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    await connectDb();
    const data = loginSchema.parse(await request.json());
    const user = await User.findOne({ email: data.email.toLowerCase() });

    if (!user) {
      return NextResponse.json({ message: 'Невірний email або пароль' }, { status: 401 });
    }

    const passwordOk = await bcrypt.compare(data.password, user.passwordHash);
    if (!passwordOk) {
      return NextResponse.json({ message: 'Невірний email або пароль' }, { status: 401 });
    }

    if (user.twoFactorEnabled) {
      const tempToken = signTwoFactorToken({ userId: String(user._id), email: user.email });
      return NextResponse.json({ requires2fa: true, tempToken, message: 'Потрібно підтвердити 2FA-код' });
    }

    const token = signAuthToken({ userId: String(user._id), email: user.email });
    return NextResponse.json({ token, user: publicUser(user) });
  } catch (error: any) {
    return NextResponse.json({ message: error?.errors?.[0]?.message || 'Помилка входу' }, { status: 400 });
  }
}
