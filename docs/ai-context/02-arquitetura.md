# 02 — Arquitetura

## Stack (versões declaradas no `package.json`)

| Camada | Tecnologia |
|---|---|
| UI | React `^18.3.1` + React DOM `^18.3.1` |
| Linguagem | TypeScript `^5.8.3` |
| Build/dev server | Vite `^5.4.21` com `@vitejs/plugin-react-swc` `^3.11.0` |
| Roteamento | React Router DOM `^6.30.1` (`BrowserRouter`) |
| Estilo | Tailwind CSS `^3.4.17`, `tailwindcss-animate`, `@tailwindcss/typography`, `class-variance-authority`, `clsx`, `tailwind-merge` |
| Componentes | shadcn/ui (Radix UI) em `src/components/ui/`, ícones `lucide-react` `^0.462.0` |
| Notificações | `sonner` `^1.7.4` e o toaster do shadcn (`@/hooks/use-toast`) — os dois estão montados no `App` |
| Dados | `@supabase/supabase-js` `^2.120.0`; `@tanstack/react-query` `^5.83.0` (o `QueryClientProvider` está montado, mas as páginas fazem chamadas diretas ao Supabase com `useEffect`/`useState`, sem `useQuery`) |
| Formulários/validação | `react-hook-form`, `zod` (disponíveis; as páginas atuais usam estado local e validação manual) |
| Datas | `date-fns` `^3.6.0` |
| Gráficos | `recharts` (disponível) |
| Outros | `next-themes`, `vaul`, `embla-carousel-react`, `cmdk`, `input-otp`, `resend` (listado como dependência, mas não é usado no código atual) |
| Backend | Supabase (PostgreSQL + Auth + RLS + Edge Functions em Deno) |
| Testes | Vitest `^3.2.4` + jsdom + Testing Library |
| Lint | ESLint 9 + `typescript-eslint` + `eslint-plugin-react-hooks` + `eslint-plugin-react-refresh` |
| Ferramentas Lovable | `lovable-tagger` (plugin só em modo development) e plugins `@lovable.dev/*`; o projeto foi iniciado no Lovable |

## Estrutura de pastas

```
Fluenco-web/
├── index.html                # HTML base (lang pt-br, meta PWA, manifest, theme-color)
├── public/                   # favicon, ícones PWA (pwa-*, maskable-*), apple-touch-icon, opengraph.png, manifest.webmanifest, robots.txt
├── docs/                     # identidade visual (identity.txt, logos), proposta (docx/pdf) e ai-context/
├── src/
│   ├── main.tsx              # createRoot + import do index.css
│   ├── App.tsx               # Providers + todas as rotas
│   ├── index.css             # Tokens de design (variáveis CSS HSL) + classes utilitárias (ex.: .fluenco-card)
│   ├── assets/               # fluenco-flame.png (logo do header)
│   ├── components/
│   │   ├── Header.tsx, StudentBottomNav.tsx, ProtectedRoute.tsx, ErrorBoundary.tsx,
│   │   │   GlobalLoader.tsx, ProgressBar.tsx, StreakRiskBanner.tsx, StreakResetModal.tsx, NavLink.tsx
│   │   ├── licao/            # FaseDialogo, FaseMultiplaEscolha, FaseLacuna, FaseDesafioFinal
│   │   ├── layout/, brand/, app/  # layouts (AppShell, AuthLayout, FocusLayout), logo/ilustrações e kit de UI
│   │   │                          # do redesign de layout — ver 07-design-system.md
│   │   └── ui/               # componentes shadcn/ui
│   ├── contexts/AuthContext.tsx   # sessão, perfil, signIn/signOut/refreshProfile/updateProfile
│   ├── data/
│   │   ├── lessons/          # lições situacionais em JSON + index.ts (carregamento e helpers CEFR)
│   │   └── mockData.ts       # dados mock antigos (não importados por nenhuma página)
│   ├── hooks/                # use-mobile, use-toast
│   ├── integrations/supabase/ # client.ts, types.ts, previewAuthStorage.ts (GERADOS — não editar)
│   ├── lib/                  # badges.ts, licao-utils.ts, ranking-utils.ts, utils.ts (cn)
│   ├── pages/                # uma página por rota
│   └── test/                 # setup.ts + example.test.ts
├── supabase/
│   ├── config.toml           # apenas project_id
│   ├── migrations/           # 18 migrações SQL (aplicar em ordem de nome)
│   └── functions/            # create-aluno, signup-professor (Deno)
├── tailwind.config.ts, postcss.config.js, components.json (shadcn)
├── vite.config.ts            # porta 8080, alias @, dedupe de react/react-query
├── vitest.config.ts, eslint.config.js, tsconfig*.json
└── vercel.json               # rewrite SPA
```

