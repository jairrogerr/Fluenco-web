import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-background p-6 text-center">
          <span className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-accent-soft text-5xl" role="img" aria-label="Erro">
            😕
          </span>
          <h2 className="mb-2 text-2xl font-extrabold text-foreground">Algo deu errado</h2>
          <p className="text-sm text-muted-foreground max-w-sm mb-6">
            Tente recarregar a página. Se o problema persistir, avise sua professora.
          </p>
          <button
            onClick={() => (window.location.href = "/")}
            className="btn btn-primary"
          >
            Recarregar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
