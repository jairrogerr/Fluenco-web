# 04 — Funcionalidades e regras de negócio

Regras extraídas do código atual (`src/pages`, `src/lib`, `src/components/licao`, migrações SQL).
Onde o comportamento depende de onde a regra roda, isso é indicado: **[servidor]** = função SQL/edge
function; **[cliente]** = lógica no navegador.

> Muitas regras de gamificação (streak, compra na loja, Francs de lições, ranking de lições) são
> executadas **no cliente** escrevendo direto em `profiles` ou chamando RPCs internas. Pelas migrações,
> essas escritas são **bloqueadas** pelo trigger de proteção de `profiles` ou pela revogação de
> EXECUTE. Veja a seção "Problemas conhecidos" no final antes de mexer nessas regras.

---

## 1. Funcionalidades por papel

### Aluno
| Tela | Rota | O que faz |
|---|---|---|
| Início | `/aluno` | Avatar + nome, chips de 🛡️ proteções (se > 0), 🔥 streak e 💰 Francs; banner "streak em risco"; **Atividades pendentes** (publicadas, da turma, com prazo ≥ hoje e sem entrega `entregue`/`corrigida`); **Lições situacionais** (todas as lições JSON, com progresso de fases); **Ranking da turma** (top 5 por Francs totais, lido de `profiles`). Modal "streak zerado" (uma vez por sessão). |
| Atividade | `/aluno/atividade/:id` | Responde questão por questão (barra de progresso), alternativas de múltipla escolha embaralhadas; ao final envia via RPC `submeter_atividade`; mostra resultado (pontos, Francs, certo/errado por questão, resposta correta quando errou, "Aguardando" para abertas). Se já entregou, mostra o resultado salvo. |
| Lições | `/aluno/licoes` | Lista **apenas as lições do nível CEFR atual** do aluno, com progresso e estado (não iniciada / em andamento / concluída). |
| Lição | `/aluno/licao/:id` | Executa as fases da lição; animação "+N Francs" entre fases; tela "Cenário concluído" com total de Francs e botão "Próximo cenário"; tela "Você subiu de nível!" quando aplicável. |
| Ranking | `/aluno/ranking` | Ranking semanal da turma (período "D a D de mês"), pódio top 3 + lista, variação ↑/↓/— vs. semana anterior. Ao abrir, verifica o badge "Tricampeão". |
| Loja | `/aluno/loja` | Filtros Todos / Avatares / Molduras / Especiais; comprar e equipar. |
| Perfil | `/aluno/perfil` | Dados, turma, posição no ranking da semana, **Conquistas** (todos os badges, ganhos destacados), **Progresso nos cenários**, **Histórico de atividades** (5 últimas, "ver todas"). |
| Troca de senha | `/trocar-senha` | Obrigatória no 1º acesso (senha ≥ 8 caracteres). |

### Professor
| Tela | Rota | O que faz |
|---|---|---|
| Painel | `/professor` | **Minhas turmas** (nome, nível base, nº de alunos, lista de alunos com `current_level`, destacando quem está acima do nível base); **Atividades criadas** (turma, prazo, "Aberta"/"Encerrada" — encerrada após 23:59:59 do dia do prazo —, entregas/alunos, nº de respostas abertas pendentes de correção, link "Ver entregas"); **Taxa de entrega** por atividade (`entregas / alunos da turma`, em %). Botões "Cadastrar aluno" e "Nova atividade". |
| Cadastrar aluno | `/professor/convidar-aluno` | Nome, e-mail e turma → edge function `create-aluno`; mostra a senha temporária para repassar ao aluno. |
| Nova atividade | `/professor/nova-atividade` | Ver seção 6. |
| Entregas | `/professor/atividade/:atividadeId/entregas` | Lista entregas com respostas por questão, status calculado (corrigida / parcial / pendente), lista de alunos que **não entregaram**, e formulário de correção para questões abertas (pontos + feedback). |

