/**
 * Estrutura de navegação do Fluenco.
 *
 * - Celular (< lg): barra superior compacta + barra de navegação inferior
 *   (alunos e professores), respeitando as áreas seguras do iPhone/Android.
 * - Computador (≥ lg): barra lateral fixa com logo, menu, cartão do usuário e "Sair".
 *
 * O menu muda conforme o papel do usuário logado (aluno, professor, admin).
 */
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Home,
  Trophy,
  BookOpen,
  ShoppingBag,
  UserRound,
  LayoutDashboard,
  FilePlus2,
  UserPlus,
  ShieldCheck,
  LogOut,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import Logo, { LogoMark, Wordmark } from "@/components/brand/Logo";
import { StatPill, UserAvatar } from "@/components/app/kit";

type Role = "aluno" | "professor" | "admin";

interface NavItem {
  to: string;
  label: string;
  Icon: LucideIcon;
  end?: boolean;
}

const NAV_ITEMS: Record<Role, NavItem[]> = {
  aluno: [
    { to: "/aluno", label: "Início", Icon: Home, end: true },
    { to: "/aluno/licoes", label: "Lições", Icon: BookOpen },
    { to: "/aluno/ranking", label: "Ranking", Icon: Trophy },
    { to: "/aluno/loja", label: "Loja", Icon: ShoppingBag },
    { to: "/aluno/perfil", label: "Perfil", Icon: UserRound },
  ],
  professor: [
    { to: "/professor", label: "Painel", Icon: LayoutDashboard, end: true },
    { to: "/professor/nova-atividade", label: "Nova atividade", Icon: FilePlus2 },
    { to: "/professor/convidar-aluno", label: "Convidar aluno", Icon: UserPlus },
  ],
  admin: [{ to: "/admin", label: "Administração", Icon: ShieldCheck, end: true }],
};

const ROLE_LABEL: Record<Role, string> = {
  aluno: "Aluno",
  professor: "Professor",
  admin: "Administrador",
};

const WIDTHS = {
  sm: "max-w-xl",
  md: "max-w-2xl",
  lg: "max-w-4xl",
  xl: "max-w-6xl",
} as const;

interface AppShellProps {
  children: React.ReactNode;
  /** Largura máxima do conteúdo. */
  width?: keyof typeof WIDTHS;
  /** Esconde a navegação inferior no celular (ex.: telas de foco). */
  hideBottomNav?: boolean;
  /** Conteúdo extra à direita da barra superior no celular. */
  topbarExtra?: React.ReactNode;
  className?: string;
}

const AppShell = ({ children, width = "md", hideBottomNav = false, topbarExtra, className }: AppShellProps) => {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const role: Role = (profile?.role as Role) ?? "aluno";
  const items = NAV_ITEMS[role];
  const showBottomNav = !hideBottomNav && items.length > 1;

  const handleLogout = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-dvh bg-background lg:pl-72">
      {/* ------------------------- Barra lateral (desktop) ------------------------- */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-20 items-center px-6">
          <Link to="/" aria-label="Fluenco — início">
            <Logo markClassName="h-9 w-9" textClassName="text-2xl" />
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-2" aria-label="Navegação principal">
          {items.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "group flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-soft"
                    : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn("h-5 w-5", isActive ? "text-accent" : "")} strokeWidth={isActive ? 2.4 : 2} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {profile && (
          <div className="m-4 space-y-3 rounded-2xl border border-border bg-background p-4">
            <div className="flex items-center gap-3">
              <UserAvatar
                nome={profile.nome}
                avatar={role === "aluno" ? profile.avatar_equipado : null}
                moldura={role === "aluno" ? profile.moldura_equipada : null}
                size="md"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-foreground">{profile.nome}</p>
                <p className="text-xs text-muted-foreground">{ROLE_LABEL[role]}</p>
              </div>
            </div>
            {role === "aluno" && (
              <div className="flex flex-wrap gap-1.5">
                <StatPill kind="streak" value={profile.streak ?? 0} size="sm" />
                <StatPill kind="francs" value={profile.francs ?? 0} size="sm" />
                {(profile.protecoes_streak ?? 0) > 0 && (
                  <StatPill kind="shield" value={profile.protecoes_streak} size="sm" />
                )}
              </div>
            )}
            <button onClick={handleLogout} className="btn btn-sm btn-ghost w-full justify-start text-muted-foreground">
              <LogOut className="h-4 w-4" />
              Sair da conta
            </button>
          </div>
        )}
      </aside>

      {/* ------------------------- Barra superior (celular) ------------------------- */}
      <header className="pt-safe sticky top-0 z-40 border-b border-white/10 bg-brand text-white lg:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <Link to="/" className="flex items-center gap-2" aria-label="Fluenco — início">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1 shadow-sm">
              <LogoMark className="h-full w-full" />
            </span>
            <Wordmark tone="dark" className="text-xl" />
          </Link>

          <div className="flex items-center gap-1.5">
            {topbarExtra}
            {role === "aluno" && profile ? (
              <>
                <StatPill kind="streak" value={profile.streak ?? 0} size="sm" onDark />
                <StatPill kind="francs" value={profile.francs ?? 0} size="sm" onDark />
              </>
            ) : (
              profile && (
                <button
                  onClick={handleLogout}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-white/85 hover:bg-white/10 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                  Sair
                </button>
              )
            )}
          </div>
        </div>
      </header>

      {/* ------------------------------- Conteúdo ------------------------------- */}
      <main
        className={cn(
          "mx-auto w-full px-4 pt-5 sm:px-6 sm:pt-6 lg:px-10 lg:pb-12 lg:pt-10",
          showBottomNav ? "pb-nav" : "pb-10",
          WIDTHS[width],
          className,
        )}
      >
        {children}
      </main>

      {/* ------------------------ Navegação inferior (celular) ------------------------ */}
      {showBottomNav && (
        <nav
          className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 shadow-nav backdrop-blur supports-[backdrop-filter]:bg-card/85 lg:hidden"
          aria-label="Navegação principal"
        >
          <ul className="mx-auto flex h-[var(--bottomnav-h)] max-w-xl items-stretch justify-around px-1">
            {items.map(({ to, label, Icon, end }) => (
              <li key={to} className="flex flex-1">
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      "relative flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors",
                      isActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          "flex h-8 w-14 items-center justify-center rounded-full transition-all duration-200",
                          isActive ? "bg-primary-soft" : "bg-transparent",
                        )}
                      >
                        <Icon className={cn("h-[22px] w-[22px]", isActive && "text-primary")} strokeWidth={isActive ? 2.5 : 2} />
                      </span>
                      <span className="leading-none">{label.split(" ")[0]}</span>
                      {isActive && <span className="absolute top-0 h-1 w-8 rounded-b-full bg-accent" aria-hidden="true" />}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
};

export default AppShell;
