import { useMemo, useState } from "react";
import { ArrowRight, Check, Lightbulb, Trophy, X } from "lucide-react";
import { shuffle } from "@/lib/licao-utils";
import { cn } from "@/lib/utils";

interface Props {
  conteudo: {
    descricao: string;
    palavras: string[];
    resposta_correta: string[];
    dica: string;
  };
  onConcluido: (acertos: number, total: number) => void;
}

/** Barra de ações fixa no rodapé (fica no alcance do polegar no celular). */
const ActionBar = ({ tone, children }: { tone?: "success" | "error" | null; children: React.ReactNode }) => (
  <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card shadow-nav">
    <div
      className={cn(
        "transition-colors",
        tone === "success" && "bg-success/10",
        tone === "error" && "bg-accent-soft",
      )}
    >
      <div className="mx-auto w-full max-w-xl space-y-3 px-4 py-3 sm:px-6">{children}</div>
    </div>
  </div>
);

const FaseDesafioFinal = ({ conteudo, onConcluido }: Props) => {
  const embaralhadas = useMemo(
    () => shuffle(conteudo.palavras.map((p, i) => ({ id: i, texto: p }))),
    [conteudo.palavras]
  );
  const [disponiveis, setDisponiveis] = useState(embaralhadas);
  const [montadas, setMontadas] = useState<{ id: number; texto: string }[]>([]);
  const [verificado, setVerificado] = useState(false);
  const [acertou, setAcertou] = useState(false);

  const adicionar = (item: { id: number; texto: string }) => {
    if (verificado) return;
    setMontadas((m) => [...m, item]);
    setDisponiveis((d) => d.filter((x) => x.id !== item.id));
  };

  const remover = (item: { id: number; texto: string }) => {
    if (verificado) return;
    setMontadas((m) => m.filter((x) => x.id !== item.id));
    setDisponiveis((d) => [...d, item]);
  };

  const verificar = () => {
    const ok =
      montadas.length === conteudo.resposta_correta.length &&
      montadas.every((m, i) => m.texto === conteudo.resposta_correta[i]);
    setAcertou(ok);
    setVerificado(true);
  };

  const finalizar = () => onConcluido(acertou ? 1 : 0, 1);

  const chip =
    "inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-b-4 px-3.5 text-base font-bold transition-all active:translate-y-px active:border-b-2";

  return (
    <div className="relative space-y-5 animate-fade-up">
      {/* Cabeçalho especial do desafio */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-accent to-accent-hover p-4 text-accent-foreground shadow-lift sm:p-5">
        <span className="pointer-events-none absolute -right-4 -top-6 text-8xl opacity-20" aria-hidden="true">
          🏆
        </span>
        <div className="relative flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/90 text-accent-hover shadow-soft animate-float">
            <Trophy className="h-6 w-6" />
          </span>
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-accent-foreground/70">Desafio final</p>
            <p className="text-base font-bold leading-snug">{conteudo.descricao}</p>
          </div>
        </div>
      </div>

      {/* Área de montagem */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
          <span>Sua frase</span>
          <span className="tabular-nums">
            {montadas.length}/{conteudo.palavras.length} palavras
          </span>
        </div>
        <div
          className={cn(
            "flex min-h-[104px] flex-wrap content-start gap-2 rounded-2xl border-2 border-dashed p-3 transition-colors",
            verificado
              ? acertou
                ? "border-success bg-success/5"
                : "border-destructive/60 bg-destructive/5"
              : "border-accent/70 bg-accent-soft/60",
          )}
          lang="fr"
        >
          {montadas.length === 0 && (
            <p className="w-full self-center text-center text-sm text-muted-foreground">
              Toque nas palavras abaixo para montar a frase
            </p>
          )}
          {montadas.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => remover(item)}
              disabled={verificado}
              aria-label={verificado ? item.texto : `Remover "${item.texto}"`}
              className={cn(
                chip,
                "animate-pop-in disabled:cursor-default",
                verificado
                  ? acertou
                    ? "border-success bg-success/15 text-success"
                    : "border-destructive bg-destructive/10 text-destructive"
                  : "border-accent bg-card text-foreground hover:border-destructive/60",
              )}
            >
              {item.texto}
              {!verificado && <X className="h-3.5 w-3.5 opacity-50" />}
            </button>
          ))}
        </div>
      </div>

      {/* Banco de palavras */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-muted-foreground">Palavras</p>
        <div className="flex min-h-11 flex-wrap gap-2" lang="fr">
          {disponiveis.length === 0 && !verificado && (
            <p className="self-center text-sm text-muted-foreground">Todas as palavras foram usadas. Toque em “Verificar”!</p>
          )}
          {disponiveis.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => adicionar(item)}
              disabled={verificado}
              className={cn(
                chip,
                "border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary-soft disabled:opacity-50",
              )}
            >
              {item.texto}
            </button>
          ))}
        </div>
      </div>

      <ActionBar tone={verificado ? (acertou ? "success" : "error") : null}>
        {verificado && acertou && (
          <div className="flex items-center gap-3 animate-pop-in" role="status" aria-live="polite">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground">
              <Check className="h-6 w-6" strokeWidth={3} />
            </span>
            <p className="text-lg font-extrabold text-success">🎉 Parfait! Você gabaritou o desafio!</p>
          </div>
        )}

        {verificado && !acertou && (
          <div className="space-y-2 animate-fade-up" role="status" aria-live="polite">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <X className="h-6 w-6" strokeWidth={3} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-streak-text">Resposta correta:</p>
                <p className="text-base font-bold text-foreground" lang="fr">
                  {conteudo.resposta_correta.join(" ")}
                </p>
              </div>
            </div>
            <p className="flex items-start gap-2 rounded-xl bg-card/80 px-3 py-2 text-sm text-muted-foreground">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent-hover" />
              <span className="italic">{conteudo.dica}</span>
            </p>
          </div>
        )}

        {!verificado ? (
          <button
            type="button"
            onClick={verificar}
            disabled={disponiveis.length > 0}
            className="btn btn-lg btn-primary w-full"
          >
            Verificar
          </button>
        ) : (
          <button type="button" onClick={finalizar} autoFocus className="btn btn-lg btn-accent w-full">
            <Trophy className="h-5 w-5" />
            Finalizar fase
            <ArrowRight className="h-5 w-5" />
          </button>
        )}
      </ActionBar>

      {/* Confete simples */}
      {verificado && acertou && (
        <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
          {Array.from({ length: 30 }).map((_, i) => (
            <span
              key={i}
              className="absolute top-0 text-2xl animate-in slide-in-from-top fade-in"
              style={{
                left: `${Math.random() * 100}%`,
                animationDuration: `${1500 + Math.random() * 1500}ms`,
                animationDelay: `${Math.random() * 400}ms`,
                transform: `translateY(100vh) rotate(${Math.random() * 360}deg)`,
                transition: "transform 2s ease-out",
              }}
            >
              {["🎉", "✨", "⭐", "🎊"][i % 4]}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default FaseDesafioFinal;
