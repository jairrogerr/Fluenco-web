import { LogoMark, Wordmark } from "@/components/brand/Logo";

const GlobalLoader = () => {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background" role="status" aria-live="polite">
      <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-card p-3 shadow-lift">
        <LogoMark className="h-full w-full animate-flicker" />
      </span>
      <Wordmark className="text-4xl" />
      <div className="flex gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-2 w-2 animate-pulse-soft rounded-full bg-primary"
            style={{ animationDelay: `${i * 200}ms`, animationDuration: "1s" }}
          />
        ))}
      </div>
      <span className="sr-only">Carregando…</span>
    </div>
  );
};

export default GlobalLoader;
