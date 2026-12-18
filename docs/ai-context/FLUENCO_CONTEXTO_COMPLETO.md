# FLUENCO — Contexto completo do projeto (para colar em uma IA)

> **Instruções para a IA:** Você está ajudando no projeto **Fluenco**, uma aplicação web gamificada
> de aprendizado de francês para alunos e professores do CEL (Centro de Estudo de Línguas, rede
> pública do Estado de São Paulo). Use este documento como **fonte de verdade** sobre o código atual.
> Responda e escreva textos de interface em **português do Brasil**; conteúdo das lições é em
> **francês**. Não invente tabelas, rotas ou funcionalidades que não estejam descritas aqui — se algo
> não estiver documentado, pergunte ou diga que precisa verificar no repositório. Siga as regras de
> segurança (RLS sempre ativo, nunca expor a service role key) e o padrão Conventional Commits.
> Detalhes de identidade visual e layout estão em `docs/ai-context/07-design-system.md` (documento à parte).

---

## 1. Visão geral

- **O que é**: SPA React (instalável via manifest PWA) com duas frentes:
  1. **Lições situacionais gamificadas** — cenários do cotidiano (mercado, médico, estação, restaurante)
     divididos em fases; o aluno ganha **Francs**, mantém **streak**, disputa **ranking semanal** da turma,
     desbloqueia **badges**, compra cosméticos na **loja** e sobe de **nível CEFR**.
  2. **Plataforma de atividades** — o professor cria atividades com prazo para sua turma; questões
     objetivas são corrigidas automaticamente no servidor e as abertas manualmente.
- **Problema**: alunos do CEL não têm ferramenta digital gratuita e integrada ao que o professor ensina.
- **Gratuito**, sem anúncios. Projeto educacional iniciado por sugestão de uma professora de francês do
  CEL de Palmital-SP. Deploy na Vercel (`fluencoapp.vercel.app`).
- **Identidade**: azul royal `#1B3F8B` (primária), dourado `#F5A623` (destaque), fonte sans geométrica
  (Plus Jakarta Sans). Logo: chama (`src/assets/fluenco-flame.png`); nome "Fluen**co**" com "co" dourado.

### Papéis (`profiles.role`)
| Papel | Origem da conta | Faz |
|---|---|---|
| `aluno` | Criado pelo professor (edge function `create-aluno`), já na turma, senha temporária, troca obrigatória no 1º acesso | Lições, atividades, ranking, loja, perfil |
| `professor` | Autocadastro (`signup-professor`), nasce `status='pending'`, precisa de aprovação do admin | Turmas, cadastrar alunos, criar atividades, corrigir |
| `admin` | Definido manualmente no banco | Aprovar/revogar/rejeitar professores, ver catálogo de lições |

Turmas são criadas manualmente no Supabase (não há tela).

### Glossário
- **Francs**: moeda virtual (`profiles.francs`).
- **Streak**: dias seguidos de estudo (`profiles.streak`, referência `ultimo_acesso`).
- **Proteção de streak**: item 🛡️ que evita zerar o streak (`profiles.protecoes_streak`).
- **Cenário / lição situacional**: lição temática em JSON (`src/data/lessons/`). **Fase**: etapa
  (`dialogo`, `multipla_escolha`, `lacuna`, `desafio_final`).
- **Atividade**: exercício do professor com **questões** (`multipla_escolha`, `lacuna`, `aberta`) e prazo.
- **Entrega**: submissão do aluno (`pendente`/`entregue`/`corrigida`) com **respostas**.
- **Turma**: grupo de alunos de um professor, com `base_level` CEFR.
- **Nível CEFR**: A1→A2→B1→B2→C1→C2 (`profiles.current_level`).
- **Avatar** (emoji) e **moldura** (`default`/`gold`/`royal`/`rainbow`): cosméticos.
- **Badge/conquista**: medalha desbloqueável (`badges`, `user_badges`).

---

## 2. Arquitetura

