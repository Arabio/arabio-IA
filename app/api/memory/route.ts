import { requireAppAccess } from '@/lib/access';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

type Item = { role: 'user' | 'assistant'; content: string };

export async function POST(request: NextRequest) {
  const denied = requireAppAccess(request);
  if (denied) return denied;
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'Configure a chave do OpenRouter primeiro.' }, { status: 503 });

  try {
    const body = await request.json();
    const messages: Item[] = Array.isArray(body.messages) ? body.messages.slice(-60) : [];
    const previous = typeof body.previous === 'string' ? body.previous.slice(0, 8000) : '';
    if (!messages.length) return NextResponse.json({ error: 'Não há conversa para resumir.' }, { status: 400 });

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        'X-Title': process.env.APP_NAME || 'Arabio AI',
      },
      body: JSON.stringify({
        model: 'openrouter/free',
        messages: [
          { role: 'system', content: 'Resuma a conversa para memória de longo prazo de um chatbot. Guarde somente fatos ditos pelo usuário, preferências explícitas, projetos em andamento, decisões e pendências. Separe fatos de hipóteses. Não invente nem conclua dados pessoais. Remova repetição. Seja compacto, mas preserve detalhes úteis. Retorne apenas o resumo em português.' },
          { role: 'user', content: `Resumo anterior:\n${previous || '(vazio)'}\n\nConversa recente:\n${messages.map((m) => `${m.role === 'user' ? 'Usuário' : 'IA'}: ${m.content}`).join('\n')}` },
        ],
        temperature: 0.2,
        max_tokens: 1200,
      }),
    });
    const data = await response.json();
    if (!response.ok) return NextResponse.json({ error: data?.error?.message || 'Não foi possível resumir a conversa.' }, { status: response.status });
    const summary = data?.choices?.[0]?.message?.content;
    if (typeof summary !== 'string') return NextResponse.json({ error: 'O modelo não retornou um resumo.' }, { status: 502 });
    return NextResponse.json({ summary });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Erro ao criar memória.' }, { status: 500 });
  }
}