### Admin
| Tela | Rota | O que faz |
|---|---|---|
| Painel de Controle | `/admin` | Seção **Professores**: abas "Aguardando" (Aprovar / Rejeitar) e "Aprovados" (cadastro, nº de turmas, nº de alunos, Revogar). Totais de professores/aprovados. Seção **Lições situacionais**: contagem por nível CEFR, filtro por nível, tabela (ID, título, nível, nº de fases, status "Ativa"). |

- **Aprovar**: `profiles.status = 'active'`. **Revogar**: `status = 'pending'` (com confirmação).
- **Rejeitar**: tenta `supabase.auth.admin.deleteUser` no cliente (indisponível com a chave pública) e
  depois `DELETE` em `profiles` (com confirmação).
- A coluna "Data de aprovação" exibe, na verdade, `profiles.criado_em`.

---

## 2. Francs (moeda)

| Origem | Valor | Onde |
|---|---|---|
| Concluir uma **fase** de lição | `max(round(acertos / total × 20), 5)` → de **5 a 20** por fase. Fase sem itens avaliáveis (total 0) conta 100% = 20. | [cliente] `StudentLesson.handleFaseConcluida` → RPC `incrementar_francs` |
| Lição completa (4 fases) | soma das fases: **20 a 80** | idem |
| Questão objetiva correta em atividade | `questoes.pontos` (padrão 10, professor escolhe 1–100) | [servidor] `submeter_atividade` |
| Questão aberta corrigida | aumento da `pontuacao_total` da entrega após a correção (só se a diferença for positiva) | [cliente] `TeacherSubmissions` → RPC `incrementar_francs` |
| Compra na loja | −`preco` do item | [cliente] `StudentShop` (update direto em `profiles.francs`) |

- Refazer uma lição já concluída concede Francs de novo (não há limite).
- `francs` é coluna protegida: só muda via função com bypass ou sem JWT (painel).

## 3. Streak

Lógica em `src/lib/licao-utils.ts → atualizarStreak()` [cliente]. É chamada **ao concluir cada fase
de lição** e **ao entregar uma atividade** (não no login). Datas em formato `YYYY-MM-DD` calculadas
com `toISOString()` (**UTC**).

1. Se `ultimo_acesso == hoje` → nada muda.
2. Se `ultimo_acesso == ontem` → `streak + 1`, `ultimo_acesso = hoje`.
3. Senão, se existe `ultimo_acesso` **e** `protecoes_streak > 0` → consome 1 proteção, mantém o
   streak, `ultimo_acesso = hoje`, toast "🛡️ Sua proteção de streak foi usada automaticamente!".
   (Uma proteção cobre qualquer intervalo de ausência, não apenas 1 dia.)
4. Senão (primeiro estudo ou sem proteção) → `streak = 1`, `ultimo_acesso = hoje`.

UI:
- **Banner de risco** (`StreakRiskBanner`): no dashboard quando `ultimo_acesso == ontem` e `streak > 0`
  ("Seu streak de N dias está em risco!" + link para lições). É o que existe de "notificação" — não há
  push notification.
- **Modal de streak zerado** (`StreakResetModal`): uma vez por sessão (`sessionStorage`) se
  `ultimo_acesso` não é hoje nem ontem **e** `streak === 0`.
- Badges de streak: ver seção 5.

## 4. Ranking semanal

- Semana começa na **segunda-feira**: no servidor `date_trunc('week', CURRENT_DATE)`; no cliente
  `getSemanaInicio()` (`ranking-utils.ts`).
- Pontos entram em `ranking_semanal` por `registrar_pontos_ranking` (soma) e as posições são
  recalculadas por `atualizar_posicoes_ranking` (`pontos DESC`, desempate por `aluno_id`).
- Fontes de pontos:
  - **Entrega de atividade** [servidor]: pontos = `pontuacao_total` automática (se > 0 e o aluno tem turma).
  - **Fase de lição** [cliente]: `registrarPontosRanking(aluno, turma, francsGanhos)` chama as duas RPCs.
  - Correção manual de questões abertas **não** soma no ranking.
