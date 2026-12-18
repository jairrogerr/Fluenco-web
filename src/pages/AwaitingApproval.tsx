import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Clock, LogOut, Mail } from "lucide-react";
import AuthLayout from "@/components/layout/AuthLayout";

const AwaitingApproval = () => {
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  return (
    <AuthLayout
      title="Conta em análise"
      subtitle={profile?.nome ? `Olá, ${profile.nome}!` : undefined}
      topAction={
        <button
          onClick={handleLogout}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-current opacity-85 transition-opacity hover:opacity-100"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-4 rounded-2xl bg-accent-soft p-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Clock className="h-6 w-6 animate-pulse-soft" />
          </span>
          <p className="text-sm text-streak-text">
            Sua conta de professor foi recebida e está <strong>aguardando aprovação</strong> da equipe Fluenco.
          </p>
        </div>
        <ol className="space-y-3 text-sm">
          {[
            { label: "Cadastro enviado", done: true },
            { label: "Análise pela equipe Fluenco", done: false },
            { label: "Acesso liberado ao painel do professor", done: false },
          ].map((step, i) => (
            <li key={step.label} className="flex items-center gap-3">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  step.done ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                {step.done ? "✓" : i + 1}
              </span>
              <span className={step.done ? "font-semibold text-foreground" : "text-muted-foreground"}>{step.label}</span>
            </li>
          ))}
        </ol>
        <p className="flex items-start gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
          <Mail className="mt-0.5 h-4 w-4 shrink-0" />
          Você receberá acesso assim que for liberada. Em caso de dúvida, entre em contato com a coordenação do CEL.
        </p>
      </div>
    </AuthLayout>
  );
};

export default AwaitingApproval;