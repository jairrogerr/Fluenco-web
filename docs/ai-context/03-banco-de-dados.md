# 03 — Banco de dados (Supabase / PostgreSQL)

Estado **final** após aplicar, em ordem, as 18 migrações de `supabase/migrations/`
(de `20260412091350_…` a `20261211001901_…`). Todas as tabelas ficam no schema `public` e têm
**RLS habilitado**.

> **Atenção — o banco remoto tem objetos que não estão nas migrações.**
> `src/integrations/supabase/types.ts` (gerado a partir do banco real) lista as funções
> `is_admin()`, `admin_get_professor_stats()` e `admin_delete_professor(p_professor_id)`, que **não são
> criadas por nenhuma migração** (a última migração apenas faz `ALTER FUNCTION public.is_admin() SET
> search_path = public`). Provavelmente também existem políticas RLS para o papel admin criadas fora
> das migrações. Antes de mudar o schema, compare com o banco real (`supabase db diff` ou painel).

## Visão geral das relações

```
auth.users 1─1 profiles ─┬─ N turmas (professor_id)        turmas 1─N profiles (turma_id, alunos)
                         │
turmas 1─N atividades 1─N questoes 1─N alternativas
                                   └─1 gabaritos_lacuna (por questão de lacuna)
atividades 1─N entregas (UNIQUE atividade_id+aluno_id) 1─N respostas (N─1 questoes)
profiles 1─N ranking_semanal (UNIQUE aluno_id+semana_inicio), N─1 turmas
loja_itens 1─N aluno_itens N─1 profiles (UNIQUE aluno_id+item_id)
auth.users 1─N lesson_progress (UNIQUE user_id+lesson_id; lesson_id = id do JSON)
badges 1─N user_badges N─1 auth.users (UNIQUE user_id+badge_id)
cenarios 1─N fases ; cenarios 1─N progresso_aluno   (LEGADO — não usados pelo front)
```

## Tabelas

### `profiles` — perfil de cada usuário (1:1 com `auth.users`)
| Coluna | Tipo | Default / regra |
|---|---|---|
| `id` | uuid PK | FK `auth.users(id)` ON DELETE CASCADE |
| `nome` | text NOT NULL | `''` |
| `role` | text NOT NULL | `'aluno'`; CHECK em (`professor`, `aluno`, `admin`) |
| `status` | text NOT NULL | `'active'` (professor nasce `'pending'` via trigger) |
| `turma_id` | uuid NULL | FK `turmas(id)` ON DELETE SET NULL |
| `streak` | int NOT NULL | 0 |
| `francs` | int NOT NULL | 0 |
| `ultimo_acesso` | date NULL | data do último estudo (usada pelo streak) |
| `protecoes_streak` | int NOT NULL | 0 |
| `avatar_equipado` | text NOT NULL | `'🧑‍🎓'` |
| `moldura_equipada` | text NOT NULL | `'default'` |
| `current_level` | text NOT NULL | `'A1'` (herdado de `turmas.base_level` na criação) |
| `must_change_password` | bool NOT NULL | false (true para alunos criados por professor) |
| `criado_em` | timestamptz | now() |

RLS:
- SELECT: o próprio usuário (`auth.uid() = id`); professores leem perfis de alunos das **suas** turmas.
- UPDATE: o próprio usuário (políticas "Users update own profile" e "Users can clear their own must_change_password").
- INSERT: o próprio usuário (na prática o trigger `handle_new_user` cria o perfil).
- Não há, nas migrações, política para um aluno ler o perfil de colegas nem para o admin ler/alterar outros perfis (ver aviso no topo).

Trigger de proteção `profiles_prevent_privileged_changes_trg` (BEFORE UPDATE) — veja "Triggers".
Colunas **protegidas** (só mudam via servidor): `role`, `turma_id`, `status` (exceto admin),
`francs`, `streak`, `protecoes_streak`, `current_level`. Colunas livres para o próprio usuário:
`nome`, `ultimo_acesso`, `avatar_equipado`, `moldura_equipada`, `must_change_password`.