- A tela `/aluno/ranking` lê a semana atual e a anterior da turma (join com `profiles` para nome,
  avatar e moldura) e mostra variação de posição.
- O card "Ranking da turma" do dashboard é diferente: top 5 por **Francs totais** (`profiles.francs`).
- Não há ranking global entre turmas.

## 5. Conquistas (badges)

Catálogo na tabela `badges`; concessão via RPC `award_badge(code)` (idempotente); toast
"<ícone> Conquista desbloqueada!" só quando é nova. Checagens em `src/lib/badges.ts` [cliente].

| `code` | Título | Ícone | Critério no código | Quando é verificado |
|---|---|---|---|---|
| `primeira_licao` | Primeira lição | 🎯 | Concluir (última fase) qualquer lição | Ao concluir uma lição |
| `streak_7` | 7 dias seguidos | 🔥 | `streak >= 7` | Após fase de lição, após entrega, ao abrir o perfil |
| `streak_30` | 30 dias seguidos | ⚡ | `streak >= 30` | idem |
| `streak_100` | 100 dias seguidos | 💎 | `streak >= 100` | idem |
| `tema_completo` | Tema completo | 🌟 | Todas as lições do `current_level` concluídas | Ao concluir uma lição |
| `ranking_top1_3sem` | Tricampeão | 👑 | `posicao = 1` na semana atual e nas 2 anteriores (consecutivas) | Ao abrir `/aluno/ranking` |
| `entrega_antes_prazo` | Adiantado | ⏰ | Momento da entrega < `prazo` (data interpretada como 00:00 UTC do dia) | Ao entregar atividade |

Nota: na lição, o badge de streak usa o valor de `profile.streak` **antes** da atualização.

## 6. Atividades (professor → aluno)

**Criação** (`CreateActivity`) [cliente, gravando direto nas tabelas com RLS]:
- Campos: título, turma (apenas as do professor), prazo (data; não pode ser no passado — comparado com
  23:59:59 do dia), questões.
- Tipos de questão:
  - `multipla_escolha`: exatamente **4 alternativas**, todas preenchidas, **1 correta** (radio).
  - `lacuna`: o enunciado marca a lacuna com colchetes (`Nous [allons] au marché`); o texto entre
    colchetes preenche automaticamente o campo de resposta (editável); opção "aceitar sem acento"
    (padrão ligado). Gravado em `gabaritos_lacuna`.
  - `aberta`: resposta livre, corrigida manualmente.
- Pontos por questão: padrão 10, entre 1 e 100. Questões podem ser reordenadas, recolhidas e removidas.
- **Salvar rascunho** (`publicada = false`; valida só título/turma/prazo) ou **Publicar**
  (valida também: ≥ 1 questão, enunciados, alternativas e correta marcada). Não há tela para editar,
  publicar depois ou excluir uma atividade existente.
- Ordem de gravação: `atividades` → `questoes` → `alternativas` → `gabaritos_lacuna` (sem transação).

**Resposta do aluno** (`StudentActivity`):
- Atividade só é visível se publicada e da turma do aluno; dashboard só lista prazo ≥ hoje.
- Múltipla escolha: alternativas vêm da view `alternativas_publicas` (sem `correta`) e são embaralhadas.
- Lacuna: o enunciado é exibido trocando o primeiro `[...]` por `___`.
- Envio: `submeter_atividade(p_atividade_id, { [questao_id]: resposta })` — para múltipla escolha a
  resposta é o id da alternativa. Correção automática conforme `03-banco-de-dados.md`.
- Não é possível reenviar. O servidor não bloqueia entregas após o prazo.
- Após a entrega: atualiza streak e verifica badges de streak e "Adiantado".

