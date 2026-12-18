# 07 — Design system do Fluenco

> Use este documento sempre que for criar ou alterar telas, componentes ou peças visuais do Fluenco.
> Regra de ouro: **reutilize os componentes e classes abaixo** em vez de criar estilos soltos.

## 1. Identidade visual

| Elemento | Valor | Uso |
|---|---|---|
| Azul royal (primary) | `#1B3F8B` · `hsl(221 66% 33%)` | Cor principal: botões primários, cabeçalhos, links, barra superior |
| Âmbar (accent) | `#F5A623` · `hsl(37 90% 55%)` | Destaques, ação de jogo ("Começar", "Responder"), streak, item ativo do menu |
| Azul profundo | `hsl(223 72% 19%)` (`primary-deep`) | Fim do gradiente da marca, sombra "3D" dos botões |
| Fundo | `hsl(224 33% 97%)` | Fundo das telas (cinza-azulado bem claro) |
| Texto | `hsl(240 33% 14%)` | Texto principal |
| Sucesso | `hsl(142 71% 40%)` | Resposta certa, "Concluído", "Equipado" |
| Erro | `hsl(0 84% 60%)` | Resposta errada, ações destrutivas |

**Tipografia:** Plus Jakarta Sans (400–800), carregada em `index.html`. Títulos em `font-extrabold tracking-tight`; corpo em `text-sm`. Nunca usar texto menor que 11px.

**Logo:** a chama azul + âmbar. O nome é escrito "Fluen**co**", com o "co" em âmbar (componente `Wordmark`).
- Sobre fundo claro: chama original (`src/assets/fluenco-flame.png`).
- Sobre fundo azul: chama com a parte azul em branco (`src/assets/fluenco-flame-on-dark.png`), ou chama dentro de um quadrado branco arredondado.
- Nunca recolorir a chama com outras cores, distorcer ou aplicar sombras fortes.

### Arquivos de marca

| Arquivo | Conteúdo |
|---|---|
| `src/assets/fluenco-flame.png` | Chama (fundo transparente) |
| `src/assets/fluenco-flame-on-dark.png` | Chama para fundos azuis |
| `src/assets/fluenco-logo.png` | Logo horizontal (chama + nome em azul), transparente |
| `src/assets/fluenco-logo-white.png` | Logo horizontal para fundos escuros |
| `public/brand/*` | Cópias públicas dos mesmos arquivos + `banner.png` (1280×400, README/redes) |
| `public/opengraph.png` | Imagem de compartilhamento 1200×630 |
| `docs/logomark_v1.png`, `docs/icon_v1.*` | Originais da marca (fonte) |

## 2. Tokens (Tailwind)

Definidos em `src/index.css` (variáveis CSS HSL) e expostos em `tailwind.config.ts`.

- Cores: `primary`, `primary-hover`, `primary-deep`, `primary-soft` (fundo azul claríssimo), `accent`, `accent-hover`, `accent-soft`, `success`, `destructive`, `muted`, `streak-bg`/`streak-text`, `francs-bg`/`francs-text`.
- Raios: `--radius: 0.875rem`; cartões usam `rounded-2xl`, banners/heróis `rounded-3xl`, botões `rounded-xl`.
- Sombras: `shadow-soft` (cartões), `shadow-lift` (hover / destaque), `shadow-nav` (barra inferior).
- Animações: `animate-fade-up` (entrada de seções), `animate-pop-in` (conquistas, pódio), `animate-float`, `animate-flicker` (chama), `animate-pulse-soft`.
- Movimento reduzido: `prefers-reduced-motion` desativa animações globalmente.

## 3. Classes utilitárias de componente (`src/index.css`)

| Classe | Para quê |
|---|---|
| `.fluenco-card` | Superfície padrão (branca, borda suave, `rounded-2xl`, `shadow-soft`) |
| `.fluenco-input` | Campo de formulário (altura 48px, foco com anel azul) |
| `.fluenco-label` | Rótulo de campo |
| `.btn` + variante | Botões: `.btn-primary`, `.btn-accent`, `.btn-soft`, `.btn-ghost`, `.btn-muted`, `.btn-success`. Tamanhos: `.btn-sm`, `.btn-lg`. Altura mínima 44px |
| `.bg-brand` | Gradiente azul da marca (heróis, barra superior, painel do login) |
| `.bg-dots` | Textura de pontinhos brancos sobre `.bg-brand` |
| `.pt-safe` / `.pb-safe` | Respeitam a área segura (notch / barra do iPhone) |
| `.pb-nav` | Espaço inferior para o conteúdo não ficar sob a navegação do celular |
| `.scrollbar-none` | Esconde barra de rolagem (carrosséis horizontais) |

## 4. Layouts (`src/components/layout/`)

