import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { connectDb } from '@/lib/db';
import { registerSchema } from '@/lib/validation';
import { User } from '@/models/User';

export async function POST(request: Request) {
  try {
    await connectDb();
    const body = await request.json();
    const data = registerSchema.parse(body);

    const exists = await User.findOne({ email: data.email.toLowerCase() });
    if (exists) {
      return NextResponse.json({ message: 'Користувач із таким email вже існує' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    await User.create({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email.toLowerCase(),
      passwordHash
    });

    return NextResponse.json({ message: 'Користувача створено' }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ message: error?.errors?.[0]?.message || error.message || 'Помилка реєстрації' }, { status: 400 });
  }
}
