# Arabio AI — Chatbot Full Stack com IA

Aplicação **Full Stack** construída com **Next.js (App Router + API Routes)**, **TypeScript**, **React**, integração com **IA (Gemini / OpenRouter / OpenAI)** e suporte à arquitetura com **Supabase** para catálogos e dados em nuvem.

## Principais Recursos

- **Chatbot Full Stack Responsivo:** interface moderna pensada para celular (Android/iOS) e desktop.
- **Rotas de API no Servidor (`/api/chat`, `/api/models`, `/api/memory`, `/api/search`, `/api/access`):** chaves de API protegidas no backend, nunca expostas ao navegador.
- **Integração com Modelos de IA:** suporte a modelos via **Gemini / OpenRouter** (`openrouter/free` e catálogo dinâmico) e **OpenAI** opcional.
- **Memória e Resumo de Conversa:** persistência local com resumo inteligente para manter contexto entre mensagens.
- **Ferramentas Integradas:** consulta pública na Wikipédia, previsão do tempo (Open-Meteo) e cotação/câmbio (Frankfurter).
- **Controle de Acesso:** proteção opcional por senha (`APP_ACCESS_PASSWORD`) para evitar uso indevido da cota da API.

## Stack Tecnológica

- **Frontend:** Next.js 15, React 19, TypeScript, Lucide Icons, CSS responsivo
- **Backend:** Next.js API Routes (Node.js)
- **IA & Dados:** Gemini / OpenRouter / OpenAI, Supabase (arquitetura de catálogo/persistência)
- **Deploy:** Vercel

## Como rodar localmente

Requisitos: **Node.js 20+** e `npm`.

```bash
cp .env.example .env.local
npm install
npm run dev
```

Acesse `http://localhost:3000`.

## Variáveis de ambiente (`.env.local`)

```env
OPENROUTER_API_KEY=sua-chave-aqui
NEXT_PUBLIC_APP_URL=http://localhost:3000
APP_NAME=Arabio AI
OPENAI_API_KEY=
OPENAI_MODEL=
APP_ACCESS_PASSWORD=use-uma-senha-forte
```

> Nunca envie chaves reais (`.env.local`) para o GitHub. Configure as variáveis diretamente no painel da **Vercel** em *Environment Variables*.

## Autor

**Roney Fladson (Arábio Dev)** — Desenvolvedor Rumo a Full Stack  
- GitHub: https://github.com/Arabio
- Portfólio: https://arabiodev.vercel.app
