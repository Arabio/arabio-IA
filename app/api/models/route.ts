import { requireAppAccess } from '@/lib/access';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

type OpenRouterModel = {
  id: string;
  name?: string;
  context_length?: number;
  pricing?: { prompt?: string; completion?: string };
  architecture?: { input_modalities?: string[] };
};

export async function GET(request: NextRequest) {
  const denied = requireAppAccess(request);
  if (denied) return denied;

  const models: Array<{ id: string; name: string; context_length: number | null }> = [];
  const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY);
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL);

  if (hasOpenRouter) {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` },
        next: { revalidate: 300 },
      });
      if (!response.ok) throw new Error(`OpenRouter respondeu ${response.status}`);
      const payload = await response.json();
      const all: OpenRouterModel[] = payload.data ?? [];
      const free = all
        .filter((model) => Number(model.pricing?.prompt ?? 1) === 0 && Number(model.pricing?.completion ?? 1) === 0)
        .filter((model) => !model.architecture?.input_modalities || model.architecture.input_modalities.includes('text'))
        .map((model) => ({ id: model.id, name: model.name ?? model.id, context_length: model.context_length ?? null }))
        .sort((a, b) => a.name.localeCompare(b.name));
      models.push({ id: 'openrouter/free', name: 'Automático grátis (vários modelos)', context_length: null }, ...free);
    } catch {
      models.push({ id: 'openrouter/free', name: 'Automático grátis (OpenRouter)', context_length: null });
    }
  }

  if (hasOpenAI) {
    models.unshift({ id: 'openai-api', name: `OpenAI oficial (${process.env.OPENAI_MODEL})`, context_length: null });
  }

  return NextResponse.json({
    configured: hasOpenRouter || hasOpenAI,
    models,
    message: !hasOpenRouter && !hasOpenAI ? 'Configure OPENROUTER_API_KEY ou OPENAI_API_KEY + OPENAI_MODEL.' : undefined,
  });
}
