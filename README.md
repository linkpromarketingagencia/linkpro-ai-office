# LinkPro AI Office

Escritório virtual pixel art da LinkPro Marketing, com 12 agentes especializados.

## Stack
- React + TypeScript + Vite
- Supabase Auth + Postgres + Row Level Security
- Supabase Edge Functions
- OpenAI Responses API (modelo econômico configurado: gpt-6-luna)

## Agentes
Diretor, Espião (pesquisa), Estrategista, Copywriter, Editor de vídeo, Motion designer, Social media, Designer de carrossel, Designer de página, Gestor de tráfego, Comercial e Cara da TI.

## Desenvolvimento local
Requer Node.js 22+.

```bash
npm install
cp .env.example .env.local
# preencha VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev
```

## Variáveis do frontend
- `VITE_SUPABASE_URL=https://blqtwfucfbpvosgldbde.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY`: use a chave publicável `sb_publishable_...` do Supabase.

A chave publicável pode estar no frontend; as tabelas expostas estão protegidas por RLS. Nunca use a chave secreta do Supabase no navegador.

## Segredo do backend
No Supabase > Edge Functions > Secrets, configure `OPENAI_API_KEY`. Essa chave deve ficar somente no backend. Nunca coloque a chave OpenAI em `.env`, GitHub, navegador ou aplicativo desktop.

## Banco e execução
As migrações ficam em `supabase/migrations`. O cadastro cria um workspace e um projeto inicial através da RPC `create_workspace`. A função `agent-execute` valida sessão e associação ao workspace antes de chamar a OpenAI e gravar o resultado.

## Publicação web
Conecte este repositório ao Cloudflare Pages (ou outro host estático):
- Build command: `npm run build`
- Build output directory: `dist`
- Node version: `22`
- Defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` nas variáveis de ambiente de produção e preview.

## Segurança e limites
- A chave OpenAI existe somente nos secrets das Edge Functions.
- O frontend usa apenas chave publicável Supabase.
- RLS isola os dados por organização.
- A execução de tarefas requer usuário autenticado com papel owner/admin.
- A função gera texto; não envia mensagens, publica anúncios nem executa ações externas.
- O instalador desktop (LinkPro AI Chip) ainda precisa de empacotamento, assinatura e teste em Windows; não distribua um binário antes dessas etapas.
