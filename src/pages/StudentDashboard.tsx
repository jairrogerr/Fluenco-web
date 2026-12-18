import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, ChevronRight, ClipboardList, Trophy, BookOpen, Sparkles } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import LessonCard, { type LessonCardData } from "@/components/app/LessonCard";
import { LessonCover } from "@/components/brand/Illustrations";
import { EmptyState, ErrorState, SectionHeader, StatPill, UserAvatar } from "@/components/app/kit";
import { getInitials } from "@/lib/ui-helpers";
import StreakRiskBanner from "@/components/StreakRiskBanner";
import StreakResetModal from "@/components/StreakResetModal";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { differenceInCalendarDays, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { lessons } from "@/data/lessons";

interface Atividade {
  id: string;
  titulo: string;
  prazo: string;
}

interface RankingItem {
  id: string;
  nome: string;
  francs: number;
}

type CenarioCard = LessonCardData;

/** Texto amigável para o prazo de uma atividade. */
const prazoInfo = (prazo: string) => {
  const data = new Date(prazo + "T00:00:00");
  const dias = differenceInCalendarDays(data, new Date());
  const dataFmt = format(data, "dd/MM", { locale: ptBR });
  if (dias <= 0) return { texto: "Vence hoje", urgente: true, dataFmt };
  if (dias === 1) return { texto: "Vence amanhã", urgente: true, dataFmt };
  return { texto: `Vence em ${dias} dias`, urgente: false, dataFmt };
};

const saudacao = () => {
  const h = new Date().getHours();
  if (h < 12) return "Bonjour";
  if (h < 18) return "Bon après-midi";
  return "Bonsoir";
};

const StudentDashboard = () => {
  const { profile } = useAuth();

  const [atividades, setAtividades] = useState<Atividade[]>([]);
  const [ranking, setRanking] = useState<RankingItem[]>([]);
  const [cenarios, setCenarios] = useState<CenarioCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const hoje = new Date().toISOString().split("T")[0];
  const ontem = new Date(Date.now() - 86400000).toISOString().split("T")[0];
  const streakEmRisco =
    !!profile && profile.ultimo_acesso === ontem && profile.streak > 0;

  // Show "streak zerado" modal once per session if applicable
  useEffect(() => {
    if (!profile) return;
    const jaExibiu = sessionStorage.getItem("streak_modal_exibido");
    if (jaExibiu) return;
    if (
      profile.ultimo_acesso &&
      profile.ultimo_acesso !== hoje &&
      profile.ultimo_acesso !== ontem &&
      profile.streak === 0
    ) {
      // streak was reset previously — show informational modal
      setResetModalOpen(true);
      sessionStorage.setItem("streak_modal_exibido", "true");
    }
  }, [profile, hoje, ontem]);

  const fetchData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(false);

    try {
      const today = new Date().toISOString().split("T")[0];

      const [atividadesRes, rankingRes, progressoRes] = await Promise.all([
        supabase
          .from("atividades")
          .select("id, titulo, prazo, entregas(id, status)")
          .eq("turma_id", profile.turma_id!)
          .eq("publicada", true)
          .gte("prazo", today)
          .order("prazo"),
        supabase
          .from("profiles")
          .select("id, nome, francs")
          .eq("turma_id", profile.turma_id!)
          .eq("role", "aluno")
          .order("francs", { ascending: false })
          .limit(5),
        (supabase as any)
          .from("lesson_progress")
          .select("lesson_id, phase_index, completed")
          .eq("user_id", profile.id),
      ]);

      if (atividadesRes.error) throw atividadesRes.error;
      if (rankingRes.error) throw rankingRes.error;
      if (progressoRes.error) throw progressoRes.error;

      // Filter: only show activities without a completed delivery by this student
      const pendentes = (atividadesRes.data || []).filter((a: any) => {
        const entregas = a.entregas as any[] | null;
        if (!entregas || entregas.length === 0) return true;
        return !entregas.some(
          (e: any) => e.status === "entregue" || e.status === "corrigida"
        );
      });

      const progressoMap = new Map(
        (progressoRes.data || []).map((p: any) => [p.lesson_id, p])
      );
      const cenariosMapeados: CenarioCard[] = lessons.map((l) => {
        const prog: any = progressoMap.get(l.id);
        return {
          id: l.id,
          titulo: l.title,
          descricao: l.description,
          icon: l.icon,
          level: l.level,
          totalFases: l.phases.length,
          ultimaFase: prog?.phase_index ?? 0,
          concluido: prog?.completed ?? false,
        };
      });

      setAtividades(pendentes);
      setRanking(rankingRes.data || []);
      setCenarios(cenariosMapeados);
    } catch (err) {
      console.error(err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const primeiroNome = profile?.nome?.split(" ")[0] ?? "";
  // Lição em destaque: a primeira em andamento ou, se não houver, a primeira ainda não concluída.
  const destaque =
    cenarios.find((c) => c.ultimaFase > 0 && !c.concluido) ?? cenarios.find((c) => !c.concluido) ?? null;
  const concluidas = cenarios.filter((c) => c.concluido).length;

  return (
    <AppShell width="xl">
      <StreakResetModal open={resetModalOpen} onOpenChange={setResetModalOpen} streakAnterior={0} />

      <div className="space-y-6 lg:space-y-8">
        {/* ------------------------------ Boas-vindas ------------------------------ */}
        <section className="relative overflow-hidden rounded-3xl bg-brand p-5 text-white shadow-lift sm:p-7 animate-fade-up">
          <div className="bg-dots absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="absolute -right-20 -top-24 h-52 w-52 rounded-full border-[8px] border-accent/30" aria-hidden="true" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Link to="/aluno/perfil" aria-label="Ver meu perfil" className="rounded-full transition-transform hover:scale-105">
                <UserAvatar
                  nome={profile?.nome}
                  avatar={profile?.avatar_equipado}
                  moldura={profile?.moldura_equipada}
                  size="lg"
                  className="bg-white text-primary"
                />
              </Link>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white/70">{saudacao()} !</p>
                <h1 className="truncate text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {primeiroNome || getInitials(profile?.nome)} <span aria-hidden="true">👋</span>
                </h1>
                <p className="mt-0.5 text-sm text-white/75">
                  {(profile?.streak ?? 0) > 0
                    ? `Você está há ${profile?.streak} ${profile?.streak === 1 ? "dia" : "dias"} estudando seguido. Continue!`
                    : "Faça uma lição hoje para acender seu streak."}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:max-w-[16rem] sm:justify-end">
              {/* No celular, streak e Francs já aparecem na barra superior */}
              <StatPill kind="streak" value={profile?.streak ?? 0} suffix="dias" className="hidden bg-white text-streak-text sm:inline-flex" />
              <StatPill kind="francs" value={profile?.francs ?? 0} suffix="Francs" className="hidden bg-white sm:inline-flex" />
              {(profile?.protecoes_streak ?? 0) > 0 && (
                <StatPill kind="shield" value={profile?.protecoes_streak} className="bg-white" />
              )}
              {profile?.current_level && <StatPill kind="level" value={profile.current_level} className="bg-white" />}
            </div>
          </div>
        </section>

        {streakEmRisco && profile && <StreakRiskBanner streak={profile.streak} />}
        {error && <ErrorState message="Não foi possível carregar os dados." onRetry={fetchData} />}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
          <div className="min-w-0 space-y-6 lg:space-y-8">
            {/* ------------------------- Continue de onde parou ------------------------- */}
            {!loading && destaque && (
              <Link
                to={`/aluno/licao/${destaque.id}`}
                className="group flex flex-col overflow-hidden rounded-3xl border border-border/70 bg-card shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift sm:flex-row animate-fade-up"
              >
                <div className="relative h-36 sm:h-auto sm:w-64 sm:shrink-0">
                  <LessonCover lessonId={destaque.id} className="h-full w-full" />
                </div>
                <div className="flex flex-1 flex-col justify-center gap-3 p-5">
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent-hover">
                    <Sparkles className="h-3.5 w-3.5" />
                    {destaque.ultimaFase > 0 ? "Continue de onde parou" : "Sugestão para hoje"}
                  </p>
                  <div>
                    <p className="text-xl font-extrabold tracking-tight text-foreground">
                      {destaque.icon && <span aria-hidden="true">{destaque.icon} </span>}
                      {destaque.titulo}
                    </p>
                    {destaque.descricao && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{destaque.descricao}</p>}
                  </div>
                  {destaque.ultimaFase > 0 && (
                    <div className="flex items-center gap-3">
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-accent to-accent-hover"
                          style={{ width: `${(destaque.ultimaFase / Math.max(1, destaque.totalFases)) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-muted-foreground">
                        {destaque.ultimaFase}/{destaque.totalFases}
                      </span>
                    </div>
                  )}
                  <span className={`btn self-start ${destaque.ultimaFase > 0 ? "btn-primary" : "btn-accent"}`}>
                    {destaque.ultimaFase > 0 ? "Continuar lição" : "Começar agora"}
                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            )}

            {/* ------------------------- Atividades pendentes ------------------------- */}
            <section className="space-y-3">
              <SectionHeader
                title={
                  <>
                    Atividades pendentes
                    {!loading && atividades.length > 0 && (
                      <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">
                        {atividades.length}
                      </span>
                    )}
                  </>
                }
                icon={<ClipboardList className="h-5 w-5" />}
              />
              {loading ? (
                <div className="space-y-2">
                  {[1, 2].map((i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-2xl" />
                  ))}
                </div>
              ) : atividades.length === 0 ? (
                <EmptyState
                  compact
                  emoji="🎉"
                  title="Tudo em dia!"
                  description="Nenhuma atividade pendente. Aproveite para praticar nas lições."
                />
              ) : (
                <ul className="space-y-2.5">
                  {atividades.map((act) => {
                    const info = prazoInfo(act.prazo);
                    return (
                      <li key={act.id}>
                        <Link
                          to={`/aluno/atividade/${act.id}`}
                          className="group flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-3.5 shadow-soft transition-all hover:border-primary/30 hover:shadow-lift sm:p-4"
                        >
                          <span
                            className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl text-[11px] font-bold leading-tight ${
                              info.urgente ? "bg-accent-soft text-streak-text" : "bg-primary-soft text-primary"
                            }`}
                          >
                            <CalendarClock className="h-4 w-4" />
                            {info.dataFmt}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-bold text-foreground">{act.titulo}</p>
                            <p className={`text-xs font-semibold ${info.urgente ? "text-accent-hover" : "text-muted-foreground"}`}>
                              {info.texto}
                            </p>
                          </div>
                          <span className="btn btn-sm btn-accent shrink-0">
                            Responder
                            <ChevronRight className="h-4 w-4 -mr-1" />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* ------------------------- Lições situacionais ------------------------- */}
            <section className="space-y-3">
              <SectionHeader
                title="Lições situacionais"
                icon={<BookOpen className="h-5 w-5" />}
                linkTo="/aluno/licoes"
                linkLabel={cenarios.length ? `${concluidas}/${cenarios.length} concluídas` : "Ver todas"}
              />
              {loading ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[1, 2].map((i) => (
                    <Skeleton key={i} className="h-60 w-full rounded-2xl" />
                  ))}
                </div>
              ) : cenarios.length === 0 ? (
                <EmptyState compact emoji="🗺️" title="Nenhum cenário disponível ainda." />
              ) : (
                <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-3">
                  {cenarios.map((c) => (
                    <LessonCard key={c.id} lesson={c} className="w-[78%] shrink-0 snap-start sm:w-auto" />
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* ------------------------------ Ranking ------------------------------ */}
          <aside className="space-y-3">
            <SectionHeader title="Ranking da turma" icon={<Trophy className="h-5 w-5" />} linkTo="/aluno/ranking" />
            {loading ? (
              <Skeleton className="h-64 w-full rounded-2xl" />
            ) : ranking.length === 0 ? (
              <EmptyState compact emoji="🏆" title="Nenhum dado de ranking disponível." />
            ) : (
              <ol className="fluenco-card space-y-1 p-2 sm:p-2">
                {ranking.map((student, idx) => {
                  const isMe = student.id === profile?.id;
                  const medal = ["🥇", "🥈", "🥉"][idx];
                  return (
                    <li
                      key={student.id}
                      className={`flex min-h-14 items-center gap-3 rounded-xl px-3 ${isMe ? "bg-primary-soft ring-1 ring-primary/20" : ""}`}
                    >
                      <span className="w-7 text-center text-sm font-extrabold text-muted-foreground">
                        {medal ?? `${idx + 1}º`}
                      </span>
                      <UserAvatar nome={student.nome} size="xs" className="bg-muted text-muted-foreground" />
                      <span className={`min-w-0 flex-1 truncate text-sm ${isMe ? "font-extrabold text-primary" : "font-semibold text-foreground"}`}>
                        {student.nome} {isMe && "(você)"}
                      </span>
                      <span className="text-sm font-bold tabular-nums text-primary">{student.francs} pts</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </aside>
        </div>
      </div>
    </AppShell>
  );
};

export default StudentDashboard;
