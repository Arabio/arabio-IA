# Arabio AI

Chatbot em Next.js com personalidade configurável, seletor dinâmico de modelos, histórico local, memória resumida e ferramentas públicas de pesquisa.

## O que já está implementado

- Interface responsiva para celular e computador.
- Catálogo dinâmico de modelos gratuitos do OpenRouter.
- Integração opcional com a API oficial da OpenAI, desde que você configure uma chave e o identificador do modelo.
- Rota de chat no servidor: a chave da API não é enviada ao navegador.
- Personalidade informal, fofa e debochada, com palavrões moderados, sem prometer um modo literalmente sem limites.
- Histórico de conversas salvo no `localStorage` do navegador.
- Campo de memória fixa e resumo de conversa para reutilizar contexto em novos chats.
- Pesquisa na Wikipédia, consulta de clima via Open-Meteo e câmbio de referência via Frankfurter (APIs públicas, sem chave própria).
- Proteção opcional por senha de acesso (`APP_ACCESS_PASSWORD`) para evitar que qualquer visitante consuma sua cota de IA.
- Endpoints de API separados para modelos, chat, pesquisa e resumo de memória.

## Limites importantes

1. Não existe uma API que dê acesso literalmente a todas as IAs. O OpenRouter agrega muitos modelos e provedores, mas o catálogo, os modelos gratuitos e os limites mudam.
2. Modelos gratuitos têm cotas, filas e limites de requisições. A aplicação não promete disponibilidade ilimitada.
3. A memória desta versão fica no navegador/dispositivo. Ela não sincroniza automaticamente entre aparelhos. Para memória em nuvem e múltiplas contas, conecte um banco com autenticação, como Supabase, em uma próxima etapa.
4. A memória longa não aumenta a janela de contexto do modelo. O app envia um resumo e as mensagens recentes relevantes; isso é uma forma prática de recuperar contexto, não bilhões de tokens reais.
5. O plano Hobby da Vercel é voltado a projetos pessoais e não comerciais. Confira os termos antes de publicar um serviço comercial.

## Rodar localmente

Requisitos: Node.js 20 ou superior e npm.

```bash
cp .env.example .env.local
npm install
npm run dev
```

Abra `http://localhost:3000`.

## Configurar a IA

1. Crie uma conta no [OpenRouter](https://openrouter.ai/).
2. Crie uma chave em [openrouter.ai/keys](https://openrouter.ai/keys).
3. Coloque a chave no `.env.local`:

```env
OPENROUTER_API_KEY=sua-chave-aqui
NEXT_PUBLIC_APP_URL=http://localhost:3000
APP_NAME=Arabio AI
OPENAI_API_KEY=
OPENAI_MODEL=
APP_ACCESS_PASSWORD=use-uma-senha-forte-para-o-seu-site
```

4. Reinicie o servidor de desenvolvimento.

O modelo `openrouter/free` escolhe automaticamente um modelo gratuito disponível. Também dá para selecionar modelos gratuitos individuais no menu. As políticas de cotas e disponibilidade são determinadas pelo provedor. Para usar a API oficial da OpenAI, configure `OPENAI_API_KEY` e `OPENAI_MODEL`; essa integração é opcional e tem cobrança própria da plataforma de API.

## Publicar gratuitamente na Vercel

1. Crie um repositório no GitHub e envie estes arquivos.
2. Importe o repositório em [Vercel](https://vercel.com/).
3. Nas configurações do projeto, adicione `OPENROUTER_API_KEY` e `APP_NAME` em **Environment Variables**.
4. Adicione `NEXT_PUBLIC_APP_URL` com o endereço público que a Vercel fornecer.
5. Opcionalmente, adicione `OPENAI_API_KEY` e `OPENAI_MODEL` para ativar a API oficial da OpenAI.
6. Configure `APP_ACCESS_PASSWORD` com uma senha forte para restringir o uso do chatbot. Se deixar vazio, qualquer pessoa que encontrar o site poderá usar sua cota da API.
7. Faça o deploy.

Não coloque sua chave em arquivos do frontend, em mensagens, no GitHub ou em variáveis `NEXT_PUBLIC_`. A variável `OPENROUTER_API_KEY` deve existir somente no servidor.

## Privacidade

As conversas e memórias ficam no armazenamento local do navegador. O texto enviado ao chatbot é encaminhado ao provedor escolhido (OpenRouter ou OpenAI) e fica sujeito aos termos e políticas desse provedor/modelo. Evite inserir senhas, dados bancários ou informações sensíveis.
