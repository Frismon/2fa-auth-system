import { NextResponse } from 'next/server';
import { publicUser, requireUser } from '@/lib/auth';

export async function GET(request: Request) {
  const result = await requireUser(request);
  if ('error' in result) return result.error;
  return NextResponse.json({ user: publicUser(result.user) });
}
