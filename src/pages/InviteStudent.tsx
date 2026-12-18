import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, KeyRound, Loader2, UserPlus, Users } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { EmptyState, PageHeader } from "@/components/app/kit";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface Turma { id: string; nome: string; }

const InviteStudent = () => {
  const { profile } = useAuth();
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [turmaId, setTurmaId] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: "err"; text: string } | null>(null);
  const [success, setSuccess] = useState<{ nome: string; email: string } | null>(null);

  const TEMP_PASSWORD = "Fluenco@2026";

  useEffect(() => {
    if (!profile) return;
    supabase.from("turmas").select("id, nome").eq("professor_id", profile.id).order("nome")
      .then(({ data }) => {
        setTurmas(data || []);
        if (data && data.length > 0) setTurmaId(data[0].id);
      });
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSuccess(null);
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-aluno", {
        body: { nome, email, turma_id: turmaId },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      setSuccess({ nome, email });
      setNome("");
      setEmail("");
    } catch (err) {
      setMsg({ type: "err", text: (err as Error).message || "Falha ao cadastrar aluno." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell width="sm">
      <div className="animate-fade-up space-y-6">
        <PageHeader
          backTo="/professor"
          backLabel="Voltar ao painel"
          eyebrow="Painel do professor"
          title="Cadastrar aluno"
          subtitle="A conta é criada na hora com uma senha temporária. Repasse a senha ao aluno (WhatsApp, em sala, etc.) — ele deverá trocá-la no primeiro acesso."
        />

        {success ? (
          <div className="fluenco-card space-y-5">
            <div className="flex items-start gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-success/10 text-success">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="font-extrabold tracking-tight text-foreground">Aluno cadastrado com sucesso!</p>
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">{success.nome}</span>{" "}
                  <span className="break-all">({success.email})</span> já pode acessar o Fluenco.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-primary/20 bg-primary-soft p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <KeyRound className="h-3.5 w-3.5 text-primary" />
                Senha temporária (a mesma para todos os novos alunos)
              </p>
              <p className="mt-1.5 select-all font-mono text-xl font-extrabold tracking-wide text-primary">
                {TEMP_PASSWORD}
              </p>
            </div>

            <p className="text-sm text-muted-foreground">
              Repasse esta senha ao aluno. No primeiro acesso ele será obrigado a definir uma nova senha pessoal.
            </p>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button onClick={() => setSuccess(null)} className="btn btn-accent flex-1">
                <UserPlus className="h-4 w-4" />
                Cadastrar outro aluno
              </button>
              <Link to="/professor" className="btn btn-muted flex-1">
                Voltar ao painel
              </Link>
            </div>
          </div>
        ) : turmas.length === 0 ? (
          <EmptyState
            icon={<Users className="h-7 w-7" />}
            title="Nenhuma turma vinculada"
            description="Você ainda não tem turmas vinculadas. Solicite à coordenação a criação de uma turma."
          />
        ) : (
          <form onSubmit={handleSubmit} className="fluenco-card space-y-5">
            <div className="space-y-1.5">
              <label className="fluenco-label" htmlFor="nome">Nome completo</label>
              <input
                id="nome"
                type="text"
                autoComplete="off"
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
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="fluenco-input"
              />
            </div>
            <div className="space-y-1.5">
              <label className="fluenco-label" htmlFor="turma">Turma</label>
              <select
                id="turma"
                value={turmaId}
                onChange={(e) => setTurmaId(e.target.value)}
                required
                className="fluenco-input"
              >
                {turmas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
              </select>
            </div>

            {msg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{msg.text}</span>
              </div>
            )}

            <button type="submit" disabled={loading} className="btn btn-accent btn-lg w-full">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
              {loading ? "Cadastrando aluno..." : "Cadastrar aluno"}
            </button>
          </form>
        )}
      </div>
    </AppShell>
  );
};

export default InviteStudent;