### `turmas`
| Coluna | Tipo | Default |
|---|---|---|
| `id` | uuid PK | gen_random_uuid() |
| `nome` | text NOT NULL | |
| `idioma` | text NOT NULL | `'frances'` |
| `professor_id` | uuid NULL | FK `profiles(id)` ON DELETE SET NULL |
| `base_level` | text NOT NULL | `'A1'` |
| `criado_em` | timestamptz | now() |

RLS: professor faz tudo (ALL) nas turmas em que `professor_id = auth.uid()`; aluno lê a própria turma.
Não há tela para criar turmas — são criadas no painel do Supabase.

### `atividades`
`id` uuid PK · `titulo` text NOT NULL · `turma_id` uuid NOT NULL → turmas (CASCADE) ·
`professor_id` uuid NOT NULL → profiles (CASCADE) · `prazo` **date** NOT NULL ·
`publicada` bool NOT NULL default false · `criado_em` timestamptz.
RLS: professor ALL nas próprias; aluno SELECT se `publicada = true` e `turma_id` = turma do aluno.

### `questoes`
`id` · `atividade_id` → atividades (CASCADE) · `tipo` text CHECK (`multipla_escolha`, `lacuna`, `aberta`) ·
`enunciado` text · `ordem` int · `pontos` int default 10.
RLS: professor ALL nas questões das próprias atividades; aluno SELECT nas de atividades publicadas da sua turma.
Para `lacuna`, o enunciado é salvo com a resposta entre colchetes (ex.: `Nous [allons] au marché`).

### `alternativas` (múltipla escolha)
`id` · `questao_id` → questoes (CASCADE) · `texto` · `correta` bool default false.
RLS: só a política "Professors manage alternativas" (ALL para o dono da atividade). **Alunos não têm
política de leitura** — leem pela view `alternativas_publicas`, que omite `correta`.
Grants: `SELECT, INSERT, UPDATE, DELETE` para `authenticated` (filtrado pela RLS); nada para `anon`.

### View `alternativas_publicas`
`SELECT id, texto, questao_id FROM alternativas` com `security_invoker = false` (roda com o dono),
filtrando: usuário autenticado **e** (é o professor da atividade **ou** a atividade está publicada
na turma do usuário). Grant SELECT só para `authenticated`.

### `gabaritos_lacuna`
`id` · `questao_id` → questoes (CASCADE) · `resposta_correta` text · `aceitar_sem_acento` bool default true.
RLS: apenas o professor dono (ALL). Alunos nunca leem; a correção é feita no servidor.

### `entregas`
`id` · `atividade_id` → atividades (CASCADE) · `aluno_id` → profiles (CASCADE) ·
`status` text default `'pendente'` CHECK (`pendente`, `entregue`, `corrigida`) ·
`pontuacao_total` int NULL · `entregue_em` timestamptz NULL · UNIQUE (`atividade_id`, `aluno_id`).
RLS: aluno ALL nas próprias; professor SELECT e UPDATE nas entregas das suas atividades.

### `respostas`
`id` · `entrega_id` → entregas (CASCADE) · `questao_id` → questoes (CASCADE) · `resposta_texto` text ·
`correta` bool NULL (NULL = aberta ainda não corrigida) · `pontos_obtidos` int default 0 ·
`feedback_professor` text NULL · `respondido_em` timestamptz.
RLS: aluno ALL nas respostas das próprias entregas; professor SELECT e UPDATE nas das suas atividades.

### `ranking_semanal`
`id` · `aluno_id` → profiles (CASCADE) · `turma_id` → turmas (CASCADE) · `semana_inicio` date
(segunda-feira) · `pontos` int default 0 · `posicao` int NULL · UNIQUE (`aluno_id`, `semana_inicio`).
Índices: (`turma_id`, `semana_inicio`), (`aluno_id`).
RLS: SELECT quando `turma_id = get_user_turma(auth.uid())`. Sem políticas de escrita: só funções
SECURITY DEFINER escrevem.