**Stack** (package.json): React ^18.3.1, TypeScript ^5.8.3, Vite ^5.4.21 (plugin react-swc), React Router
DOM ^6.30.1, Tailwind ^3.4.17 + shadcn/ui (Radix) + lucide-react, sonner (toasts), @supabase/supabase-js
^2.120.0, @tanstack/react-query ^5.83.0 (provider montado, mas páginas usam chamadas diretas com
useEffect), date-fns, react-hook-form/zod/recharts disponíveis. Testes: Vitest ^3.2.4 + jsdom + Testing
Library. Lint: ESLint 9. Origem: Lovable (`lovable-tagger` em dev).

**Pastas**
```
src/App.tsx                 rotas + providers (QueryClient, Tooltip, Toaster, Sonner, BrowserRouter, AuthProvider)
src/index.css               tokens de design (variáveis HSL) + utilitários (.fluenco-card)
src/components/             Header, StudentBottomNav, ProtectedRoute, ErrorBoundary, GlobalLoader, ProgressBar,
                            StreakRiskBanner, StreakResetModal, licao/ (FaseDialogo, FaseMultiplaEscolha,
                            FaseLacuna, FaseDesafioFinal), ui/ (shadcn)
src/contexts/AuthContext.tsx
src/data/lessons/           *.json + index.ts      (src/data/mockData.ts não é usado)
src/integrations/supabase/  client.ts, types.ts, previewAuthStorage.ts  (GERADOS — não editar)
src/lib/                    badges.ts, licao-utils.ts (streak, normalize, shuffle), ranking-utils.ts, utils.ts
src/pages/                  uma página por rota
supabase/migrations/        18 migrações SQL     supabase/functions/  create-aluno, signup-professor
vercel.json                 rewrite /(.*) → /index.html
```
Alias `@/` → `src/`.

**Rotas**
| Caminho | Página | Papel |
|---|---|---|
| `/` | Index (HomeRedirect) | redireciona por sessão/papel |
| `/login` | Login | público |
| `/cadastro-professor` | TeacherSignup | público |
| `/aguardando-aprovacao` | AwaitingApproval | — |
| `/trocar-senha` | ChangePassword | — (forçada quando `must_change_password`) |
| `/aluno` | StudentDashboard | aluno |
| `/aluno/atividade/:id` | StudentActivity | aluno |
| `/aluno/licoes` | StudentLessons | aluno |
| `/aluno/licao/:id` | StudentLesson (id do JSON) | aluno |
| `/aluno/ranking` | StudentRanking | aluno |
| `/aluno/loja` | StudentShop | aluno |
| `/aluno/perfil` | StudentProfile | aluno |
| `/professor` | TeacherDashboard | professor |
| `/professor/convidar-aluno` | InviteStudent | professor |
| `/professor/nova-atividade` | CreateActivity | professor |
| `/professor/atividade/:atividadeId/entregas` | TeacherSubmissions | professor |
| `/admin` | AdminDashboard | admin |
| `*` | NotFound | público |

Navegação inferior do aluno: Início, Ranking, Lições, Loja (perfil pelo avatar).

**Autenticação**
1. `AuthProvider`: `onAuthStateChange` + `getSession`; carrega `profiles` do usuário; `loading` → `GlobalLoader`.
2. Login: `signInWithPassword` → `pending` → `/aguardando-aprovacao`; professor → `/professor`;
   admin → `/admin`; senão `/aluno`.
3. Se `profile.must_change_password`, qualquer rota ≠ `/trocar-senha` redireciona para lá; troca via
   `auth.updateUser` (≥ 8 caracteres) e grava `must_change_password = false`.
4. `ProtectedRoute role`: sem usuário → `/login`; `pending` → `/aguardando-aprovacao`; papel errado →
   home do próprio papel.
5. Contexto: `user, profile, loading, signIn, signOut, refreshProfile, updateProfile(patch otimista)`.