> Divergência: o README mostra uma estrutura antiga (`database/schema.sql`, `pages/aluno/`, `.jsx`)
> que não existe. O schema vive em `supabase/migrations/`.

### Alias `@/`

`@` aponta para `./src` (configurado em `vite.config.ts`, `vitest.config.ts` e `tsconfig`).
Ex.: `import { supabase } from "@/integrations/supabase/client";`

## Mapa de rotas (`src/App.tsx`)

| Caminho | Página (`src/pages/`) | Acesso |
|---|---|---|
| `/` | `Index.tsx` (`HomeRedirect`) | Público; redireciona conforme sessão/papel |
| `/login` | `Login.tsx` | Público |
| `/cadastro-professor` | `TeacherSignup.tsx` | Público |
| `/aguardando-aprovacao` | `AwaitingApproval.tsx` | Sem guarda (exibe mensagem e botão Sair) |
| `/trocar-senha` | `ChangePassword.tsx` | Sem guarda explícita (usada pelo aluno no 1º acesso) |
| `/aluno` | `StudentDashboard.tsx` | `aluno` |
| `/aluno/atividade/:id` | `StudentActivity.tsx` | `aluno` |
| `/aluno/licoes` | `StudentLessons.tsx` | `aluno` |
| `/aluno/licao/:id` | `StudentLesson.tsx` (`:id` = id da lição JSON, ex. `au-marche`) | `aluno` |
| `/aluno/ranking` | `StudentRanking.tsx` | `aluno` |
| `/aluno/loja` | `StudentShop.tsx` | `aluno` |
| `/aluno/perfil` | `StudentProfile.tsx` | `aluno` |
| `/professor` | `TeacherDashboard.tsx` | `professor` |
| `/professor/convidar-aluno` | `InviteStudent.tsx` | `professor` |
| `/professor/nova-atividade` | `CreateActivity.tsx` | `professor` |
| `/professor/atividade/:atividadeId/entregas` | `TeacherSubmissions.tsx` | `professor` |
| `/admin` | `AdminDashboard.tsx` | `admin` |
| `*` | `NotFound.tsx` | Público |

Navegação inferior do aluno (`StudentBottomNav`): Início (`/aluno`), Ranking, Lições, Loja.
O perfil é acessado pelo avatar no cabeçalho/dashboard.

## Fluxo de autenticação

Implementado em `src/contexts/AuthContext.tsx`, `src/components/ProtectedRoute.tsx`,
`src/App.tsx` e `src/pages/Index.tsx`.

1. **Sessão**: `AuthProvider` usa `supabase.auth.onAuthStateChange` + `getSession()`. Com sessão,
   busca o perfil em `profiles` (`select("*")` pelo id do usuário). Enquanto carrega, `loading = true`
   e o app mostra `GlobalLoader`.
2. **Login** (`/login`): `signIn(email, senha)` → `supabase.auth.signInWithPassword` → busca o perfil
   → redireciona: `status = 'pending'` → `/aguardando-aprovacao`; `professor` → `/professor`;
   `admin` → `/admin`; demais → `/aluno`. Erro genérico: "E-mail ou senha incorretos". Se o usuário
   já estiver logado ao abrir `/login`, é redirecionado da mesma forma.
3. **Troca obrigatória de senha**: em `AppRoutes`, se há usuário e `profile.must_change_password`
   é `true`, **qualquer rota** diferente de `/trocar-senha` redireciona para `/trocar-senha`.
   Lá o usuário define senha (mínimo 8 caracteres, confirmação igual) via `supabase.auth.updateUser`,
   depois `profiles.must_change_password = false`, e vai para `/aluno`.
4. **Professor pendente**: `ProtectedRoute` e `HomeRedirect` enviam `status = 'pending'` para
   `/aguardando-aprovacao`.
5. **Guarda por papel**: `ProtectedRoute role="..."` — sem usuário → `/login`; papel diferente do
   exigido → redireciona para a home do próprio papel (`/professor`, `/admin` ou `/aluno`).
