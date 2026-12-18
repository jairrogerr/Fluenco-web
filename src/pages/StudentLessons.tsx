import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/layout/AppShell";
import LessonCard, { type LessonCardData } from "@/components/app/LessonCard";
import { EmptyState, ErrorState, PageHeader, StatPill } from "@/components/app/kit";
import { ConversationScene } from "@/components/brand/Illustrations";
import ProgressBar from "@/components/ProgressBar";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { getLessonsByLevel, type CefrLevel } from "@/data/lessons";

type CenarioCard = LessonCardData;

const StudentLessons = () => {
  const { profile } = useAuth();
  const [cenarios, setCenarios] = useState<CenarioCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(false);
    try {
      const { data, error: err } = await (supabase as any)
        .from("lesson_progress")
        .select("lesson_id, phase_index, completed")
        .eq("user_id", profile.id);
      if (err) throw err;

      const progMap = new Map((data ?? []).map((p: any) => [p.lesson_id, p]));
      const level = (profile.current_level ?? "A1") as CefrLevel;
      const visibleLessons = getLessonsByLevel(level);
      const mapped: CenarioCard[] = visibleLessons.map((l) => {
        const p: any = progMap.get(l.id);
        return {
          id: l.id,
          titulo: l.title,
          descricao: l.description,
          icon: l.icon ?? "📘",
          level: l.level,
          totalFases: l.phases.length,
          ultimaFase: p?.phase_index ?? 0,
          concluido: p?.completed ?? false,
        };
      });
      setCenarios(mapped);
    } catch (e) {
      console.error(e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const concluidas = cenarios.filter((c) => c.concluido).length;
  const pctNivel = cenarios.length > 0 ? (concluidas / cenarios.length) * 100 : 0;

  return (
    <AppShell width="xl">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Pratique no seu ritmo"
          title="Lições situacionais"
          subtitle="Aprenda francês vivendo cenários do dia a dia."
          actions={profile?.current_level && <StatPill kind="level" value={`Nível ${profile.current_level}`} />}
        />

        {/* Progresso no nível */}
        {!loading && !error && cenarios.length > 0 && (
          <section className="relative flex items-center gap-4 overflow-hidden rounded-3xl border border-border/70 bg-card p-4 shadow-soft sm:p-5 animate-fade-up">
            <div className="hidden h-20 w-32 shrink-0 overflow-hidden rounded-2xl sm:block">
              <ConversationScene className="h-full w-full" />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-extrabold text-foreground">
                  Seu progresso{profile?.current_level ? ` no nível ${profile.current_level}` : ""}
                </p>
                <p className="text-sm font-bold tabular-nums text-primary">
                  {concluidas}/{cenarios.length}
                </p>
              </div>
              <ProgressBar value={pctNivel} tone="primary" className="h-2.5" label="Lições concluídas no nível" />
              <p className="text-xs text-muted-foreground">
                {concluidas === cenarios.length
                  ? "Parabéns! Você concluiu todas as lições deste nível. 🎉"
                  : "Conclua as lições para avançar de nível e ganhar Francs."}
              </p>
            </div>
          </section>
        )}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-64 w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message="Erro ao carregar as lições." onRetry={fetchData} />
        ) : cenarios.length === 0 ? (
          <EmptyState emoji="🗺️" title="Nenhum cenário disponível ainda." description="Novas lições aparecem aqui assim que forem liberadas." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cenarios.map((c) => (
              <LessonCard key={c.id} lesson={c} className="animate-fade-up" />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
};

export default StudentLessons;
