import { Link } from "react-router-dom";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { lessonStatus } from "@/lib/ui-helpers";
import { LessonCover } from "@/components/brand/Illustrations";
import ProgressBar from "@/components/ProgressBar";
import { cn } from "@/lib/utils";

export interface LessonCardData {
  id: string;
  titulo: string;
  descricao: string | null;
  icon?: string;
  level?: string;
  totalFases: number;
  ultimaFase: number;
  concluido: boolean;
}

/**
 * Cartão de lição situacional com capa ilustrada.
 * Todo o cartão é clicável (área de toque grande no celular).
 */
const LessonCard = ({ lesson, className }: { lesson: LessonCardData; className?: string }) => {
  const st = lessonStatus(lesson);
  const pct = lesson.totalFases > 0 ? (lesson.ultimaFase / lesson.totalFases) * 100 : 0;

  return (
    <Link
      to={`/aluno/licao/${lesson.id}`}
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift focus-visible:-translate-y-0.5",
        className,
      )}
    >
      <div className="relative h-28 overflow-hidden sm:h-32">
        <LessonCover lessonId={lesson.id} className="h-full w-full transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
          {lesson.icon && (
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/95 text-lg shadow-sm" aria-hidden="true">
              {lesson.icon}
            </span>
          )}
          {lesson.concluido ? (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-success px-2.5 py-1 text-[11px] font-bold text-success-foreground shadow-sm">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Concluída
            </span>
          ) : lesson.level ? (
            <span className="ml-auto rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-primary shadow-sm">{lesson.level}</span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-1">
          <p className="font-extrabold leading-tight text-foreground">{lesson.titulo}</p>
          {lesson.descricao && <p className="line-clamp-2 text-xs text-muted-foreground">{lesson.descricao}</p>}
        </div>

        <div className="mt-auto space-y-3">
          {st.key === "progress" && (
            <div className="space-y-1.5">
              <ProgressBar value={pct} label={`Progresso em ${lesson.titulo}`} />
              <p className="text-[11px] font-semibold text-muted-foreground">
                Fase {lesson.ultimaFase} de {lesson.totalFases}
              </p>
            </div>
          )}
          {st.key === "new" && (
            <p className="text-[11px] font-semibold text-muted-foreground">{lesson.totalFases} fases</p>
          )}
          <span className={cn("btn btn-sm w-full", st.btn)}>
            <st.Icon className="h-4 w-4" />
            {st.label}
            <ArrowRight className="ml-auto h-4 w-4 opacity-70 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
};

export default LessonCard;
