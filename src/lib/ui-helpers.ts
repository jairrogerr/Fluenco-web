import { Play, RotateCcw } from "lucide-react";

/** Iniciais do nome (até 2 letras) para avatares sem emoji. */
export const getInitials = (nome?: string | null) =>
  nome
    ? nome
        .split(" ")
        .filter(Boolean)
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "?";

/** Estado da lição para o aluno: começar, continuar ou revisar. */
export const lessonStatus = (c: { ultimaFase: number; concluido: boolean }) => {
  const iniciado = c.ultimaFase > 0;
  if (c.concluido) return { label: "Revisar", Icon: RotateCcw, btn: "btn-muted", key: "done" as const };
  if (iniciado) return { label: "Continuar", Icon: Play, btn: "btn-primary", key: "progress" as const };
  return { label: "Começar", Icon: Play, btn: "btn-accent", key: "new" as const };
};