**Status da entrega** (`entregas.status`):
- `pendente`: valor padrão da coluna (não é gravado pelo fluxo atual).
- `entregue`: gravado por `submeter_atividade` (sempre, mesmo sem questões abertas).
- `corrigida`: gravado pelo professor ao salvar uma correção quando não resta resposta com `correta IS NULL`.
- Na tela do professor o status exibido é calculado: sem abertas → "corrigida"; todas as abertas
  corrigidas → "corrigida"; parte → "parcial"; nenhuma → "pendente".

**Correção manual** (`TeacherSubmissions`): por resposta aberta, pontos (limitados a 0…`questoes.pontos`)
e feedback opcional → `respostas.pontos_obtidos`, `feedback_professor`, `correta = pontos > 0`;
recalcula `entregas.pontuacao_total` (soma de `pontos_obtidos`) e o status; credita a diferença de
Francs via `incrementar_francs`. O aluno **não vê** o `feedback_professor` em nenhuma tela atual.

## 7. Lições situacionais

- Conteúdo em `src/data/lessons/*.json` (formato em `05-licoes-formato.md`), carregado com
  `import.meta.glob` e ordenado por `ordem`.
- Cada lição tem um `level` CEFR. Hoje **todas as 4 lições são A1**.
- **Progresso** em `lesson_progress` (`user_id`, `lesson_id`, `phase_index`, `completed`, `completed_at`):
  a cada fase concluída faz upsert com `phase_index = fase + 1` e `completed = (era a última fase)`.
- Ao abrir uma lição, retoma em `phase_index`; se `phase_index >= nº de fases` (já concluída), recomeça
  da fase 0 (replay). Ao refazer, o upsert grava `completed = false` até terminar de novo.
- Correção de cada fase (no cliente):
  - `dialogo`: falas do personagem aparecem em sequência; em cada fala "Você" o aluno escolhe 1 opção
    (sem embaralhar); feedback certo/errado por 1,8 s; acertos/total = falas com opções.
  - `multipla_escolha`: questões em sequência, confirmar → mostra certo/errado → próxima (sem embaralhar).
  - `lacuna`: input no lugar do `[...]`; compara com `normalize()` (trim, minúsculas, **sem acentos**);
    se errar mostra a resposta correta.
  - `desafio_final`: palavras embaralhadas; o aluno toca para montar a frase; correto se a sequência é
    idêntica a `resposta_correta` (1 acerto de 1). Mostra a `dica` ao errar; animação ao acertar.
- Entre fases: overlay "+N Francs / Fase X concluída!" por 2 s.
- **Subida de nível** (ao concluir uma lição): se todas as lições do `current_level` estão concluídas,
  chama `subir_nivel_aluno()` e mostra "Você subiu de nível!" (A1→A2…); em C2 mostra "Parabéns!".
  Com o conteúdo atual, concluir as 4 lições A1 leva o aluno a **A2**, nível sem lições — a tela
  `/aluno/licoes` fica vazia (o dashboard continua listando todas as lições).
- A rota `/aluno/licao/:id` não verifica o nível do aluno (qualquer lição pode ser aberta pelo link).

## 8. Loja

Seed de `loja_itens`:

| Ordem | Nome | Tipo | Preço | `preview` |
|---|---|---|---|---|
| 1 | Avatar Artista | avatar | 50 | 🧑‍🎨 |
| 2 | Avatar Cientista | avatar | 50 | 🧑‍🔬 |
| 3 | Avatar Músico | avatar | 50 | 🧑‍🎤 |
| 4 | Avatar Chef | avatar | 80 | 🧑‍🍳 |
| 5 | Avatar Astronauta | avatar | 120 | 🧑‍🚀 |
| 6 | Moldura Dourada | moldura | 100 | `gold` |
| 7 | Moldura Azul Royal | moldura | 100 | `royal` |
| 8 | Moldura Arco-íris | moldura | 150 | `rainbow` |
| 9 | Proteção de Streak | protecao_streak | 30 | 🛡️ |

- **Comprar** [cliente]: exige saldo ≥ preço; atualiza `profiles.francs`; insere `aluno_itens`
  (`ativo = false`); se falhar a inserção, tenta devolver os Francs. Para `protecao_streak`, também
  incrementa `profiles.protecoes_streak`.