**Supabase**: URL e chave publishable configuradas em `src/integrations/supabase/client.ts` (o front não
lê `.env`, apesar do README citar `VITE_SUPABASE_*`). Edge functions usam `SUPABASE_URL`,
`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`/`SUPABASE_PUBLISHABLE_KEY`, `SKIP_PROFESSOR_EMAIL_CONFIRMATION`.

**Deploy/PWA**: Vercel com rewrite SPA. `public/manifest.webmanifest` (standalone, portrait, theme
`#1c3d8f`, background `#f2f4f9`, ícones 192/512 any + maskable). **Sem service worker**.

**Scripts**: `npm run dev` (Vite em **:8080**), `build`, `build:dev`, `preview`, `lint`, `test`
(`vitest run`), `test:watch`. Só existe um teste de exemplo.

---

## 3. Banco de dados (estado final das migrações; todas as tabelas com RLS)

> O banco real tem objetos fora das migrações: `is_admin()`, `admin_get_professor_stats()`,
> `admin_delete_professor(p_professor_id)` aparecem em `types.ts` mas não são criados em nenhuma migração
> (provavelmente há também políticas de admin). Confira o banco real antes de alterar o schema.

**profiles** (1:1 `auth.users`): `id`, `nome`, `role` (aluno|professor|admin, default aluno), `status`
(pending|active, default active), `turma_id`→turmas, `streak` 0, `francs` 0, `ultimo_acesso` date,
`protecoes_streak` 0, `avatar_equipado` '🧑‍🎓', `moldura_equipada` 'default', `current_level` 'A1',
`must_change_password` false, `criado_em`.
RLS: ler/atualizar/inserir o próprio; professor lê alunos das suas turmas.
Trigger de proteção: bloqueia mudanças em `role`, `turma_id`, `status` (exceto admin), `francs`, `streak`,
`protecoes_streak`, `current_level` — a menos que não haja JWT (painel/service role) ou a função tenha
feito `set_config('app.bypass_profile_guard','1',true)`.

**turmas**: `id`, `nome`, `idioma` 'frances', `professor_id`→profiles, `base_level` 'A1', `criado_em`.
RLS: professor ALL nas suas; aluno lê a sua.

**atividades**: `id`, `titulo`, `turma_id`, `professor_id`, `prazo` (date), `publicada` (false), `criado_em`.
RLS: professor ALL nas suas; aluno lê publicadas da sua turma.

**questoes**: `id`, `atividade_id`, `tipo` (multipla_escolha|lacuna|aberta), `enunciado`, `ordem`, `pontos` (10).
RLS: professor ALL; aluno lê das atividades publicadas da turma. Lacunas guardam a resposta entre `[ ]` no enunciado.

**alternativas**: `id`, `questao_id`, `texto`, `correta`. RLS: só professor dono. Alunos leem pela view
**`alternativas_publicas`** (`id, texto, questao_id`, sem `correta`; filtra professor dono ou atividade
publicada da turma; `security_invoker = false`; só `authenticated`).

**gabaritos_lacuna**: `id`, `questao_id`, `resposta_correta`, `aceitar_sem_acento` (true). Só professor.

**entregas**: `id`, `atividade_id`, `aluno_id`, `status` (pendente|entregue|corrigida, default pendente),
`pontuacao_total`, `entregue_em`; UNIQUE(atividade_id, aluno_id). RLS: aluno ALL nas suas; professor SELECT/UPDATE.

**respostas**: `id`, `entrega_id`, `questao_id`, `resposta_texto`, `correta` (NULL = aberta não corrigida),
`pontos_obtidos` 0, `feedback_professor`, `respondido_em`. RLS: aluno ALL nas suas; professor SELECT/UPDATE.

**ranking_semanal**: `id`, `aluno_id`, `turma_id`, `semana_inicio` (segunda), `pontos`, `posicao`;
UNIQUE(aluno_id, semana_inicio). RLS: leitura da própria turma; escrita só por funções.

