# Fluenco — Documentação de contexto para IAs

Esta pasta reúne documentos escritos para serem **colados como contexto** em assistentes de IA
(ChatGPT, Claude, Gemini, Cursor, Lovable, Copilot etc.) antes de pedir ajuda com o projeto Fluenco.
Todo o conteúdo foi derivado do código-fonte do repositório (não da proposta nem do roadmap).
Quando o README do repositório diverge do código, **vale o código** — as divergências estão anotadas.

## Índice

| Arquivo | Conteúdo | Tamanho aprox. |
|---|---|---|
| [`FLUENCO_CONTEXTO_COMPLETO.md`](./FLUENCO_CONTEXTO_COMPLETO.md) | Versão única e condensada de tudo abaixo. Comece por aqui se for colar só um arquivo. | ~400 linhas |
| [`01-visao-geral.md`](./01-visao-geral.md) | O que é o Fluenco, público, problema, papéis e glossário. | curto |
| [`02-arquitetura.md`](./02-arquitetura.md) | Stack, pastas, rotas, autenticação, Supabase, deploy, PWA, scripts, testes. | médio |
| [`03-banco-de-dados.md`](./03-banco-de-dados.md) | Tabelas, colunas, RLS, funções RPC, triggers e edge functions (estado final das migrações). | longo |
| [`04-funcionalidades-e-regras.md`](./04-funcionalidades-e-regras.md) | Funcionalidades por papel e regras de negócio exatas (Francs, streak, ranking, badges, loja, atividades, lições, admin). | longo |
| [`05-licoes-formato.md`](./05-licoes-formato.md) | Esquema JSON das lições situacionais, como criar uma nova e lista das existentes. | médio |
| [`06-convencoes-para-ias.md`](./06-convencoes-para-ias.md) | Regras para uma IA que vá alterar o código (idioma, nomes, commits, segurança, checklist de PR). | curto |
| `07-design-system.md` | Identidade visual, tokens de cor/tipografia, componentes, layouts, ilustrações e regras de usabilidade mobile. | — |

## Qual documento colar para cada tipo de tarefa

| Tarefa | Cole |
|---|---|
| Pergunta geral / brainstorming de produto | `FLUENCO_CONTEXTO_COMPLETO.md` ou `01` |
| Nova tela, ajuste de layout ou componente visual | `01` + `02` + `06` + `07-design-system.md` |
| Correção de bug em fluxo do aluno/professor | `02` + `04` + `06` (e `03` se envolver dados) |
| Mudança no banco (nova tabela, coluna, RLS, RPC) | `03` + `04` + `06` |
| Criar ou revisar uma lição situacional (conteúdo em francês) | `05` (e `01` para o glossário) |
| Ajustar gamificação (Francs, streak, ranking, badges, loja) | `04` + `03` |
| Revisão de segurança | `03` + `04` + `06` |
| Onboarding rápido de uma IA em ferramenta com limite de contexto | `FLUENCO_CONTEXTO_COMPLETO.md` |

## Dicas de uso

- Cole o documento **antes** do pedido e diga explicitamente: "use este contexto como fonte de verdade".
- Se a IA tiver acesso ao repositório (Cursor, Claude Code, Lovable), aponte para esta pasta
  (`docs/ai-context/`) em vez de colar.
- Os documentos descrevem o estado do código na data em que foram escritos. Se você alterar
  regras de negócio, tabelas ou rotas, **atualize o documento correspondente** e o
  `FLUENCO_CONTEXTO_COMPLETO.md` no mesmo PR.
- Nenhum documento contém chaves, senhas ou e-mails. Não os acrescente.