### `loja_itens`
`id` · `nome` · `descricao` NULL · `tipo` text (`avatar`, `moldura`, `protecao_streak`) · `preco` int ·
`preview` text (emoji do avatar, chave da moldura ou emoji 🛡️) · `ativo` bool default true · `ordem` int.
RLS: autenticados leem itens ativos; professores ALL (não há UI para isso).
Seed: ver `04-funcionalidades-e-regras.md` (Loja).

### `aluno_itens`
`id` · `aluno_id` → profiles (CASCADE) · `item_id` → loja_itens (CASCADE) · `comprado_em` timestamptz ·
`ativo` bool default false (equipado) · UNIQUE (`aluno_id`, `item_id`).
RLS: aluno ALL nos próprios registros.

### `lesson_progress` — progresso nas lições JSON (substitui `progresso_aluno`)
`id` · `user_id` → auth.users (CASCADE) · `lesson_id` text (id do JSON, ex. `au-marche`) ·
`phase_index` int default 0 (quantidade de fases concluídas / próxima fase) · `completed` bool default false ·
`completed_at` timestamptz NULL · `created_at`, `updated_at` timestamptz · UNIQUE (`user_id`, `lesson_id`).
RLS: o próprio usuário faz SELECT/INSERT/UPDATE/DELETE.
Trigger `trg_lesson_progress_updated` (BEFORE UPDATE) executa `update_atualizado_em()` — **essa função
atribui `NEW.atualizado_em`, coluna que não existe nesta tabela** (aqui é `updated_at`); um UPDATE deve
falhar com "record new has no field atualizado_em". Verificar no banco real.

### `badges` (catálogo) e `user_badges`
`badges`: `id` · `code` text UNIQUE · `title` · `description` · `icon` (emoji) · `criteria_type` · `created_at`.
RLS: autenticados leem tudo.
`user_badges`: `id` · `user_id` → auth.users (CASCADE) · `badge_id` → badges (CASCADE) · `earned_at` ·
UNIQUE (`user_id`, `badge_id`). RLS: usuário lê as próprias; inserção só via `award_badge()`.
Seed dos 7 badges: ver `04-funcionalidades-e-regras.md`.

### Legado: `cenarios`, `fases`, `progresso_aluno`
Criadas na 1ª migração, com seed de *Au marché* e *Chez le médecin* (4 fases cada). Hoje as lições vêm
de `src/data/lessons/*.json` e o progresso de `lesson_progress`; **nenhuma página consulta essas
tabelas**. RLS: autenticados leem cenários/fases ativos; "professores" (qualquer professor) ALL;
aluno ALL no próprio `progresso_aluno`.

## Funções (RPC)

Todas `SECURITY DEFINER` com `search_path = public`, salvo indicação.

| Função | Retorno | Quem pode chamar | O que faz |
|---|---|---|---|
| `get_user_role(_user_id uuid)` | text | `authenticated` | Papel do usuário. Usada nas políticas RLS. |
| `get_user_turma(_user_id uuid)` | uuid | `authenticated` | Turma do usuário. Usada nas políticas RLS e na view. |
| `is_admin()` | boolean | (não definida no repo) | Existe no banco real; só tem `ALTER … SET search_path` nas migrações. |
| `submeter_atividade(p_atividade_id uuid, p_respostas jsonb)` | jsonb | `authenticated` | **Entrega + correção automática no servidor** (detalhes abaixo). |
| `award_badge(p_code text)` | boolean | `authenticated` | Concede o badge `p_code` ao `auth.uid()` (idempotente: `ON CONFLICT DO NOTHING`). Retorna `true` só se inseriu agora; `false` se já tinha ou se o código não existe. |
| `subir_nivel_aluno()` | text | `authenticated` | Sobe `current_level` do `auth.uid()` para o próximo nível (A1→A2→B1→B2→C1→C2). Retorna o novo nível ou `NULL` se já está em C2. Liga o bypass do guard. **Não verifica** se as lições foram concluídas (a checagem é feita no front). |
| `incrementar_francs(aluno_id uuid, quantidade int)` | void | **ninguém do cliente** (EXECUTE revogado de PUBLIC/anon/authenticated) | Soma `quantidade` em `profiles.francs` (liga o bypass do guard). O front ainda a chama (lição e correção manual) — ver bugs em `04`. |
| `registrar_pontos_ranking(p_aluno_id, p_turma_id, p_pontos)` | void | revogado do cliente | Upsert em `ranking_semanal` da semana atual (`date_trunc('week', CURRENT_DATE)`, segunda) somando pontos. |
| `atualizar_posicoes_ranking(p_turma_id uuid)` | void | revogado do cliente | Recalcula `posicao` da semana atual da turma: `ROW_NUMBER() OVER (ORDER BY pontos DESC, aluno_id)`. |
| `admin_get_professor_stats()` | setof (professor_id, turma_count, aluno_count) | (não definida no repo) | Existe só em `types.ts`; não é usada pelo front. |
| `admin_delete_professor(p_professor_id uuid)` | void | (não definida no repo) | Existe só em `types.ts`; não é usada pelo front. |