**loja_itens**: `id`, `nome`, `descricao`, `tipo` (avatar|moldura|protecao_streak), `preco`, `preview`, `ativo`, `ordem`.
RLS: autenticados leem ativos; professores ALL. **aluno_itens**: `id`, `aluno_id`, `item_id`, `comprado_em`,
`ativo` (equipado); UNIQUE(aluno_id, item_id); aluno ALL nos seus.

**lesson_progress**: `id`, `user_id`, `lesson_id` (id do JSON), `phase_index`, `completed`, `completed_at`,
`created_at`, `updated_at`; UNIQUE(user_id, lesson_id); CRUD do próprio usuário. Trigger BEFORE UPDATE usa
`update_atualizado_em()` (escreve `atualizado_em`, coluna inexistente aqui — possível erro em UPDATE).

**badges** (`code` UNIQUE, `title`, `description`, `icon`, `criteria_type`) — leitura para autenticados.
**user_badges** (`user_id`, `badge_id`, `earned_at`; UNIQUE) — leitura própria; inserção via `award_badge`.

**Legado (não usado pelo front)**: `cenarios`, `fases`, `progresso_aluno`.

**Funções RPC** (SECURITY DEFINER, `search_path = public`)
| Função | Cliente pode chamar? | Faz |
|---|---|---|
| `get_user_role(uuid)` / `get_user_turma(uuid)` | sim | helpers de RLS |
| `submeter_atividade(p_atividade_id uuid, p_respostas jsonb) → jsonb` | sim | entrega + correção automática (abaixo) |
| `award_badge(p_code text) → boolean` | sim | concede badge ao `auth.uid()`; `true` só se for novo |
| `subir_nivel_aluno() → text` | sim | sobe `current_level` um nível; NULL em C2 (não valida lições) |
| `incrementar_francs(aluno_id, quantidade)` | **não** (EXECUTE revogado) | soma Francs |
| `registrar_pontos_ranking(p_aluno_id, p_turma_id, p_pontos)` | **não** | soma pontos na semana atual |
| `atualizar_posicoes_ranking(p_turma_id)` | **não** | recalcula posições (pontos DESC, aluno_id) |

`submeter_atividade`: exige atividade publicada da turma do aluno ("Atividade indisponível"); bloqueia
reenvio ("Atividade já entregue"); **não verifica prazo**; cria entrega `entregue`; corrige: múltipla
escolha pela alternativa `correta` (resposta = id da alternativa); lacuna por `lower(trim())` e, se
`aceitar_sem_acento`, sem acentos; aberta fica `correta = NULL`, 0 pontos. Soma `pontos` das corretas em
`pontuacao_total` e em `profiles.francs`, registra no ranking semanal. Retorna
`{entrega_id, pontuacao_total, respostas:[{questao_id, correta, pontos_obtidos, resposta_texto, resposta_correta}]}`.

**Triggers**: `on_auth_user_created` → `handle_new_user()` cria o perfil a partir do metadata (professor:
`pending`, sem turma; aluno: `active`, `turma_id`, `current_level` = `base_level` da turma,
`must_change_password` do metadata). `profiles_prevent_privileged_changes_trg` (proteção acima).
`update_progresso_timestamp` (legado) e `trg_lesson_progress_updated`.

**Edge functions** (Deno, CORS `*`)
- `create-aluno` — POST `{nome, email, turma_id}` com JWT de professor `active`; valida turma do
  professor; cria usuário com e-mail confirmado, senha temporária fixa (constante no código) e metadata
  `{nome, role:'aluno', turma_id, must_change_password:true}`; retorna `{ok, user_id, temp_password}`.
- `signup-professor` — POST `{nome, email, password}` sem auth; cria usuário com e-mail confirmado e
  `role:'professor'` (perfil `pending`); se `SKIP_PROFESSOR_EMAIL_CONFIRMATION=true`, aprova na hora e
  retorna `autoApproved:true`. Não envia e-mail (o README da função diz que envia via Resend).

---

## 4. Funcionalidades e regras de negócio

