import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';

function sameSecret(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function requireAppAccess(request: NextRequest): NextResponse | null {
  const expected = process.env.APP_ACCESS_PASSWORD;
  if (!expected) return null;
  const supplied = request.headers.get('x-app-password') || '';
  if (sameSecret(supplied, expected)) return null;
  return NextResponse.json({ error: 'Acesso não autorizado. Desbloqueie o aplicativo.' }, { status: 401 });
}

export function validatePassword(password: string) {
  const expected = process.env.APP_ACCESS_PASSWORD;
  return Boolean(expected && sameSecret(password, expected));
}
