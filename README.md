<div align="center">

<img src="public/brand/banner.png" alt="Fluenco — francês gamificado para alunos e professores do CEL" width="100%" />

**Plataforma gamificada de aprendizado de francês para o CEL**

[![Status](https://img.shields.io/badge/status-MVP%20em%20desenvolvimento-F5A623?style=flat-square)](https://github.com/jairrogerr/Fluenco-web)
[![Licença](https://img.shields.io/badge/licença-MIT-1B3F8B?style=flat-square)](./LICENSE)
[![Deploy](https://img.shields.io/badge/deploy-Vercel-black?style=flat-square&logo=vercel)](https://fluencoapp.vercel.app)
[![Feito com](https://img.shields.io/badge/feito%20com-React%20%2B%20Supabase-61DAFB?style=flat-square&logo=react)](https://react.dev)

</div>

---

## 📖 Sobre o projeto

O **Fluenco** é uma plataforma web progressiva (PWA) desenvolvida para alunos e professores do [CEL — Centro de Estudo de Línguas](https://www.educacao.sp.gov.br/cel), programa gratuito do Estado de São Paulo que oferece ensino de idiomas para estudantes de escolas e faculdades públicas.

O problema central: alunos do CEL têm aulas presenciais de qualidade, mas não existem ferramentas digitais gratuitas e integradas ao programa que incentivem o estudo fora da sala de aula. Plataformas como o Duolingo são genéricas e não dialogam com o conteúdo que os professores já ensinam.

O Fluenco resolve isso combinando **duas frentes**:

- 🎮 **Lições situacionais gamificadas** — o aluno aprende francês dentro de cenários reais simulados, como uma ida ao mercado (*Au marché*) ou uma consulta médica (*Chez le médecin*), acumulando pontos, mantendo streaks e competindo no ranking com os colegas
- 📝 **Plataforma de atividades** — o professor cria e envia atividades diretamente pelo app, acompanha o desempenho da turma e corrige respostas com feedback personalizado

> O Fluenco é 100% gratuito, sem anúncios e sem dados vendidos a terceiros.

---

## ✨ Funcionalidades

### Para alunos
- 🔥 **Streak diário** — contador de dias consecutivos de estudo com alertas e proteções compráveis
- 💰 **Francs** — moeda interna ganha ao completar lições e atividades
- 🏆 **Ranking semanal** — competição com os colegas da turma, renovado toda semana
- 🛒 **Loja de cosméticos** — avatares, molduras e itens especiais compráveis com Francs
- 🗺️ **Lições situacionais** — cenários reais com diálogos, múltipla escolha, lacunas e desafio final
- 📊 **Painel de desempenho** — histórico de atividades, progresso nos cenários e badges desbloqueáveis

### Para professores
- ✏️ **Criação de atividades** — 3 tipos de questão: múltipla escolha, preenchimento de lacunas e resposta aberta
- 📬 **Envio para a turma** — publicação com prazo definido, visível imediatamente para os alunos
- ✅ **Correção automática** — questões objetivas corrigidas pelo sistema com feedback imediato
- 🖊️ **Correção manual** — questões abertas com campo de feedback personalizado por aluno
- 📈 **Painel da turma** — taxa de entrega, desempenho por questão e engajamento nas lições

<!-----

## 🖥️ Stack tecnológica

| Camada | Tecnologia |
|--------|------------|
| Frontend | React 18 + Vite |
| Estilização | Tailwind CSS |
| Roteamento | React Router v6 |
| Backend / Banco | Supabase (PostgreSQL + Auth + RLS) |
| Deploy frontend | Vercel |
| PWA | Vite PWA Plugin |-->

---

## 🚀 Rodando localmente

### Pré-requisitos

- Node.js 18+
- npm ou yarn
- Conta no [Supabase](https://supabase.com) (tier gratuito é suficiente)

### Passo a passo

```bash
# 1. Clonar o repositório
git clone https://github.com/jairrogerr/Fluenco-web.git
cd Fluenco-web

# 2. Instalar dependências
npm install

# 3. Configurar variáveis de ambiente
cp .env.example .env
# Preencher com os valores do seu projeto Supabase e as chaves de servidor/Resend necessárias

# 4. Rodar o schema no Supabase
# Acesse o SQL Editor do seu projeto Supabase e execute o arquivo:
# database/schema.sql

# 5. (Opcional) Popular com dados de exemplo
# database/seed.sql

# 6. Iniciar o servidor de desenvolvimento
npm run dev
```

A aplicação estará disponível em `http://localhost:5173`.

### Variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto com base no `.env.example`:

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=sua-anon-key-aqui
SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key-aqui
RESEND_API_KEY=sua-resend-api-key-aqui
RESEND_FROM=seu-email-verificado@seu-dominio.resend.app
```

> ⚠️ Nunca commite o arquivo `.env`. Ele já está no `.gitignore`.
> Em produção, configure as variáveis diretamente na plataforma de deploy ou no painel do Supabase, e não inclua chaves secretas no repositório.


<!-----

## 🗂️ Estrutura do projeto

```
fluenco/
├── public/                 # Assets estáticos e manifest PWA
├── src/
│   ├── components/         # Componentes reutilizáveis
│   │   ├── fases/          # FaseDialogo, FaseMultiplaEscolha, FaseLacuna, FaseDesafioFinal
│   │   └── ui/             # Botões, cards, badges, loaders
│   ├── contexts/
│   │   └── AuthContext.jsx # Sessão, perfil e funções de auth
│   ├── lib/
│   │   └── supabase.js     # Cliente Supabase
│   ├── pages/
│   │   ├── aluno/          # Dashboard, lições, ranking, loja, perfil
│   │   └── professor/      # Dashboard, criar atividade, correção
│   ├── App.jsx             # Rotas e ErrorBoundary
│   └── main.jsx
├── database/
│   ├── schema.sql          # Schema completo com RLS e triggers
│   └── seed.sql            # Dados de exemplo para desenvolvimento
├── .env.example
└── README.md
```-->

---

## 🤖 Documentação para IAs

A pasta [`docs/ai-context/`](./docs/ai-context/README.md) reúne documentos para usar como contexto em outras IAs (ChatGPT, Claude, Gemini, Cursor…):

- [`FLUENCO_CONTEXTO_COMPLETO.md`](./docs/ai-context/FLUENCO_CONTEXTO_COMPLETO.md) — versão única e condensada, pronta para colar numa conversa.
- Documentos detalhados: visão geral, arquitetura, banco de dados, regras de negócio, formato das lições, convenções e [design system](./docs/ai-context/07-design-system.md).

---

## 🗺️ Roadmap

### ✅ MVP (em andamento)
- [x] Autenticação com papel definido (professor / aluno)
- [x] Dashboard do professor com dados reais
- [x] Criação de atividades com 3 tipos de questão
- [x] Dashboard do aluno com atividades pendentes
- [x] Fluxo de responder atividade com correção automática
- [x] Correção manual de questões abertas pelo professor
- [x] Lições situacionais gamificadas (Au marché, Chez le médecin)
- [x] Sistema de Francs e streak diário
- [x] Ranking semanal da turma
- [x] Loja de itens cosméticos
- [x] Perfil do aluno com badges
- [ ] Notificações de streak em risco
- [ ] PWA instalável no celular

### 🔜 Expansão (pós-piloto)
- [ ] Cenários adicionais: Au restaurant, À la gare, En classe
- [ ] Ranking global entre turmas do CEL
- [ ] Exportação de resultados em planilha para professores
- [ ] Modo torneio com premiação especial em Francs
- [ ] Exercícios de pronúncia com Web Speech API

### 🔮 Escala (futuro)
- [ ] Suporte a espanhol, japonês e inglês
- [ ] Painel administrativo para coordenação do CEL
- [ ] API pública para integração com sistemas da Secretaria de Educação

---

## 🤝 Contribuindo

Contribuições são bem-vindas! O Fluenco é um projeto educacional sem fins lucrativos e qualquer ajuda para torná-lo melhor para os alunos e professores do CEL é valorizada.

```bash
# 1. Faça um fork do projeto
# 2. Crie uma branch para sua feature
git checkout -b feature/nome-da-feature

# 3. Commit suas mudanças
git commit -m "feat: descrição da mudança"

# 4. Push para a branch
git push origin feature/nome-da-feature

# 5. Abra um Pull Request
```

### Padrão de commits

Este projeto segue o [Conventional Commits](https://www.conventionalcommits.org/):

| Prefixo | Uso |
|---------|-----|
| `feat:` | Nova funcionalidade |
| `fix:` | Correção de bug |
| `chore:` | Configuração, dependências |
| `docs:` | Documentação |
| `style:` | Formatação, sem mudança de lógica |
| `refactor:` | Refatoração de código |

---

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](./LICENSE) para mais detalhes.

---

## 👤 Autor

Desenvolvido por **[Jair Roger](https://github.com/jairrogerr)** — aluno do 1º semestre de ADS na Fatec Ourinhos-SP.

A ideia nasceu de uma sugestão da professora de francês do CEL e foi desenvolvida com o objetivo de ajudar alunos e professores do programa a terem uma experiência de aprendizado melhor, mais engajante e completamente gratuita.

---

<div align="center">

Feito com 💙 para os alunos e professores do CEL — Palmital, São Paulo

</div>