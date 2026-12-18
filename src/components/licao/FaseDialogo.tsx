import { useEffect, useRef, useState } from "react";
import { Check, MessageCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Fala {
  autor: string;
  texto?: string;
  opcoes?: string[];
  correta?: number;
  feedback_certo?: string;
  feedback_errado?: string;
}

interface Props {
  conteudo: {
    personagem: string;
    avatar: string;
    falas: Fala[];
  };
  onConcluido: (acertos: number, total: number) => void;
}

const LETRAS = ["A", "B", "C", "D", "E", "F"];

const FaseDialogo = ({ conteudo, onConcluido }: Props) => {
  const [visiveis, setVisiveis] = useState<number>(0);
  const [respostas, setRespostas] = useState<Record<number, number>>({});
  const [feedbackAtivo, setFeedbackAtivo] = useState<{ idx: number; correto: boolean; msg: string } | null>(null);
  const [acertos, setAcertos] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-revelar falas do personagem em sequência
  useEffect(() => {
    if (visiveis >= conteudo.falas.length) return;
    const fala = conteudo.falas[visiveis];
    if (fala.opcoes) return; // Espera resposta do aluno
    const t = setTimeout(() => setVisiveis((v) => v + 1), visiveis === 0 ? 100 : 800);
    return () => clearTimeout(t);
  }, [visiveis, conteudo.falas]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [visiveis, feedbackAtivo]);

  const handleEscolha = (falaIdx: number, opcaoIdx: number) => {
    if (respostas[falaIdx] !== undefined) return;
    const fala = conteudo.falas[falaIdx];
    const correto = opcaoIdx === fala.correta;
    setRespostas((r) => ({ ...r, [falaIdx]: opcaoIdx }));
    if (correto) setAcertos((a) => a + 1);
    setFeedbackAtivo({
      idx: falaIdx,
      correto,
      msg: correto ? fala.feedback_certo || "Bem!" : fala.feedback_errado || "Tente prestar mais atenção.",
    });
    setTimeout(() => {
      setFeedbackAtivo(null);
      setVisiveis((v) => v + 1);
    }, 1800);
  };

  // Detectar fim do diálogo
  useEffect(() => {
    if (visiveis >= conteudo.falas.length) {
      const totalOpcoes = conteudo.falas.filter((f) => f.opcoes).length;
      const t = setTimeout(() => onConcluido(acertos, totalOpcoes), 600);
      return () => clearTimeout(t);
    }
  }, [visiveis, conteudo.falas, acertos, onConcluido]);

  const terminou = visiveis >= conteudo.falas.length;

  return (
    <div className="space-y-3 animate-fade-up">
      {/* Personagem da conversa */}
      <div className="flex items-center gap-3 rounded-2xl bg-primary-soft px-3 py-2.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-card text-2xl shadow-soft ring-2 ring-card">
          {conteudo.avatar}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-muted-foreground">Conversa com</p>
          <p className="truncate text-base font-extrabold text-primary">{conteudo.personagem}</p>
        </div>
        <span className="hidden items-center gap-1 rounded-full bg-card px-2.5 py-1 text-xs font-bold text-primary sm:inline-flex">
          <MessageCircle className="h-3.5 w-3.5" />
          Escolha a melhor resposta
        </span>
      </div>

      {/* Chat */}
      <div
        ref={scrollRef}
        className="fluenco-card max-h-[62vh] min-h-[45vh] space-y-4 overflow-y-auto overscroll-contain bg-gradient-to-b from-card to-background/60 px-3 sm:px-4"
        role="log"
        aria-label={`Conversa com ${conteudo.personagem}`}
      >
        {conteudo.falas.slice(0, visiveis + 1).map((fala, i) => {
          const isAluno = fala.autor === "Você";
          const ativo = i === visiveis;
          const respondida = respostas[i] !== undefined;

          if (!isAluno && i > visiveis) return null;

          /* Fala do personagem (esquerda) */
          if (!isAluno) {
            return (
              <div key={i} className="flex items-end gap-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xl ring-2 ring-card">
                  {conteudo.avatar}
                </span>
                <div className="min-w-0 max-w-[82%] space-y-1">
                  <p className="px-1 text-xs font-bold text-muted-foreground">{fala.autor}</p>
                  <div
                    className="rounded-2xl rounded-bl-md bg-muted px-4 py-3 text-[15px] font-medium leading-relaxed text-foreground"
                    lang="fr"
                  >
                    {fala.texto}
                  </div>
                </div>
              </div>
            );
          }

          /* Vez do aluno: opções de resposta */
          if (fala.opcoes && ativo && !respondida) {
            return (
              <div key={i} className="space-y-2 pt-1 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <p className="text-center text-xs font-bold uppercase tracking-wider text-primary">Sua vez — responda</p>
                <div className="space-y-2" role="group" aria-label="Opções de resposta">
                  {fala.opcoes.map((op, j) => (
                    <button
                      key={j}
                      type="button"
                      onClick={() => handleEscolha(i, j)}
                      className="flex min-h-12 w-full items-center gap-3 rounded-2xl border-2 border-border bg-card px-3 py-2.5 text-left text-[15px] font-semibold text-foreground shadow-[0_2px_0_0_hsl(var(--border))] transition-all hover:border-primary/50 hover:bg-primary-soft/60 active:scale-[0.99]"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-border text-xs font-extrabold text-muted-foreground">
                        {LETRAS[j] ?? j + 1}
                      </span>
                      <span className="min-w-0 flex-1" lang="fr">
                        {op}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          }

          /* Resposta do aluno (direita) */
          if (respondida) {
            const correto = respostas[i] === fala.correta;
            return (
              <div key={i} className="flex flex-col items-end gap-1.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <p className="px-1 text-xs font-bold text-muted-foreground">Você</p>
                <div className="flex max-w-[88%] items-end gap-2">
                  <div
                    className={cn(
                      "rounded-2xl rounded-br-md px-4 py-3 text-[15px] font-semibold leading-relaxed",
                      correto
                        ? "bg-primary text-primary-foreground"
                        : "border-2 border-destructive/40 bg-destructive/10 text-destructive",
                    )}
                    lang="fr"
                  >
                    {fala.opcoes![respostas[i]]}
                  </div>
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                      correto ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground",
                    )}
                    aria-label={correto ? "Resposta certa" : "Resposta errada"}
                  >
                    {correto ? <Check className="h-4 w-4" strokeWidth={3} /> : <X className="h-4 w-4" strokeWidth={3} />}
                  </span>
                </div>
                {feedbackAtivo?.idx === i && (
                  <p
                    className={cn(
                      "inline-flex max-w-[88%] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold animate-pop-in",
                      feedbackAtivo.correto ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive",
                    )}
                  >
                    {feedbackAtivo.msg}
                  </p>
                )}
              </div>
            );
          }

          return null;
        })}

        {terminou && (
          <div className="flex justify-center pt-2 animate-pop-in">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1.5 text-xs font-bold text-success">
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
              Conversa concluída
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default FaseDialogo;
