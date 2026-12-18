import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Home, Sparkles } from "lucide-react";
import FocusLayout from "@/components/layout/FocusLayout";
import { LessonCover } from "@/components/brand/Illustrations";
import { EmptyState, StatPill } from "@/components/app/kit";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { atualizarStreak } from "@/lib/licao-utils";
import { registrarPontosRanking } from "@/lib/ranking-utils";
import { getLessonById, getNextLesson, getLessonsByLevel, type CefrLevel, type Lesson } from "@/data/lessons";
import FaseDialogo from "@/components/licao/FaseDialogo";
import FaseMultiplaEscolha from "@/components/licao/FaseMultiplaEscolha";
import FaseLacuna from "@/components/licao/FaseLacuna";
import FaseDesafioFinal from "@/components/licao/FaseDesafioFinal";

/** Rótulos amigáveis de cada tipo de fase (somente exibição). */
const FASE_INFO: Record<string, { label: string; emoji: string }> = {
  dialogo: { label: "Diálogo", emoji: "💬" },
  multipla_escolha: { label: "Múltipla escolha", emoji: "✅" },
  lacuna: { label: "Complete a frase", emoji: "✍️" },
  desafio_final: { label: "Desafio final", emoji: "🏆" },
};

const StudentLesson = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile, refreshProfile } = useAuth();

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [proximoId, setProximoId] = useState<string | null>(null);
  const [faseIndex, setFaseIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [transicao, setTransicao] = useState<{ francs: number; faseNum: number } | null>(null);
  const [francsAcumulados, setFrancsAcumulados] = useState(0);
  const [cenarioConcluido, setCenarioConcluido] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [levelUp, setLevelUp] = useState<{ from: CefrLevel; to: CefrLevel | null } | null>(null);

  const fetchProgress = useCallback(async () => {
    if (!id || !profile) return;
    setLoading(true);
    setNotFound(false);

    const l = getLessonById(id);
    if (!l) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLesson(l);
    setProximoId(getNextLesson(id)?.id ?? null);

    try {
      const { data: prog } = await (supabase as any)
        .from("lesson_progress")
        .select("phase_index, completed")
        .eq("user_id", profile.id)
        .eq("lesson_id", l.id)
        .maybeSingle();

      const ultima = prog?.phase_index ?? 0;
      const inicial = ultima >= l.phases.length ? 0 : ultima;
      setFaseIndex(inicial);
    } catch (e) {
      console.error(e);
      setFaseIndex(0);
    } finally {
      setLoading(false);
    }
  }, [id, profile]);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  // Avisar antes de sair no meio da lição
  useEffect(() => {
    if (cenarioConcluido || !lesson) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [cenarioConcluido, lesson]);

  const handleFaseConcluida = useCallback(
    async (acertos: number, total: number) => {
      if (!lesson || !profile || salvando) return;
      setSalvando(true);

      const proximaFase = faseIndex + 1;
      const aproveitamento = total > 0 ? acertos / total : 1;
      const ganhoBase = Math.round(aproveitamento * 20);
      const francsGanhos = Math.max(ganhoBase, 5);
      const ehUltima = proximaFase >= lesson.phases.length;

      try {
        await (supabase as any).from("lesson_progress").upsert(
          {
            user_id: profile.id,
            lesson_id: lesson.id,
            phase_index: proximaFase,
            completed: ehUltima,
            completed_at: ehUltima ? new Date().toISOString() : null,
          },
          { onConflict: "user_id,lesson_id" }
        );

        await supabase.rpc("incrementar_francs", {
          aluno_id: profile.id,
          quantidade: francsGanhos,
        });

        await registrarPontosRanking(profile.id, profile.turma_id, francsGanhos);

        await atualizarStreak({
          id: profile.id,
          streak: profile.streak,
          ultimo_acesso: profile.ultimo_acesso,
          protecoes_streak: profile.protecoes_streak,
        });

        // Badges: lesson completion (fires on any phase advance)
        try {
          const { checkLessonBadges, checkStreakBadges } = await import("@/lib/badges");
          await checkStreakBadges(profile.streak ?? 0);
          if (ehUltima) {
            await checkLessonBadges({
              userId: profile.id,
              justCompletedLessonId: lesson.id,
              currentLevel: profile.current_level ?? "A1",
            });
          }
        } catch (e) {
          console.error("badges check failed", e);
        }

        // Check level progression when finishing a lesson
        if (ehUltima) {
          const currentLevel = (profile.current_level ?? "A1") as CefrLevel;
          const lessonsAtLevel = getLessonsByLevel(currentLevel);
          if (lessonsAtLevel.length > 0) {
            const { data: progAtLevel } = await (supabase as any)
              .from("lesson_progress")
              .select("lesson_id, completed")
              .eq("user_id", profile.id)
              .in("lesson_id", lessonsAtLevel.map((l) => l.id));
            const completedIds = new Set(
              ((progAtLevel ?? []) as any[])
                .filter((p) => p.completed)
                .map((p) => p.lesson_id)
            );
            // Include the lesson we just finished
            completedIds.add(lesson.id);
            const allDone = lessonsAtLevel.every((l) => completedIds.has(l.id));
            if (allDone) {
              const { data: newLevel } = await (supabase as any).rpc("subir_nivel_aluno");
              setLevelUp({ from: currentLevel, to: (newLevel as CefrLevel) ?? null });
              await refreshProfile();
            }
          }
        }
      } catch (e) {
        console.error("Erro ao salvar progresso:", e);
      }

      setFrancsAcumulados((f) => f + francsGanhos);
      setTransicao({ francs: francsGanhos, faseNum: proximaFase });

      setTimeout(() => {
        setTransicao(null);
        if (ehUltima) {
          setCenarioConcluido(true);
        } else {
          setFaseIndex((i) => i + 1);
        }
        setSalvando(false);
      }, 2000);
    },
    [lesson, profile, faseIndex, salvando]
  );

  if (loading) {
    return (
      <FocusLayout closeTo="/aluno/licoes" width="sm" title={<Skeleton className="h-4 w-32" />} progress={0}>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-14 w-20 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-36" />
            </div>
          </div>
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
        </div>
      </FocusLayout>
    );
  }

  if (notFound || !lesson) {
    return (
      <FocusLayout closeTo="/aluno" width="sm" title="Lição">
        <EmptyState
          emoji="🧭"
          title="Lição não encontrada"
          description="Esta lição não existe ou foi removida. Volte e escolha outra para continuar praticando."
          action={
            <button onClick={() => navigate("/aluno")} className="btn btn-primary btn-lg w-full sm:w-auto">
              Voltar
            </button>
          }
        />
      </FocusLayout>
    );
  }

  if (cenarioConcluido) {
    if (levelUp) {
      return (
        <FocusLayout
          closeTo="/aluno/licoes"
          width="sm"
          title={lesson.title}
          subtitle="Lição concluída"
          progress={100}
          footer={
            <button onClick={() => navigate("/aluno/licoes")} className="btn btn-primary btn-lg w-full">
              Continuar
              <ArrowRight className="h-5 w-5" />
            </button>
          }
        >
          <div className="space-y-6 text-center animate-fade-up">
            <div className="relative overflow-hidden rounded-3xl bg-brand px-6 pb-8 pt-10 text-white shadow-lift">
              <div className="bg-dots absolute inset-0 opacity-70" aria-hidden="true" />
              <div className="relative space-y-4">
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-white/10 text-6xl ring-8 ring-white/5 animate-pop-in">
                  🎊
                </div>
                {levelUp.to ? (
                  <>
                    <h1 className="text-2xl font-extrabold sm:text-3xl">Você subiu de nível!</h1>
                    <div className="flex items-center justify-center gap-4">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-white/70">Nível anterior</p>
                        <p className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-2xl font-extrabold text-white/80">
                          {levelUp.from}
                        </p>
                      </div>
                      <ArrowRight className="mt-5 h-7 w-7 text-accent" />
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-white/70">Novo nível</p>
                        <p className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-3xl font-extrabold text-accent-foreground shadow-lift animate-pop-in">
                          {levelUp.to}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <h1 className="text-2xl font-extrabold sm:text-3xl">Parabéns! 🏆</h1>
                    <p className="text-sm text-white/80">
                      Você concluiu todas as lições do Fluenco — chegou ao nível C2!
                    </p>
                  </>
                )}
              </div>
            </div>
            {levelUp.to && (
              <p className="text-sm text-muted-foreground">Novas lições já estão disponíveis para você.</p>
            )}
          </div>
        </FocusLayout>
      );
    }

    return (
      <FocusLayout
        closeTo="/aluno/licoes"
        width="sm"
        title={lesson.title}
        subtitle="Cenário concluído"
        progress={100}
        footer={
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            {proximoId && (
              <button
                onClick={() => {
                  navigate(`/aluno/licao/${proximoId}`);
                  setCenarioConcluido(false);
                  setFrancsAcumulados(0);
                  setFaseIndex(0);
                }}
                className="btn btn-primary btn-lg w-full sm:flex-1"
              >
                Próximo cenário
                <ArrowRight className="h-5 w-5" />
              </button>
            )}
            <button onClick={() => navigate("/aluno")} className="btn btn-muted btn-lg w-full sm:flex-1">
              <Home className="h-5 w-5" />
              Voltar ao início
            </button>
          </div>
        }
      >
        <div className="space-y-5 text-center animate-fade-up">
          {/* Capa ilustrada */}
          <div className="relative overflow-hidden rounded-3xl shadow-lift">
            <LessonCover lessonId={lesson.id} title={lesson.title} className="h-36 w-full sm:h-44" />
            <div className="absolute inset-0 bg-gradient-to-t from-primary-deep/85 via-primary-deep/20 to-transparent" />
            <span className="absolute right-4 top-3 text-4xl animate-float" aria-hidden="true">
              🎉
            </span>
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-left text-white">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">Lição {lesson.level}</p>
                <p className="truncate text-xl font-extrabold">{lesson.title}</p>
              </div>
              {lesson.icon && (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl backdrop-blur">
                  {lesson.icon}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-foreground sm:text-3xl">Cenário concluído!</h1>
            <p className="text-sm text-muted-foreground">Você completou todas as fases. Magnifique!</p>
          </div>

          {/* Francs ganhos */}
          <div className="fluenco-card relative overflow-hidden">
            <Sparkles className="absolute left-4 top-4 h-5 w-5 text-accent animate-pulse-soft" aria-hidden="true" />
            <Sparkles className="absolute bottom-4 right-4 h-4 w-4 text-accent animate-pulse-soft" aria-hidden="true" />
            <div className="space-y-2 py-2">
              <p className="text-5xl font-extrabold tabular-nums text-accent-hover animate-pop-in">+{francsAcumulados}</p>
              <p className="text-sm font-semibold text-muted-foreground">
                <span aria-hidden="true">💰 </span>Francs ganhos neste cenário
              </p>
            </div>
          </div>

          <div className="inline-flex max-w-full items-center gap-2 rounded-full border-2 border-accent bg-accent-soft px-4 py-2 text-sm font-bold text-streak-text">
            <span aria-hidden="true">🏅</span>
            <span className="truncate">{lesson.title} — Completo ✓</span>
          </div>
        </div>
      </FocusLayout>
    );
  }

  const fase = lesson.phases[faseIndex];
  const progresso = (faseIndex / lesson.phases.length) * 100;
  const info = FASE_INFO[fase.type] ?? { label: "Atividade", emoji: "📘" };

  return (
    <FocusLayout
      closeTo="/aluno/licoes"
      closeLabel="Sair da lição"
      width="sm"
      title={lesson.title}
      subtitle={`Fase ${faseIndex + 1} de ${lesson.phases.length} · ${info.label}`}
      progress={progresso}
      right={<StatPill kind="francs" value={francsAcumulados} size="sm" />}
      className="pb-56"
    >
      <div key={`${lesson.id}-${faseIndex}`} className="space-y-5 animate-fade-up">
        {/* Cabeçalho da fase */}
        <div className="flex items-center gap-3">
          <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl shadow-soft">
            <LessonCover lessonId={lesson.id} className="h-full w-full" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-accent-hover">
              Fase {faseIndex + 1} de {lesson.phases.length}
            </p>
            <p className="flex items-center gap-1.5 truncate text-lg font-extrabold text-foreground">
              <span aria-hidden="true">{info.emoji}</span>
              {info.label}
            </p>
          </div>
          <div className="hidden gap-1 sm:flex" aria-hidden="true">
            {lesson.phases.map((_, i) => (
              <span
                key={i}
                className={cn(
                  "h-2.5 w-2.5 rounded-full",
                  i < faseIndex ? "bg-accent" : i === faseIndex ? "bg-primary" : "bg-muted",
                )}
              />
            ))}
          </div>
        </div>

        {fase.type === "dialogo" && (
          <FaseDialogo conteudo={fase.conteudo} onConcluido={handleFaseConcluida} />
        )}
        {fase.type === "multipla_escolha" && (
          <FaseMultiplaEscolha conteudo={fase.conteudo} onConcluido={handleFaseConcluida} />
        )}
        {fase.type === "lacuna" && (
          <FaseLacuna conteudo={fase.conteudo} onConcluido={handleFaseConcluida} />
        )}
        {fase.type === "desafio_final" && (
          <FaseDesafioFinal conteudo={fase.conteudo} onConcluido={handleFaseConcluida} />
        )}
      </div>

      {transicao && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand p-6 animate-in fade-in duration-200"
          role="status"
          aria-live="assertive"
        >
          <div className="bg-dots absolute inset-0 opacity-70" aria-hidden="true" />
          <div className="relative space-y-5 text-center">
            <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-white/10 text-7xl ring-8 ring-white/5 animate-pop-in">
              ⭐
            </div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/75">
              Fase {transicao.faseNum} concluída!
            </p>
            <div className="space-y-1 animate-pop-in [animation-delay:150ms]">
              <p className="text-6xl font-extrabold tabular-nums text-accent">+{transicao.francs}</p>
              <p className="text-lg font-bold text-white">Francs</p>
            </div>
            <div className="flex justify-center gap-2" aria-hidden="true">
              {lesson.phases.map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-3 w-3 rounded-full transition-colors",
                    i < transicao.faseNum ? "bg-accent" : "bg-white/20",
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </FocusLayout>
  );
};

export default StudentLesson;
