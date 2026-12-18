import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { KeyRound } from "lucide-react";
import AuthLayout from "@/components/layout/AuthLayout";

const ChangePassword = () => {
  const navigate = useNavigate();
  const { profile, updateProfile } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("A senha deve ter ao menos 8 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("As senhas não coincidem.");
      return;
    }
    setLoading(true);
    try {
      const { error: updErr } = await supabase.auth.updateUser({ password });
      if (updErr) throw updErr;

      if (profile) {
        const { error: profErr } = await supabase
          .from("profiles")
          .update({ must_change_password: false })
          .eq("id", profile.id);
        if (profErr) throw profErr;
        updateProfile({ must_change_password: false });
      }

      navigate("/aluno", { replace: true });
    } catch (err) {
      setError((err as Error).message || "Não foi possível definir a senha.");
    } finally {
      setLoading(false);
    }
  };

  const forca = password.length === 0 ? 0 : password.length < 8 ? 1 : password.length < 12 ? 2 : 3;
  const forcaLabel = ["", "Curta demais", "Boa", "Forte"][forca];
  const forcaCls = ["bg-muted", "bg-destructive", "bg-accent", "bg-success"][forca];

  return (
    <AuthLayout
      title={
        <>
          Crie sua senha <span aria-hidden="true">🔐</span>
        </>
      }
      subtitle="Por segurança, defina uma senha pessoal antes de acessar o Fluenco."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label className="fluenco-label" htmlFor="pw">
            Nova senha
          </label>
          <input
            id="pw"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="fluenco-input"
            aria-describedby="pw-hint"
          />
          <div className="flex items-center gap-2" id="pw-hint">
            <div className="flex flex-1 gap-1" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <span key={n} className={`h-1.5 flex-1 rounded-full transition-colors ${forca >= n ? forcaCls : "bg-muted"}`} />
              ))}
            </div>
            <span className="w-24 text-right text-xs text-muted-foreground">{forcaLabel || "Mín. 8 caracteres"}</span>
          </div>
        </div>
        <div className="space-y-2">
          <label className="fluenco-label" htmlFor="cpw">
            Confirmar nova senha
          </label>
          <input
            id="cpw"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            className="fluenco-input"
          />
        </div>
        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2.5 text-center text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full">
          <KeyRound className="h-5 w-5" />
          {loading ? "Salvando..." : "Salvar senha e entrar"}
        </button>
      </form>
    </AuthLayout>
  );
};

export default ChangePassword;