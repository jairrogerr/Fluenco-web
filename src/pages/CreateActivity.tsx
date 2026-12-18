import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Info,
  ListChecks,
  Loader2,
  MessageSquareText,
  Plus,
  Save,
  Send,
  TextCursorInput,
  Trash2,
  X,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { PageHeader } from "@/components/app/kit";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

type QuestionType = "multipla_escolha" | "lacuna" | "aberta";

interface Alternative {
  texto: string;
  correta: boolean;
}

interface Question {
  tipo: QuestionType;
  enunciado: string;
  pontos: number;
  alternativas: Alternative[];
  respostaLacuna: string;
  aceitarSemAcento: boolean;
  expanded: boolean;
}

interface Turma {
  id: string;
  nome: string;
}

interface ValidationErrors {
  titulo?: string;
  turma?: string;
  prazo?: string;
  questoes?: string;
  questaoErrors: Record<number, string>;
}

const typeConfig: Record<QuestionType, { label: string; icon: React.ElementType; description: string }> = {
  multipla_escolha: { label: "Múltipla escolha", icon: ListChecks, description: "4 alternativas, 1 correta" },
  lacuna: { label: "Lacunas", icon: TextCursorInput, description: "Preencher espaço em branco" },
  aberta: { label: "Resposta aberta", icon: MessageSquareText, description: "Resposta livre do aluno" },
};

const emptyQuestion = (tipo: QuestionType): Question => ({
  tipo,
  enunciado: "",
  pontos: 10,
  alternativas: tipo === "multipla_escolha"
    ? [{ texto: "", correta: false }, { texto: "", correta: false }, { texto: "", correta: false }, { texto: "", correta: false }]
    : [],
  respostaLacuna: "",
  aceitarSemAcento: true,
  expanded: true,
});

const StepBadge = ({ n }: { n: number }) => (
  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">
    {n}
  </span>
);

const fieldError = (msg?: string) =>
  msg ? (
    <p className="flex items-center gap-1.5 text-xs font-medium text-destructive" role="alert">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      {msg}
    </p>
  ) : null;

