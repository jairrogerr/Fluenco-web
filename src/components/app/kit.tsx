/**
 * Kit de componentes de interface do Fluenco.
 * Peças pequenas e reutilizáveis usadas por todas as telas para manter
 * o mesmo visual (cabeçalhos, chips de status, estados vazios e de erro, avatar).
 */
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeft, ChevronRight, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { molduraClasses } from "@/lib/ranking-utils";
import { getInitials } from "@/lib/ui-helpers";

/* ------------------------------------------------------------------ */
/* Avatar do usuário (emoji equipado ou iniciais) + moldura da loja    */
/* ------------------------------------------------------------------ */
const AVATAR_SIZES = {
  xs: "h-8 w-8 text-xs",
  sm: "h-9 w-9 text-sm",
  md: "h-11 w-11 text-lg",
  lg: "h-16 w-16 text-2xl",
  xl: "h-24 w-24 text-4xl",
} as const;

export const UserAvatar = ({
  nome,
  avatar,
  moldura,
  size = "md",
  className,
}: {
  nome?: string | null;
  avatar?: string | null;
  moldura?: string | null;
  size?: keyof typeof AVATAR_SIZES;
  className?: string;
}) => (
  <span
    className={cn(
      "inline-flex shrink-0 items-center justify-center rounded-full bg-primary-soft font-bold text-primary",
      AVATAR_SIZES[size],
      molduraClasses(moldura),
      className,
    )}
    aria-hidden="true"
  >
    {avatar || getInitials(nome)}
  </span>
);

/* ------------------------------------------------------------------ */
/* Chips de status (streak, Francs, proteções, nível)                  */
/* ------------------------------------------------------------------ */
type StatKind = "streak" | "francs" | "shield" | "level";

const STAT_STYLES: Record<StatKind, { cls: string; icon: string; label: string }> = {
  streak: { cls: "bg-streak-bg text-streak-text", icon: "🔥", label: "dias de streak" },
  francs: { cls: "bg-francs-bg text-francs-text", icon: "💰", label: "Francs" },
  shield: { cls: "bg-muted text-foreground", icon: "🛡️", label: "proteções de streak" },
  level: { cls: "bg-primary-soft text-primary", icon: "🎓", label: "nível" },
};

export const StatPill = ({
  kind,
  value,
  suffix,
  size = "md",
  className,
  onDark = false,
}: {
  kind: StatKind;
  value: React.ReactNode;
  suffix?: string;
  size?: "sm" | "md";
  className?: string;
  onDark?: boolean;
}) => {
  const s = STAT_STYLES[kind];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full font-bold tabular-nums whitespace-nowrap",
        size === "sm" ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm",
        onDark ? "bg-white/15 text-white" : s.cls,
        kind === "streak" && "streak-chip",
        className,
      )}
      title={`${value} ${s.label}`}
    >
      <span aria-hidden="true">{s.icon}</span>
      {value}
      {suffix && <span className="font-semibold opacity-80">{suffix}</span>}
      <span className="sr-only">{s.label}</span>
    </span>
  );
};

/* ------------------------------------------------------------------ */
/* Cabeçalho de página                                                */
/* ------------------------------------------------------------------ */
export const PageHeader = ({
  title,
  subtitle,
  eyebrow,
  actions,
  backTo,
  backLabel = "Voltar",
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  backTo?: string;
  backLabel?: string;
  className?: string;
}) => (
  <div className={cn("space-y-3", className)}>
    {backTo && (
      <Link
        to={backTo}
        className="-ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        {backLabel}
      </Link>
    )}
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1">
        {eyebrow && <p className="text-xs font-bold uppercase tracking-wider text-accent-hover">{eyebrow}</p>}
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Título de seção (com link opcional "ver tudo")                     */
/* ------------------------------------------------------------------ */
export const SectionHeader = ({
  title,
  icon,
  linkTo,
  linkLabel = "Ver tudo",
  className,
}: {
  title: React.ReactNode;
  icon?: React.ReactNode;
  linkTo?: string;
  linkLabel?: string;
  className?: string;
}) => (
  <div className={cn("flex items-center justify-between gap-3", className)}>
    <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-foreground">
      {icon && <span className="text-primary">{icon}</span>}
      {title}
    </h2>
    {linkTo && (
      <Link
        to={linkTo}
        className="inline-flex min-h-9 items-center gap-0.5 rounded-lg px-2 text-xs font-bold text-primary hover:bg-primary-soft"
      >
        {linkLabel}
        <ChevronRight className="h-4 w-4" />
      </Link>
    )}
  </div>
);

/* ------------------------------------------------------------------ */
/* Estado vazio                                                       */
/* ------------------------------------------------------------------ */
export const EmptyState = ({
  emoji,
  icon,
  title,
  description,
  action,
  className,
  compact = false,
}: {
  emoji?: string;
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) => (
  <div
    className={cn(
      "fluenco-card flex flex-col items-center text-center",
      compact ? "gap-2 py-6" : "gap-3 py-10",
      className,
    )}
  >
    {(emoji || icon) && (
      <div
        className={cn(
          "flex items-center justify-center rounded-2xl bg-primary-soft text-primary",
          compact ? "h-12 w-12 text-2xl" : "h-16 w-16 text-3xl",
        )}
        aria-hidden="true"
      >
        {emoji ?? icon}
      </div>
    )}
    <div className="space-y-1">
      <p className="font-bold text-foreground">{title}</p>
      {description && <p className="mx-auto max-w-sm text-sm text-muted-foreground">{description}</p>}
    </div>
    {action}
  </div>
);

/* ------------------------------------------------------------------ */
/* Estado de erro com "tentar novamente"                              */
/* ------------------------------------------------------------------ */
export const ErrorState = ({
  message = "Não foi possível carregar os dados.",
  onRetry,
  className,
}: {
  message?: string;
  onRetry?: () => void;
  className?: string;
}) => (
  <div
    role="alert"
    className={cn(
      "flex items-center justify-between gap-3 rounded-2xl border border-accent/50 bg-accent-soft p-3 sm:p-4",
      className,
    )}
  >
    <div className="flex min-w-0 items-center gap-2.5">
      <AlertTriangle className="h-5 w-5 shrink-0 text-accent-hover" />
      <p className="text-sm font-medium text-streak-text">{message}</p>
    </div>
    {onRetry && (
      <button onClick={onRetry} className="btn btn-sm btn-accent shrink-0">
        <RefreshCw className="h-3.5 w-3.5" />
        Tentar de novo
      </button>
    )}
  </div>
);