### `AppShell` — telas logadas (aluno, professor, admin)
```tsx
<AppShell width="md | sm | lg | xl">…conteúdo…</AppShell>
```
- **Celular (< 1024px):** barra superior azul (logo + chips de streak/Francs para aluno, "Sair" para professor/admin) e **navegação inferior** fixa.
- **Computador (≥ 1024px):** **barra lateral** fixa com logo, menu, cartão do usuário (com streak/Francs do aluno) e "Sair da conta".
- O menu muda pelo papel: aluno → Início, Lições, Ranking, Loja, Perfil; professor → Painel, Nova atividade, Convidar aluno; admin → Administração.
- Para adicionar uma rota ao menu, edite `NAV_ITEMS` em `AppShell.tsx`.

### `AuthLayout` — telas públicas/acesso
Login, cadastro de professor, troca de senha, aguardando aprovação.
```tsx
<AuthLayout title="…" subtitle="…" footer={…} topAction={…}>formulário</AuthLayout>
```
Computador: tela dividida (painel da marca com ilustração de Paris + formulário). Celular: faixa azul com a ilustração e o cartão do formulário sobreposto.

### `FocusLayout` — modo foco
Fazer lição (`StudentLesson`) e responder atividade (`StudentActivity`). Sem menus: botão X, título, barra de progresso no topo e área de ações fixa no rodapé (alcance do polegar).
```tsx
<FocusLayout closeTo="/aluno/licoes" title="…" subtitle="…" progress={40} right={…} footer={…}>…</FocusLayout>
```

## 5. Kit de componentes (`src/components/app/`)

| Componente | Descrição |
|---|---|
| `PageHeader` | Título da página com `eyebrow` (sobretítulo âmbar), `subtitle`, `actions` e link `backTo` |
| `SectionHeader` | Título de seção com ícone e link "Ver tudo" |
| `StatPill` | Chip de status: `kind="streak" \| "francs" \| "shield" \| "level"` (`onDark` para fundo azul) |
| `UserAvatar` | Avatar com emoji equipado ou iniciais + moldura da loja (`size` xs → xl) |
| `EmptyState` | Estado vazio com emoji, título, descrição e ação |
| `ErrorState` | Faixa de erro com botão "Tentar de novo" |
| `LessonCard` | Cartão de lição com capa ilustrada, status (Começar/Continuar/Revisar) e progresso |

Helpers em `src/lib/ui-helpers.ts`: `getInitials(nome)`, `lessonStatus(lição)`.

Outros: `src/components/ProgressBar.tsx` (`tone="accent" | "primary" | "success"`), componentes shadcn/ui em `src/components/ui/*`.

## 6. Ilustrações (`src/components/brand/Illustrations.tsx`)

SVGs vetoriais na paleta da marca (escalam sem perda, não pesam no bundle):
- `ParisScene` — Torre Eiffel, sol e nuvens (login, 404).
- `MarketScene`, `DoctorScene`, `RestaurantScene`, `StationScene` — capas das lições.
- `ConversationScene` — capa genérica ("Bonjour ! / Ça va ?").
- `LessonCover({ lessonId })` — escolhe a cena pelo id da lição.

**Nova lição com arte própria:** crie uma nova cena no mesmo arquivo (viewBox `0 0 320 160`, cores do objeto `C`) e registre em `SCENES` com o `id` da lição. Sem registro, a lição usa `ConversationScene`.

## 7. Regras de usabilidade (principalmente no celular)

1. Área de toque mínima de **44px** (use `.btn`, `.fluenco-input`, `min-h-11`).
2. Ações principais com **largura total no celular** (`w-full sm:w-auto`) e, em fluxos, **fixas no rodapé**.
3. Campos com `font-size ≥ 16px` no celular (já forçado no CSS) para o iOS não dar zoom; use `type`, `inputMode` e `autoComplete` corretos.
4. Tabelas viram **listas de cartões** abaixo de `md`.
5. Todo carregamento usa `Skeleton`; toda lista tem `EmptyState`; todo erro tem `ErrorState` com "tentar de novo".
6. Respeite as áreas seguras (`pt-safe`, `pb-safe`, `pb-nav`) e use `min-h-dvh` em vez de `min-h-screen`.
7. Elementos com `position: fixed` não podem ficar dentro de algo com `transform`/`animate-*` (quebra o posicionamento).
8. Cores só pelos tokens — nada de hex solto nos componentes (exceção: as ilustrações SVG, que usam o objeto `C`).
9. Textos de interface em pt-BR; conteúdo das lições em francês.
10. Acessibilidade: ícones decorativos com `aria-hidden`, botões só com ícone têm `aria-label`, barras de progresso com `role="progressbar"`.
