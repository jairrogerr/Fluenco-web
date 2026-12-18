import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Award, BookOpen, ChevronRight, History, LogOut, Lock, Palette } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { EmptyState, SectionHeader, UserAvatar } from "@/components/app/kit";
import ProgressBar from "@/components/ProgressBar";
import { LessonCover } from "@/components/brand/Illustrations";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { getSemanaInicio } from "@/lib/ranking-utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { getLessonById } from "@/data/lessons";
import { fetchBadges, checkStreakBadges } from "@/lib/badges";

interface Entrega {
  id: string;
  pontuacao_total: number | null;
  entregue_em: string | null;
  status: string;
  atividades: { titulo: string; prazo: string } | null;
}

interface Progresso {
  lesson_id: string;
  phase_index: number;
  completed: boolean;
  titulo: string;
  totalFases: number;
}

interface Badge {
  id: string;
  icon: string;
  title: string;
  description: string;
  earned: boolean;
}

const StudentProfile = () => {
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const [loading, setLoading] = useState(true);
  const [historico, setHistorico] = useState<Entrega[]>([]);
  const [progresso, setProgresso] = useState<Progresso[]>([]);
  const [rankingPos, setRankingPos] = useState<number | null>(null);
  const [turmaNome, setTurmaNome] = useState<string>("");
  const [verTodas, setVerTodas] = useState(false);
  const [badges, setBadges] = useState<Badge[]>([]);

  const fetchData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const semana = getSemanaInicio();
      const [histRes, progRes, rankRes, turmaRes] = await Promise.all([
        supabase
          .from("entregas")
          .select("id, pontuacao_total, entregue_em, status, atividades(titulo, prazo)")
          .eq("aluno_id", profile.id)
          .order("entregue_em", { ascending: false }),
        (supabase as any)
          .from("lesson_progress")
          .select("lesson_id, phase_index, completed")
          .eq("user_id", profile.id),
        supabase
          .from("ranking_semanal")
          .select("posicao, pontos")
          .eq("aluno_id", profile.id)
          .eq("semana_inicio", semana)
          .maybeSingle(),
        profile.turma_id
          ? supabase.from("turmas").select("nome").eq("id", profile.turma_id).maybeSingle()
          : Promise.resolve({ data: null, error: null } as any),
      ]);

      const progComTotal: Progresso[] = ((progRes.data || []) as any[])
        .map((p) => {
          const lesson = getLessonById(p.lesson_id);
          if (!lesson) return null;
          return {
            lesson_id: p.lesson_id,
            phase_index: p.phase_index,
            completed: p.completed,
            titulo: lesson.title,
            totalFases: lesson.phases.length,
          };
        })
        .filter((p): p is Progresso => p !== null);

      setHistorico((histRes.data || []) as any);
      setProgresso(progComTotal);
      setRankingPos(rankRes.data?.posicao ?? null);
      setTurmaNome(turmaRes?.data?.nome ?? "");

      // Ensure streak-based badges are up to date before fetching
      await checkStreakBadges(profile.streak ?? 0);
      const bs = await fetchBadges(profile.id);
      setBadges(
        bs.map((b: any) => ({
          id: b.code,
          icon: b.icon,
          title: b.title,
          description: b.description,
          earned: b.earned,
        }))
      );
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  const historicoExibido = verTodas ? historico : historico.slice(0, 5);

  const conquistadas = badges.filter((b) => b.earned).length;

  const stats = [
    { emoji: "🔥", value: profile?.streak ?? 0, label: "Streak (dias)", cls: "bg-streak-bg text-streak-text" },
    { emoji: "💰", value: profile?.francs ?? 0, label: "Francs", cls: "bg-francs-bg text-francs-text" },
    { emoji: "🏆", value: rankingPos ? `#${rankingPos}` : "-", label: "Ranking", cls: "bg-accent-soft text-streak-text" },
    { emoji: "🛡️", value: profile?.protecoes_streak ?? 0, label: "Proteções", cls: "bg-muted text-foreground" },
  ];

  return (
    <AppShell width="lg">
      <div className="space-y-6">
        {/* Identidade */}
        <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-card shadow-soft animate-fade-up">
          <div className="relative h-24 bg-brand sm:h-28">
            <div className="bg-dots absolute inset-0 opacity-60" aria-hidden="true" />
            <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full border-[6px] border-accent/60" aria-hidden="true" />
          </div>
          <div className="flex flex-col items-center gap-3 px-5 pb-5 text-center sm:flex-row sm:items-end sm:gap-5 sm:text-left">
            <UserAvatar
              nome={profile?.nome}
              avatar={profile?.avatar_equipado}
              moldura={profile?.moldura_equipada}
              size="xl"
              className="relative z-10 -mt-12 border-4 border-card bg-primary-soft sm:-mt-14"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <h1 className="truncate text-2xl font-extrabold tracking-tight text-foreground">{profile?.nome}</h1>
              <div className="flex flex-wrap justify-center gap-1.5 sm:justify-start">
                {turmaNome && (
                  <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary">{turmaNome}</span>
                )}
                {profile?.current_level && (
                  <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-streak-text">
                    Nível {profile.current_level}
                  </span>
                )}
              </div>
            </div>
            <Link to="/aluno/loja" className="btn btn-sm btn-soft w-full sm:w-auto">
              <Palette className="h-4 w-4" />
              Personalizar
            </Link>
          </div>
        </section>

        {/* Estatísticas rápidas */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((st) => (
            <div key={st.label} className="fluenco-card flex items-center gap-3 p-3 sm:p-4">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ${st.cls}`} aria-hidden="true">
                {st.emoji}
              </span>
              <div className="min-w-0">
                <p className="text-xl font-extrabold tabular-nums leading-tight text-foreground">{st.value}</p>
                <p className="truncate text-[11px] font-semibold text-muted-foreground">{st.label}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Conquistas */}
        <section className="space-y-3">
          <SectionHeader
            title={
              <>
                Conquistas
                {badges.length > 0 && (
                  <span className="text-sm font-bold text-muted-foreground">
                    {conquistadas}/{badges.length}
                  </span>
                )}
              </>
            }
            icon={<Award className="h-5 w-5" />}
          />
          {loading && badges.length === 0 ? (
            <Skeleton className="h-28 w-full rounded-2xl" />
          ) : (
            <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
              {badges.map((b) => (
                <Popover key={b.id}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      aria-label={`${b.title}${b.earned ? "" : " (bloqueada)"}`}
                      className={`relative flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border p-1.5 transition-all ${
                        b.earned
                          ? "border-accent/40 bg-gradient-to-b from-accent-soft to-card shadow-soft hover:-translate-y-0.5"
                          : "border-border bg-muted/40 opacity-60 grayscale hover:opacity-80"
                      }`}
                    >
                      <span className="text-2xl sm:text-3xl">{b.icon}</span>
                      <span className="line-clamp-2 text-center text-[10px] font-bold leading-tight text-foreground">{b.title}</span>
                      {!b.earned && <Lock className="absolute right-1.5 top-1.5 h-3 w-3 text-muted-foreground" />}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent side="top" className="w-56 rounded-2xl text-sm">
                    <p className="font-bold">
                      {b.icon} {b.title}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{b.description}</p>
                    <p className={`mt-2 text-xs font-bold ${b.earned ? "text-success" : "text-accent-hover"}`}>
                      {b.earned ? "✓ Desbloqueada" : "🔒 Ainda não desbloqueada"}
                    </p>
                  </PopoverContent>
                </Popover>
              ))}
            </div>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Progresso cenários */}
          <section className="space-y-3">
            <SectionHeader title="Progresso nos cenários" icon={<BookOpen className="h-5 w-5" />} linkTo="/aluno/licoes" />
            {loading ? (
              <Skeleton className="h-24 w-full rounded-2xl" />
            ) : progresso.length === 0 ? (
              <EmptyState compact emoji="🗺️" title="Nenhum cenário iniciado" description="Comece um cenário para ver seu progresso aqui." />
            ) : (
              <ul className="space-y-2.5">
                {progresso.map((p) => {
                  const pct = p.totalFases && p.totalFases > 0 ? (p.phase_index / p.totalFases) * 100 : 0;
                  return (
                    <li key={p.lesson_id}>
                      <Link
                        to={`/aluno/licao/${p.lesson_id}`}
                        className="group flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-3 shadow-soft transition-all hover:border-primary/30 hover:shadow-lift"
                      >
                        <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl">
                          <LessonCover lessonId={p.lesson_id} className="h-full w-full" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-bold text-foreground">{p.titulo}</p>
                            {p.completed && (
                              <span className="shrink-0 rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-bold text-success">
                                Concluído ✓
                              </span>
                            )}
                          </div>
                          <ProgressBar value={pct} tone={p.completed ? "success" : "primary"} />
                          <p className="text-[11px] font-semibold text-muted-foreground">
                            Fase {p.phase_index} de {p.totalFases}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Histórico */}
          <section className="space-y-3">
            <SectionHeader title="Histórico de atividades" icon={<History className="h-5 w-5" />} />
            {loading ? (
              <Skeleton className="h-24 w-full rounded-2xl" />
            ) : historico.length === 0 ? (
              <EmptyState compact emoji="📝" title="Nenhuma entrega ainda" description="Você ainda não entregou nenhuma atividade." />
            ) : (
              <>
                <ul className="fluenco-card divide-y divide-border p-0 sm:p-0">
                  {historicoExibido.map((h) => (
                    <li key={h.id} className="flex min-h-16 items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{h.atividades?.titulo ?? "Atividade"}</p>
                        <p className="text-xs text-muted-foreground">
                          {h.entregue_em ? format(new Date(h.entregue_em), "dd/MM/yyyy") : "Em andamento"}
                        </p>
                      </div>
                      {h.pontuacao_total !== null ? (
                        <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-sm font-bold text-primary">
                          {h.pontuacao_total} pts
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                          Aguardando
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                {historico.length > 5 && (
                  <button onClick={() => setVerTodas((v) => !v)} className="btn btn-sm btn-ghost w-full text-primary">
                    {verTodas ? "Mostrar menos" : `Ver todas (${historico.length})`}
                  </button>
                )}
              </>
            )}
          </section>
        </div>

        <button onClick={handleLogout} className="btn btn-ghost w-full border border-border text-destructive hover:bg-destructive/10 lg:hidden">
          <LogOut className="h-4 w-4" />
          Sair da conta
        </button>
      </div>
    </AppShell>
  );
};

export default StudentProfile;
