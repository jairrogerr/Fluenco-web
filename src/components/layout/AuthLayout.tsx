/**
 * Layout das telas de acesso (login, cadastro de professor, troca de senha,
 * aguardando aprovação).
 *
 * - Celular: faixa azul da marca no topo com a ilustração de Paris e o
 *   formulário num cartão que "sobe" sobre a faixa.
 * - Computador: tela dividida — painel da marca à esquerda, formulário à direita.
 */
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/brand/Logo";
import { ParisScene } from "@/components/brand/Illustrations";
import { cn } from "@/lib/utils";

const HIGHLIGHTS = [
  "Lições situacionais: mercado, médico, restaurante, estação",
  "Streak diário, Francs, ranking da turma e loja",
  "Atividades do professor com correção na hora",
];

interface AuthLayoutProps {
  children: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Conteúdo abaixo do cartão (links secundários). */
  footer?: React.ReactNode;
  /** Ação no canto superior (ex.: botão "Sair"). */
  topAction?: React.ReactNode;
  className?: string;
}

const AuthLayout = ({ children, title, subtitle, footer, topAction, className }: AuthLayoutProps) => (
  <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
    {/* ---------------------------- Painel da marca ---------------------------- */}
    <aside className="relative hidden overflow-hidden bg-brand text-white lg:flex lg:flex-col">
      <div className="bg-dots absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border-[10px] border-accent/70" aria-hidden="true" />
      <div className="relative flex flex-1 flex-col justify-between p-12 xl:p-16">
        <Link to="/" className="inline-flex items-center gap-3" aria-label="Fluenco — início">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white p-1.5 shadow-lift">
            <LogoMark className="h-full w-full" />
          </span>
          <Wordmark tone="dark" className="text-3xl" />
        </Link>

        <div className="max-w-lg space-y-8">
          <div className="space-y-4">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent">
              Feito para o CEL
            </p>
            <h2 className="text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
              Aprenda francês vivendo situações <span className="text-accent">de verdade.</span>
            </h2>
            <p className="text-base text-white/75">
              Plataforma gratuita, sem anúncios, para alunos e professores do Centro de Estudo de Línguas.
            </p>
          </div>
          <ul className="space-y-3">
            {HIGHLIGHTS.map((h) => (
              <li key={h} className="flex items-start gap-3 text-sm text-white/90">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                {h}
              </li>
            ))}
          </ul>
        </div>

        <div className="overflow-hidden rounded-3xl border border-white/15 shadow-lift">
          <ParisScene className="h-44 w-full xl:h-52" />
        </div>
      </div>
    </aside>

    {/* ---------------------------- Formulário ---------------------------- */}
    <div className="flex min-h-dvh flex-col">
      {/* Faixa da marca no celular */}
      <div className="pt-safe relative overflow-hidden bg-brand text-white lg:hidden">
        <div className="bg-dots absolute inset-0 opacity-50" aria-hidden="true" />
        <div className="relative flex items-center justify-between px-5 pt-4">
          <Link to="/" className="inline-flex items-center gap-2" aria-label="Fluenco — início">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1 shadow-sm">
              <LogoMark className="h-full w-full" />
            </span>
            <Wordmark tone="dark" className="text-2xl" />
          </Link>
          {topAction && <div className="text-white">{topAction}</div>}
        </div>
        <ParisScene className="relative mt-4 h-28 w-full opacity-95 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]" />
      </div>

      {topAction && <div className="hidden justify-end px-10 pt-8 text-muted-foreground lg:flex">{topAction}</div>}

      <main className={cn("relative -mt-8 flex flex-1 justify-center px-4 pb-10 sm:px-6 lg:mt-0 lg:items-center lg:px-10", className)}>
        <div className="w-full max-w-md animate-fade-up space-y-6">
          <div className="fluenco-card space-y-6 p-6 shadow-lift sm:p-8">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{title}</h1>
              {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
            </div>
            {children}
          </div>
          {footer && <div className="space-y-2 text-center text-sm text-muted-foreground">{footer}</div>}
        </div>
      </main>
    </div>
  </div>
);

export default AuthLayout;