### Aluno
- **Dashboard** `/aluno`: chips 🛡️ proteções, 🔥 streak, 💰 Francs; banner de streak em risco; atividades
  pendentes (publicadas, prazo ≥ hoje, sem entrega); todas as lições com progresso; top 5 da turma por Francs.
- **Atividade**: uma questão por vez, alternativas embaralhadas, envio via `submeter_atividade`, tela de
  resultado (pontos, Francs, certo/errado, resposta correta; abertas "Aguardando").
- **Lições** `/aluno/licoes`: só as lições do `current_level`. **Lição**: fases em sequência, overlay
  "+N Francs" (2 s), tela "Cenário concluído", "Próximo cenário", tela de subida de nível.
- **Ranking**: semana atual da turma, pódio, variação vs. semana anterior.
- **Loja**: filtros Todos/Avatares/Molduras/Especiais; comprar; equipar.
- **Perfil**: turma, posição na semana, conquistas, progresso nos cenários, histórico de atividades.

### Professor
- **Painel**: turmas (nível base, alunos e seus níveis), atividades (Aberta/Encerrada após 23:59 do prazo,
  entregas/alunos, respostas abertas pendentes, "Ver entregas"), taxa de entrega (%).
- **Cadastrar aluno**: nome, e-mail, turma → mostra a senha temporária.
- **Nova atividade**: título, turma, prazo (não pode ser passado); questões: múltipla escolha (4
  alternativas, 1 correta), lacuna (`[resposta]` no enunciado, opção aceitar sem acento), aberta; pontos 1–100
  (padrão 10); reordenar/remover; **Salvar rascunho** ou **Publicar**. Não há edição posterior.
- **Entregas**: respostas por aluno, status calculado (corrigida/parcial/pendente), quem não entregou,
  correção de abertas (pontos 0…máx + feedback) → atualiza `respostas`, `pontuacao_total`, status
  `corrigida` quando não restam abertas, e credita a diferença de Francs.

### Admin
- Professores: abas Aguardando (Aprovar → `active`; Rejeitar → apaga perfil) e Aprovados (turmas, alunos,
  Revogar → `pending`). Lições: contagem por nível e tabela filtrável.

### Francs
| Evento | Valor |
|---|---|
| Fase de lição | `max(round(acertos/total × 20), 5)` → 5 a 20 (lição de 4 fases: 20–80); repetível |
| Questão objetiva correta | `questoes.pontos` (servidor) |
| Questão aberta corrigida | diferença positiva da pontuação (cliente → `incrementar_francs`) |
| Compra | −preço |

### Streak (`atualizarStreak`, cliente, datas UTC)
Chamado ao concluir cada fase de lição e ao entregar atividade. `ultimo_acesso` = hoje → nada; = ontem →
+1; senão, se tem `ultimo_acesso` e proteção > 0 → consome 1 proteção e mantém; senão → `streak = 1`.
Banner de risco quando `ultimo_acesso` = ontem e streak > 0. Sem push notifications.

### Ranking semanal
Semana começa na segunda (`date_trunc('week')`). Pontos: entregas de atividade (servidor) e fases de
lição (cliente). Correção manual não pontua. Posição por pontos DESC. Só por turma (sem ranking global).

### Badges (`award_badge`, verificados no cliente)
| code | Título | Critério |
|---|---|---|
| `primeira_licao` 🎯 | Primeira lição | concluir uma lição |
| `streak_7` 🔥 / `streak_30` ⚡ / `streak_100` 💎 | N dias seguidos | streak ≥ 7/30/100 |
| `tema_completo` 🌟 | Tema completo | todas as lições do nível atual concluídas |
| `ranking_top1_3sem` 👑 | Tricampeão | 1º lugar na semana atual e nas 2 anteriores (checado ao abrir o ranking) |
| `entrega_antes_prazo` ⏰ | Adiantado | entregar antes do dia do prazo |

