import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { format, isPast } from "date-fns";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Eye,
  PenLine,
  Plus,
  School,
  UserPlus,
  Users,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { EmptyState, ErrorState, PageHeader, SectionHeader, UserAvatar } from "@/components/app/kit";
import ProgressBar from "@/components/ProgressBar";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

interface Turma {
  id: string;
  nome: string;
  alunoCount: number;
  base_level: string;
  alunos: { id: string; nome: string; current_level: string }[];
}

interface Atividade {
  id: string;
  titulo: string;
  prazo: string;
  publicada: boolean;
  turma_nome: string;
  turma_id: string;
  entregas_count: number;
  total_alunos: number;
  pendentes_correcao: number;
}

const TeacherDashboard = () => {
  const { profile } = useAuth();
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [atividades, setAtividades] = useState<Atividade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);

    try {
      // Fetch turmas
      const { data: turmasData, error: turmasErr } = await supabase
        .from("turmas")
        .select("*")
        .eq("professor_id", profile.id)
        .order("nome");

      if (turmasErr) throw turmasErr;

      // For each turma, count students
      const turmasWithCount: Turma[] = await Promise.all(
        (turmasData || []).map(async (t) => {
          const { data: alunos, count } = await supabase
            .from("profiles")
            .select("id, nome, current_level", { count: "exact" })
            .eq("turma_id", t.id)
            .eq("role", "aluno")
            .order("nome");
          return {
            id: t.id,
            nome: t.nome,
            alunoCount: count || 0,
            base_level: (t as any).base_level ?? "A1",
            alunos: (alunos ?? []).map((a: any) => ({
              id: a.id,
              nome: a.nome,
              current_level: a.current_level ?? "A1",
            })),
          };
        })
      );
      setTurmas(turmasWithCount);

      // Fetch atividades
      const { data: atvsData, error: atvsErr } = await supabase
        .from("atividades")
        .select("*, turmas(nome), entregas(count)")
        .eq("professor_id", profile.id)
        .order("criado_em", { ascending: false });

      if (atvsErr) throw atvsErr;

      // Map atividades with turma student count
      const turmaCountMap = new Map(turmasWithCount.map((t) => [t.id, t.alunoCount]));

      // For each activity, count pending corrections (open questions with correta = null)
      const mapped: Atividade[] = await Promise.all(
        (atvsData || []).map(async (a: any) => {
          // Get entregas ids for this activity
          const { data: entregasIds } = await supabase
            .from("entregas")
            .select("id")
            .eq("atividade_id", a.id);

          let pendentesCorrecao = 0;
          if (entregasIds && entregasIds.length > 0) {
            const { count } = await supabase
              .from("respostas")
              .select("*", { count: "exact", head: true })
              .is("correta", null)
              .in("entrega_id", entregasIds.map((e) => e.id));
            pendentesCorrecao = count || 0;
          }

          return {
            id: a.id,
            titulo: a.titulo,
            prazo: a.prazo,
            publicada: a.publicada,
            turma_nome: a.turmas?.nome || "",
            turma_id: a.turma_id,
            entregas_count: a.entregas?.[0]?.count || 0,
            total_alunos: turmaCountMap.get(a.turma_id) || 0,
            pendentes_correcao: pendentesCorrecao,
          };
        })
      );
      setAtividades(mapped);
    } catch {
      setError("Não foi possível carregar os dados. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalAlunos = turmas.reduce((acc, t) => acc + t.alunoCount, 0);
  const isEncerrada = (prazo: string) => isPast(new Date(prazo + "T23:59:59"));
  const abertasCount = atividades.filter((a) => !isEncerrada(a.prazo)).length;
  const pendentesTotal = atividades.reduce((acc, a) => acc + a.pendentes_correcao, 0);
  const firstName = profile?.nome?.replace(/^prof(a|essora|essor)?\.?\s+/i, "").split(" ")[0];

  const kpis = [
    { label: turmas.length === 1 ? "Turma" : "Turmas", value: turmas.length, Icon: School, tile: "bg-primary-soft text-primary" },
    { label: totalAlunos === 1 ? "Aluno" : "Alunos", value: totalAlunos, Icon: Users, tile: "bg-francs-bg text-francs-text" },
    { label: abertasCount === 1 ? "Atividade aberta" : "Atividades abertas", value: abertasCount, Icon: ClipboardList, tile: "bg-success/10 text-success" },
    { label: "Aguardando correção", value: pendentesTotal, Icon: PenLine, tile: "bg-accent-soft text-accent-hover" },
  ];

  return (
    <AppShell width="lg">
      <div className="animate-fade-up space-y-8">
        <PageHeader
          eyebrow="Painel do professor"
          title={firstName ? `Olá, ${firstName}!` : "Olá, Professor!"}
          subtitle={
            loading
              ? "Carregando suas turmas…"
              : `${turmas.length} turma${turmas.length !== 1 ? "s" : ""} · ${atividades.length} atividade${atividades.length !== 1 ? "s" : ""} criada${atividades.length !== 1 ? "s" : ""}`
          }
          actions={
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
              <Link to="/professor/convidar-aluno" className="btn btn-soft">
                <UserPlus className="h-4 w-4" />
                Aluno
              </Link>
              <Link to="/professor/nova-atividade" className="btn btn-accent">
                <Plus className="h-4 w-4" strokeWidth={2.5} />
                Atividade
              </Link>
            </div>
          }
        />

        {error && <ErrorState message={error} onRetry={fetchData} />}

        {/* KPIs */}
        <section aria-label="Resumo" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpis.map(({ label, value, Icon, tile }) => (
            <div key={label} className="fluenco-card flex flex-col gap-3">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tile}`}>
                <Icon className="h-5 w-5" />
              </span>
              {loading ? (
                <Skeleton className="h-8 w-12 rounded-lg" />
              ) : (
                <p className="text-3xl font-extrabold tabular-nums tracking-tight text-foreground">{value}</p>
              )}
              <p className="-mt-2 text-xs font-semibold text-muted-foreground">{label}</p>
            </div>
          ))}
        </section>

        {/* Activities */}
        <section className="space-y-3">
          <SectionHeader title="Atividades criadas" icon={<ClipboardList className="h-5 w-5" />} />
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-36 rounded-2xl" />
              ))}
            </div>
          ) : atividades.length === 0 ? (
            <EmptyState
              emoji="📝"
              title="Nenhuma atividade criada ainda"
              description="Monte exercícios de múltipla escolha, lacunas ou resposta aberta para a sua turma."
              action={
                <Link to="/professor/nova-atividade" className="btn btn-accent w-full sm:w-auto">
                  <Plus className="h-4 w-4" strokeWidth={2.5} />
                  Criar primeira atividade
                </Link>
              }
            />
          ) : (
            <ul className="space-y-3">
              {atividades.map((act) => {
                const pct = act.total_alunos > 0 ? Math.round((act.entregas_count / act.total_alunos) * 100) : 0;
                const encerrada = isEncerrada(act.prazo);
                return (
                  <li key={act.id} className="fluenco-card space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <p className="font-bold leading-snug text-foreground">{act.titulo}</p>
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <School className="h-3.5 w-3.5" />
                            {act.turma_nome}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="h-3.5 w-3.5" />
                            Prazo: {format(new Date(act.prazo), "dd/MM/yyyy")}
                          </span>
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center">
                        {!act.publicada && (
                          <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground">
                            Rascunho
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                            encerrada ? "bg-muted text-muted-foreground" : "bg-success/10 text-success"
                          }`}
                        >
                          {encerrada ? "Encerrada" : "Aberta"}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-muted-foreground">Entregas</span>
                        <span className="font-bold tabular-nums text-foreground">
                          {act.entregas_count}/{act.total_alunos} · {pct}%
                        </span>
                      </div>
                      <ProgressBar
                        value={pct}
                        tone={pct >= 80 ? "success" : pct >= 50 ? "accent" : "primary"}
                        label={`Entregas de ${act.titulo}`}
                      />
                    </div>

                    {act.entregas_count > 0 && (
                      <div className="flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
                        {act.pendentes_correcao > 0 ? (
                          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-streak-bg px-2.5 py-1 text-xs font-bold text-streak-text">
                            <PenLine className="h-3.5 w-3.5" />
                            {act.pendentes_correcao} aguardando correção
                          </span>
                        ) : (
                          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-bold text-success">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Todas corrigidas
                          </span>
                        )}
                        <Link to={`/professor/atividade/${act.id}/entregas`} className="btn btn-soft w-full sm:w-auto">
                          <Eye className="h-4 w-4" />
                          Ver entregas
                        </Link>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Classes */}
        <section className="space-y-3">
          <SectionHeader title="Minhas turmas" icon={<School className="h-5 w-5" />} />
          {loading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-40 rounded-2xl" />
              ))}
            </div>
          ) : turmas.length === 0 ? (
            <EmptyState
              compact
              icon={<School className="h-6 w-6" />}
              title="Nenhuma turma vinculada ao seu perfil"
              description="Solicite à coordenação do CEL a criação de uma turma."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {turmas.map((cls) => (
                <div key={cls.id} className="fluenco-card flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-foreground">{cls.nome}</p>
                      <p className="text-xs text-muted-foreground">
                        {cls.alunoCount} aluno{cls.alunoCount !== 1 ? "s" : ""}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary">
                      Base {cls.base_level}
                    </span>
                  </div>
                  {cls.alunos.length > 0 ? (
                    <ul className="max-h-72 divide-y divide-border/70 overflow-y-auto rounded-xl border border-border/70">
                      {cls.alunos.map((a) => {
                        const aheadOfBase = a.current_level !== cls.base_level;
                        return (
                          <li key={a.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                            <span className="flex min-w-0 items-center gap-2.5">
                              <UserAvatar nome={a.nome} size="xs" />
                              <span className="truncate text-sm text-foreground">{a.nome || "(sem nome)"}</span>
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                                aheadOfBase ? "bg-accent-soft text-streak-text" : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {a.current_level}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <Link to="/professor/convidar-aluno" className="btn btn-muted w-full">
                      <UserPlus className="h-4 w-4" />
                      Cadastrar primeiro aluno
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Delivery chart */}
        {!loading && atividades.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title="Taxa de entrega" icon={<BarChart3 className="h-5 w-5" />} />
            <div className="fluenco-card space-y-4">
              {atividades.map((act) => {
                const pct = act.total_alunos > 0 ? Math.round((act.entregas_count / act.total_alunos) * 100) : 0;
                return (
                  <div key={act.id} className="grid gap-1.5 sm:grid-cols-[12rem_1fr_3rem] sm:items-center sm:gap-3">
                    <div className="flex items-center justify-between gap-3 sm:contents">
                      <span className="truncate text-sm text-foreground sm:text-xs sm:text-muted-foreground" title={act.titulo}>
                        {act.titulo}
                      </span>
                      <span className="text-xs font-bold tabular-nums text-foreground sm:order-last sm:text-right">{pct}%</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-[hsl(221_60%_48%)] transition-[width] duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
};

export default TeacherDashboard;
