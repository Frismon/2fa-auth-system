import { NextResponse } from 'next/server';
import { connectDb } from '@/lib/db';
import { getBearerToken, verifyToken } from '@/lib/jwt';
import { User } from '@/models/User';

export async function requireUser(request: Request) {
  const token = getBearerToken(request);
  if (!token) {
    return { error: NextResponse.json({ message: 'Authorization token is missing' }, { status: 401 }) };
  }

  try {
    const payload = verifyToken(token);
    if (payload.purpose !== 'auth') {
      return { error: NextResponse.json({ message: 'Invalid token purpose' }, { status: 401 }) };
    }
    await connectDb();
    const user = await User.findById(payload.userId);
    if (!user) {
      return { error: NextResponse.json({ message: 'User not found' }, { status: 404 }) };
    }
    return { user, payload };
  } catch {
    return { error: NextResponse.json({ message: 'Invalid or expired token' }, { status: 401 }) };
  }
}

export function publicUser(user: any) {
  return {
    id: String(user._id),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    twoFactorEnabled: user.twoFactorEnabled,
    createdAt: user.createdAt
  };
}