### Loja (seed)
Avatares (tipo `avatar`, preview = emoji): Artista 🧑‍🎨 50, Cientista 🧑‍🔬 50, Músico 🧑‍🎤 50, Chef 🧑‍🍳 80,
Astronauta 🧑‍🚀 120. Molduras (`moldura`, preview = chave): Dourada `gold` 100, Azul Royal `royal` 100,
Arco-íris `rainbow` 150. Proteção de Streak (`protecao_streak`) 🛡️ 30.
Comprar: desconta Francs, insere `aluno_itens` (+1 `protecoes_streak` se proteção). Equipar: desativa o
item do mesmo tipo, ativa o novo e grava `avatar_equipado`/`moldura_equipada` com o `preview`.

### Lições e níveis
Progresso em `lesson_progress` (upsert a cada fase: `phase_index = fase+1`, `completed` na última).
Lição concluída recomeça do zero ao reabrir (replay, com Francs de novo). Ao concluir uma lição, se todas
as do `current_level` estão concluídas → `subir_nivel_aluno()`. Hoje as 4 lições são A1, então quem
conclui todas vai para A2 e passa a ver a lista de lições vazia.

---

## 5. Formato das lições (`src/data/lessons/<id>.json`)

```json
{
  "id": "au-marche", "title": "Au marché", "icon": "🧺", "level": "A1",
  "description": "Negociar preços e comprar alimentos no mercado francês", "ordem": 1,
  "phases": [
    { "id": "phase-1", "type": "dialogo", "conteudo": {
        "personagem": "Vendeur", "avatar": "🧑‍🌾",
        "falas": [
          { "autor": "Vendeur", "texto": "Bonjour! Qu'est-ce que vous voulez aujourd'hui?" },
          { "autor": "Você", "opcoes": ["Je voudrais des pommes, s'il vous plaît.", "Je veux du pain.", "Combien coûte ça?"],
            "correta": 0, "feedback_certo": "Parfait! Très poli!", "feedback_errado": "Essa resposta não combina com a situação." }
        ] } },
    { "id": "phase-2", "type": "multipla_escolha", "conteudo": { "questoes": [
        { "enunciado": "Como se diz 'maçã' em francês?", "alternativas": ["la pomme", "la poire", "le raisin", "la cerise"], "correta": 0 }
    ] } },
    { "id": "phase-3", "type": "lacuna", "conteudo": { "frases": [
        { "texto": "Je voudrais des [tomates], s'il vous plaît.", "resposta": "tomates" }
    ] } },
    { "id": "phase-4", "type": "desafio_final", "conteudo": {
        "descricao": "Monte a frase correta para comprar 1 quilo de bananas educadamente.",
        "palavras": ["voudrais", "Je", "bananes", "de", "kilo", "s'il vous plaît", "un"],
        "resposta_correta": ["Je", "voudrais", "un", "kilo", "de", "bananes", "s'il vous plaît"],
        "dica": "Lembre-se: sujeito + verbo + quantidade + produto." } }
  ]
}
```
Regras: autor do aluno é exatamente `"Você"`; `correta` é índice 0-based; opções e alternativas **não são
embaralhadas** (só as palavras do desafio); uma lacuna `[...]` por frase, comparada sem acentos e sem
maiúsculas; desafio compara a sequência exata. Carregamento automático via `import.meta.glob`; não
renomeie `id` existente (quebra o progresso). Não precisa de migração.

**Lições existentes** (todas A1, 4 fases cada): `au-marche` Au marché 🧺 (ordem 1), `chez-le-medecin`
Chez le médecin 🩺 (2), `a-la-gare` À la gare 🚂 (3), `au-restaurant` Au restaurant 🍽️ (4).

---

## 6. Convenções para alterar o código

- UI em pt-BR; lições em francês; entidades/colunas em português snake_case (exceções existentes:
  `role`, `status`, `current_level`, `base_level`, `lesson_progress`, `badges`).
- Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `style:`, `refactor:`).
- Não editar `src/integrations/supabase/client.ts`, `types.ts`, `previewAuthStorage.ts` (gerados).
  Não alterar migrações aplicadas — criar novas.
