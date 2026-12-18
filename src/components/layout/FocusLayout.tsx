/**
 * Layout "modo foco" — usado em telas onde o aluno precisa de concentração
 * (fazer uma lição ou responder uma atividade).
 *
 * Sem menus: apenas um botão de fechar/voltar, o título, uma barra de
 * progresso opcional e uma área de ações fixa no rodapé (ideal para o
 * polegar no celular), que respeita a área segura do aparelho.
 */
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface FocusLayoutProps {
  children: React.ReactNode;
  /** Para onde o botão de fechar leva. */
  closeTo?: string;
  /** Alternativa a `closeTo`: ação customizada ao fechar. */
  onClose?: () => void;
  closeLabel?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** 0–100. Quando informado, mostra a barra de progresso no topo. */
  progress?: number;
  /** Conteúdo à direita do topo (ex.: contador de Francs). */
  right?: React.ReactNode;
  /** Ações fixas no rodapé (botão "Verificar", "Continuar"…). */
  footer?: React.ReactNode;
  width?: "sm" | "md" | "lg";
  className?: string;
}

const WIDTHS = { sm: "max-w-xl", md: "max-w-2xl", lg: "max-w-3xl" } as const;

const FocusLayout = ({
  children,
  closeTo,
  onClose,
  closeLabel = "Sair",
  title,
  subtitle,
  progress,
  right,
  footer,
  width = "md",
  className,
}: FocusLayoutProps) => {
  const closeCls =
    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="pt-safe sticky top-0 z-40 border-b border-border/70 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <div className={cn("mx-auto flex min-h-16 w-full items-center gap-3 px-3 sm:px-6", WIDTHS[width])}>
          {onClose ? (
            <button type="button" onClick={onClose} className={closeCls} aria-label={closeLabel}>
              <X className="h-5 w-5" />
            </button>
          ) : closeTo ? (
            <Link to={closeTo} className={closeCls} aria-label={closeLabel}>
              <X className="h-5 w-5" />
            </Link>
          ) : null}

          <div className="min-w-0 flex-1 space-y-1.5 py-2">
            {(title || subtitle) && (
              <div className="min-w-0">
                {title && <div className="truncate text-sm font-extrabold text-foreground">{title}</div>}
                {subtitle && <div className="truncate text-xs text-muted-foreground">{subtitle}</div>}
              </div>
            )}
            {typeof progress === "number" && (
              <div
                className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-accent to-accent-hover transition-[width] duration-500 ease-out"
                  style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                />
              </div>
            )}
          </div>

          {right && <div className="shrink-0">{right}</div>}
        </div>
      </header>

      <main className={cn("mx-auto w-full flex-1 px-4 py-6 sm:px-6", WIDTHS[width], footer && "pb-32", className)}>
        {children}
      </main>

      {footer && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 shadow-nav backdrop-blur supports-[backdrop-filter]:bg-card/90">
          <div className={cn("mx-auto w-full px-4 py-3 sm:px-6", WIDTHS[width])}>{footer}</div>
        </div>
      )}
    </div>
  );
};

export default FocusLayout;