### `submeter_atividade` em detalhe
1. Exige `auth.uid()`; lê a turma do aluno.
2. A atividade precisa existir, estar `publicada` e ser da turma do aluno; senão: `'Atividade indisponível'`.
3. Se já existe entrega `entregue` ou `corrigida`: `'Atividade já entregue'`. (O prazo **não** é verificado.)
4. Cria a entrega com `status = 'entregue'`, `entregue_em = now()`.
5. Para cada questão (por `ordem`), lê `p_respostas->>questao_id`:
   - `multipla_escolha`: a resposta é o **id da alternativa**; correta se `alternativas.correta`.
   - `lacuna`: compara com `gabaritos_lacuna.resposta_correta` usando `lower(trim())`; se
     `aceitar_sem_acento`, remove acentos (á à â ã ä é è ê ë í ì î ï ó ò ô õ ö ú ù û ü ç) dos dois lados.
     Sem gabarito → incorreta.
   - `aberta`: `correta = NULL`, 0 pontos (aguarda o professor).
   - Acerto vale `questoes.pontos`; insere em `respostas`.
6. Grava `pontuacao_total`, soma os pontos em `profiles.francs` (com bypass do guard) e, se o aluno tem
   turma e pontos > 0, chama `registrar_pontos_ranking` + `atualizar_posicoes_ranking`.
7. Retorna `{ entrega_id, pontuacao_total, respostas: [{questao_id, correta, pontos_obtidos, resposta_texto, resposta_correta}] }`.

## Triggers

| Trigger | Tabela / evento | Função | Efeito |
|---|---|---|---|
| `on_auth_user_created` | `auth.users` AFTER INSERT | `handle_new_user()` | Cria o `profiles` a partir de `raw_user_meta_data`: `role` (padrão `aluno`), `nome` (`nome` ou `full_name`). Se professor: `status 'pending'`, sem turma. Senão: `status 'active'`, `turma_id` (uuid válido ou NULL), `current_level` = `turmas.base_level` (ou A1), `must_change_password` do metadata. |
| `profiles_prevent_privileged_changes_trg` | `profiles` BEFORE UPDATE | `profiles_prevent_privileged_changes()` | Libera tudo se `auth.uid() IS NULL` (painel/service role) ou se `current_setting('app.bypass_profile_guard', true) = '1'` (setado por funções confiáveis com `set_config(..., true)`, válido só na transação). Caso contrário bloqueia mudanças em `role`, `turma_id`, `status` (exceto admin, via `get_user_role`), `francs`, `streak`, `protecoes_streak`, `current_level`, com mensagens em português. |
| `update_progresso_timestamp` | `progresso_aluno` BEFORE UPDATE | `update_atualizado_em()` | `NEW.atualizado_em = now()`. |
| `trg_lesson_progress_updated` | `lesson_progress` BEFORE UPDATE | `update_atualizado_em()` | Mesma função — incompatível com a coluna `updated_at` (ver acima). |

## Edge functions (`supabase/functions/`, Deno)

