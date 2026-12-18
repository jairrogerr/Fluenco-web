import { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import { format, isPast } from "date-fns";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Inbox,
  Loader2,
  PenLine,
  School,
  UserX,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import AppShell from "@/components/layout/AppShell";
import { EmptyState, ErrorState, PageHeader, SectionHeader, UserAvatar } from "@/components/app/kit";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";

interface Questao {
  id: string;
  enunciado: string;
  tipo: string;
  pontos: number;
  ordem: number;
}

interface Resposta {
  id: string;
  questao_id: string;
  resposta_texto: string | null;
  correta: boolean | null;
  pontos_obtidos: number;
  feedback_professor: string | null;
  questoes: Questao;
}

interface Entrega {
  id: string;
  aluno_id: string;
  status: string;
  pontuacao_total: number | null;
  entregue_em: string | null;
  profiles: { nome: string };
  respostas: Resposta[];
}

interface AlunoNaoEntregou {
  id: string;
  nome: string;
}

// Local correction state per resposta
interface CorrecaoLocal {
  pontos: string;
  feedback: string;
  dirty: boolean;
  saving: boolean;
  saved: boolean;
}

const TeacherSubmissions = () => {
  const { atividadeId } = useParams<{ atividadeId: string }>();
  const { profile } = useAuth();
  const [atividade, setAtividade] = useState<any>(null);
  const [entregas, setEntregas] = useState<Entrega[]>([]);
  const [naoEntregaram, setNaoEntregaram] = useState<AlunoNaoEntregou[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedEntrega, setExpandedEntrega] = useState<string | null>(null);
  const [correcoes, setCorrecoes] = useState<Record<string, CorrecaoLocal>>({});

  const fetchData = useCallback(async () => {
    if (!profile || !atividadeId) return;
    setLoading(true);
    setError(null);

    try {
      // Fetch activity info
      const { data: atv, error: atvErr } = await supabase
        .from("atividades")
        .select("*, turmas(nome)")
        .eq("id", atividadeId)
        .single();
      if (atvErr) throw atvErr;
      setAtividade(atv);

      // Fetch submissions with answers and student names
      const { data: entregasData, error: entErr } = await supabase
        .from("entregas")
        .select("*, profiles(nome), respostas(*, questoes(id, enunciado, tipo, pontos, ordem))")
        .eq("atividade_id", atividadeId)
        .order("entregue_em");
      if (entErr) throw entErr;

      // Sort respostas by questao ordem
      const sorted = (entregasData || []).map((e: any) => ({
        ...e,
        respostas: [...(e.respostas || [])].sort(
          (a: any, b: any) => (a.questoes?.ordem || 0) - (b.questoes?.ordem || 0)
        ),
      }));
      setEntregas(sorted);

      // Initialize correction state for open questions
      const newCorrecoes: Record<string, CorrecaoLocal> = {};
      sorted.forEach((e: any) => {
        e.respostas.forEach((r: any) => {
          if (r.questoes?.tipo === "aberta") {
            newCorrecoes[r.id] = {
              pontos: r.correta !== null ? String(r.pontos_obtidos) : "",
              feedback: r.feedback_professor || "",
              dirty: false,
              saving: false,
              saved: r.correta !== null,
            };
          }
        });
      });
      setCorrecoes(newCorrecoes);

      // Fetch students who didn't submit
      const { data: todosAlunos } = await supabase
        .from("profiles")
        .select("id, nome")
        .eq("turma_id", atv.turma_id)
        .eq("role", "aluno");

      const entregaram = new Set((entregasData || []).map((e: any) => e.aluno_id));
      setNaoEntregaram((todosAlunos || []).filter((a) => !entregaram.has(a.id)));
    } catch {
      setError("Não foi possível carregar as entregas. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }, [profile, atividadeId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Warn on unsaved changes
  useEffect(() => {
    const hasDirty = Object.values(correcoes).some((c) => c.dirty);
    const handler = (e: BeforeUnloadEvent) => {
      if (hasDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [correcoes]);

  const updateCorrecao = (respostaId: string, field: "pontos" | "feedback", value: string) => {
    setCorrecoes((prev) => ({
      ...prev,
      [respostaId]: { ...prev[respostaId], [field]: value, dirty: true, saved: false },
    }));
  };

  const salvarCorrecao = async (resposta: Resposta, entregaId: string, alunoId: string) => {
    const c = correcoes[resposta.id];
    if (!c || c.pontos === "") return;

    const pontosObtidos = Math.min(Math.max(0, parseInt(c.pontos) || 0), resposta.questoes.pontos);

    setCorrecoes((prev) => ({
      ...prev,
      [resposta.id]: { ...prev[resposta.id], saving: true },
    }));

    try {
      // Update the answer
      const { error: updErr } = await supabase
        .from("respostas")
        .update({
          pontos_obtidos: pontosObtidos,
          feedback_professor: c.feedback || null,
          correta: pontosObtidos > 0,
        })
        .eq("id", resposta.id);
      if (updErr) throw updErr;

      // Recalculate total score
      const { data: todasRespostas } = await supabase
        .from("respostas")
        .select("pontos_obtidos")
        .eq("entrega_id", entregaId);

      const novaPontuacao = (todasRespostas || []).reduce((acc, r) => acc + (r.pontos_obtidos || 0), 0);

      // Check if there are still uncorrected open questions
      const { count: pendentes } = await supabase
        .from("respostas")
        .select("*", { count: "exact", head: true })
        .eq("entrega_id", entregaId)
        .is("correta", null);

      // Get old score before update
      const entregaAtual = entregas.find((e) => e.id === entregaId);
      const pontuacaoAnterior = entregaAtual?.pontuacao_total || 0;

      await supabase
        .from("entregas")
        .update({
          pontuacao_total: novaPontuacao,
          status: (pendentes || 0) === 0 ? "corrigida" : "entregue",
        })
        .eq("id", entregaId);

      // Update student's Francs with the difference
      const diferenca = novaPontuacao - pontuacaoAnterior;
      if (diferenca > 0) {
        await supabase.rpc("incrementar_francs", {
          aluno_id: alunoId,
          quantidade: diferenca,
        });
      }

      // Update local state
      setCorrecoes((prev) => ({
        ...prev,
        [resposta.id]: { ...prev[resposta.id], saving: false, dirty: false, saved: true },
      }));

      // Update entregas state
      setEntregas((prev) =>
        prev.map((e) =>
          e.id === entregaId
            ? {
                ...e,
                pontuacao_total: novaPontuacao,
                status: (pendentes || 0) === 0 ? "corrigida" : "entregue",
                respostas: e.respostas.map((r) =>
                  r.id === resposta.id
                    ? { ...r, pontos_obtidos: pontosObtidos, correta: pontosObtidos > 0, feedback_professor: c.feedback || null }
                    : r
                ),
              }
            : e
        )
      );

      // Reset "saved" indicator after 2s
      setTimeout(() => {
        setCorrecoes((prev) => ({
          ...prev,
          [resposta.id]: { ...prev[resposta.id], saved: false },
        }));
      }, 2000);
    } catch {
      setCorrecoes((prev) => ({
        ...prev,
        [resposta.id]: { ...prev[resposta.id], saving: false },
      }));
      toast({ title: "Erro ao salvar correção", description: "Tente novamente.", variant: "destructive" });
    }
  };

  const getEntregaStatus = (entrega: Entrega) => {
    const abertas = entrega.respostas.filter((r) => r.questoes?.tipo === "aberta");
    if (abertas.length === 0) return "corrigida";
    const pendentes = abertas.filter((r) => r.correta === null);
    if (pendentes.length === 0) return "corrigida";
    if (pendentes.length < abertas.length) return "parcial";
    return "pendente";
  };

  const prazoPassou = atividade ? isPast(new Date(atividade.prazo + "T23:59:59")) : false;
  const aguardandoCount = entregas.filter((e) => getEntregaStatus(e) !== "corrigida").length;

  const statusStyles = {
    corrigida: { cls: "bg-success/10 text-success", label: "Corrigida", Icon: CheckCircle2 },
    parcial: { cls: "bg-streak-bg text-streak-text", label: "Parcialmente corrigida", Icon: PenLine },
    pendente: { cls: "bg-streak-bg text-streak-text", label: "Aguardando correção", Icon: Clock },
  } as const;

  const tipoLabel = (tipo: string) =>
    tipo === "multipla_escolha" ? "Múltipla escolha" : tipo === "lacuna" ? "Lacuna" : "Aberta";

  return (
    <AppShell width="lg">
      <div className="animate-fade-up space-y-6">
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-5 w-40 rounded-lg" />
            <Skeleton className="h-9 w-3/4 rounded-lg" />
            <div className="grid grid-cols-3 gap-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-24 rounded-2xl" />
              ))}
            </div>
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
          </div>
        ) : !atividade ? (
          <>
            <PageHeader backTo="/professor" backLabel="Voltar ao painel" eyebrow="Entregas" title="Atividade" />
            {error && <ErrorState message={error} onRetry={fetchData} />}
            <EmptyState emoji="🔎" title="Atividade não encontrada." />
          </>
        ) : (
          <>
            <PageHeader
              backTo="/professor"
              backLabel="Voltar ao painel"
              eyebrow="Entregas da atividade"
              title={atividade.titulo}
              subtitle={
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <School className="h-3.5 w-3.5" />
                    {atividade.turmas?.nome}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" />
                    Prazo: {format(new Date(atividade.prazo), "dd/MM/yyyy")}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      prazoPassou ? "bg-muted text-muted-foreground" : "bg-success/10 text-success"
                    }`}
                  >
                    {prazoPassou ? "Encerrada" : "Aberta"}
                  </span>
                </span>
              }
            />

            {error && <ErrorState message={error} onRetry={fetchData} />}

            {/* Summary */}
            <section aria-label="Resumo" className="grid grid-cols-3 gap-2 sm:gap-3">
              {[
                { label: entregas.length !== 1 ? "Entregas" : "Entrega", value: entregas.length, Icon: Inbox, tile: "bg-primary-soft text-primary" },
                { label: "A corrigir", value: aguardandoCount, Icon: PenLine, tile: "bg-accent-soft text-accent-hover" },
                { label: naoEntregaram.length !== 1 ? "Pendentes" : "Pendente", value: naoEntregaram.length, Icon: Clock, tile: "bg-muted text-muted-foreground" },
              ].map(({ label, value, Icon, tile }) => (
                <div key={label} className="fluenco-card flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${tile}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-2xl font-extrabold tabular-nums leading-none tracking-tight text-foreground">{value}</p>
                    <p className="mt-1 truncate text-xs font-semibold text-muted-foreground">{label}</p>
                  </div>
                </div>
              ))}
            </section>

            {/* Submissions */}
            {entregas.length === 0 ? (
              <EmptyState
                icon={<Clock className="h-7 w-7" />}
                title="Nenhuma entrega ainda"
                description="Aguarde os alunos responderem."
              />
            ) : (
              <section className="space-y-3">
                <SectionHeader title="Entregas" icon={<Inbox className="h-5 w-5" />} />
                <ul className="space-y-3">
                  {entregas.map((entrega) => {
                    const status = getEntregaStatus(entrega);
                    const st = statusStyles[status];
                    const isExpanded = expandedEntrega === entrega.id;
                    const maxPontos = entrega.respostas.reduce((acc, r) => acc + (r.questoes?.pontos || 0), 0);

                    return (
                      <li
                        key={entrega.id}
                        className={`fluenco-card overflow-hidden p-0 sm:p-0 ${isExpanded ? "ring-2 ring-primary/15" : ""}`}
                      >
                        {/* Header */}
                        <button
                          onClick={() => setExpandedEntrega(isExpanded ? null : entrega.id)}
                          aria-expanded={isExpanded}
                          className="flex min-h-[4.5rem] w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted/40"
                        >
                          <UserAvatar nome={entrega.profiles?.nome} size="md" />
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="truncate font-bold text-foreground">{entrega.profiles?.nome || "Aluno"}</p>
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                              <span>
                                {entrega.entregue_em ? format(new Date(entrega.entregue_em), "dd/MM/yyyy HH:mm") : "—"}
                              </span>
                              <span className="font-bold tabular-nums text-foreground">
                                {entrega.pontuacao_total ?? 0}/{maxPontos} pts
                              </span>
                            </p>
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold sm:hidden ${st.cls}`}>
                              <st.Icon className="h-3 w-3" />
                              {st.label}
                            </span>
                          </div>
                          <span className={`hidden shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold sm:inline-flex ${st.cls}`}>
                            <st.Icon className="h-3.5 w-3.5" />
                            {st.label}
                          </span>
                          <ChevronDown
                            className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`}
                          />
                        </button>

                        {/* Expanded content */}
                        {isExpanded && (
                          <div className="space-y-3 border-t border-border/70 bg-muted/30 p-3 sm:p-4">
                            {entrega.respostas.map((r, idx) => {
                              const q = r.questoes;
                              if (!q) return null;
                              const isAberta = q.tipo === "aberta";
                              const c = correcoes[r.id];

                              return (
                                <div key={r.id} className="space-y-3 rounded-xl border border-border/70 bg-card p-3 sm:p-4">
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="flex min-w-0 items-start gap-2.5">
                                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-xs font-extrabold text-primary">
                                        {idx + 1}
                                      </span>
                                      <div className="min-w-0 space-y-1">
                                        <p className="text-sm font-semibold text-foreground">{q.enunciado}</p>
                                        <span className="inline-block rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                                          {tipoLabel(q.tipo)}
                                        </span>
                                      </div>
                                    </div>
                                    {!isAberta && (
                                      <span
                                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                                          r.correta ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
                                        }`}
                                        aria-label={r.correta ? "Correta" : "Incorreta"}
                                      >
                                        {r.correta ? <Check className="h-4 w-4" strokeWidth={3} /> : <X className="h-4 w-4" strokeWidth={3} />}
                                      </span>
                                    )}
                                  </div>

                                  {/* Student answer */}
                                  <div className="rounded-lg bg-muted/60 px-3 py-2.5">
                                    <p className="mb-0.5 text-xs font-semibold text-muted-foreground">Resposta do aluno</p>
                                    <p className="whitespace-pre-wrap break-words text-sm text-foreground">
                                      {r.resposta_texto || <span className="italic text-muted-foreground">Sem resposta</span>}
                                    </p>
                                  </div>

                                  {/* Objective: read-only result */}
                                  {!isAberta && (
                                    <p className="text-xs font-bold tabular-nums text-muted-foreground">
                                      {r.pontos_obtidos}/{q.pontos} pts
                                    </p>
                                  )}

                                  {/* Open question: correction form */}
                                  {isAberta && c && (
                                    <div className="space-y-3 border-t border-dashed border-border pt-3">
                                      <div className="flex items-center gap-2">
                                        <label htmlFor={`pontos-${r.id}`} className="fluenco-label">
                                          Pontuação
                                        </label>
                                        <input
                                          id={`pontos-${r.id}`}
                                          type="number"
                                          inputMode="numeric"
                                          min={0}
                                          max={q.pontos}
                                          value={c.pontos}
                                          onChange={(e) => updateCorrecao(r.id, "pontos", e.target.value)}
                                          className="fluenco-input h-11 w-20 px-3 text-center font-bold"
                                          disabled={c.saving}
                                        />
                                        <span className="text-sm text-muted-foreground">/ {q.pontos} pts</span>
                                      </div>
                                      <textarea
                                        placeholder="Escreva um comentário para o aluno (opcional)"
                                        aria-label="Comentário para o aluno"
                                        value={c.feedback}
                                        onChange={(e) => updateCorrecao(r.id, "feedback", e.target.value)}
                                        rows={3}
                                        className="fluenco-input h-auto min-h-[5.5rem] resize-y py-3"
                                        disabled={c.saving}
                                      />
                                      <button
                                        onClick={() => salvarCorrecao(r, entrega.id, entrega.aluno_id)}
                                        disabled={c.pontos === "" || c.saving}
                                        className={`btn w-full sm:w-auto ${c.saved ? "bg-success/10 text-success" : "btn-accent"}`}
                                      >
                                        {c.saving ? (
                                          <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Salvando...
                                          </>
                                        ) : c.saved ? (
                                          <>
                                            <Check className="h-4 w-4" strokeWidth={3} />
                                            Salvo
                                          </>
                                        ) : (
                                          "Salvar correção"
                                        )}
                                      </button>
                                    </div>
                                  )}

                                  {/* Show existing feedback for already corrected */}
                                  {isAberta && c && !c.dirty && r.feedback_professor && r.correta !== null && (
                                    <div className="rounded-lg border-l-4 border-primary bg-primary-soft px-3 py-2.5">
                                      <p className="mb-0.5 text-xs font-semibold text-muted-foreground">Feedback anterior</p>
                                      <p className="whitespace-pre-wrap break-words text-sm text-foreground">{r.feedback_professor}</p>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Students who didn't submit */}
            {naoEntregaram.length > 0 && (
              <section className="space-y-3">
                <SectionHeader title="Não entregaram" icon={<UserX className="h-5 w-5" />} />
                <ul className="fluenco-card divide-y divide-border/70 p-0 sm:p-0">
                  {naoEntregaram.map((aluno) => (
                    <li key={aluno.id} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2.5">
                      <span className="flex min-w-0 items-center gap-2.5">
                        <UserAvatar nome={aluno.nome} size="sm" />
                        <span className="truncate text-sm font-medium text-foreground">{aluno.nome}</span>
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                          prazoPassou ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {prazoPassou ? "Não entregou" : "Pendente"}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
};

export default TeacherSubmissions;
