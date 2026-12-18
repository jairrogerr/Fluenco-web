import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Check, Clock, Home, ListChecks, Loader2, PenLine, TextCursorInput, X } from "lucide-react";
import FocusLayout from "@/components/layout/FocusLayout";
import { EmptyState, StatPill } from "@/components/app/kit";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { atualizarStreak } from "@/lib/licao-utils";
import { checkStreakBadges, checkActivityBadges } from "@/lib/badges";

/* ─── Types ─── */
interface Alternativa {
  id: string;
  texto: string;
}

interface Questao {
  id: string;
  tipo: string;
  enunciado: string;
  ordem: number;
  pontos: number;
  alternativas: Alternativa[];
}

interface Atividade {
  id: string;
  titulo: string;
  prazo: string;
  turmas: { nome: string } | null;
  questoes: Questao[];
}

interface RespostaResultado {
  questao_id: string;
  resposta_texto: string | null;
  correta: boolean | null;
  pontos_obtidos: number;
  resposta_correta?: string | null;
}

/* ─── Helpers ─── */
function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LETRAS = ["A", "B", "C", "D", "E", "F", "G", "H"];

/** Rótulo e ícone de cada tipo de questão (somente exibição). */
const TIPO_INFO: Record<string, { label: string; icon: typeof ListChecks }> = {
  multipla_escolha: { label: "Múltipla escolha", icon: ListChecks },
  lacuna: { label: "Preencher lacuna", icon: TextCursorInput },
  aberta: { label: "Resposta aberta", icon: PenLine },
};

