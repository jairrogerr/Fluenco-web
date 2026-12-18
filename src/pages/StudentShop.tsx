import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Lock, ShoppingBag, Sparkles } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { EmptyState, ErrorState, PageHeader } from "@/components/app/kit";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { molduraClasses } from "@/lib/ranking-utils";

interface Item {
  id: string;
  nome: string;
  descricao: string | null;
  tipo: string;
  preco: number;
  preview: string;
  ordem: number;
}

interface AlunoItem {
  item_id: string;
  ativo: boolean;
}

type Filtro = "todos" | "avatar" | "moldura" | "protecao_streak";

const FILTROS: { id: Filtro; label: string; emoji: string }[] = [
  { id: "todos", label: "Todos", emoji: "✨" },
  { id: "avatar", label: "Avatares", emoji: "🧑‍🎓" },
  { id: "moldura", label: "Molduras", emoji: "🖼️" },
  { id: "protecao_streak", label: "Especiais", emoji: "🛡️" },
];

const StudentShop = () => {
  const { profile, updateProfile, refreshProfile } = useAuth();
  const [itens, setItens] = useState<Item[]>([]);
  const [comprados, setComprados] = useState<AlunoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [acaoEm, setAcaoEm] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(false);
    try {
      const [itensRes, compradosRes] = await Promise.all([
        supabase.from("loja_itens").select("*").eq("ativo", true).order("ordem"),
        supabase.from("aluno_itens").select("item_id, ativo").eq("aluno_id", profile.id),
      ]);
      if (itensRes.error) throw itensRes.error;
      if (compradosRes.error) throw compradosRes.error;
      setItens((itensRes.data as Item[]) ?? []);
      setComprados((compradosRes.data as AlunoItem[]) ?? []);
    } catch (e) {
      console.error(e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const compradosMap = useMemo(() => {
    const m = new Map<string, boolean>();
    comprados.forEach((c) => m.set(c.item_id, c.ativo));
    return m;
  }, [comprados]);

  const itensFiltrados = useMemo(
    () => (filtro === "todos" ? itens : itens.filter((i) => i.tipo === filtro)),
    [itens, filtro]
  );

  const comprarItem = async (item: Item) => {
    if (!profile || acaoEm) return;
    if (profile.francs < item.preco) return;
    setAcaoEm(item.id);
    try {
      const novoSaldo = profile.francs - item.preco;
      const { error: errFrancs } = await supabase
        .from("profiles")
        .update({ francs: novoSaldo })
        .eq("id", profile.id);
      if (errFrancs) throw errFrancs;

      const { error: errItem } = await supabase
        .from("aluno_itens")
        .insert({ aluno_id: profile.id, item_id: item.id, ativo: false });
      if (errItem) {
        // reverter
        await supabase.from("profiles").update({ francs: profile.francs }).eq("id", profile.id);
        throw errItem;
      }

      if (item.tipo === "protecao_streak") {
        await supabase
          .from("profiles")
          .update({ protecoes_streak: profile.protecoes_streak + 1 })
          .eq("id", profile.id);
        updateProfile({
          francs: novoSaldo,
          protecoes_streak: profile.protecoes_streak + 1,
        });
        toast.success("Proteção de streak adquirida! 🛡️");
      } else {
        updateProfile({ francs: novoSaldo });
        toast.success("Item comprado! Agora você pode equipá-lo.");
      }

      setComprados((c) => [...c, { item_id: item.id, ativo: false }]);
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível concluir a compra.");
    } finally {
      setAcaoEm(null);
    }
  };

  const equiparItem = async (item: Item) => {
    if (!profile || acaoEm) return;
    setAcaoEm(item.id);
    try {
      // Desequipar outros do mesmo tipo
      const idsMesmoTipo = comprados
        .filter((c) => c.ativo)
        .map((c) => itens.find((i) => i.id === c.item_id))
        .filter((i): i is Item => !!i && i.tipo === item.tipo)
        .map((i) => i.id);

      if (idsMesmoTipo.length > 0) {
        await supabase
          .from("aluno_itens")
          .update({ ativo: false })
          .eq("aluno_id", profile.id)
          .in("item_id", idsMesmoTipo);
      }

      const { error: errEq } = await supabase
        .from("aluno_itens")
        .update({ ativo: true })
        .eq("aluno_id", profile.id)
        .eq("item_id", item.id);
      if (errEq) throw errEq;

      const campo: "avatar_equipado" | "moldura_equipada" =
        item.tipo === "avatar" ? "avatar_equipado" : "moldura_equipada";
      const patchProfile =
        campo === "avatar_equipado"
          ? { avatar_equipado: item.preview }
          : { moldura_equipada: item.preview };
      await supabase.from("profiles").update(patchProfile).eq("id", profile.id);

      setComprados((c) =>
        c.map((it) => {
          if (idsMesmoTipo.includes(it.item_id)) return { ...it, ativo: false };
          if (it.item_id === item.id) return { ...it, ativo: true };
          return it;
        })
      );
      updateProfile(patchProfile);
      toast.success("Item equipado!");
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível equipar o item.");
      await refreshProfile();
    } finally {
      setAcaoEm(null);
    }
  };

  const renderPreview = (item: Item) => {
    if (item.tipo === "moldura") {
      return (
        <div
          className={`flex h-16 w-16 items-center justify-center rounded-full bg-card text-2xl ${molduraClasses(
            item.preview
          )}`}
        >
          🧑‍🎓
        </div>
      );
    }
    return <div className="text-5xl drop-shadow-sm transition-transform duration-300 group-hover:scale-110">{item.preview}</div>;
  };

  const renderBotao = (item: Item) => {
    const comprado = compradosMap.has(item.id);
    const equipado = compradosMap.get(item.id) === true;
    const semGrana = !comprado && (profile?.francs ?? 0) < item.preco;
    const carregando = acaoEm === item.id;

    if (item.tipo === "protecao_streak") {
      return (
        <button
          onClick={() => comprarItem(item)}
          disabled={semGrana || carregando}
          className="btn btn-sm btn-primary w-full"
        >
          {carregando ? "..." : semGrana ? (
            <>
              <Lock className="h-3.5 w-3.5" /> Sem Francs
            </>
          ) : (
            "Comprar"
          )}
        </button>
      );
    }

    if (equipado) {
      return (
        <span className="btn btn-sm btn-success w-full cursor-default">
          <Check className="h-4 w-4" /> Equipado
        </span>
      );
    }
    if (comprado) {
      return (
        <button
          onClick={() => equiparItem(item)}
          disabled={carregando}
          className="btn btn-sm btn-accent w-full"
        >
          {carregando ? "..." : "Equipar"}
        </button>
      );
    }
    return (
      <button
        onClick={() => comprarItem(item)}
        disabled={semGrana || carregando}
        className="btn btn-sm btn-primary w-full"
      >
        {carregando ? "..." : semGrana ? (
          <>
            <Lock className="h-3.5 w-3.5" /> Sem Francs
          </>
        ) : (
          "Comprar"
        )}
      </button>
    );
  };

  return (
    <AppShell width="lg">
      <div className="space-y-5">
        <PageHeader eyebrow="Gaste seus Francs" title="Loja" subtitle="Personalize seu perfil e proteja seu streak." />

        {/* Saldo */}
        <section className="relative flex items-center justify-between gap-4 overflow-hidden rounded-3xl bg-brand p-5 text-white shadow-lift animate-fade-up">
          <div className="bg-dots absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-wider text-white/70">Seu saldo</p>
            <p className="mt-1 flex items-center gap-2 text-3xl font-extrabold tabular-nums">
              <span aria-hidden="true">💰</span>
              {profile?.francs ?? 0}
              <span className="text-base font-bold text-white/70">Francs</span>
            </p>
          </div>
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <ShoppingBag className="h-7 w-7 text-accent" />
          </div>
        </section>

        {/* Filtros */}
        <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-30 -mx-4 bg-background/95 px-4 py-2 backdrop-blur lg:top-0 lg:mx-0 lg:px-0">
          <div className="flex gap-2 overflow-x-auto scrollbar-none" role="tablist" aria-label="Categorias da loja">
            {FILTROS.map((f) => (
              <button
                key={f.id}
                role="tab"
                aria-selected={filtro === f.id}
                onClick={() => setFiltro(f.id)}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors ${
                  filtro === f.id
                    ? "bg-primary text-primary-foreground shadow-soft"
                    : "border border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                <span aria-hidden="true">{f.emoji}</span>
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-52 w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message="Erro ao carregar a loja." onRetry={fetchData} />
        ) : itensFiltrados.length === 0 ? (
          <EmptyState compact emoji="🛍️" title="Nenhum item nessa categoria." />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {itensFiltrados.map((item) => {
              const equipado = compradosMap.get(item.id) === true;
              const comprado = compradosMap.has(item.id);
              return (
                <div
                  key={item.id}
                  className={`group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition-all hover:shadow-lift ${
                    equipado ? "border-success/60 ring-2 ring-success/20" : "border-border/70"
                  }`}
                >
                  <div className="relative flex h-28 items-center justify-center bg-gradient-to-b from-primary-soft to-card">
                    {renderPreview(item)}
                    {comprado && item.tipo !== "protecao_streak" && (
                      <span className="absolute right-2 top-2 rounded-full bg-card px-2 py-0.5 text-[11px] font-bold text-success shadow-sm">
                        {equipado ? "Em uso" : "Seu"}
                      </span>
                    )}
                    {item.tipo === "protecao_streak" && (
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground">
                        <Sparkles className="h-3 w-3" /> Especial
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-3 text-center">
                    <p className="line-clamp-1 text-sm font-bold text-foreground">{item.nome}</p>
                    {item.descricao && <p className="line-clamp-2 text-[11px] text-muted-foreground">{item.descricao}</p>}
                    <span className="mt-auto inline-flex items-center justify-center gap-1 text-sm font-extrabold text-francs-text">
                      💰 {item.preco}
                    </span>
                    {renderBotao(item)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
};

export default StudentShop;