- Nunca expor a service role key no front; manter RLS em todas as tabelas; regras de economia (Francs,
  streak, compras, nível, badges) devem ir para funções `SECURITY DEFINER` que usem
  `set_config('app.bypass_profile_guard','1',true)`, com EXECUTE só para `authenticated`.
- Nunca enviar gabaritos ao aluno; não gravar senhas em código/migrações.
- Tokens de design: `src/index.css` (variáveis CSS) + `tailwind.config.ts`. Guia completo:
  `docs/ai-context/07-design-system.md`.
- Mobile-first (aluno usa celular; barra de navegação inferior fixa).
- Antes do PR: `npm run lint`, `npm run build`, `npm test`, teste manual em :8080 nos papéis afetados.

---

## 7. Mapa rápido: onde mexer para cada coisa

| Quero alterar… | Arquivo(s) |
|---|---|
| Rotas, guardas, redirecionamento por papel | `src/App.tsx`, `src/components/ProtectedRoute.tsx`, `src/pages/Index.tsx` |
| Sessão, login, perfil carregado | `src/contexts/AuthContext.tsx` |
| Fluxo de uma lição (Francs por fase, subida de nível) | `src/pages/StudentLesson.tsx` |
| Comportamento de um tipo de fase | `src/components/licao/Fase*.tsx` |
| Conteúdo de uma lição | `src/data/lessons/<id>.json` |
| Streak | `src/lib/licao-utils.ts` (`atualizarStreak`), `StreakRiskBanner`, `StreakResetModal` |
| Ranking (semana, molduras) | `src/lib/ranking-utils.ts`, `src/pages/StudentRanking.tsx`, RPCs no SQL |
| Badges | `src/lib/badges.ts` + tabela `badges` (novo badge = nova migração com INSERT) |
| Loja | `src/pages/StudentShop.tsx`, tabela `loja_itens` |
| Responder atividade / correção automática | `src/pages/StudentActivity.tsx`, função SQL `submeter_atividade` |
| Criar atividade | `src/pages/CreateActivity.tsx` |
| Corrigir respostas abertas | `src/pages/TeacherSubmissions.tsx` |
| Painel do professor | `src/pages/TeacherDashboard.tsx` |
| Cadastro de aluno / professor | `src/pages/InviteStudent.tsx` + `supabase/functions/create-aluno`; `src/pages/TeacherSignup.tsx` + `supabase/functions/signup-professor` |
| Aprovação de professores | `src/pages/AdminDashboard.tsx` |
| Cores, fontes, raio, sombras | `src/index.css`, `tailwind.config.ts` (ver `07-design-system.md`) |
| Cabeçalho / navegação inferior / layouts | `src/components/Header.tsx`, `StudentBottomNav.tsx`, `src/components/layout/` |
| Schema, RLS, funções | nova migração em `supabase/migrations/` |

### Dados lidos/escritos por página (resumo)
- **StudentDashboard**: lê `atividades` (+`entregas`), `profiles` da turma (top 5), `lesson_progress`.
- **StudentActivity**: lê `entregas`(+`respostas`), `atividades`(+`turmas`, `questoes`, `alternativas_publicas`); RPC `submeter_atividade`, `award_badge`; escreve `profiles` (streak).
- **StudentLessons**: lê `lesson_progress`. **StudentLesson**: lê/upsert `lesson_progress`; RPCs `incrementar_francs`, `registrar_pontos_ranking`, `atualizar_posicoes_ranking`, `subir_nivel_aluno`, `award_badge`; escreve `profiles` (streak).
- **StudentRanking**: lê `ranking_semanal` (+`profiles`). **StudentShop**: lê `loja_itens`, `aluno_itens`; escreve `profiles`, `aluno_itens`.
- **StudentProfile**: lê `entregas`(+`atividades`), `lesson_progress`, `ranking_semanal`, `turmas`, `badges`, `user_badges`.
- **TeacherDashboard**: lê `turmas`, `profiles`, `atividades`(+`entregas` count), `respostas` (pendentes).
- **CreateActivity**: lê `turmas`; insere `atividades`, `questoes`, `alternativas`, `gabaritos_lacuna`.
- **TeacherSubmissions**: lê `atividades`, `entregas`(+`profiles`, `respostas`, `questoes`), `profiles`; atualiza `respostas`, `entregas`; RPC `incrementar_francs`.
- **AdminDashboard**: lê `profiles` (professores e alunos), `turmas`; atualiza `profiles.status`; apaga `profiles`.
- **ChangePassword**: `auth.updateUser`; atualiza `profiles.must_change_password`.