/* ─── Component ─── */
const StudentActivity = () => {
  const { id: atividadeId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [atividade, setAtividade] = useState<Atividade | null>(null);
  const [shuffledAlts, setShuffledAlts] = useState<Record<string, Alternativa[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [questaoAtual, setQuestaoAtual] = useState(0);
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const [resultado, setResultado] = useState<{
    pontuacao: number;
    maxPontos: number;
    francsGanhos: number;
    respostas: RespostaResultado[];
  } | null>(null);

  /* ─── Fetch ─── */
  const fetchAtividade = useCallback(async () => {
    if (!atividadeId || !profile) return;
    setLoading(true);
    setError(false);

    try {
      // Existing delivery?
      const { data: entregaExistente } = await supabase
        .from("entregas")
        .select("*, respostas(*)")
        .eq("atividade_id", atividadeId)
        .eq("aluno_id", profile.id)
        .maybeSingle();

      // Load activity (alternativas via safe view)
      const { data: atv, error: atvErr } = await supabase
        .from("atividades")
        .select("*, turmas(nome), questoes(id, tipo, enunciado, ordem, pontos, alternativas_publicas(id, texto))")
        .eq("id", atividadeId)
        .single();
      if (atvErr) throw atvErr;

      const sorted: Atividade = {
        ...(atv as any),
        questoes: [...(atv as any).questoes]
          .sort((a: any, b: any) => a.ordem - b.ordem)
          .map((q: any) => ({ ...q, alternativas: q.alternativas_publicas ?? [] })),
      };
      setAtividade(sorted);

      if (entregaExistente && (entregaExistente.status === "entregue" || entregaExistente.status === "corrigida")) {
        const maxPts = sorted.questoes.reduce((s, q) => s + q.pontos, 0);
        setResultado({
          pontuacao: entregaExistente.pontuacao_total ?? 0,
          maxPontos: maxPts,
          francsGanhos: entregaExistente.pontuacao_total ?? 0,
          respostas: ((entregaExistente as any).respostas ?? []) as RespostaResultado[],
        });
        setLoading(false);
        return;
      }

      const shuffled: Record<string, Alternativa[]> = {};
      sorted.questoes.forEach((q) => {
        if (q.tipo === "multipla_escolha") {
          shuffled[q.id] = shuffleArray(q.alternativas);
        }
      });
      setShuffledAlts(shuffled);
    } catch (err) {
      console.error(err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [atividadeId, profile]);

  useEffect(() => { fetchAtividade(); }, [fetchAtividade]);

  useEffect(() => {
    if (resultado || !atividade) return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [resultado, atividade]);

  /* ─── Flow ─── */
  const questoes = atividade?.questoes ?? [];
  const questao = questoes[questaoAtual];
  const respostaAtual = questao ? respostas[questao.id] : "";
  const progress = questoes.length > 0 ? ((questaoAtual + (respostaAtual ? 1 : 0)) / questoes.length) * 100 : 0;

  const handleProxima = async () => {
    if (questaoAtual < questoes.length - 1) {
      setQuestaoAtual((p) => p + 1);
    } else {
      await handleSubmit();
    }
  };

  const handleSubmit = async () => {
    if (!atividade || !profile || submitting) return;
    setSubmitting(true);
    try {
      const { data, error: rpcErr } = await supabase.rpc("submeter_atividade", {
        p_atividade_id: atividade.id,
        p_respostas: respostas as any,
      });
      if (rpcErr) throw rpcErr;
      const payload = data as any;
      const pontuacaoTotal: number = payload.pontuacao_total ?? 0;
      const respostasResultado: RespostaResultado[] = payload.respostas ?? [];
      const maxPontos = atividade.questoes.reduce((s, q) => s + q.pontos, 0);

      // Streak
      const streakRes = await atualizarStreak({
        id: profile.id,
        streak: profile.streak ?? 0,
        ultimo_acesso: profile.ultimo_acesso,
        protecoes_streak: profile.protecoes_streak,
      });
      const streakAtual = streakRes?.streak ?? profile.streak ?? 0;
      await checkStreakBadges(streakAtual);
      await checkActivityBadges({
        entregueEm: new Date().toISOString(),
        prazo: atividade.prazo,
      });

      setResultado({
        pontuacao: pontuacaoTotal,
        maxPontos,
        francsGanhos: pontuacaoTotal,
        respostas: respostasResultado,
      });

      toast({ title: "Atividade entregue com sucesso!" });
    } catch (err) {
      console.error(err);
      toast({ title: "Erro ao salvar", description: "Não foi possível salvar a atividade. Tente novamente.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  /* ─── Loading / Error ─── */
  if (loading) {
    return (
      <FocusLayout closeTo="/aluno" width="sm" title={<Skeleton className="h-4 w-40" />} progress={0}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-6 w-14 rounded-full" />
          </div>
          <Skeleton className="h-1.5 w-full rounded-full" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </FocusLayout>
    );
  }

  if (error || !atividade) {
    return (
      <FocusLayout closeTo="/aluno" width="sm" title="Atividade">
        <EmptyState
          emoji="📡"
          title="Não foi possível carregar a atividade."
          description="Verifique sua conexão com a internet e tente novamente."
          className="animate-fade-up"
          action={
            <button onClick={fetchAtividade} className="btn btn-primary btn-lg w-full sm:w-auto">
              Tentar novamente
            </button>
          }
        />
      </FocusLayout>
    );
  }

  /* ─── Result Screen ─── */
  if (resultado) {
    const pct = resultado.maxPontos > 0 ? Math.round((resultado.pontuacao / resultado.maxPontos) * 100) : 0;
    const acertos = resultado.respostas.filter((r) => r.correta === true).length;
    const erros = resultado.respostas.filter((r) => r.correta === false).length;
    const pendentes = resultado.respostas.filter((r) => r.correta === null).length;

    let mensagem = "", emoji = "";
    if (pct === 100) { mensagem = "Incrível! Você gabaritou!"; emoji = "🏆"; }
    else if (pct >= 70) { mensagem = "Muito bem! Você foi ótimo!"; emoji = "🎉"; }
    else if (pct >= 50) { mensagem = "Bom trabalho! Continue praticando!"; emoji = "💪"; }
    else { mensagem = "Não desanime! Revise o conteúdo e tente as lições!"; emoji = "📚"; }

    const RAIO = 52;
    const CIRC = 2 * Math.PI * RAIO;

    return (
      <FocusLayout
        closeTo="/aluno"
        width="sm"
        title="Resultado"
        subtitle={atividade.titulo}
        footer={
          <button onClick={() => navigate("/aluno")} className="btn btn-primary btn-lg w-full">
            <Home className="h-5 w-5" />
            Voltar ao início
          </button>
        }
      >
        <div className="space-y-5 animate-fade-up">
          {/* Resumo da pontuação */}
          <div className="relative overflow-hidden rounded-3xl bg-brand p-6 text-center text-white shadow-lift">
            <div className="bg-dots absolute inset-0 opacity-70" aria-hidden="true" />
            <div className="relative space-y-4">
              <div className="relative mx-auto h-36 w-36">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle cx="60" cy="60" r={RAIO} fill="none" stroke="currentColor" strokeWidth="10" className="text-white/15" />
                  <circle
                    cx="60"
                    cy="60"
                    r={RAIO}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="10"
                    strokeLinecap="round"
                    className="text-accent transition-[stroke-dashoffset] duration-700 ease-out"
                    strokeDasharray={CIRC}
                    strokeDashoffset={CIRC * (1 - pct / 100)}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl animate-pop-in" aria-hidden="true">{emoji}</span>
                  <span className="text-2xl font-extrabold tabular-nums">{pct}%</span>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-3xl font-extrabold tabular-nums">
                  {resultado.pontuacao} <span className="text-white/60">/ {resultado.maxPontos}</span>
                </p>
                <p className="text-sm text-white/75">{pct}% de aproveitamento</p>
              </div>
              <p className="text-base font-bold">{mensagem}</p>
              <StatPill kind="francs" value={`+${resultado.francsGanhos}`} suffix="Francs ganhos" onDark className="animate-pop-in" />
            </div>
          </div>

          {/* Contadores */}
          <div className="grid grid-cols-3 gap-3">
            <div className="fluenco-card flex flex-col items-center gap-1 px-2 py-3 text-center sm:px-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-success/10 text-success">
                <Check className="h-4 w-4" strokeWidth={3} />
              </span>
              <p className="text-2xl font-extrabold tabular-nums text-success">{acertos}</p>
              <p className="text-xs font-semibold text-muted-foreground">Acertos</p>
            </div>
            <div className="fluenco-card flex flex-col items-center gap-1 px-2 py-3 text-center sm:px-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <X className="h-4 w-4" strokeWidth={3} />
              </span>
              <p className="text-2xl font-extrabold tabular-nums text-destructive">{erros}</p>
              <p className="text-xs font-semibold text-muted-foreground">Erros</p>
            </div>
            <div className="fluenco-card flex flex-col items-center gap-1 px-2 py-3 text-center sm:px-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-primary">
                <Clock className="h-4 w-4" />
              </span>
              <p className="text-2xl font-extrabold tabular-nums text-primary">{pendentes}</p>
              <p className="text-xs font-semibold text-muted-foreground">Aguardando</p>
            </div>
          </div>

          {/* Questão a questão */}
          <div className="space-y-3">
            <h2 className="text-lg font-extrabold text-foreground">Suas respostas</h2>
            {atividade.questoes.map((q, i) => {
              const r = resultado.respostas.find((r) => r.questao_id === q.id);
              const status = r?.correta === true ? "certa" : r?.correta === false ? "errada" : "pendente";

              return (
                <div
                  key={q.id}
                  className={cn(
                    "fluenco-card border-l-4",
                    status === "certa" && "border-l-success",
                    status === "errada" && "border-l-destructive",
                    status === "pendente" && "border-l-primary",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                        status === "certa" && "bg-success text-success-foreground",
                        status === "errada" && "bg-destructive text-destructive-foreground",
                        status === "pendente" && "bg-primary-soft text-primary",
                      )}
                      aria-label={status === "certa" ? "Correta" : status === "errada" ? "Incorreta" : "Aguardando correção"}
                    >
                      {status === "certa" ? (
                        <Check className="h-4 w-4" strokeWidth={3} />
                      ) : status === "errada" ? (
                        <X className="h-4 w-4" strokeWidth={3} />
                      ) : (
                        <Clock className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs font-bold text-muted-foreground">Questão {i + 1}</p>
                      <p className="text-sm font-semibold text-foreground">{q.enunciado}</p>
                      {r?.correta === false && r?.resposta_correta && (
                        <p className="rounded-lg bg-success/10 px-2.5 py-1.5 text-xs font-semibold text-success">
                          Resposta correta: {r.resposta_correta}
                        </p>
                      )}
                      {r?.correta === null && (
                        <p className="text-xs font-medium text-primary">Sua professora irá corrigir em breve.</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </FocusLayout>
    );
  }

  /* ─── Question Flow ─── */
  const sairComConfirmacao = () => {
    if (window.confirm("Você tem alterações não salvas. Deseja sair?")) navigate("/aluno");
  };

  if (!questao) {
    return (
      <FocusLayout onClose={() => navigate("/aluno")} closeLabel="Voltar" width="sm" title={atividade.titulo}>
        <EmptyState emoji="📝" title="Esta atividade ainda não tem questões." description="Fale com sua professora." />
      </FocusLayout>
    );
  }

  const alts = shuffledAlts[questao.id] ?? questao.alternativas;
  const enunciadoLacuna = questao.tipo === "lacuna" ? questao.enunciado.replace(/\[[^\]]+\]/, "___") : questao.enunciado;
  const tipo = TIPO_INFO[questao.tipo] ?? TIPO_INFO.aberta;
  const TipoIcon = tipo.icon;
  const ultima = questaoAtual >= questoes.length - 1;

  return (
    <FocusLayout
      onClose={sairComConfirmacao}
      closeLabel="Sair da atividade"
      width="sm"
      title={atividade.titulo}
      subtitle={atividade.turmas?.nome}
      progress={progress}
      footer={
        <button
          onClick={handleProxima}
          disabled={!respostaAtual || submitting}
          className={cn("btn btn-lg w-full", ultima ? "btn-accent" : "btn-primary")}
        >
          {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
          {!ultima ? "Próxima questão" : submitting ? "Enviando..." : "Finalizar atividade"}
          {!submitting && <ArrowRight className="h-5 w-5" />}
        </button>
      }
    >
      <div key={questao.id} className="space-y-5 animate-fade-up">
        {/* Contador + mapa de questões */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-extrabold text-primary">
              Questão {questaoAtual + 1} <span className="font-semibold text-muted-foreground">de {questoes.length}</span>
            </p>
            <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-streak-text">
              {questao.pontos} pts
            </span>
          </div>
          <div className="flex gap-1.5" aria-hidden="true">
            {questoes.map((q, i) => (
              <span
                key={q.id}
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-colors",
                  respostas[q.id] ? "bg-primary" : i === questaoAtual ? "bg-primary/35" : "bg-muted",
                )}
              />
            ))}
          </div>
        </div>

        <div className="fluenco-card space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
            <TipoIcon className="h-3.5 w-3.5" />
            {tipo.label}
          </span>

          {questao.tipo === "lacuna" ? (
            <p className="text-lg font-bold leading-[2.25rem] text-foreground sm:text-xl">
              {enunciadoLacuna.split("___").map((parte, i, arr) => (
                <span key={i}>
                  {parte}
                  {i < arr.length - 1 && (
                    <span
                      className={cn(
                        "mx-1 inline-flex min-w-[5rem] items-center justify-center rounded-xl border-2 border-dashed px-2 align-middle leading-8",
                        respostaAtual
                          ? "border-primary bg-primary-soft text-primary"
                          : "border-primary/50 bg-primary-soft/60 text-primary/40",
                      )}
                    >
                      {respostaAtual || "?"}
                    </span>
                  )}
                </span>
              ))}
            </p>
          ) : (
            <p className="text-lg font-bold leading-snug text-foreground sm:text-xl">{questao.enunciado}</p>
          )}

          {questao.tipo === "multipla_escolha" && (
            <div className="space-y-3" role="group" aria-label="Alternativas">
              {alts.map((alt, i) => {
                const selected = respostaAtual === alt.id;
                return (
                  <button
                    key={alt.id}
                    type="button"
                    onClick={() => setRespostas((p) => ({ ...p, [questao.id]: alt.id }))}
                    disabled={submitting}
                    aria-pressed={selected}
                    className={cn(
                      "flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-3 py-3 text-left text-base font-semibold transition-all active:scale-[0.99] disabled:opacity-60",
                      selected
                        ? "border-primary bg-primary-soft text-primary shadow-[0_2px_0_0_hsl(var(--primary))]"
                        : "border-border bg-card text-foreground shadow-[0_2px_0_0_hsl(var(--border))] hover:border-primary/40 hover:bg-primary-soft/50",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 text-sm font-extrabold transition-colors",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground",
                      )}
                    >
                      {selected ? <Check className="h-5 w-5" strokeWidth={3} /> : (LETRAS[i] ?? i + 1)}
                    </span>
                    <span className="min-w-0 flex-1">{alt.texto}</span>
                  </button>
                );
              })}
            </div>
          )}

          {questao.tipo === "lacuna" && (
            <div className="space-y-2">
              <label htmlFor="atividade-lacuna" className="fluenco-label">
                Sua resposta
              </label>
              <input
                id="atividade-lacuna"
                type="text"
                placeholder="Digite sua resposta..."
                value={respostaAtual || ""}
                onChange={(e) => setRespostas((p) => ({ ...p, [questao.id]: e.target.value }))}
                disabled={submitting}
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="fluenco-input h-14 text-lg font-semibold"
              />
            </div>
          )}

          {questao.tipo === "aberta" && (
            <div className="space-y-2">
              <label htmlFor="atividade-aberta" className="fluenco-label">
                Sua resposta
              </label>
              <textarea
                id="atividade-aberta"
                placeholder="Escreva sua resposta em francês..."
                rows={4}
                value={respostaAtual || ""}
                onChange={(e) => setRespostas((p) => ({ ...p, [questao.id]: e.target.value }))}
                disabled={submitting}
                className="fluenco-input h-auto min-h-32 resize-none py-3 text-base leading-relaxed"
              />
              <p className="text-right text-xs text-muted-foreground tabular-nums">
                {(respostaAtual || "").length} caracteres
              </p>
            </div>
          )}
        </div>

        {!respostaAtual && (
          <p className="text-center text-xs font-medium text-muted-foreground">
            Responda para continuar.
          </p>
        )}
      </div>
    </FocusLayout>
  );
};

export default StudentActivity;
