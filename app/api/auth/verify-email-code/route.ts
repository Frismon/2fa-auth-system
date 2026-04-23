import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { connectDb } from '@/lib/db';
import { verifyToken, signAuthToken } from '@/lib/jwt';
import { User } from '@/models/User';
import { publicUser } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    await connectDb();
    const { tempToken, code } = await request.json();

    if (!tempToken || !code) {
      return NextResponse.json({ message: 'Відсутні дані' }, { status: 400 });
    }

    let payload;
    try {
      payload = verifyToken(tempToken);
    } catch {
      return NextResponse.json({ message: 'Невалідний або застарілий токен' }, { status: 401 });
    }

    if (payload.purpose !== '2fa_pending') {
      return NextResponse.json({ message: 'Невалідний токен' }, { status: 401 });
    }

    const user = await User.findById(payload.userId);
    if (!user) {
      return NextResponse.json({ message: 'Користувача не знайдено' }, { status: 404 });
    }

    if (!user.emailCodeHash || !user.emailCodeExpiresAt) {
      return NextResponse.json({ message: 'Код не знайдено. Запросіть новий.' }, { status: 400 });
    }

    if (user.emailCodeExpiresAt < new Date()) {
      return NextResponse.json({ message: 'Термін дії коду вичерпано' }, { status: 400 });
    }

    const codeOk = await bcrypt.compare(String(code), user.emailCodeHash);
    if (!codeOk) {
      return NextResponse.json({ message: 'Невірний код' }, { status: 401 });
    }

    user.emailCodeHash = null;
    user.emailCodeExpiresAt = null;
    await user.save();

    const token = signAuthToken({ userId: String(user._id), email: user.email });
    return NextResponse.json({ token, user: publicUser(user) });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Помилка перевірки' }, { status: 400 });
  }
}
