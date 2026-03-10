import jwt from 'jsonwebtoken';

export type JwtPayload = {
  userId: string;
  email: string;
  purpose?: 'auth' | '2fa_pending';
};

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error('JWT_SECRET is not set');
  return value;
}

export function signAuthToken(payload: Omit<JwtPayload, 'purpose'>) {
  return jwt.sign({ ...payload, purpose: 'auth' }, secret(), { expiresIn: '7d' });
}

export function signTwoFactorToken(payload: Omit<JwtPayload, 'purpose'>) {
  return jwt.sign({ ...payload, purpose: '2fa_pending' }, secret(), { expiresIn: '10m' });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, secret()) as JwtPayload;
}

export function getBearerToken(request: Request) {
  const header = request.headers.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.replace('Bearer ', '').trim();
}
