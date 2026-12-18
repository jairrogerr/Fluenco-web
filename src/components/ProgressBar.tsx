import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  className?: string;
  /** Cor da barra: âmbar (padrão) ou azul. */
  tone?: "accent" | "primary" | "success";
  /** Rótulo acessível. */
  label?: string;
}

const TONES = {
  accent: "bg-gradient-to-r from-accent to-accent-hover",
  primary: "bg-gradient-to-r from-primary to-[hsl(221_60%_48%)]",
  success: "bg-success",
};

const ProgressBar = ({ value, className, tone = "accent", label }: ProgressBarProps) => {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div
      className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-500 ease-out", TONES[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
};

export default ProgressBar;
