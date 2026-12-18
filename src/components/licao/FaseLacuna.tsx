import { useMemo, useState } from "react";
import { ArrowRight, Check, PenLine, X } from "lucide-react";
import { normalize } from "@/lib/licao-utils";
import { cn } from "@/lib/utils";

interface Frase {
  texto: string;
  resposta: string;
}

interface Props {
  conteudo: { frases: Frase[] };
  onConcluido: (acertos: number, total: number) => void;
}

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

const FaseLacuna = ({ conteudo, onConcluido }: Props) => {
  const [idx, setIdx] = useState(0);
  const [valor, setValor] = useState("");
  const [travada, setTravada] = useState(false);
  const [acertos, setAcertos] = useState(0);

  const frase = conteudo.frases[idx];
  const total = conteudo.frases.length;

  const partes = useMemo(() => frase.texto.split(/\[[^\]]+\]/), [frase]);
  const acertou = travada && normalize(valor) === normalize(frase.resposta);

  const confirmar = () => {
    if (!valor.trim()) return;
    setTravada(true);
    if (normalize(valor) === normalize(frase.resposta)) {
      setAcertos((a) => a + 1);
    }
  };

  const proxima = () => {
    if (idx + 1 >= total) {
      onConcluido(acertos, total);
      return;
    }
    setIdx((i) => i + 1);
    setValor("");
    setTravada(false);
  };

  const ultima = idx + 1 >= total;

  return (
    <div key={idx} className="space-y-5 animate-fade-up">
      {/* Contador + segmentos */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-muted-foreground">
            Frase <span className="text-foreground">{idx + 1}</span> de {total}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-success">
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
            {acertos} acerto(s)
          </span>
        </div>
        <div className="flex gap-1.5" aria-hidden="true">
          {conteudo.frases.map((_, i) => (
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

      <div className="flex items-center gap-2 text-sm font-bold text-primary">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft">
          <PenLine className="h-4 w-4" />
        </span>
        Complete a frase
      </div>

      {/* Frase com a lacuna destacada */}
      <div className="fluenco-card">
        <p className="text-xl font-bold leading-[2.4rem] text-foreground sm:text-2xl sm:leading-[2.75rem]" lang="fr">
          {partes.map((parte, i) => (
            <span key={i}>
              {parte}
              {i < partes.length - 1 && (
                <span
                  className={cn(
                    "mx-1 inline-flex min-w-[5.5rem] items-center justify-center rounded-xl border-2 px-2.5 align-middle leading-9 transition-colors",
                    travada
                      ? acertou
                        ? "border-success bg-success/10 text-success"
                        : "border-destructive bg-destructive/10 text-destructive line-through decoration-2"
                      : valor
                        ? "border-dashed border-primary bg-primary-soft text-primary"
                        : "border-dashed border-primary/50 bg-primary-soft/60 text-primary/40",
                  )}
                >
                  {valor || "?"}
                </span>
              )}
            </span>
          ))}
        </p>
      </div>

      {/* Campo de resposta */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!travada) confirmar();
        }}
        className="space-y-2"
      >
        <label htmlFor="lacuna-resposta" className="fluenco-label">
          Sua resposta
        </label>
        <input
          id="lacuna-resposta"
          type="text"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          disabled={travada}
          placeholder="Digite a palavra que falta…"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          lang="fr"
          className={cn(
            "fluenco-input h-14 text-lg font-semibold",
            travada && (acertou ? "border-success text-success" : "border-destructive text-destructive"),
          )}
        />
      </form>

      <ActionBar tone={travada ? (acertou ? "success" : "error") : null}>
        {travada && (
          <div className="flex items-start gap-3 animate-fade-up" role="status" aria-live="polite">
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                acertou ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground",
              )}
            >
              {acertou ? <Check className="h-6 w-6" strokeWidth={3} /> : <X className="h-6 w-6" strokeWidth={3} />}
            </span>
            <div className="min-w-0">
              <p className={cn("text-lg font-extrabold", acertou ? "text-success" : "text-destructive")}>
                {acertou ? "Muito bem!" : "Quase lá!"}
              </p>
              {!acertou && (
                <p className="text-sm text-foreground">
                  Resposta correta: <span className="font-bold" lang="fr">{frase.resposta}</span>
                </p>
              )}
            </div>
          </div>
        )}

        {!travada ? (
          <button type="button" onClick={confirmar} disabled={!valor.trim()} className="btn btn-lg btn-primary w-full">
            Confirmar
          </button>
        ) : (
          <button
            type="button"
            onClick={proxima}
            autoFocus
            className={cn(
              "btn btn-lg w-full",
              acertou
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

export default FaseLacuna;
