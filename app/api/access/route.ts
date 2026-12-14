import { NextRequest, NextResponse } from 'next/server';
import { validatePassword } from '@/lib/access';

export async function GET() {
  return NextResponse.json({ required: Boolean(process.env.APP_ACCESS_PASSWORD) });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!process.env.APP_ACCESS_PASSWORD) return NextResponse.json({ ok: true, required: false });
    if (!validatePassword(password)) return NextResponse.json({ error: 'Senha incorreta.' }, { status: 401 });
    return NextResponse.json({ ok: true, required: true });
  } catch {
    return NextResponse.json({ error: 'Não foi possível validar o acesso.' }, { status: 400 });
  }
}
