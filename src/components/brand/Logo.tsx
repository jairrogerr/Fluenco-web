import flame from "@/assets/fluenco-flame.png";
import flameOnDark from "@/assets/fluenco-flame-on-dark.png";
import { cn } from "@/lib/utils";

type Tone = "light" | "dark";

/**
 * Símbolo da marca (a chama). Use `tone="dark"` sobre fundos azuis —
 * a parte azul da chama fica branca para manter o contraste.
 */
export const LogoMark = ({ tone = "light", className }: { tone?: Tone; className?: string }) => (
  <img
    src={tone === "dark" ? flameOnDark : flame}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={cn("h-8 w-8 select-none object-contain", className)}
  />
);

/** Nome "Fluenco" em texto, com o "co" em âmbar (padrão do app). */
export const Wordmark = ({ tone = "light", className }: { tone?: Tone; className?: string }) => (
  <span
    className={cn(
      "font-extrabold tracking-tight leading-none",
      tone === "dark" ? "text-white" : "text-primary",
      className,
    )}
  >
    Fluen<span className="text-accent">co</span>
  </span>
);

/** Símbolo + nome lado a lado. */
const Logo = ({
  tone = "light",
  className,
  markClassName,
  textClassName,
}: {
  tone?: Tone;
  className?: string;
  markClassName?: string;
  textClassName?: string;
}) => (
  <span className={cn("inline-flex items-center gap-2", className)} aria-label="Fluenco">
    <LogoMark tone={tone} className={markClassName} />
    <Wordmark tone={tone} className={cn("text-xl", textClassName)} />
  </span>
);

export default Logo;