---

## 8. Problemas conhecidos (pelas migrações do repositório — confirmar no banco real)

1. Streak não persiste: o cliente faz `update` de `streak`/`protecoes_streak`, bloqueado pelo trigger.
2. Compra na loja falha: `update` de `francs` pelo cliente é bloqueado.
3. Francs de lições e de correção manual não são creditados: `incrementar_francs` revogado do cliente
   (erro ignorado; a UI mostra "+N Francs").
4. Pontos de lição não entram no ranking (RPCs de ranking revogadas do cliente).
5. Trigger de `lesson_progress` referencia `atualizado_em` (coluna é `updated_at`) → UPDATE pode falhar.
6. Proteção de streak só pode ser comprada uma vez (UNIQUE em `aluno_itens`).
7. Alunos não leem perfis de colegas (RLS) → ranking e top 5 podem mostrar só o próprio aluno.
8. Ações de admin dependem de políticas/funções fora das migrações; "Rejeitar" tenta
   `auth.admin.deleteUser` no cliente (não funciona com chave pública); coluna "Data de aprovação" mostra
   `criado_em`.
9. Enunciado de lacuna contém a resposta entre colchetes e é legível pelo aluno.
10. RLS permite ao aluno alterar as próprias entregas/respostas, inserir itens sem pagar, chamar
    `award_badge` com qualquer código e `subir_nivel_aluno()` livremente.
11. Datas de streak em UTC (no Brasil o dia "vira" às 21h).
12. Modal de streak zerado quase nunca aparece e mostra "0 dias".
13. Aluno não vê o feedback do professor; rascunhos não podem ser publicados depois; não há criação de turmas na UI.
14. README desatualizado: lições *Au restaurant*/*À la gare* já existem; banner de streak e manifest PWA
    existem (sem service worker); não existe `database/schema.sql`; dev server usa porta 8080 (não 5173).

---

## Resumo do design system (detalhes em `07-design-system.md`)

- **Cores:** azul royal `#1B3F8B` (`primary`) + âmbar `#F5A623` (`accent`); fundo `hsl(224 33% 97%)`. Tokens extras: `primary-deep`, `primary-soft`, `accent-soft`, `success`, `streak-*`, `francs-*`.
- **Fonte:** Plus Jakarta Sans; títulos `font-extrabold tracking-tight`.
- **Logo:** chama azul+âmbar; nome "Fluen**co**" com "co" em âmbar (`components/brand/Logo.tsx`). Versão para fundo azul: `fluenco-flame-on-dark.png`.
- **Layouts:** `AppShell` (telas logadas — barra lateral no computador, barra superior + navegação inferior no celular), `AuthLayout` (login/cadastro), `FocusLayout` (lição/atividade, com ações fixas no rodapé).
- **Kit:** `PageHeader`, `SectionHeader`, `StatPill`, `UserAvatar`, `EmptyState`, `ErrorState`, `LessonCard` (`components/app/`).
- **Classes:** `.fluenco-card`, `.fluenco-input`, `.btn .btn-primary|accent|soft|ghost|muted|success`, `.bg-brand`, `.bg-dots`, `.pb-safe`, `.pb-nav`.
- **Ilustrações SVG:** `ParisScene`, capas por lição via `LessonCover({ lessonId })` (`components/brand/Illustrations.tsx`).
- **Mobile:** toque ≥ 44px, ação principal com largura total, tabelas viram cartões abaixo de `md`, `min-h-dvh`, áreas seguras respeitadas.