const CreateActivity = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [titulo, setTitulo] = useState("");
  const [turmaSelecionada, setTurmaSelecionada] = useState("");
  const [prazo, setPrazo] = useState("");
  const [questoes, setQuestoes] = useState<Question[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [loadingTurmas, setLoadingTurmas] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({ questaoErrors: {} });
  const [showTypeSelector, setShowTypeSelector] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Fetch turmas
  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data, error } = await supabase
        .from("turmas")
        .select("id, nome")
        .eq("professor_id", profile.id)
        .order("nome");
      if (!error && data) {
        setTurmas(data);
        if (data.length > 0) setTurmaSelecionada(data[0].id);
      }
      setLoadingTurmas(false);
    })();
  }, [profile]);

  // Unsaved changes warning
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty && !saving) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty, saving]);

  const markDirty = useCallback(() => setDirty(true), []);

  const addQuestion = (tipo: QuestionType) => {
    setQuestoes((prev) => [...prev, emptyQuestion(tipo)]);
    setShowTypeSelector(false);
    markDirty();
  };

  const updateQuestion = (index: number, updates: Partial<Question>) => {
    setQuestoes((prev) => prev.map((q, i) => (i === index ? { ...q, ...updates } : q)));
    markDirty();
  };

  const updateAlternative = (qi: number, ai: number, updates: Partial<Alternative>) => {
    setQuestoes((prev) =>
      prev.map((q, i) =>
        i === qi ? { ...q, alternativas: q.alternativas.map((a, j) => (j === ai ? { ...a, ...updates } : a)) } : q
      )
    );
    markDirty();
  };

  const setCorrectAlternative = (qi: number, ai: number) => {
    setQuestoes((prev) =>
      prev.map((q, i) =>
        i === qi
          ? { ...q, alternativas: q.alternativas.map((a, j) => ({ ...a, correta: j === ai })) }
          : q
      )
    );
    markDirty();
  };

  const removeQuestion = (index: number) => {
    if (!window.confirm(`Remover questão ${index + 1}?`)) return;
    setQuestoes((prev) => prev.filter((_, i) => i !== index));
    markDirty();
  };

  const moveQuestion = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= questoes.length) return;
    setQuestoes((prev) => {
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
    markDirty();
  };

  const toggleExpand = (index: number) => {
    updateQuestion(index, { expanded: !questoes[index].expanded });
  };

  // Extract bracket answer for lacuna
  const extractBracketAnswer = (enunciado: string) => {
    const match = enunciado.match(/\[([^\]]+)\]/);
    return match ? match[1] : "";
  };

  const validate = (isDraft: boolean): boolean => {
    const newErrors: ValidationErrors = { questaoErrors: {} };
    let valid = true;

    if (!titulo.trim()) { newErrors.titulo = "Informe um título para a atividade"; valid = false; }
    if (!turmaSelecionada) { newErrors.turma = "Selecione uma turma"; valid = false; }

    if (!prazo) {
      newErrors.prazo = "Informe um prazo válido";
      valid = false;
    } else {
      const prazoDate = new Date(prazo + "T23:59:59");
      if (prazoDate < new Date()) { newErrors.prazo = "O prazo não pode ser no passado"; valid = false; }
    }

    if (!isDraft) {
      if (questoes.length === 0) { newErrors.questoes = "Adicione ao menos uma questão"; valid = false; }

      questoes.forEach((q, i) => {
        if (!q.enunciado.trim()) {
          newErrors.questaoErrors[i] = `Preencha o enunciado da questão ${i + 1}`;
          valid = false;
          return;
        }
        if (q.tipo === "multipla_escolha") {
          if (q.alternativas.some((a) => !a.texto.trim())) {
            newErrors.questaoErrors[i] = `Preencha todas as alternativas da questão ${i + 1}`;
            valid = false;
            return;
          }
          if (!q.alternativas.some((a) => a.correta)) {
            newErrors.questaoErrors[i] = `Marque a alternativa correta da questão ${i + 1}`;
            valid = false;
          }
        }
      });
    }

    setErrors(newErrors);
    return valid;
  };

  const handleSave = async (publicar: boolean) => {
    if (!profile) return;
    if (!validate(!publicar)) return;

    setSaving(true);
    try {
      // Step 1: insert atividade
      const { data: atividade, error: errAtiv } = await supabase
        .from("atividades")
        .insert({
          titulo: titulo.trim(),
          turma_id: turmaSelecionada,
          professor_id: profile.id,
          prazo,
          publicada: publicar,
        })
        .select()
        .single();
      if (errAtiv) throw errAtiv;

      if (questoes.length > 0) {
        // Step 2: insert questoes
        const questoesParaInserir = questoes.map((q, i) => ({
          atividade_id: atividade.id,
          tipo: q.tipo,
          enunciado: q.enunciado.trim(),
          ordem: i + 1,
          pontos: q.pontos,
        }));

        const { data: questoesSalvas, error: errQ } = await supabase
          .from("questoes")
          .insert(questoesParaInserir)
          .select();
        if (errQ) throw errQ;

        // Step 3: insert alternativas for multipla_escolha
        const alternativasParaInserir = (questoesSalvas || []).flatMap((qs, i) => {
          if (questoes[i].tipo !== "multipla_escolha") return [];
          return questoes[i].alternativas.map((alt) => ({
            questao_id: qs.id,
            texto: alt.texto.trim(),
            correta: alt.correta,
          }));
        });

        if (alternativasParaInserir.length > 0) {
          const { error: errAlt } = await supabase.from("alternativas").insert(alternativasParaInserir);
          if (errAlt) throw errAlt;
        }

        // Step 4: insert gabaritos_lacuna
        const gabaritosParaInserir = (questoesSalvas || []).flatMap((qs, i) => {
          if (questoes[i].tipo !== "lacuna") return [];
          return [{
            questao_id: qs.id,
            resposta_correta: questoes[i].respostaLacuna.trim(),
            aceitar_sem_acento: questoes[i].aceitarSemAcento,
          }];
        });

        if (gabaritosParaInserir.length > 0) {
          const { error: errGab } = await supabase.from("gabaritos_lacuna").insert(gabaritosParaInserir);
          if (errGab) throw errGab;
        }
      }

      setDirty(false);
      toast.success(publicar ? "Atividade publicada com sucesso!" : "Rascunho salvo.");
      setTimeout(() => navigate("/professor"), 1500);
    } catch (err) {
      console.error(err);
      toast.error("Não foi possível salvar a atividade. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (dirty && !window.confirm("Você tem alterações não salvas. Deseja sair?")) return;
    navigate("/professor");
  };

  return (
    <AppShell width="lg">
      <div className="animate-fade-up space-y-6 pb-28 lg:pb-0">
        <div className="space-y-3">
          <button
            type="button"
            onClick={handleBack}
            className="-ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao painel
          </button>
          <PageHeader
            eyebrow="Painel do professor"
            title="Nova atividade"
            subtitle="Defina a turma e o prazo, monte as questões e publique para os alunos."
          />
        </div>

        {/* ------------------------- 1. Informações ------------------------- */}
        <section className="fluenco-card space-y-5">
          <div className="flex items-center gap-3">
            <StepBadge n={1} />
            <div>
              <h2 className="font-extrabold tracking-tight text-foreground">Informações básicas</h2>
              <p className="text-xs text-muted-foreground">Título, turma e prazo de entrega</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="titulo" className="fluenco-label">Título</label>
            <input
              id="titulo"
              type="text"
              placeholder="Ex: Les verbes du premier groupe"
              value={titulo}
              onChange={(e) => { setTitulo(e.target.value); markDirty(); }}
              disabled={saving}
              aria-invalid={Boolean(errors.titulo)}
              className={`fluenco-input ${errors.titulo ? "border-destructive" : ""}`}
            />
            {fieldError(errors.titulo)}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="turma" className="fluenco-label">Turma</label>
              {loadingTurmas ? (
                <Skeleton className="h-12 w-full rounded-xl" />
              ) : turmas.length === 0 ? (
                <p className="flex items-start gap-2 rounded-xl bg-accent-soft p-3 text-xs font-medium text-streak-text">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  Você não possui turmas vinculadas. Solicite ao coordenador do CEL.
                </p>
              ) : (
                <select
                  id="turma"
                  value={turmaSelecionada}
                  onChange={(e) => { setTurmaSelecionada(e.target.value); markDirty(); }}
                  disabled={saving}
                  className="fluenco-input"
                >
                  {turmas.map((t) => (
                    <option key={t.id} value={t.id}>{t.nome}</option>
                  ))}
                </select>
              )}
              {fieldError(errors.turma)}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="prazo" className="fluenco-label">Prazo</label>
              <input
                id="prazo"
                type="date"
                value={prazo}
                onChange={(e) => { setPrazo(e.target.value); markDirty(); }}
                disabled={saving}
                aria-invalid={Boolean(errors.prazo)}
                className={`fluenco-input ${errors.prazo ? "border-destructive" : ""}`}
              />
              {fieldError(errors.prazo)}
            </div>
          </div>
        </section>

        {/* ------------------------- 2. Questões ------------------------- */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <StepBadge n={2} />
            <div className="min-w-0 flex-1">
              <h2 className="font-extrabold tracking-tight text-foreground">
                Questões <span className="text-muted-foreground">({questoes.length})</span>
              </h2>
              <p className="text-xs text-muted-foreground">Toque numa questão para expandir ou recolher</p>
            </div>
          </div>
          {fieldError(errors.questoes)}

          {questoes.length > 0 && (
            <ol className="space-y-3">
              {questoes.map((q, qi) => {
                const cfg = typeConfig[q.tipo];
                const TypeIcon = cfg.icon;
                const hasError = Boolean(errors.questaoErrors[qi]);
                return (
                  <li
                    key={qi}
                    className={`fluenco-card overflow-hidden p-0 sm:p-0 ${hasError ? "border-destructive/60 ring-2 ring-destructive/15" : ""}`}
                  >
                    {/* Question header */}
                    <div className="flex items-center gap-2 p-3 sm:p-4">
                      <button
                        type="button"
                        onClick={() => toggleExpand(qi)}
                        aria-expanded={q.expanded}
                        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl text-left"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-sm font-extrabold text-primary">
                          {qi + 1}
                        </span>
                        <span className="min-w-0 flex-1 space-y-1">
                          <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-streak-text">
                            <TypeIcon className="h-3 w-3" />
                            {cfg.label}
                          </span>
                          <span className="block truncate text-sm font-semibold text-foreground">
                            {q.enunciado || <span className="font-normal text-muted-foreground">Questão {qi + 1}</span>}
                          </span>
                        </span>
                        <ChevronDown
                          className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform ${q.expanded ? "rotate-180" : ""}`}
                        />
                      </button>
                      <div className="flex shrink-0 items-center border-l border-border/70 pl-1 sm:pl-2">
                        <button
                          type="button"
                          onClick={() => moveQuestion(qi, -1)}
                          disabled={qi === 0 || saving}
                          aria-label={`Mover questão ${qi + 1} para cima`}
                          className="flex h-10 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30 sm:w-10"
                        >
                          <ChevronUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveQuestion(qi, 1)}
                          disabled={qi === questoes.length - 1 || saving}
                          aria-label={`Mover questão ${qi + 1} para baixo`}
                          className="flex h-10 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30 sm:w-10"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeQuestion(qi)}
                          disabled={saving}
                          aria-label={`Remover questão ${qi + 1}`}
                          className="flex h-10 w-9 items-center justify-center rounded-lg text-destructive hover:bg-destructive/10 disabled:opacity-30 sm:w-10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {hasError && (
                      <div className="px-3 pb-3 sm:px-4">{fieldError(errors.questaoErrors[qi])}</div>
                    )}

                    {q.expanded && (
                      <div className="space-y-4 border-t border-border/70 bg-muted/20 p-3 sm:p-4">
                        <div className="space-y-1.5">
                          <label htmlFor={`enunciado-${qi}`} className="fluenco-label">Enunciado</label>
                          <input
                            id={`enunciado-${qi}`}
                            type="text"
                            placeholder="Enunciado da questão"
                            value={q.enunciado}
                            onChange={(e) => {
                              const val = e.target.value;
                              const updates: Partial<Question> = { enunciado: val };
                              if (q.tipo === "lacuna") {
                                updates.respostaLacuna = extractBracketAnswer(val);
                              }
                              updateQuestion(qi, updates);
                            }}
                            disabled={saving}
                            className="fluenco-input"
                          />
                        </div>

                        <div className="flex items-center gap-3">
                          <label htmlFor={`pontos-${qi}`} className="fluenco-label">Pontos</label>
                          <input
                            id={`pontos-${qi}`}
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={100}
                            value={q.pontos}
                            onChange={(e) => updateQuestion(qi, { pontos: parseInt(e.target.value) || 10 })}
                            disabled={saving}
                            className="fluenco-input h-11 w-24 text-center font-bold"
                          />
                        </div>

                        {/* Multiple choice */}
                        {q.tipo === "multipla_escolha" && (
                          <fieldset role="radiogroup" className="space-y-2">
                            <legend className="mb-2 text-xs text-muted-foreground">
                              Toque no círculo para marcar a alternativa correta:
                            </legend>
                            {q.alternativas.map((alt, ai) => {
                              const letter = String.fromCharCode(65 + ai);
                              return (
                                <div
                                  key={ai}
                                  className={`flex items-center gap-1 rounded-xl border bg-card pr-1.5 transition-colors ${
                                    alt.correta ? "border-success ring-2 ring-success/15" : "border-border"
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setCorrectAlternative(qi, ai)}
                                    disabled={saving}
                                    role="radio"
                                    aria-checked={alt.correta}
                                    aria-label={`Marcar alternativa ${letter} como correta`}
                                    className="flex h-12 w-12 shrink-0 items-center justify-center disabled:opacity-50"
                                  >
                                    <span
                                      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
                                        alt.correta ? "border-success bg-success text-white" : "border-border hover:border-primary"
                                      }`}
                                    >
                                      {alt.correta && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                                    </span>
                                  </button>
                                  <span className="w-4 shrink-0 text-xs font-extrabold text-muted-foreground">{letter}</span>
                                  <input
                                    type="text"
                                    placeholder={`Alternativa ${letter}`}
                                    aria-label={`Alternativa ${letter}`}
                                    value={alt.texto}
                                    onChange={(e) => updateAlternative(qi, ai, { texto: e.target.value })}
                                    disabled={saving}
                                    className="h-11 min-w-0 flex-1 rounded-lg bg-transparent px-2 text-sm text-foreground placeholder:text-muted-foreground/80 focus:bg-muted/40 focus:outline-none disabled:opacity-50"
                                  />
                                  {alt.correta && (
                                    <span className="hidden shrink-0 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-bold text-success sm:inline">
                                      Correta
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </fieldset>
                        )}

                        {/* Lacuna */}
                        {q.tipo === "lacuna" && (
                          <div className="space-y-3">
                            <p className="flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-xs text-primary">
                              <Info className="mt-0.5 h-4 w-4 shrink-0" />
                              <span>
                                Use [ ] para indicar a lacuna. Ex: <span className="font-semibold">Nous [allons] au marché</span>
                              </span>
                            </p>
                            <div className="space-y-1.5">
                              <label htmlFor={`lacuna-${qi}`} className="fluenco-label">Resposta correta</label>
                              <input
                                id={`lacuna-${qi}`}
                                type="text"
                                value={q.respostaLacuna}
                                onChange={(e) => updateQuestion(qi, { respostaLacuna: e.target.value })}
                                disabled={saving}
                                className="fluenco-input"
                              />
                            </div>
                            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-foreground">
                              <input
                                type="checkbox"
                                checked={q.aceitarSemAcento}
                                onChange={(e) => updateQuestion(qi, { aceitarSemAcento: e.target.checked })}
                                disabled={saving}
                                className="h-5 w-5 rounded accent-[hsl(var(--primary))]"
                              />
                              Aceitar resposta sem acento
                            </label>
                          </div>
                        )}

                        {/* Aberta */}
                        {q.tipo === "aberta" && (
                          <p className="flex items-start gap-2 rounded-xl bg-muted p-3 text-xs text-muted-foreground">
                            <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0" />
                            O aluno responderá livremente. A correção será feita manualmente pelo professor.
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          )}

          {/* Add question */}
          {showTypeSelector ? (
            <div className="fluenco-card space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-foreground">Escolha o tipo da questão</p>
                <button
                  type="button"
                  onClick={() => setShowTypeSelector(false)}
                  className="btn btn-sm btn-ghost text-muted-foreground"
                >
                  <X className="h-4 w-4" />
                  Cancelar
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
                {(Object.entries(typeConfig) as [QuestionType, typeof typeConfig[QuestionType]][]).map(([tipo, c]) => {
                  const Icon = c.icon;
                  return (
                    <button
                      key={tipo}
                      type="button"
                      onClick={() => addQuestion(tipo)}
                      disabled={saving}
                      className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-primary hover:bg-primary-soft disabled:opacity-50 sm:flex-col sm:items-center sm:p-4 sm:text-center"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-foreground">{c.label}</span>
                        <span className="block text-xs text-muted-foreground">{c.description}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowTypeSelector(true)}
              disabled={saving}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/30 bg-primary-soft/50 text-sm font-bold text-primary transition-colors hover:border-primary hover:bg-primary-soft disabled:opacity-50"
            >
              <Plus className="h-5 w-5" strokeWidth={2.5} />
              Adicionar questão
            </button>
          )}
        </section>
      </div>

      {/* Ações — fora do bloco animado para o "fixed" funcionar no celular */}
      <div className="fixed inset-x-0 bottom-[calc(var(--bottomnav-h)+env(safe-area-inset-bottom))] z-30 border-t border-border bg-card/95 px-4 py-3 shadow-nav backdrop-blur supports-[backdrop-filter]:bg-card/85 lg:static lg:z-auto lg:mt-6 lg:rounded-2xl lg:border lg:bg-card lg:p-5 lg:shadow-soft lg:backdrop-blur-none">
        <div className="mx-auto flex max-w-4xl gap-3 lg:items-center">
          <p className="hidden flex-1 text-sm text-muted-foreground lg:block">
            {questoes.length} {questoes.length === 1 ? "questão" : "questões"} · Revise tudo antes de publicar.
          </p>
          <button
            type="button"
            onClick={() => handleSave(false)}
            disabled={saving || turmas.length === 0}
            className="btn btn-muted flex-1 lg:flex-none"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span className="sm:hidden">Rascunho</span>
            <span className="hidden sm:inline">Salvar rascunho</span>
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            disabled={saving || turmas.length === 0}
            className="btn btn-accent flex-[1.4] lg:flex-none"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Publicar atividade
          </button>
        </div>
      </div>
    </AppShell>
  );
};

export default CreateActivity;
