# 05 — Formato das lições situacionais (JSON)

As lições ficam em **`src/data/lessons/*.json`**, uma por arquivo. Não há banco nem painel para
editá-las: basta criar/editar o JSON. `src/data/lessons/index.ts` carrega todos os arquivos com
`import.meta.glob("./*.json", { eager: true })` e ordena por `ordem`.

> As tabelas `cenarios`/`fases` do banco são legado e **não** são lidas pelo app.

## Tipos (de `src/data/lessons/index.ts`)

```ts
export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export interface LessonPhase {
  id: string;                     // ex.: "phase-1" (único dentro da lição)
  type: "dialogo" | "multipla_escolha" | "lacuna" | "desafio_final";
  conteudo: any;                  // formato depende de `type` (abaixo)
}

export interface Lesson {
  id: string;           // slug único = nome do arquivo sem .json; usado na URL /aluno/licao/:id e em lesson_progress.lesson_id
  title: string;        // título exibido (em francês, ex. "Au marché")
  description: string;  // descrição em português
  ordem: number;        // posição na lista e define a "próxima lição"
  level: CefrLevel;     // nível CEFR em que a lição aparece em /aluno/licoes
  icon?: string;        // emoji (padrão "📘")
  phases: LessonPhase[];
}
```

Helpers exportados: `lessons`, `getLessonById(id)`, `getNextLesson(id)` (próxima por `ordem`,
independentemente do nível), `getLessonsByLevel(level)`, `CEFR_LEVELS`, `getNextCefrLevel(level)`.

## Convenções de idioma

- **Francês**: `title`, falas do personagem, opções de diálogo, frases de lacuna, palavras do desafio,
  alternativas que sejam frases em francês, `feedback_certo` pode ser em francês.
- **Português (pt-BR)**: `description`, enunciados das questões de múltipla escolha, `descricao` e `dica`
  do desafio final, `feedback_errado` (geralmente), o autor do aluno `"Você"`.

## Conteúdo por tipo de fase

### `dialogo` — conversa com um personagem (componente `FaseDialogo`)
```json
{
  "id": "phase-1",
  "type": "dialogo",
  "conteudo": {
    "personagem": "Vendeur",
    "avatar": "🧑‍🌾",
    "falas": [
      { "autor": "Vendeur", "texto": "Bonjour! Qu'est-ce que vous voulez aujourd'hui?" },
      {
        "autor": "Você",
        "opcoes": ["Je voudrais des pommes, s'il vous plaît.", "Je veux du pain.", "Combien coûte ça?"],
        "correta": 0,
        "feedback_certo": "Parfait! Très poli!",
        "feedback_errado": "Essa resposta não combina com a situação. Tente de novo!"
      }
    ]
  }
}
```
- Fala do personagem: `{ autor, texto }` — exibida automaticamente (0,8 s entre falas).
- Fala do aluno: `autor` **exatamente `"Você"`** (é assim que o componente identifica a vez do aluno),
  `opcoes` (array de strings), `correta` (índice 0-based), `feedback_certo` / `feedback_errado`
  (opcionais; padrões "Bem!" e "Tente prestar mais atenção.").
- As opções **não são embaralhadas** — varie a posição da correta.
- Pontuação: acertos / nº de falas com `opcoes`. Errar não bloqueia: o diálogo segue.

### `multipla_escolha` (componente `FaseMultiplaEscolha`)
```json
{
  "id": "phase-2",
  "type": "multipla_escolha",
  "conteudo": {
    "questoes": [
      { "enunciado": "Como se diz 'maçã' em francês?", "alternativas": ["la pomme", "la poire", "le raisin", "la cerise"], "correta": 0 }
    ]
  }
}
```
- `alternativas`: array de strings (as lições atuais usam 4); `correta`: índice 0-based.
- Exibidas na ordem do JSON (sem embaralhar). Pontuação: acertos / nº de questões.

### `lacuna` (componente `FaseLacuna`)
```json
{
  "id": "phase-3",
  "type": "lacuna",
  "conteudo": {
    "frases": [
      { "texto": "Je voudrais des [tomates], s'il vous plaît.", "resposta": "tomates" }
    ]
  }
}
```
- Marque **uma única** lacuna por frase com `[...]` (o texto entre colchetes não é exibido; se houver
  mais de um par de colchetes, todos os campos compartilham o mesmo valor digitado).
