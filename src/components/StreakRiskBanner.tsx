import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

interface Props {
  streak: number;
}

const StreakRiskBanner = ({ streak }: Props) => {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-accent/60 bg-accent-soft p-4 animate-fade-up">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-accent/20" aria-hidden="true" />
      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-2xl animate-flicker" aria-hidden="true">
            🔥
          </span>
          <p className="text-sm text-streak-text">
            <span className="block font-extrabold">Seu streak de {streak} dias está em risco!</span>
            Complete uma lição hoje para não perder.
          </p>
        </div>
        <Link to="/aluno/licoes" className="btn btn-sm btn-accent shrink-0 self-start sm:self-auto">
          Ir para lições
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
};

export default StreakRiskBanner;
