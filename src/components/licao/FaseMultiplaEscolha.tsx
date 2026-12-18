import { useState } from "react";
import { ArrowRight, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Questao {
  enunciado: string;
  alternativas: string[];
  correta: number;
}

interface Props {
  conteudo: { questoes: Questao[] };
  onConcluido: (acertos: number, total: number) => void;
}

const LETRAS = ["A", "B", "C", "D", "E", "F"];

/** Barra de ações fixa no rodapé (fica no alcance do polegar no celular). */
const ActionBar = ({ tone, children }: { tone?: "success" | "error" | null; children: React.ReactNode }) => (
  <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card shadow-nav">
    <div
      className={cn(
        "transition-colors",
        tone === "success" && "bg-success/10",
        tone === "error" && "bg-destructive/10",
      )}
    >
      <div className="mx-auto w-full max-w-xl space-y-3 px-4 py-3 sm:px-6">{children}</div>
    </div>
  </div>
);

const FaseMultiplaEscolha = ({ conteudo, onConcluido }: Props) => {
  const [idx, setIdx] = useState(0);
  const [selecionada, setSelecionada] = useState<number | null>(null);
  const [travada, setTravada] = useState(false);
  const [acertos, setAcertos] = useState(0);

  const q = conteudo.questoes[idx];
  const total = conteudo.questoes.length;

  const confirmar = () => {
    if (selecionada === null) return;
    setTravada(true);
    if (selecionada === q.correta) setAcertos((a) => a + 1);
  };

  const proxima = () => {
    if (idx + 1 >= total) {
      onConcluido(acertos, total);
      return;
    }
    setIdx((i) => i + 1);
    setSelecionada(null);
    setTravada(false);
  };

  const acertouAtual = travada && selecionada === q.correta;
  const ultima = idx + 1 >= total;

  return (
    <div key={idx} className="space-y-5 animate-fade-up">
      {/* Contador + segmentos */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-muted-foreground">
            Questão <span className="text-foreground">{idx + 1}</span> de {total}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-success">
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
            {acertos} acerto(s)
          </span>
        </div>
        <div className="flex gap-1.5" aria-hidden="true">
          {conteudo.questoes.map((_, i) => (
            <span
              key={i}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors",
                i < idx || (i === idx && travada) ? "bg-primary" : i === idx ? "bg-primary/35" : "bg-muted",
              )}
            />
          ))}
        </div>
      </div>

      <h2 className="text-xl font-extrabold leading-snug text-foreground sm:text-2xl">{q.enunciado}</h2>

      <div className="space-y-3" role="group" aria-label="Alternativas">
        {q.alternativas.map((alt, i) => {
          const isSel = i === selecionada;
          const isCorreta = i === q.correta;

          let card = "border-border bg-card shadow-[0_2px_0_0_hsl(var(--border))] hover:border-primary/40 hover:bg-primary-soft/50";
          let badge = "border-border bg-card text-muted-foreground";
          let icon: React.ReactNode = LETRAS[i] ?? i + 1;

          if (travada) {
            if (isCorreta) {
              card = "border-success bg-success/10 text-foreground";
              badge = "border-success bg-success text-success-foreground";
              icon = <Check className="h-5 w-5" strokeWidth={3} />;
            } else if (isSel) {
              card = "border-destructive bg-destructive/10 text-foreground";
              badge = "border-destructive bg-destructive text-destructive-foreground";
              icon = <X className="h-5 w-5" strokeWidth={3} />;
            } else {
              card = "border-border bg-card opacity-50";
            }
          } else if (isSel) {
            card = "border-primary bg-primary-soft text-primary shadow-[0_2px_0_0_hsl(var(--primary))]";
            badge = "border-primary bg-primary text-primary-foreground";
          }

          return (
            <button
              key={i}
              type="button"
              onClick={() => !travada && setSelecionada(i)}
              disabled={travada}
              aria-pressed={isSel}
              className={cn(
                "flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-3 py-3 text-left text-base font-semibold transition-all active:scale-[0.99] disabled:cursor-default",
                card,
              )}
            >
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 text-sm font-extrabold transition-colors",
                  badge,
                )}
              >
                {icon}
              </span>
              <span className="min-w-0 flex-1" lang="fr">
                {alt}
              </span>
            </button>
          );
        })}
      </div>

      <ActionBar tone={travada ? (acertouAtual ? "success" : "error") : null}>
        {travada && (
          <div className="flex items-start gap-3 animate-fade-up" role="status" aria-live="polite">
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                acertouAtual ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground",
              )}
            >
              {acertouAtual ? <Check className="h-6 w-6" strokeWidth={3} /> : <X className="h-6 w-6" strokeWidth={3} />}
            </span>
            <div className="min-w-0">
              <p className={cn("text-lg font-extrabold", acertouAtual ? "text-success" : "text-destructive")}>
                {acertouAtual ? "Muito bem!" : "Quase lá!"}
              </p>
              {!acertouAtual && (
                <p className="text-sm text-foreground">
                  Resposta correta: <span className="font-bold" lang="fr">{q.alternativas[q.correta]}</span>
                </p>
              )}
            </div>
          </div>
        )}

        {!travada ? (
          <button type="button" onClick={confirmar} disabled={selecionada === null} className="btn btn-lg btn-primary w-full">
            Confirmar
          </button>
        ) : (
          <button
            type="button"
            onClick={proxima}
            autoFocus
            className={cn(
              "btn btn-lg w-full",
              acertouAtual
                ? "bg-success text-success-foreground shadow-[0_2px_0_0_hsl(142_71%_28%)] hover:brightness-95"
                : "bg-destructive text-destructive-foreground shadow-[0_2px_0_0_hsl(0_70%_42%)] hover:brightness-95",
            )}
          >
            {ultima ? "Concluir fase" : "Continuar"}
            <ArrowRight className="h-5 w-5" />
          </button>
        )}
      </ActionBar>
    </div>
  );
};

export default FaseMultiplaEscolha;
