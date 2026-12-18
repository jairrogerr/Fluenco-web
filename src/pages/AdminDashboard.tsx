import { useCallback, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import {
  BarChart3,
  BookOpen,
  Check,
  GraduationCap,
  Hourglass,
  Loader2,
  School,
  ShieldOff,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { EmptyState, ErrorState, PageHeader, SectionHeader, UserAvatar } from "@/components/app/kit";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { lessons, CEFR_LEVELS, type CefrLevel } from "@/data/lessons";

interface ProfessorWithCounts {
  id: string;
  nome: string;
  //email?: string;
  status: string;
  role: string;
  criado_em: string;
  turmasCount: number;
  alunosCount: number;
}

const AdminDashboard = () => {
  const [section, setSection] = useState<"professores" | "licoes">("professores");
  const [professores, setProfessores] = useState<ProfessorWithCounts[]>([]);
  const [activeProfessorTab, setActiveProfessorTab] = useState<"aguardando" | "aprovados">("aguardando");
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel | "Todos">("Todos");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejectingProfessor, setRejectingProfessor] = useState<ProfessorWithCounts | null>(null);
  const [revokingProfessor, setRevokingProfessor] = useState<ProfessorWithCounts | null>(null);

  const fetchProfessores = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const { data: professoresData, error: professoresErr } = await supabase
        .from("profiles")
        //.select("id, nome, status, role, criado_em, email")
        .select("id, nome, status, role, criado_em")
        .eq("role", "professor")
        .order("nome", { ascending: true });
      if (professoresErr) throw professoresErr;

      const professorIds = (professoresData || []).map((prof: any) => prof.id);
      const { data: turmas, error: turmasErr } = await supabase
        .from("turmas")
        .select("id, professor_id");
      if (turmasErr) throw turmasErr;

      const turmasByProfessor = new Map<string, number>();
      const professorByTurma = new Map<string, string>();
      (turmas || []).forEach((turma: any) => {
        if (!professorIds.includes(turma.professor_id)) return;
        professorByTurma.set(turma.id, turma.professor_id);
        turmasByProfessor.set(turma.professor_id, (turmasByProfessor.get(turma.professor_id) ?? 0) + 1);
      });

      const { data: alunos, error: alunosErr } = await supabase
        .from("profiles")
        .select("turma_id")
        .eq("role", "aluno")
        .not("turma_id", "is", null);
      if (alunosErr) throw alunosErr;

      const alunosByProfessor = new Map<string, number>();
      (alunos || []).forEach((aluno: any) => {
        const professorId = professorByTurma.get(aluno.turma_id);
        if (!professorId) return;
        alunosByProfessor.set(professorId, (alunosByProfessor.get(professorId) ?? 0) + 1);
      });

      setProfessores(
        (professoresData || []).map((prof: any) => ({
          id: prof.id,
          nome: prof.nome,
          //email: prof.email,
          status: prof.status,
          role: prof.role,
          criado_em: prof.criado_em,
          turmasCount: turmasByProfessor.get(prof.id) ?? 0,
          alunosCount: alunosByProfessor.get(prof.id) ?? 0,
        }))
      );
    } catch (err) {
      //console.error(err);
      console.error("fetchProfessores error:", err);
      setError("Falha ao carregar dados. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfessores();
  }, [fetchProfessores]);

  const handleApprove = async (professor: ProfessorWithCounts) => {
    setBusyId(professor.id);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ status: "active" })
        .eq("id", professor.id);
      if (error) throw error;
      setProfessores((prev) =>
        prev.map((prof) =>
          prof.id === professor.id ? { ...prof, status: "active" } : prof
        )
      );
    } catch (err) {
      console.error(err);
      setError("Não foi possível aprovar o professor.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRevoke = async () => {
    if (!revokingProfessor) return;
    setBusyId(revokingProfessor.id);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ status: "pending" })
        .eq("id", revokingProfessor.id);
      if (error) throw error;
      setProfessores((prev) =>
        prev.map((prof) =>
          prof.id === revokingProfessor.id ? { ...prof, status: "pending" } : prof
        )
      );
      setRevokingProfessor(null);
    } catch (err) {
      console.error(err);
      setError("Não foi possível revogar o acesso.");
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectingProfessor) return;
    setBusyId(rejectingProfessor.id);
    try {
      const deleteAuthUser = (supabase.auth as any)?.admin?.deleteUser;
      if (typeof deleteAuthUser === "function") {
        await deleteAuthUser(rejectingProfessor.id);
      }
      const { error } = await supabase
        .from("profiles")
        .delete()
        .eq("id", rejectingProfessor.id);
      if (error) throw error;
      setProfessores((prev) => prev.filter((prof) => prof.id !== rejectingProfessor.id));
      setRejectingProfessor(null);
    } catch (err) {
      console.error(err);
      setError("Não foi possível rejeitar o professor.");
    } finally {
      setBusyId(null);
    }
  };

  const pendingProfessores = professores.filter((prof) => prof.status === "pending");
  const approvedProfessores = professores.filter((prof) => prof.status === "active");

  const lessonsByLevel = useMemo(() => {
    const counts = CEFR_LEVELS.reduce<Record<CefrLevel, number>>(
      (acc, level) => ({ ...acc, [level]: 0 }),
      {} as Record<CefrLevel, number>
    );
    lessons.forEach((lesson) => {
      counts[lesson.level] = (counts[lesson.level] ?? 0) + 1;
    });
    return counts;
  }, []);

  const filteredLessons = useMemo(() => {
    return selectedLevel === "Todos"
      ? lessons
      : lessons.filter((lesson) => lesson.level === selectedLevel);
  }, [selectedLevel]);

  const formatDate = (iso: string) => (iso ? format(new Date(iso), "dd/MM/yyyy") : "—");

  const professorSkeleton = (
    <div className="space-y-2">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-16 rounded-2xl" />
      ))}
    </div>
  );

  return (
    <AppShell width="xl">
      <div className="animate-fade-up space-y-6">
        <PageHeader
          eyebrow="Administração"
          title="Painel de Controle"
          subtitle="Gerencie professores aprovados, solicitações pendentes e revise todas as lições situacionais registradas."
        />

        {/* Section switcher */}
        <div
          role="tablist"
          aria-label="Seções do painel"
          className="grid w-full grid-cols-2 gap-1 rounded-2xl bg-muted p-1 sm:inline-grid sm:w-auto"
        >
          {([
            { key: "professores", label: "Professores", Icon: GraduationCap },
            { key: "licoes", label: "Lições", Icon: BookOpen },
          ] as const).map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={section === key}
              onClick={() => setSection(key)}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition-all ${
                section === key ? "bg-card text-primary shadow-soft" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {error && <ErrorState message={error} onRetry={fetchProfessores} />}

        {section === "professores" ? (
          <div className="space-y-6">
            {/* KPIs */}
            <section aria-label="Resumo de professores" className="grid grid-cols-3 gap-2 sm:gap-3">
              {[
                { label: "Professores", value: professores.length, Icon: Users, tile: "bg-primary-soft text-primary" },
                { label: "Aprovados", value: approvedProfessores.length, Icon: UserCheck, tile: "bg-success/10 text-success" },
                { label: "Aguardando", value: pendingProfessores.length, Icon: Hourglass, tile: "bg-accent-soft text-accent-hover" },
              ].map(({ label, value, Icon, tile }) => (
                <div key={label} className="fluenco-card flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-5">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${tile}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    {loading ? (
                      <Skeleton className="h-7 w-10 rounded-lg" />
                    ) : (
                      <p className="text-2xl font-extrabold tabular-nums leading-none tracking-tight text-foreground sm:text-3xl">
                        {value}
                      </p>
                    )}
                    <p className="mt-1 truncate text-xs font-semibold text-muted-foreground">{label}</p>
                  </div>
                </div>
              ))}
            </section>

            <Tabs value={activeProfessorTab} onValueChange={(value) => setActiveProfessorTab(value as "aguardando" | "aprovados")}>
              <TabsList className="grid h-auto w-full grid-cols-2 rounded-2xl bg-muted p-1 sm:w-auto sm:min-w-[26rem]">
                <TabsTrigger
                  value="aguardando"
                  className="min-h-11 gap-2 rounded-xl text-sm font-bold data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-soft"
                >
                  <span className="sm:hidden">Aguardando</span>
                  <span className="hidden sm:inline">Aguardando aprovação</span>
                  {pendingProfessores.length > 0 && (
                    <span className="rounded-full bg-accent px-1.5 py-0.5 text-[11px] font-extrabold leading-none text-accent-foreground">
                      {pendingProfessores.length}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger
                  value="aprovados"
                  className="min-h-11 rounded-xl text-sm font-bold data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-soft"
                >
                  Aprovados
                </TabsTrigger>
              </TabsList>

              {/* ------------------------- Aguardando ------------------------- */}
              <TabsContent value="aguardando" className="mt-4">
                {loading ? (
                  professorSkeleton
                ) : pendingProfessores.length === 0 ? (
                  <EmptyState compact emoji="🎉" title="Nenhum professor aguardando aprovação." />
                ) : (
                  <>
                    {/* Celular: cartões */}
                    <ul className="space-y-3 md:hidden">
                      {pendingProfessores.map((prof) => (
                        <li key={prof.id} className="fluenco-card space-y-4">
                          <div className="flex items-center gap-3">
                            <UserAvatar nome={prof.nome} size="md" />
                            <div className="min-w-0">
                              <p className="truncate font-bold text-foreground">{prof.nome}</p>
                              <p className="text-xs text-muted-foreground">Cadastro em {formatDate(prof.criado_em)}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              className="btn btn-success"
                              disabled={busyId === prof.id}
                              onClick={() => handleApprove(prof)}
                            >
                              {busyId === prof.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                              Aprovar
                            </button>
                            <button
                              className="btn bg-destructive/10 text-destructive hover:bg-destructive/15"
                              onClick={() => setRejectingProfessor(prof)}
                            >
                              <X className="h-4 w-4" />
                              Rejeitar
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>

                    {/* Computador: tabela */}
                    <div className="fluenco-card hidden overflow-hidden p-0 sm:p-0 md:block">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50 hover:bg-muted/50">
                            <TableHead className="pl-5">Nome</TableHead>
                            {/*<TableHead>E-mail</TableHead>*/}
                            <TableHead>Cadastro</TableHead>
                            <TableHead className="pr-5 text-right">Ações</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pendingProfessores.map((prof) => (
                            <TableRow key={prof.id}>
                              <TableCell className="pl-5">
                                <span className="flex items-center gap-3">
                                  <UserAvatar nome={prof.nome} size="sm" />
                                  <span className="font-semibold text-foreground">{prof.nome}</span>
                                </span>
                              </TableCell>
                              {/*<TableCell>{prof.email ?? "—"}</TableCell>*/}
                              <TableCell className="text-muted-foreground">{formatDate(prof.criado_em)}</TableCell>
                              <TableCell className="pr-5">
                                <div className="flex justify-end gap-2">
                                  <button
                                    className="btn btn-sm btn-success"
                                    disabled={busyId === prof.id}
                                    onClick={() => handleApprove(prof)}
                                  >
                                    {busyId === prof.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                                    Aprovar
                                  </button>
                                  <button
                                    className="btn btn-sm bg-destructive/10 text-destructive hover:bg-destructive/15"
                                    onClick={() => setRejectingProfessor(prof)}
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    Rejeitar
                                  </button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </>
                )}
              </TabsContent>

              {/* ------------------------- Aprovados ------------------------- */}
              <TabsContent value="aprovados" className="mt-4">
                {loading ? (
                  professorSkeleton
                ) : approvedProfessores.length === 0 ? (
                  <EmptyState compact icon={<UserCheck className="h-6 w-6" />} title="Nenhum professor aprovado ainda." />
                ) : (
                  <>
                    {/* Celular: cartões */}
                    <ul className="space-y-3 md:hidden">
                      {approvedProfessores.map((prof) => (
                        <li key={prof.id} className="fluenco-card space-y-4">
                          <div className="flex items-center gap-3">
                            <UserAvatar nome={prof.nome} size="md" />
                            <div className="min-w-0">
                              <p className="truncate font-bold text-foreground">{prof.nome}</p>
                              <p className="text-xs text-muted-foreground">Aprovação: {formatDate(prof.criado_em)}</p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary">
                              <School className="h-3.5 w-3.5" />
                              {prof.turmasCount} turma{prof.turmasCount !== 1 ? "s" : ""}
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-francs-bg px-2.5 py-1 text-xs font-bold text-francs-text">
                              <Users className="h-3.5 w-3.5" />
                              {prof.alunosCount} aluno{prof.alunosCount !== 1 ? "s" : ""}
                            </span>
                          </div>
                          <button
                            className="btn btn-muted w-full"
                            disabled={busyId === prof.id}
                            onClick={() => setRevokingProfessor(prof)}
                          >
                            <ShieldOff className="h-4 w-4" />
                            Revogar acesso
                          </button>
                        </li>
                      ))}
                    </ul>

                    {/* Computador: tabela */}
                    <div className="fluenco-card hidden overflow-hidden p-0 sm:p-0 md:block">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50 hover:bg-muted/50">
                            <TableHead className="pl-5">Nome</TableHead>
                            {/*<TableHead>E-mail</TableHead>*/}
                            <TableHead>Data de aprovação</TableHead>
                            <TableHead className="text-center">Turmas</TableHead>
                            <TableHead className="text-center">Alunos</TableHead>
                            <TableHead className="pr-5 text-right">Ações</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {approvedProfessores.map((prof) => (
                            <TableRow key={prof.id}>
                              <TableCell className="pl-5">
                                <span className="flex items-center gap-3">
                                  <UserAvatar nome={prof.nome} size="sm" />
                                  <span className="font-semibold text-foreground">{prof.nome}</span>
                                </span>
                              </TableCell>
                              {/*<TableCell>{prof.email ?? "—"}</TableCell>*/}
                              <TableCell className="text-muted-foreground">{formatDate(prof.criado_em)}</TableCell>
                              <TableCell className="text-center font-bold tabular-nums">{prof.turmasCount}</TableCell>
                              <TableCell className="text-center font-bold tabular-nums">{prof.alunosCount}</TableCell>
                              <TableCell className="pr-5">
                                <div className="flex justify-end">
                                  <button
                                    className="btn btn-sm btn-muted"
                                    disabled={busyId === prof.id}
                                    onClick={() => setRevokingProfessor(prof)}
                                  >
                                    <ShieldOff className="h-3.5 w-3.5" />
                                    Revogar acesso
                                  </button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </>
                )}
              </TabsContent>
            </Tabs>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Lesson stats */}
            <section aria-label="Resumo de lições" className="grid gap-3 sm:grid-cols-[minmax(0,14rem)_1fr]">
              <div className="fluenco-card flex items-center gap-4 bg-brand text-white">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <BookOpen className="h-6 w-6 text-accent" />
                </span>
                <div>
                  <p className="text-3xl font-extrabold tabular-nums leading-none tracking-tight">{lessons.length}</p>
                  <p className="mt-1 text-xs font-semibold text-white/80">
                    {lessons.length !== 1 ? "lições no total" : "lição no total"}
                  </p>
                </div>
              </div>
              <div className="fluenco-card space-y-3">
                <p className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  Distribuição por nível (CEFR)
                </p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {CEFR_LEVELS.map((level) => (
                    <div key={level} className="rounded-xl bg-muted/60 px-2 py-2 text-center">
                      <p className="text-xs font-bold text-muted-foreground">{level}</p>
                      <p className="text-lg font-extrabold tabular-nums text-foreground">{lessonsByLevel[level] ?? 0}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex flex-col gap-1">
                <SectionHeader title="Lições situacionais" icon={<BookOpen className="h-5 w-5" />} />
                <p className="text-sm text-muted-foreground">
                  Todas as lições são carregadas diretamente dos arquivos JSON.
                </p>
              </div>

              {/* Filtro por nível */}
              <div className="-mx-4 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0" role="group" aria-label="Filtrar por nível">
                <div className="flex w-max gap-2">
                  {(["Todos", ...CEFR_LEVELS] as (CefrLevel | "Todos")[]).map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={selectedLevel === level}
                      onClick={() => setSelectedLevel(level)}
                      className={`inline-flex min-h-11 min-w-[3.25rem] items-center justify-center rounded-xl px-4 text-sm font-bold transition-colors ${
                        selectedLevel === level
                          ? "bg-primary text-primary-foreground shadow-soft"
                          : "border border-border bg-card text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {level}
                      {level !== "Todos" && (
                        <span className={`ml-1.5 text-xs ${selectedLevel === level ? "text-white/75" : "text-muted-foreground/70"}`}>
                          {lessonsByLevel[level] ?? 0}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {filteredLessons.length === 0 ? (
                <EmptyState compact emoji="📚" title={`Nenhuma lição no nível ${selectedLevel}.`} />
              ) : (
                <>
                  {/* Celular: cartões */}
                  <ul className="space-y-2 md:hidden">
                    {filteredLessons.map((lesson) => (
                      <li key={lesson.id} className="fluenco-card flex items-center gap-3 p-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-sm font-extrabold text-primary">
                          {lesson.level}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-foreground">{lesson.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {lesson.id} · {lesson.phases.length} fase{lesson.phases.length !== 1 ? "s" : ""}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-success/10 px-2.5 py-1 text-xs font-bold text-success">
                          Ativa
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* Computador: tabela */}
                  <div className="fluenco-card hidden overflow-hidden p-0 sm:p-0 md:block">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                          <TableHead className="pl-5">ID</TableHead>
                          <TableHead>Título</TableHead>
                          <TableHead>Nível</TableHead>
                          <TableHead className="text-center">Fases</TableHead>
                          <TableHead className="pr-5">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredLessons.map((lesson) => (
                          <TableRow key={lesson.id}>
                            <TableCell className="pl-5 font-mono text-xs text-muted-foreground">{lesson.id}</TableCell>
                            <TableCell className="font-semibold text-foreground">{lesson.title}</TableCell>
                            <TableCell>
                              <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary">
                                {lesson.level}
                              </span>
                            </TableCell>
                            <TableCell className="text-center font-bold tabular-nums">{lesson.phases.length}</TableCell>
                            <TableCell className="pr-5">
                              <span className="inline-flex rounded-full bg-success/10 px-2.5 py-1 text-xs font-bold text-success">
                                Ativa
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </section>
          </div>
        )}

        <AlertDialog open={Boolean(rejectingProfessor)} onOpenChange={(open) => !open && setRejectingProfessor(null)}>
          <AlertDialogContent className="w-[calc(100%-2rem)] rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Rejeitar professor</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza de que deseja rejeitar {rejectingProfessor?.nome}? Esta ação removerá o professor do painel e do registro de acesso.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel className="min-h-11 rounded-xl">Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleReject}
                className="min-h-11 rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {busyId === rejectingProfessor?.id ? "Processando..." : "Confirmar rejeição"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={Boolean(revokingProfessor)} onOpenChange={(open) => !open && setRevokingProfessor(null)}>
          <AlertDialogContent className="w-[calc(100%-2rem)] rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Revogar acesso</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza de que deseja revogar o acesso de {revokingProfessor?.nome}? O professor será movido para pendente até nova aprovação.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel className="min-h-11 rounded-xl">Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleRevoke} className="min-h-11 rounded-xl">
                {busyId === revokingProfessor?.id ? "Processando..." : "Confirmar revogação"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppShell>
  );
};

export default AdminDashboard;