- **Equipar** (avatar/moldura): desativa os outros itens equipados do mesmo tipo, marca o item
  `ativo = true` e grava `profiles.avatar_equipado = preview` ou `profiles.moldura_equipada = preview`.
- Molduras são renderizadas por `molduraClasses()` em `ranking-utils.ts` (`gold` = anel dourado com
  brilho, `royal` = anel azul, `rainbow` = borda em gradiente, `default` = anel cinza).
- Botões: "Comprar" (desabilitado sem saldo), "Equipar", "Equipado ✓"; proteção sempre mostra "Comprar".

## 9. Cadastro e aprovação

- Professor se cadastra → `pending` → admin aprova (`active`). Com a env
  `SKIP_PROFESSOR_EMAIL_CONFIRMATION=true` na edge function, é aprovado automaticamente.
- Aluno é criado pelo professor ativo, já na turma, com nível = `base_level` da turma e troca de senha
  obrigatória.
- Turmas e admins são criados manualmente no Supabase.

---

## 10. Problemas conhecidos / divergências (verificar antes de alterar)

Baseado nas migrações do repositório; o banco real pode ter ajustes fora delas.

1. **Streak não persiste**: `atualizarStreak` faz `update` direto de `streak`/`protecoes_streak` em
   `profiles`, colunas bloqueadas pelo trigger de proteção → o update falha (erro só no console).
2. **Compra na loja falha**: o `update` de `profiles.francs` é bloqueado pelo trigger → toast
   "Não foi possível concluir a compra.".
3. **Francs de lições e de correção manual não são creditados**: `incrementar_francs` teve EXECUTE
   revogado de `authenticated`; o erro não é verificado e a UI mostra "+N Francs" mesmo assim.
4. **Pontos de lições não entram no ranking**: `registrar_pontos_ranking`/`atualizar_posicoes_ranking`
   também foram revogados do cliente.
5. **Progresso de lição pode não salvar após a 1ª fase**: o trigger de `lesson_progress` usa
   `update_atualizado_em()`, que escreve `atualizado_em` (coluna inexistente; a coluna é `updated_at`).
6. **Proteção de streak só pode ser comprada uma vez**: `aluno_itens` tem UNIQUE (`aluno_id`, `item_id`).
7. **Ranking/top 5 podem mostrar só o próprio aluno**: alunos não têm política RLS para ler `profiles`
   de colegas (o ranking faz `profiles!inner`).
8. **Admin depende de políticas que não estão nas migrações** (ler todos os professores, alterar
   `status` de outro usuário, excluir perfil). `is_admin`, `admin_get_professor_stats` e
   `admin_delete_professor` existem só no banco real; as duas últimas não são usadas.
9. **Vazamento do gabarito de lacunas**: o enunciado da questão `lacuna` é salvo com a resposta entre
   colchetes e é legível pelo aluno via RLS; o front apenas troca por `___` na exibição.
10. **Escritas diretas do aluno**: RLS permite ao aluno alterar as próprias `entregas`/`respostas`
    (FOR ALL), inserir `aluno_itens` sem pagar, chamar `award_badge` com qualquer código e
    `subir_nivel_aluno()` sem ter concluído lições.
11. **Datas em UTC**: streak e "hoje" usam `toISOString()`; no Brasil (UTC−3) o "dia" vira às 21h.
12. **Modal de streak zerado** quase nunca aparece (exige `streak === 0`, mas o reset grava 1) e sempre
    mostra "0 dias".
13. Feedback do professor não é exibido ao aluno; rascunhos de atividade não podem ser publicados depois.
14. README desatualizado: cita *Au restaurant* e *À la gare* como futuras (já existem), "Notificações de
    streak em risco" e "PWA" como pendentes (há banner in-app e manifest, sem service worker),
    `database/schema.sql` e porta 5173 (o dev server usa 8080).
