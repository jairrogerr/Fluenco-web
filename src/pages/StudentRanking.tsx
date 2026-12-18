import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Info, Minus } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { EmptyState, ErrorState, PageHeader, UserAvatar } from "@/components/app/kit";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPeriodoSemana, getSemanaInicio } from "@/lib/ranking-utils";
import { checkRankingBadges } from "@/lib/badges";

interface RankItem {
  id: string;
  aluno_id: string;
  pontos: number;
  posicao: number | null;
  profiles: {
    nome: string;
    avatar_equipado: string;
    moldura_equipada: string;
  } | null;
}

const semanaAtual = () => getSemanaInicio();
const semanaAnterior = () => {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  return getSemanaInicio(d);
};

const StudentRanking = () => {
  const { profile } = useAuth();
  const [ranking, setRanking] = useState<RankItem[]>([]);
  const [posAnteriores, setPosAnteriores] = useState<Map<string, number>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchRanking = useCallback(async () => {
    if (!profile?.turma_id) return;
    setLoading(true);
    setError(false);
    try {
      const semana = semanaAtual();
      const semanaAnt = semanaAnterior();

      const [atualRes, antRes] = await Promise.all([
        supabase
          .from("ranking_semanal")
          .select("id, aluno_id, pontos, posicao, profiles!inner(nome, avatar_equipado, moldura_equipada)")
          .eq("turma_id", profile.turma_id)
          .eq("semana_inicio", semana)
          .order("pontos", { ascending: false }),
        supabase
          .from("ranking_semanal")
          .select("aluno_id, posicao")
          .eq("turma_id", profile.turma_id)
          .eq("semana_inicio", semanaAnt),
      ]);

      if (atualRes.error) throw atualRes.error;
      if (antRes.error) throw antRes.error;

      setRanking((atualRes.data as any) ?? []);
      const map = new Map<string, number>();
      (antRes.data ?? []).forEach((r: any) => {
        if (r.posicao) map.set(r.aluno_id, r.posicao);
      });
      setPosAnteriores(map);
    } catch (e) {
      console.error(e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [profile?.turma_id]);

  useEffect(() => {
    fetchRanking();
  }, [fetchRanking]);

  useEffect(() => {
    if (profile?.id) checkRankingBadges(profile.id);
  }, [profile?.id]);

  const semana = semanaAtual();
  const periodo = formatPeriodoSemana(semana);
  const top3 = ranking.slice(0, 3);
  const restante = ranking.slice(3);
  const meNoRanking = ranking.some((r) => r.aluno_id === profile?.id);

  const variacao = (alunoId: string, posAtual: number | null): "up" | "down" | "same" | null => {
    if (!posAtual) return null;
    const ant = posAnteriores.get(alunoId);
    if (!ant) return null;
    if (posAtual < ant) return "up";
    if (posAtual > ant) return "down";
    return "same";
  };

  const renderVariacao = (v: "up" | "down" | "same" | null) => {
    if (!v) return null;
    if (v === "up")
      return (
        <span className="inline-flex items-center text-success" title="Subiu de posição">
          <ArrowUp className="h-3.5 w-3.5" strokeWidth={3} />
          <span className="sr-only">subiu</span>
        </span>
      );
    if (v === "down")
      return (
        <span className="inline-flex items-center text-destructive" title="Caiu de posição">
          <ArrowDown className="h-3.5 w-3.5" strokeWidth={3} />
          <span className="sr-only">caiu</span>
        </span>
      );
    return (
      <span className="inline-flex items-center text-muted-foreground" title="Manteve a posição">
        <Minus className="h-3.5 w-3.5" />
        <span className="sr-only">manteve</span>
      </span>
    );
  };

  const getInitials = (nome: string) =>
    nome.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  const minhaLinha = ranking.find((r) => r.aluno_id === profile?.id);

  return (
    <AppShell width="md">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Ranking da semana"
          title="Quem mais pontuou"
          subtitle={<span className="inline-block first-letter:uppercase">{periodo}</span>}
        />

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-64 w-full rounded-3xl" />
            <Skeleton className="h-56 w-full rounded-2xl" />
          </div>
        ) : error ? (
          <ErrorState message="Não foi possível carregar o ranking." onRetry={fetchRanking} />
        ) : ranking.length === 0 ? (
          <EmptyState
            emoji="🏆"
            title="Ninguém pontuou nesta semana ainda."
            description="Complete lições e atividades para ser o primeiro do pódio!"
            action={
              <Link to="/aluno/licoes" className="btn btn-accent">
                Fazer uma lição
              </Link>
            }
          />
        ) : (
          <>
            {/* Pódio */}
            <section
              className="relative overflow-hidden rounded-3xl bg-brand px-3 pb-0 pt-6 text-white shadow-lift sm:px-6 animate-fade-up"
              aria-label="Pódio"
            >
              <div className="bg-dots absolute inset-0 opacity-60" aria-hidden="true" />
              <div className="relative flex items-end justify-center gap-2 sm:gap-4">
                {top3[1] ? (
                  <PodiumItem item={top3[1]} place={2} isMe={top3[1].aluno_id === profile?.id} variacao={variacao(top3[1].aluno_id, top3[1].posicao)} renderVar={renderVariacao} />
                ) : (
                  <div className="flex-1" />
                )}
                {top3[0] ? (
                  <PodiumItem item={top3[0]} place={1} isMe={top3[0].aluno_id === profile?.id} variacao={variacao(top3[0].aluno_id, top3[0].posicao)} renderVar={renderVariacao} />
                ) : (
                  <div className="flex-1" />
                )}
                {top3[2] ? (
                  <PodiumItem item={top3[2]} place={3} isMe={top3[2].aluno_id === profile?.id} variacao={variacao(top3[2].aluno_id, top3[2].posicao)} renderVar={renderVariacao} />
                ) : (
                  <div className="flex-1" />
                )}
              </div>
            </section>

            {/* Lista */}
            {restante.length > 0 && (
              <ol className="fluenco-card space-y-1 p-2 sm:p-2">
                {restante.map((r, idx) => {
                  const isMe = r.aluno_id === profile?.id;
                  const pos = r.posicao ?? idx + 4;
                  const v = variacao(r.aluno_id, r.posicao);
                  return (
                    <li
                      key={r.id}
                      className={`flex min-h-16 items-center gap-3 rounded-xl px-3 ${isMe ? "bg-primary-soft ring-1 ring-primary/25" : ""}`}
                    >
                      <span className="w-7 text-center text-sm font-extrabold tabular-nums text-muted-foreground">{pos}º</span>
                      <UserAvatar
                        nome={r.profiles?.nome}
                        avatar={r.profiles?.avatar_equipado}
                        moldura={r.profiles?.moldura_equipada}
                        size="sm"
                        className="bg-muted text-base text-foreground"
                      />
                      <div className="flex min-w-0 flex-1 items-center gap-1.5">
                        <span className={`truncate text-sm ${isMe ? "font-extrabold text-primary" : "font-semibold text-foreground"}`}>
                          {r.profiles?.nome} {isMe && "(você)"}
                        </span>
                        {renderVariacao(v)}
                      </div>
                      <span className="text-sm font-bold tabular-nums text-primary">{r.pontos} pts</span>
                    </li>
                  );
                })}
              </ol>
            )}

            {/* Sua posição (quando está fora do pódio) / Aluno sem pontos */}
            {!meNoRanking && profile && (
              <div className="fluenco-card space-y-2 border-2 border-dashed border-primary/30 bg-primary-soft/60">
                <div className="flex items-center gap-3">
                  <span className="w-7 text-center text-sm font-bold text-muted-foreground">—</span>
                  <UserAvatar nome={profile.nome} avatar={profile.avatar_equipado} moldura={profile.moldura_equipada} size="sm" className="bg-card text-base" />
                  <span className="min-w-0 flex-1 truncate text-sm font-extrabold text-foreground">{profile.nome} (você)</span>
                  <span className="text-sm font-bold text-primary">0 pts</span>
                </div>
                <p className="pl-10 text-xs text-muted-foreground">Complete lições e atividades para pontuar!</p>
              </div>
            )}
            {minhaLinha && (minhaLinha.posicao ?? 0) > 3 && (
              <p className="text-center text-sm text-muted-foreground">
                Você está em <strong className="text-primary">{minhaLinha.posicao}º lugar</strong> com {minhaLinha.pontos} pts. Bora subir! 🚀
              </p>
            )}
          </>
        )}

        <p className="flex items-start justify-center gap-2 text-center text-xs text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />O ranking recomeça toda segunda-feira. Ganhe pontos completando lições e atividades.
        </p>
      </div>
    </AppShell>
  );
};

const PodiumItem = ({
  item,
  place,
  isMe,
  variacao,
  renderVar,
}: {
  item: RankItem;
  place: 1 | 2 | 3;
  isMe: boolean;
  variacao: "up" | "down" | "same" | null;
  renderVar: (v: "up" | "down" | "same" | null) => JSX.Element | null;
}) => {
  const avatarSize = place === 1 ? "xl" : "lg";
  const heightCol = place === 1 ? "h-28" : place === 2 ? "h-20" : "h-14";
  const bgCol = place === 1 ? "bg-accent text-accent-foreground" : "bg-white/20 text-white";
  const medal = place === 1 ? "🥇" : place === 2 ? "🥈" : "🥉";
  return (
    <div className="flex min-w-0 max-w-[33%] flex-1 flex-col items-center gap-2 animate-pop-in">
      {place === 1 && <span className="text-2xl animate-float" aria-hidden="true">👑</span>}
      <div className="relative">
        <UserAvatar
          nome={item.profiles?.nome}
          avatar={item.profiles?.avatar_equipado}
          moldura={item.profiles?.moldura_equipada}
          size={avatarSize}
          className={`bg-white text-primary ${isMe ? "outline outline-2 outline-offset-2 outline-accent" : ""}`}
        />
        <span className="absolute -bottom-1 -right-1 text-xl" aria-hidden="true">
          {medal}
        </span>
      </div>
      <div className="flex w-full min-w-0 items-center justify-center gap-1">
        <p className={`truncate text-xs font-bold sm:text-sm ${isMe ? "text-accent" : "text-white"}`}>{item.profiles?.nome ?? "?"}</p>
        <span className="rounded-full bg-white/90 px-0.5">{renderVar(variacao)}</span>
      </div>
      <p className="text-xs font-extrabold tabular-nums text-white/90">{item.pontos} pts</p>
      <div className={`flex w-full ${heightCol} items-start justify-center rounded-t-2xl pt-2 ${bgCol}`}>
        <span className="text-lg font-extrabold">{place}º</span>
      </div>
    </div>
  );
};

export default StudentRanking;
