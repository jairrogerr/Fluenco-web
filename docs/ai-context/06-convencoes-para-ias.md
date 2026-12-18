# 06 — Convenções para IAs que vão alterar o código

Leia antes de propor ou aplicar mudanças no repositório Fluenco-web.

## Idioma

- **Interface (textos, rótulos, toasts, mensagens de erro): português do Brasil.**
- **Conteúdo pedagógico das lições: francês** (falas, frases, palavras), com enunciados e dicas em pt-BR
  — ver `05-licoes-formato.md`.
- Comentários no código: português ou inglês (ambos existem); prefira português em código novo.
- Mensagens de erro do banco (triggers/RPCs) estão em português — mantenha.

## Nomes

- Entidades de domínio e colunas do banco são em **português**: `profiles.nome`, `turmas`, `atividades`,
  `questoes`, `alternativas`, `entregas`, `respostas`, `francs`, `streak`, `protecoes_streak`,
  `avatar_equipado`, `moldura_equipada`, `prazo`, `publicada`… Siga esse padrão em tabelas/colunas novas
  (snake_case, sem acentos).
- Exceções existentes (não renomeie): `role`, `status`, `current_level`, `base_level`, `lesson_progress`,
  `badges`, `user_badges`, `must_change_password`.
- Rotas em português (`/aluno/loja`, `/professor/nova-atividade`). Componentes de página em inglês
  PascalCase (`StudentShop.tsx`); componentes de fase em português (`FaseLacuna.tsx`).
- Valores de enum usados como texto: papéis `aluno | professor | admin`; status `pending | active`;
  tipos de questão `multipla_escolha | lacuna | aberta`; tipos de fase
  `dialogo | multipla_escolha | lacuna | desafio_final`; status de entrega
  `pendente | entregue | corrigida`; tipos de item `avatar | moldura | protecao_streak`.

## Commits e branches

- **Conventional Commits** (definido no README): `feat:`, `fix:`, `chore:`, `docs:`, `style:`,
  `refactor:` (também aceitável `test:`). Descrição curta, preferencialmente em português.
  Ex.: `fix: corrige atualização de streak via RPC`.
- Branches: `feature/<nome>` / `fix/<nome>`; PR para `main`.
- Nunca commitar `.env` nem chaves.

## Arquivos que NÃO devem ser editados à mão

- `src/integrations/supabase/client.ts`, `src/integrations/supabase/types.ts` e
  `src/integrations/supabase/previewAuthStorage.ts` — **gerados** (Lovable/Supabase). Para novos tipos,
  regenere (`supabase gen types typescript`) em vez de editar.
- Migrações já aplicadas em `supabase/migrations/` — **não altere**; crie uma nova migração
  (`supabase/migrations/<timestamp>_<descricao>.sql`).
- `src/components/ui/*` são componentes shadcn: pode ajustar, mas prefira compor/estender.

## Segurança (obrigatório)

- **Nunca** exponha a `SUPABASE_SERVICE_ROLE_KEY` no front-end, em código versionado ou em logs.
  Ela só existe nas edge functions (variáveis de ambiente do Supabase). O front usa apenas a chave
  publishable/anon já configurada em `client.ts`.
- **Toda tabela nova deve ter RLS habilitado** e políticas explícitas. Não desabilite RLS nem crie
  políticas `USING (true)` para escrita.
- Colunas sensíveis de `profiles` (`francs`, `streak`, `protecoes_streak`, `current_level`, `role`,
  `turma_id`, `status`) são protegidas pelo trigger `profiles_prevent_privileged_changes`. Para alterá-las,
  crie uma função `SECURITY DEFINER` com `SET search_path = public` que valide a regra no servidor e
  chame `PERFORM set_config('app.bypass_profile_guard', '1', true);` antes do `UPDATE`. Conceda
  `EXECUTE` só a `authenticated` e revogue de `PUBLIC`/`anon`.
- Não confie no cliente para regras de economia (Francs, compras, níveis, badges): implemente no
  servidor. Ver "Problemas conhecidos" em `04-funcionalidades-e-regras.md`.
- Nunca envie ao aluno dados de gabarito (`alternativas.correta`, `gabaritos_lacuna`). Alunos leem
  alternativas pela view `alternativas_publicas`.
- Não grave senhas em migrações ou no código (já existem dois casos legados — uma migração que redefine
  a senha de um usuário de teste e a senha temporária fixa em `create-aluno`; não replique o padrão).
- Não coloque dados pessoais em URLs/query strings nem em `console.log`.

## Estilo de código

- TypeScript + React function components + hooks; imports com alias `@/`.
- Acesso a dados: `import { supabase } from "@/integrations/supabase/client"`. Autenticação/perfil:
  `useAuth()` de `@/contexts/AuthContext` (use `refreshProfile()` após mudanças no servidor e
  `updateProfile()` só para atualização otimista).
- Rotas novas: adicionar em `src/App.tsx` envolvendo com `<ProtectedRoute role="...">`.
- Toasts: o projeto usa `sonner` (`toast` de `"sonner"`) e o toaster shadcn (`@/hooks/use-toast`);
  prefira `sonner` em código novo.
- Estados de carregamento com `Skeleton`; estados de erro com botão "Tentar novamente".
- Mobile-first: o aluno usa principalmente celular (layout com `StudentBottomNav` fixo embaixo).

## Design

- Tokens de design (cores HSL, raio, cores de streak/Francs, sucesso/aviso) ficam em
  **`src/index.css`** (variáveis CSS em `:root`) e são mapeados em **`tailwind.config.ts`**
  (`primary`, `accent`, `success`, `streak-bg`, `francs-text`, fonte `Plus Jakarta Sans` etc.).
  Use as classes do Tailwind ligadas aos tokens (`bg-primary`, `text-accent`…) em vez de cores fixas.
- Identidade: azul royal `#1B3F8B` + dourado `#F5A623`, sans-serif geométrica.
- O guia completo de design (componentes, layout, logos, banners, padrões mobile) está em
  **`docs/ai-context/07-design-system.md`** (documento separado — consulte-o para qualquer mudança visual).

## Checklist antes de abrir um PR

- [ ] `npm run lint` sem erros.
- [ ] `npm run build` conclui sem erros de TypeScript/Vite.
- [ ] `npm test` passa (adicione testes Vitest para lógica nova em `src/**/*.test.ts(x)`).
- [ ] Testou manualmente no navegador (dev server em `http://localhost:8080`) nos papéis afetados
      (aluno / professor / admin), inclusive em largura de celular.
- [ ] Textos novos em pt-BR; conteúdo de lição em francês.
- [ ] Mudança de banco feita por **nova** migração, com RLS e grants revisados; tipos regenerados se preciso.
- [ ] Nenhuma chave, senha ou e-mail pessoal no diff.
- [ ] Documentos em `docs/ai-context/` atualizados se mudou rota, regra de negócio, tabela ou formato de lição.
- [ ] Mensagem de commit no padrão Conventional Commits.