- `resposta` é comparada após `normalize()`: `trim`, minúsculas e **remoção de acentos**
  (então "coute" aceita "coûte").
- Pontuação: acertos / nº de frases. Ao errar, a resposta correta é mostrada.

### `desafio_final` — montar a frase (componente `FaseDesafioFinal`)
```json
{
  "id": "phase-4",
  "type": "desafio_final",
  "conteudo": {
    "descricao": "Monte a frase correta para comprar 1 quilo de bananas educadamente.",
    "palavras": ["voudrais", "Je", "bananes", "de", "kilo", "s'il vous plaît", "un"],
    "resposta_correta": ["Je", "voudrais", "un", "kilo", "de", "bananes", "s'il vous plaît"],
    "dica": "Lembre-se: em francês, a ordem é sujeito + verbo + quantidade + produto."
  }
}
```
- `palavras`: blocos que o aluno toca (são embaralhados na tela). Um bloco pode ter várias palavras
  (`"s'il vous plaît"`, `"par carte"`).
- `resposta_correta`: sequência exata esperada (comparação **exata**, sensível a maiúsculas e acentos).
  Deve conter exatamente os mesmos blocos de `palavras`.
- `dica`: exibida se o aluno errar. Pontuação: 1/1 ou 0/1.

## Como adicionar uma nova lição (passo a passo)

1. Crie `src/data/lessons/<slug>.json` (slug em minúsculas com hífens, ex. `a-la-boulangerie`).
   O campo `id` deve ser igual ao slug.
2. Preencha `title`, `icon`, `level` (A1…C2), `description` (pt-BR) e `ordem` (próximo número livre;
   hoje vai de 1 a 4).
3. Monte `phases` — o padrão atual é 4 fases: `dialogo` → `multipla_escolha` → `lacuna` →
   `desafio_final`, com ids `phase-1`…`phase-4`. Outros tipos de fase não são renderizados.
4. Verifique: índices `correta` válidos; autor do aluno `"Você"`; uma lacuna `[...]` por frase;
   `palavras` e `resposta_correta` com os mesmos blocos; JSON válido (aspas duplas, sem vírgula final).
5. Rode `npm run dev` e abra `/aluno/licao/<slug>` logado como aluno para testar todas as fases.
   A lição aparece em `/aluno/licoes` apenas para alunos cujo `current_level` é igual ao `level` dela,
   e sempre aparece no dashboard e no painel do admin.
6. Rode `npm run lint` e `npm run build`.

Cuidados:
- **Não renomeie o `id`** de uma lição existente: o progresso dos alunos (`lesson_progress.lesson_id`)
  ficaria órfão.
- Adicionar uma lição a um nível muda a regra de subida de nível e do badge `tema_completo`
  (exigem concluir **todas** as lições do nível).
- Não é preciso migração SQL para criar lições.

## Lições existentes

| `id` | Título | Ícone | Nível | Ordem | Fases | Personagem do diálogo | Descrição |
|---|---|---|---|---|---|---|---|
| `au-marche` | Au marché | 🧺 | A1 | 1 | 4 | Vendeur 🧑‍🌾 | Negociar preços e comprar alimentos no mercado francês |
| `chez-le-medecin` | Chez le médecin | 🩺 | A1 | 2 | 4 | Médecin 👨‍⚕️ | Descrever sintomas e entender instruções médicas |
| `a-la-gare` | À la gare | 🚂 | A1 | 3 | 4 | Agent de gare 🚂 | Entender indicações e anúncios na estação, comprar bilhetes e pagar a passagem |
| `au-restaurant` | Au restaurant | 🍽️ | A1 | 4 | 4 | Serveur 🧑‍🍳 | Reservar mesa, pedir do menu, usar números e pagar a conta no restaurante |

Todas seguem a sequência dialogo → multipla_escolha → lacuna → desafio_final. Em todas, a opção
correta dos diálogos e das múltiplas escolhas está no índice 0 — como o app não embaralha, convém
variar a posição em novas lições (ou implementar embaralhamento).
Não existem lições A2–C2 ainda.
