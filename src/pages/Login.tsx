import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Eye, EyeOff, LogIn } from "lucide-react";
import AuthLayout from "@/components/layout/AuthLayout";

const Login = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (!authLoading && user && profile) {
    const dest =
      profile.status === "pending"
        ? "/aguardando-aprovacao"
        : profile.role === "professor"
        ? "/professor"
        : profile.role === "admin"
        ? "/admin"
        : "/aluno";
    navigate(dest, { replace: true });
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { role, status } = await signIn(email, password);
      if (status === "pending") {
        navigate("/aguardando-aprovacao", { replace: true });
      } else {
        navigate(role === "professor" ? "/professor" : role === "admin" ? "/admin" : "/aluno", { replace: true });
      }
    } catch {
      setError("E-mail ou senha incorretos");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={
        <>
          Bem-vindo de volta! <span aria-hidden="true">👋</span>
        </>
      }
      subtitle="Entre para continuar sua jornada no francês."
      footer={
        <>
          <p>
            É professor?{" "}
            <Link to="/cadastro-professor" className="font-bold text-primary hover:underline">
              Criar conta de professor
            </Link>
          </p>
          <p className="text-xs">Plataforma do CEL — Centro de Estudo de Línguas</p>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate={false}>
        <div className="space-y-2">
          <label className="fluenco-label" htmlFor="email">
            E-mail
          </label>
          <input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="fluenco-input"
          />
        </div>
        <div className="space-y-2">
          <label className="fluenco-label" htmlFor="password">
            Senha
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="fluenco-input pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2.5 text-center text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full">
          {loading ? (
            "Entrando..."
          ) : (
            <>
              <LogIn className="h-5 w-5" />
              Entrar
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
};

export default Login;