6. **Logout**: `signOut()` → `supabase.auth.signOut()` e limpa estado; páginas navegam para `/login`.
7. **Cadastro de professor**: `/cadastro-professor` chama a edge function `signup-professor`
   (`supabase.functions.invoke`). Sucesso → mensagem de conta criada aguardando aprovação
   (ou aprovada automaticamente se o servidor retornar `autoApproved`).
8. **Cadastro de aluno**: só por professor ativo, via edge function `create-aluno`.

O contexto expõe: `user`, `profile`, `loading`, `signIn`, `signOut`, `refreshProfile`
(recarrega do banco) e `updateProfile(patch)` (atualização otimista só no estado local).

Campos do tipo `Profile` no contexto: `id, nome, role, status, turma_id, must_change_password,
streak, francs, ultimo_acesso, criado_em, protecoes_streak, avatar_equipado, moldura_equipada,
current_level`.

## Cliente Supabase

- Arquivo gerado: `src/integrations/supabase/client.ts` (URL e chave **publishable/anon** do projeto
  estão configuradas nele; não copie os valores para outros lugares). Usa
  `brokeredPreviewStorage()` (de `previewAuthStorage.ts`, gerado pelo Lovable) como storage de sessão,
  com `persistSession` e `autoRefreshToken`.
- Tipos gerados: `src/integrations/supabase/types.ts` (`Database`). Várias páginas usam
  `(supabase as any)` para tabelas/RPCs que estavam fora dos tipos na época (ex.: `lesson_progress`).
- `supabase/config.toml` contém apenas o `project_id`.
- O README cita variáveis `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` e um `.env.example`, mas o
  código atual **não lê variáveis de ambiente** no front (usa as constantes do `client.ts`) e não há
  `.env.example` no repositório. As edge functions leem `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
  `SUPABASE_PUBLISHABLE_KEY`/`SUPABASE_ANON_KEY` e `SKIP_PROFESSOR_EMAIL_CONFIRMATION` do ambiente do Supabase.

## Deploy

- **Front-end**: Vercel. `vercel.json` reescreve todas as rotas para `/index.html`
  (`{"source": "/(.*)", "destination": "/index.html"}`), necessário para o React Router.
  Build: `npm run build` → pasta `dist/`.
- **Banco**: migrações em `supabase/migrations/` (aplicadas no projeto Supabase; o histórico indica
  que parte delas foi gerada pelo Lovable).
- **Edge functions**: `supabase/functions/create-aluno` e `supabase/functions/signup-professor`,
  publicadas no Supabase (Deno, `Deno.serve`).

## PWA

- `public/manifest.webmanifest`: `name`/`short_name` "Fluenco", `start_url` `/`, `display: standalone`,
  `orientation: portrait`, `background_color #f2f4f9`, `theme_color #1c3d8f`, `lang pt-BR`, ícones
  192/512 (`any`) e 192/512 (`maskable`).
- `index.html` referencia o manifest, `theme-color`, `apple-touch-icon` e metas
  `apple-mobile-web-app-*`.
- **Não há service worker** nem `vite-plugin-pwa` (o README menciona "Vite PWA Plugin" num trecho
  comentado). Sem cache offline.

## Scripts npm

| Script | Comando |
|---|---|
| `npm run dev` | `vite` — servidor de desenvolvimento em **http://localhost:8080** (host `::`). O README diz 5173, mas o `vite.config.ts` fixa 8080. |
| `npm run build` | `vite build` |
| `npm run build:dev` | `vite build --mode development` |
| `npm run preview` | `vite preview` |
| `npm run lint` | `eslint .` |
| `npm test` | `vitest run` |
| `npm run test:watch` | `vitest` |

Há `package-lock.json` e `bun.lock(b)`; use **npm** por padrão.

## Testes

- `vitest.config.ts`: ambiente `jsdom`, `globals: true`, setup `src/test/setup.ts`
  (importa `@testing-library/jest-dom` e simula `window.matchMedia`), inclui
  `src/**/*.{test,spec}.{ts,tsx}`.
- Hoje existe apenas `src/test/example.test.ts` (teste trivial). Não há testes de páginas,
  regras de negócio nem de banco.

## Tratamento de erros e carregamento

- `ErrorBoundary` envolve todo o app.
- Páginas mostram `Skeleton` durante carregamento e mensagens de erro com opção de tentar de novo.
- Várias telas registram `beforeunload` para avisar antes de sair com trabalho não salvo
  (lição em andamento, atividade em andamento, criação de atividade, correções não salvas).
