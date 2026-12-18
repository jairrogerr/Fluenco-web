import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Hourglass, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import AuthLayout from "@/components/layout/AuthLayout";

const TeacherSignup = () => {
  const navigate = useNavigate();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [autoApproved, setAutoApproved] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const resp = await supabase.functions.invoke('signup-professor', {
        body: { nome, email, password },
      });
      console.log("signup-professor response:", resp);
      const dataResp = (resp as any).data ?? null;
      const invokeErr = (resp as any).error ?? null;
      if (invokeErr) throw invokeErr;
      if (dataResp && dataResp.ok) {
        if (dataResp.autoApproved) setAutoApproved(true);
        setSuccess(true);
      } else {
        throw new Error((dataResp && (dataResp.error || dataResp.message)) || "Unknown signup error");
      }
    } catch (err) {
      console.error("Signup error:", err);
      const msg = (err as Error).message?.toLowerCase() ?? "";
      if (msg.includes("rate limit") || msg.includes("too many") || msg.includes("429")) {
        setError(
          "Limite de envio de e-mails atingido. Aguarde alguns minutos antes de tentar novamente."
        );
      } else if (msg.includes("registered") || msg.includes("already")) {
        setError("Este e-mail já está cadastrado.");
      } else if (msg.includes("password")) {
        setError("Senha inválida. Use ao menos 8 caracteres.");
      } else {
        setError("Não foi possível criar a conta. Tente novamente.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthLayout
        title={autoApproved ? "Conta criada e aprovada" : "Conta criada"}
        subtitle={autoApproved ? "Tudo pronto para começar." : "Falta só a aprovação da equipe Fluenco."}
      >
        <div className="space-y-5 text-center">
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
              autoApproved ? "bg-success/10 text-success" : "bg-accent-soft text-accent-hover"
            }`}
            aria-hidden="true"
          >
            {autoApproved ? <CheckCircle2 className="h-8 w-8" /> : <Hourglass className="h-8 w-8" />}
          </div>
          <p className="text-sm text-muted-foreground">
            {autoApproved
              ? "Sua conta foi criada e aprovada automaticamente. Você já pode entrar usando seu e-mail e senha."
              : "Sua conta foi criada com sucesso e está aguardando aprovação da equipe Fluenco. Assim que for liberada, você poderá entrar com seu e-mail e senha."}
          </p>
          <button onClick={() => navigate("/login")} className="btn btn-primary btn-lg w-full">
            Voltar ao login
          </button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Cadastro de professor"
      subtitle="Crie sua conta. A liberação é feita pela equipe Fluenco."
      footer={
        <p>
          Já tem conta?{" "}
          <Link to="/login" className="inline-flex min-h-9 items-center font-bold text-primary hover:underline">
            Entrar
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="fluenco-label" htmlFor="nome">Nome completo</label>
          <input
            id="nome"
            type="text"
            autoComplete="name"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
            className="fluenco-input"
          />
        </div>
        <div className="space-y-1.5">
          <label className="fluenco-label" htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="fluenco-input"
          />
        </div>
        <div className="space-y-1.5">
          <label className="fluenco-label" htmlFor="password">Senha</label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            aria-describedby="password-hint"
            className="fluenco-input"
          />
          <p id="password-hint" className="text-xs text-muted-foreground">Mínimo de 8 caracteres.</p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Criando conta..." : "Criar conta"}
        </button>
      </form>
    </AuthLayout>
  );
};

export default TeacherSignup;
