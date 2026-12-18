# 01 — Visão geral do Fluenco

## O que é

O **Fluenco** é uma aplicação web (SPA instalável como PWA via manifest) de **aprendizado de francês
gamificado**, criada para alunos e professores do **CEL – Centro de Estudo de Línguas**, programa
gratuito da rede pública do Estado de São Paulo que oferece cursos de idiomas a estudantes de
escolas públicas. O projeto nasceu de uma sugestão de uma professora de francês do CEL (unidade de
Palmital-SP) e é desenvolvido como projeto educacional sem fins lucrativos, sem anúncios.

- Nome exibido: **Fluen**co (o "co" aparece destacado na cor dourada da marca).
- Idioma da interface: **português do Brasil**. Idioma ensinado: **francês**.
- URL de produção indicada no README: `fluencoapp.vercel.app` (deploy na Vercel).

## Problema

Os alunos do CEL têm aulas presenciais, mas não há ferramentas digitais gratuitas e integradas ao
programa que incentivem o estudo fora da sala. Apps genéricos (ex.: Duolingo) não dialogam com o
conteúdo que o professor trabalha em aula.

## Proposta (duas frentes)

1. **Lições situacionais gamificadas** — o aluno pratica francês em cenários do cotidiano
   (mercado, médico, estação de trem, restaurante), em fases curtas (diálogo, múltipla escolha,
   lacunas, desafio final), ganhando **Francs**, mantendo **streak** e competindo no **ranking semanal**
   da turma. Há **conquistas (badges)**, **loja de cosméticos** e **níveis CEFR**.
2. **Plataforma de atividades** — o professor cria atividades com prazo para sua turma
   (múltipla escolha, lacuna e resposta aberta). Questões objetivas são corrigidas automaticamente
   no servidor; respostas abertas são corrigidas manualmente com pontuação e feedback.

## Papéis (campo `profiles.role`)

| Papel | Como a conta nasce | O que faz |
|---|---|---|
| **aluno** | Criado por um professor aprovado em `/professor/convidar-aluno` (edge function `create-aluno`), já vinculado a uma turma e com senha temporária. Precisa trocar a senha no 1º acesso. | Faz lições, responde atividades, vê ranking, compra/equipa itens na loja, vê perfil e conquistas. |
| **professor** | Autocadastro em `/cadastro-professor` (edge function `signup-professor`). Nasce com `status = 'pending'` e só acessa após aprovação de um admin (exceto se a flag de auto-aprovação estiver ligada no servidor). | Vê suas turmas e alunos (com nível CEFR), cadastra alunos, cria atividades, acompanha entregas e corrige respostas abertas. |
| **admin** | Definido manualmente no banco (não há tela de criação). | Aprova, revoga ou rejeita professores; consulta o catálogo de lições por nível. |

Observação: **turmas não são criadas pela interface** — são inseridas diretamente no banco
(painel do Supabase) e associadas a um professor (`turmas.professor_id`).

## Glossário

| Termo | Significado no Fluenco |
|---|---|
| **Francs** | Moeda virtual (coluna `profiles.francs`). Ganha ao concluir fases de lições e ao acertar questões de atividades; gasta na loja. Também alimenta o ranking. |
| **Streak** | Contador de dias consecutivos de estudo (`profiles.streak`), atualizado quando o aluno conclui uma fase de lição ou entrega uma atividade. Data de referência em `profiles.ultimo_acesso`. |
| **Proteção de streak** | Item da loja (🛡️). Cada proteção (`profiles.protecoes_streak`) é consumida automaticamente para evitar que o streak seja zerado após um dia sem estudo. |
| **Cenário / lição situacional** | Uma lição temática (ex.: *Au marché*). No código atual cada lição é um arquivo JSON em `src/data/lessons/`. Na UI aparecem como "Lições situacionais" e "Cenário concluído". As tabelas `cenarios`/`fases`/`progresso_aluno` do banco são legado e não são mais usadas pelo front. |
| **Fase** | Etapa de uma lição. Tipos: `dialogo`, `multipla_escolha`, `lacuna`, `desafio_final`. Cada lição atual tem 4 fases. |
| **Atividade** | Exercício criado pelo professor para uma turma, com prazo (`atividades.prazo`), composto por **questões** (`multipla_escolha`, `lacuna`, `aberta`). Pode ser rascunho (`publicada = false`) ou publicada. |
| **Entrega** | Submissão de uma atividade por um aluno (`entregas`), com status `pendente`, `entregue` ou `corrigida`, pontuação total e as **respostas** por questão. |
| **Turma** | Grupo de alunos de um professor (`turmas`), com idioma (padrão `frances`) e nível base CEFR (`base_level`). |
| **Nível CEFR** | Nível do Quadro Europeu Comum de Referência: A1, A2, B1, B2, C1, C2. O aluno herda o `base_level` da turma ao ser criado (`profiles.current_level`) e sobe de nível ao concluir todas as lições do nível atual. |
| **Avatar** | Emoji que representa o aluno (`profiles.avatar_equipado`, padrão 🧑‍🎓). Outros avatares são comprados na loja. |
| **Moldura** | Borda decorativa ao redor do avatar (`profiles.moldura_equipada`): `default`, `gold`, `royal`, `rainbow`. |
| **Badge / conquista** | Medalha desbloqueável (`badges` + `user_badges`), ex.: "Primeira lição", "7 dias seguidos", "Tricampeão". |
| **Ranking semanal** | Classificação dos alunos da mesma turma pelos pontos da semana (segunda a domingo), tabela `ranking_semanal`. |
| **Aguardando aprovação** | Estado `status = 'pending'` do professor recém-cadastrado; redireciona para `/aguardando-aprovacao`. |
| **Senha temporária** | Senha inicial dada ao aluno pelo professor; força a troca em `/trocar-senha` (`must_change_password = true`). |

## Identidade visual (resumo)

Azul royal profundo `#1B3F8B` (primária) e dourado/âmbar `#F5A623` (destaque), tipografia sans-serif
geométrica (Plus Jakarta Sans no Tailwind). Logo: chama estilizada (`src/assets/fluenco-flame.png`).
Detalhes completos de design ficam em **`07-design-system.md`** (documento separado).