Ambas respondem CORS (`Access-Control-Allow-Origin: *`, métodos POST/OPTIONS) e retornam JSON.

### `create-aluno` (chamada em `/professor/convidar-aluno`)
- **Entrada** (POST, com `Authorization: Bearer <jwt do professor>`): `{ nome, email, turma_id }`.
- **Validações**: token presente (401 "Não autenticado"); sessão válida via cliente anon (401 "Sessão
  inválida"); chamador é `professor` com `status 'active'` (403); `nome`, `email`, `turma_id`
  obrigatórios (400); a turma pertence ao chamador (400 "Turma inválida"). E-mail é normalizado
  (`trim().toLowerCase()`).
- **Efeito**: com a service role, `auth.admin.createUser` com e-mail já confirmado, uma **senha
  temporária fixa definida no código** e `user_metadata { nome, role: 'aluno', turma_id,
  must_change_password: true }`. O trigger cria o perfil herdando o nível da turma.
- **Saída**: `{ ok: true, user_id, temp_password }` ou `{ error }` (e-mail duplicado → "Já existe uma
  conta com este e-mail.").
- Env: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PUBLISHABLE_KEY` ou `SUPABASE_ANON_KEY`.

### `signup-professor` (chamada em `/cadastro-professor`)
- **Entrada** (POST, sem autenticação): `{ nome, email, password }` — todos obrigatórios (400).
- **Efeito**: `auth.admin.createUser` com `email_confirm: true` e `user_metadata { nome, role: 'professor' }`
  → trigger cria perfil `pending`. Se a env `SKIP_PROFESSOR_EMAIL_CONFIRMATION === "true"`, faz upsert
  do perfil com `status 'active'` (auto-aprovação) e retorna `autoApproved: true`.
- **Saída**: `{ ok: true, user_id[, autoApproved] }` ou `{ error }`.
- Não há validação de tamanho de senha no servidor além das regras do Supabase Auth (o formulário exige 8+).
- O `README.md` da função fala em envio de e-mail de confirmação via Resend, mas **o código não envia
  e-mail** (confirma o e-mail automaticamente).

## Migrações (ordem e propósito)

| Migração | Propósito |
|---|---|
| `20260412091350` | Schema inicial: tabelas, índices, `get_user_role`, `get_user_turma`, RLS, `handle_new_user`, `update_atualizado_em`, seed de cenários/fases legados |
| `20260415032258` | `incrementar_francs` |
| `20260416192258` | Recria fases gamificadas dos 2 cenários legados |
| `20260418031605` | `ranking_semanal` + funções; colunas de cosméticos em `profiles`; `loja_itens`, `aluno_itens` + seed |
| `20260503112623` | Trigger de proteção de `profiles`; view `alternativas_publicas`; RPC `submeter_atividade` |
| `20260504002858` | `profiles.status`; `handle_new_user` com status/turma; guard de status |
| `20260506221830` | `lesson_progress` |
| `20260507005629` | Remove leitura de `alternativas` por alunos; guard de francs/streak/proteções; ranking só leitura; revoga RPCs internas |
| `20260507005645` | Re-grant de `get_user_role`/`get_user_turma` para `authenticated` |
| `20260507005936` | `current_level` e `turmas.base_level`; `subir_nivel_aluno` |
| `20260509122303` | Guard ignora chamadas sem JWT (painel/service role) |
| `20260605185129` | `must_change_password` + política de update |
| `20260606022201` | Redefine a senha de um usuário de teste específico (contém senha em texto puro — ver alerta em `06`) |
| `20260606022311` | View `alternativas_publicas` com `security_invoker = false` |
| `20260607130324` | GUC `app.bypass_profile_guard` no guard; funções confiáveis passam a usá-lo |
| `20260725170749` | `badges`, `user_badges`, `award_badge` + seed |
| `20261211001745` | View `alternativas_publicas` com filtro por professor/turma; grants revisados de `alternativas` e `gabaritos_lacuna` |
| `20261211001901` | `ALTER FUNCTION is_admin() SET search_path = public` |
