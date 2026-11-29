import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import LearningEnvironment from "./LearningEnvironment";
import TutorQualityDashboard from "./TutorQualityDashboard";
import AcademicPerformanceDashboard from "./AcademicPerformanceDashboard";

type Role = "SUPER_ADMIN" | "ADMIN" | "SECRETARY" | "COORDINATOR" | "TEACHER" | "STUDENT";
type Status = "INVITED" | "ACTIVE" | "SUSPENDED" | "DISABLED";
type CourseStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
type EnrollmentStatus = "PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
type User = { id: string; name: string; email: string; role: Role; status: Status; createdAt: string; lastLoginAt: string | null };
type Person = { id: string; name: string; email: string; role: Role };
type Identity = { id: string; name: string; email: string; role: Role; institutionId: string };
type Overview = { students: number; teachers: number; courses: number; classes: number; activeEnrollments: number };
type Course = { id: string; title: string; slug: string; description: string | null; status: CourseStatus; _count?: { subjects: number; classes: number } };
type Subject = { id: string; courseId: string; title: string; description: string | null; position: number; _count?: { classes: number } };
type ClassGroup = { id: string; name: string; courseId: string; subjectId: string | null; teacherId: string | null; startsAt: string | null; endsAt: string | null; course: { id: string; title: string }; subject: { id: string; title: string } | null; teacher: { id: string; name: string; email?: string } | null; _count?: { enrollments: number } };
type Enrollment = { id: string; status: EnrollmentStatus; enrolledAt: string; student: Person; class: { id: string; name: string; course: { title: string }; subject?: { title: string } | null } };
type Section = "overview" | "users" | "courses" | "classes" | "enrollments" | "learning" | "tutorQuality" | "performance";
const API = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
const roleNames: Record<Role, string> = { SUPER_ADMIN: "Superadministrador", ADMIN: "Administrador", SECRETARY: "Secretaria", COORDINATOR: "Coordenação", TEACHER: "Professor", STUDENT: "Aluno" };
const statusNames: Record<Status, string> = { INVITED: "Convite pendente", ACTIVE: "Ativo", SUSPENDED: "Suspenso", DISABLED: "Desativado" };

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(API + path, { ...init, credentials: "include", headers: { "Content-Type": "application/json", ...init.headers } });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Não foi possível concluir a solicitação.");
  return data as T;
}

export default function App() {
  const [user, setUser] = useState<Identity | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState<Section>("overview");
  const [login, setLogin] = useState({ institutionSlug: "", email: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [loginNotice, setLoginNotice] = useState("");
  const activationToken = new URLSearchParams(window.location.search).get("token");
  const [activationPassword, setActivationPassword] = useState("");
  const [activationConfirm, setActivationConfirm] = useState("");
  const [activationMessage, setActivationMessage] = useState("");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [invitationUrl, setInvitationUrl] = useState("");
  const [invite, setInvite] = useState({ name: "", email: "", role: "STUDENT" as Role });
  const [courseForm, setCourseForm] = useState({ title: "", description: "" });
  const [subjectForm, setSubjectForm] = useState({ title: "", description: "" });
  const [classForm, setClassForm] = useState({ name: "", courseId: "", subjectId: "", teacherId: "", startsAt: "", endsAt: "" });
  const [enrollmentForm, setEnrollmentForm] = useState({ studentId: "", classId: "" });

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const canManageAcademic = !!user && ["ADMIN", "SUPER_ADMIN", "SECRETARY", "COORDINATOR"].includes(user.role);
  const initials = useMemo(() => user?.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() ?? "IV", [user]);

  const loadDashboard = useCallback(async () => {
    if (!user || !canManageAcademic) return;
    setError("");
    try {
      const tasks: Promise<unknown>[] = [
        request<{ courses: Course[] }>("/api/academic/courses").then((r) => setCourses(r.courses)),
        request<{ classes: ClassGroup[] }>("/api/academic/classes").then((r) => setClasses(r.classes)),
        request<{ enrollments: Enrollment[] }>("/api/academic/enrollments").then((r) => setEnrollments(r.enrollments)),
        request<{ people: Person[] }>("/api/academic/people").then((r) => setPeople(r.people)),
      ];
      if (isAdmin) {
        tasks.push(request<Overview>("/api/admin/overview").then(setOverview));
        tasks.push(request<{ users: User[] }>("/api/admin/users").then((r) => setUsers(r.users)));
      }
      await Promise.all(tasks);
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao carregar os dados acadêmicos."); }
  }, [user, canManageAcademic, isAdmin]);

  const loadSubjects = useCallback(async (courseId: string) => {
    if (!courseId) { setSubjects([]); return; }
    try {
      const result = await request<{ subjects: Subject[] }>("/api/academic/courses/" + courseId + "/subjects");
      setSubjects(result.subjects);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível carregar as disciplinas."); }
  }, []);

  useEffect(() => {
    request<{ user: Identity }>("/api/auth/me").then((data) => setUser(data.user)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);
  useEffect(() => { if (user && canManageAcademic) void loadDashboard(); }, [user, canManageAcademic, loadDashboard]);
  useEffect(() => { if (user && !isAdmin) setSection("courses"); }, [user, isAdmin]);
  useEffect(() => { if (selectedCourseId) void loadSubjects(selectedCourseId); else setSubjects([]); }, [selectedCourseId, loadSubjects]);

  async function handleLogin(event: FormEvent) {
    event.preventDefault(); setBusy(true); setLoginError("");
    try { const result = await request<{ user: Identity }>("/api/auth/login", { method: "POST", body: JSON.stringify(login) }); setUser(result.user); }
    catch (e) { setLoginError(e instanceof Error ? e.message : "Não foi possível entrar."); }
    finally { setBusy(false); }
  }
  async function handleActivation(event: FormEvent) {
    event.preventDefault(); setBusy(true); setActivationMessage("");
    if (activationPassword !== activationConfirm) { setActivationMessage("As senhas informadas não coincidem."); setBusy(false); return; }
    try {
      await request("/api/auth/activate", { method: "POST", body: JSON.stringify({ token: activationToken, password: activationPassword }) });
      window.history.replaceState({}, "", window.location.pathname);
      setActivationMessage("Conta ativada. Agora entre com seu e-mail e a senha que acabou de criar.");
      setLoginNotice("Conta ativada com sucesso. Entre com seu e-mail e sua nova senha.");
    } catch (e) { setActivationMessage(e instanceof Error ? e.message : "Não foi possível ativar a conta."); }
    finally { setBusy(false); }
  }
  async function handleLogout() {
    setBusy(true);
    try { await request("/api/auth/logout", { method: "POST" }); setUser(null); setOverview(null); setUsers([]); setCourses([]); setClasses([]); setEnrollments([]); }
    catch (e) { setError(e instanceof Error ? e.message : "Falha ao sair."); }
    finally { setBusy(false); }
  }
  async function handleInvite(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice(""); setInvitationUrl("");
    try {
      const result = await request<{ invitation: { token: string } }>("/api/admin/users", { method: "POST", body: JSON.stringify(invite) });
      setInvitationUrl(window.location.origin + "/ativar-conta?token=" + encodeURIComponent(result.invitation.token));
      setNotice("Convite criado. Copie o link e encaminhe ao usuário; o envio automático de e-mail ainda não está integrado.");
      setInvite({ name: "", email: "", role: "STUDENT" }); await loadDashboard();
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível criar o convite."); }
    finally { setBusy(false); }
  }
  async function changeUserStatus(target: User, status: Status) {
    setBusy(true); setError(""); setNotice("");
    try { await request("/api/admin/users/" + target.id + "/status", { method: "PATCH", body: JSON.stringify({ status }) }); setNotice("Situação de " + target.name + " atualizada."); await loadDashboard(); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível alterar a situação."); }
    finally { setBusy(false); }
  }
  async function createCourse(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const result = await request<{ course: Course }>("/api/academic/courses", { method: "POST", body: JSON.stringify(courseForm) });
      setCourseForm({ title: "", description: "" }); setSelectedCourseId(result.course.id); setNotice("Curso cadastrado como rascunho."); await loadDashboard();
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível cadastrar o curso."); }
    finally { setBusy(false); }
  }
  async function updateCourseStatus(course: Course, status: CourseStatus) {
    setBusy(true); setError(""); setNotice("");
    try { await request("/api/academic/courses/" + course.id, { method: "PATCH", body: JSON.stringify({ status }) }); setNotice("Situação do curso " + course.title + " atualizada."); await loadDashboard(); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível atualizar o curso."); }
    finally { setBusy(false); }
  }
  async function createSubject(event: FormEvent) {
    event.preventDefault(); if (!selectedCourseId) return; setBusy(true); setError(""); setNotice("");
    try {
      await request("/api/academic/courses/" + selectedCourseId + "/subjects", { method: "POST", body: JSON.stringify(subjectForm) });
      setSubjectForm({ title: "", description: "" }); setNotice("Disciplina adicionada ao curso."); await loadSubjects(selectedCourseId); await loadDashboard();
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível cadastrar a disciplina."); }
    finally { setBusy(false); }
  }
  async function deleteSubject(subject: Subject) {
    if (!window.confirm("Excluir a disciplina " + subject.title + "?")) return;
    setBusy(true); setError(""); setNotice("");
    try { await request("/api/academic/subjects/" + subject.id, { method: "DELETE" }); setNotice("Disciplina excluída."); await loadSubjects(selectedCourseId); await loadDashboard(); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível excluir a disciplina."); }
    finally { setBusy(false); }
  }
  async function createClass(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      await request("/api/academic/classes", { method: "POST", body: JSON.stringify({
        ...classForm, subjectId: classForm.subjectId || null, teacherId: classForm.teacherId || null,
        startsAt: classForm.startsAt ? new Date(classForm.startsAt).toISOString() : null,
        endsAt: classForm.endsAt ? new Date(classForm.endsAt).toISOString() : null,
      }) });
      setClassForm({ name: "", courseId: "", subjectId: "", teacherId: "", startsAt: "", endsAt: "" }); setNotice("Turma criada com sucesso."); await loadDashboard();
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível criar a turma."); }
    finally { setBusy(false); }
  }
  async function createEnrollment(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      await request("/api/academic/enrollments", { method: "POST", body: JSON.stringify(enrollmentForm) });
      setEnrollmentForm({ studentId: "", classId: "" }); setNotice("Matrícula registrada e ativada."); await loadDashboard();
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível registrar a matrícula."); }
    finally { setBusy(false); }
  }
  async function changeEnrollmentStatus(enrollment: Enrollment, status: EnrollmentStatus) {
    setBusy(true); setError(""); setNotice("");
    try { await request("/api/academic/enrollments/" + enrollment.id, { method: "PATCH", body: JSON.stringify({ status }) }); setNotice("Situação da matrícula atualizada."); await loadDashboard(); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível atualizar a matrícula."); }
    finally { setBusy(false); }
  }

  if (loading) return <main className="loading-screen"><div className="brand-mark">V</div><p>Preparando seu ambiente IVED...</p></main>;

  if (!user && activationToken) return (
    <main className="login-layout">
      <section className="login-brand-panel"><a className="brand brand-light" href="/"><span className="brand-mark">V</span><span><strong>IVED</strong><small>INSTITUTO VOCARE</small></span></a><div className="login-message"><span className="eyebrow">PRIMEIRO ACESSO</span><h1>Ative sua conta.</h1><p>Defina uma senha pessoal para começar sua jornada no ambiente acadêmico IVED.</p></div><small className="panel-foot">CONHECIMENTO • FORMAÇÃO • DESENVOLVIMENTO</small></section>
      <section className="login-form-panel"><form className="login-form" onSubmit={handleActivation}><span className="eyebrow">SEGURANÇA DA CONTA</span><h2>Crie sua senha.</h2><p>Use uma senha com pelo menos 12 caracteres.</p>{activationMessage && <div className={activationMessage.startsWith("Conta ativada") ? "alert alert-success" : "alert alert-error"} role="status">{activationMessage}</div>}<label>Nova senha<input required minLength={12} maxLength={128} type="password" value={activationPassword} onChange={(e) => setActivationPassword(e.target.value)} autoComplete="new-password" /></label><label>Confirme a senha<input required minLength={12} maxLength={128} type="password" value={activationConfirm} onChange={(e) => setActivationConfirm(e.target.value)} autoComplete="new-password" /></label><button className="button button-primary button-wide" disabled={busy}>{busy ? "Ativando..." : "Ativar minha conta"} <span>→</span></button><a className="back-link" href="/">Voltar ao portal</a></form></section>
    </main>
  );

  if (!user) return (
    <main className="login-layout">
      <section className="login-brand-panel"><a className="brand brand-light" href="/"><span className="brand-mark">V</span><span><strong>IVED</strong><small>INSTITUTO VOCARE</small></span></a><div className="login-message"><span className="eyebrow">INSTITUTO VOCARE DE EDUCAÇÃO E DESENVOLVIMENTO</span><h1>Conhecimento que abre caminhos.</h1><p>Um ambiente integrado para aprender, ensinar e desenvolver novas possibilidades.</p></div><small className="panel-foot">EDUCAÇÃO • DESENVOLVIMENTO • EXCELÊNCIA</small></section>
      <section className="login-form-panel"><form className="login-form" onSubmit={handleLogin}><span className="eyebrow">AMBIENTE ACADÊMICO</span><h2>Bem-vindo de volta.</h2><p>Informe seus dados para acessar o portal.</p>{loginNotice && <div className="alert alert-success" role="status">{loginNotice}</div>}{loginError && <div className="alert alert-error" role="alert">{loginError}</div>}<label>Identificador da instituição<input required value={login.institutionSlug} onChange={(e) => setLogin({ ...login, institutionSlug: e.target.value })} placeholder="ex.: instituto-vocare" autoComplete="organization" /></label><label>E-mail<input required type="email" value={login.email} onChange={(e) => setLogin({ ...login, email: e.target.value })} placeholder="seuemail@exemplo.com" autoComplete="username" /></label><label>Senha<input required type="password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} placeholder="Sua senha" autoComplete="current-password" /></label><button className="button button-primary button-wide" disabled={busy}>{busy ? "Acessando..." : "Entrar no portal"} <span>→</span></button><a className="back-link" href="/">← Voltar ao site institucional</a></form></section>
    </main>
  );

  if (!canManageAcademic) return <LearningEnvironment user={user} onLogout={handleLogout} />;

  const pageTitles: Record<Section, string> = { overview: "Visão geral", users: "Usuários e acessos", courses: "Cursos e disciplinas", classes: "Turmas", enrollments: "Matrículas", learning: "Ambiente de aprendizagem", tutorQuality: "Inteligência e qualidade do TutorIA", performance: "Desempenho e acompanhamento acadêmico" };
  const activeStudents = people.filter((person) => person.role === "STUDENT");
  const activeTeachers = people.filter((person) => person.role === "TEACHER");
  const subjectsForClass = classForm.courseId === selectedCourseId ? subjects : [];

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <a className="brand" href="/"><span className="brand-mark">V</span><span><strong>IVED</strong><small>INSTITUTO VOCARE</small></span></a>
        <div className="side-label">GESTÃO INSTITUCIONAL</div>
        {isAdmin && <button className={section === "overview" ? "nav-item active" : "nav-item"} onClick={() => setSection("overview")}><span>◫</span> Visão geral</button>}
        {isAdmin && <button className={section === "users" ? "nav-item active" : "nav-item"} onClick={() => setSection("users")}><span>♙</span> Usuários e acessos</button>}
        <div className="side-label side-label-spaced">GESTÃO ACADÊMICA</div>
        <button className={section === "courses" ? "nav-item active" : "nav-item"} onClick={() => setSection("courses")}><span>▤</span> Cursos e disciplinas</button>
        <button className={section === "classes" ? "nav-item active" : "nav-item"} onClick={() => setSection("classes")}><span>▦</span> Turmas</button>
        <button className={section === "enrollments" ? "nav-item active" : "nav-item"} onClick={() => setSection("enrollments")}><span>◇</span> Matrículas</button>
        <div className="side-label side-label-spaced">ENSINO</div>
        <button className={section === "learning" ? "nav-item active" : "nav-item"} onClick={() => setSection("learning")}><span>▣</span> Ambiente de aprendizagem</button>
        {user.role !== "STUDENT" && <button className={section === "tutorQuality" ? "nav-item active" : "nav-item"} onClick={() => setSection("tutorQuality")}><span>◉</span> Qualidade do TutorIA</button>}
        <button className={section === "performance" ? "nav-item active" : "nav-item"} onClick={() => setSection("performance")}><span>▤</span> Desempenho acadêmico</button>
        <div className="sidebar-bottom"><div className="profile-mini"><span className="avatar">{initials}</span><div><strong>{user.name}</strong><small>{roleNames[user.role]}</small></div></div><button className="logout-button" onClick={handleLogout} disabled={busy}>↗ Sair</button></div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar"><div><span className="eyebrow">INSTITUTO VOCARE</span><strong>Portal administrativo e acadêmico</strong></div><div className="top-user"><span className="avatar">{initials}</span><span>{user.name}</span></div></header>
        <div className="content-wrap">
          <div className="page-title-row"><div><span className="eyebrow">IVED • GESTÃO INSTITUCIONAL</span><h1>{pageTitles[section]}</h1><p>{section === "overview" ? "Acompanhe os principais indicadores da instituição." : section === "users" ? "Gerencie perfis, convites e permissões." : section === "tutorQuality" ? "Monitore o desempenho, a fundamentação e a confiabilidade do TutorIA." : section === "performance" ? "Acompanhe boletins, médias, progresso e certificação." : "Cadastre e acompanhe a estrutura acadêmica da instituição."}</p></div><button className="button button-outline" onClick={() => void loadDashboard()} disabled={busy}>↻ Atualizar</button></div>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {notice && <div className="alert alert-success" role="status">{notice}</div>}

          {section === "learning" && <LearningEnvironment user={user} onLogout={handleLogout} embedded />}
          {section === "tutorQuality" && <TutorQualityDashboard classes={classes} />}
          {section === "performance" && <AcademicPerformanceDashboard user={user} />}

          {section === "overview" && isAdmin && <>
            <div className="metric-grid">{[["Alunos", overview?.students, "♙"], ["Professores", overview?.teachers, "▣"], ["Cursos", overview?.courses, "▤"], ["Turmas", overview?.classes, "▦"]].map(([label, value, icon]) => <article className="metric-card" key={String(label)}><span className="metric-icon">{icon}</span><span>{label}</span><strong>{value ?? "—"}</strong><small>Cadastros na instituição</small></article>)}</div>
            <div className="dashboard-lower"><section className="panel"><div className="panel-heading"><div><span className="eyebrow">ACESSOS</span><h2>Matrículas ativas</h2></div><span className="panel-symbol">↗</span></div><strong className="large-number">{overview?.activeEnrollments ?? "—"}</strong><p>Vínculos acadêmicos ativos em turmas.</p></section><section className="panel"><div className="panel-heading"><div><span className="eyebrow">GESTÃO</span><h2>Estrutura acadêmica</h2></div></div><p>Gerencie cursos, disciplinas, turmas e vínculos dos alunos.</p><button className="button button-primary" onClick={() => setSection("courses")}>Abrir cursos e disciplinas <span>→</span></button></section></div>
          </>}

          {section === "users" && isAdmin && <div className="users-layout">
            <section className="panel invite-panel"><div className="panel-heading"><div><span className="eyebrow">NOVO ACESSO</span><h2>Convidar usuário</h2></div></div><p>O usuário receberá um convite para definir sua própria senha.</p>
              <form onSubmit={handleInvite}><label>Nome completo<input required minLength={3} maxLength={120} value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} /></label><label>E-mail<input required type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} /></label><label>Perfil<select value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value as Role })}><option value="STUDENT">Aluno</option><option value="TEACHER">Professor</option><option value="SECRETARY">Secretaria</option><option value="COORDINATOR">Coordenação</option></select></label><button className="button button-primary button-wide" disabled={busy}>Criar convite <span>→</span></button></form>
              {invitationUrl && <div className="invite-link-box"><strong>Link de ativação</strong><input readOnly value={invitationUrl} onFocus={(e) => e.currentTarget.select()} /><button className="button button-outline button-wide" onClick={() => void navigator.clipboard.writeText(invitationUrl)}>Copiar link</button></div>}
            </section>
            <section className="panel directory-panel"><div className="panel-heading"><div><span className="eyebrow">BASE INSTITUCIONAL</span><h2>Usuários cadastrados</h2></div><span className="count-pill">{users.length}</span></div><div className="table-scroll"><table><thead><tr><th>Usuário</th><th>Perfil</th><th>Situação</th><th>Ação</th></tr></thead><tbody>{users.map((person) => <tr key={person.id}><td><strong>{person.name}</strong><small>{person.email}</small></td><td>{roleNames[person.role]}</td><td><span className={"status status-" + person.status.toLowerCase()}>{statusNames[person.status]}</span></td><td>{person.status === "INVITED" ? <span className="muted-action">Aguardando ativação</span> : <select aria-label={"Situação de " + person.name} value={person.status} disabled={busy || person.role === "ADMIN" || person.role === "SUPER_ADMIN"} onChange={(e) => void changeUserStatus(person, e.target.value as Status)}><option value="ACTIVE">Ativo</option><option value="SUSPENDED">Suspender</option><option value="DISABLED">Desativar</option></select>}</td></tr>)}</tbody></table>{users.length === 0 && <p className="empty-state">Nenhum usuário cadastrado ainda.</p>}</div></section>
          </div>}

          {section === "courses" && <div className="academic-grid">
            <section className="panel invite-panel"><div className="panel-heading"><div><span className="eyebrow">CATÁLOGO ACADÊMICO</span><h2>Novo curso</h2></div></div><form onSubmit={createCourse}><label>Nome do curso<input required minLength={3} maxLength={160} value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} placeholder="Ex.: Teologia Sistemática" /></label><label>Descrição<textarea rows={4} maxLength={4000} value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} placeholder="Apresentação e objetivos do curso" /></label><button className="button button-primary button-wide" disabled={busy}>Cadastrar curso <span>→</span></button></form></section>
            <section className="panel"><div className="panel-heading"><div><span className="eyebrow">CURSOS DA INSTITUIÇÃO</span><h2>Catálogo de cursos</h2></div><span className="count-pill">{courses.length}</span></div><div className="table-scroll"><table><thead><tr><th>Curso</th><th>Disciplinas</th><th>Turmas</th><th>Situação</th></tr></thead><tbody>{courses.map((course) => <tr key={course.id}><td><button className="text-action" onClick={() => setSelectedCourseId(course.id)}>{course.title}</button><small>{course.slug}</small></td><td>{course._count?.subjects ?? 0}</td><td>{course._count?.classes ?? 0}</td><td><select value={course.status} disabled={busy} onChange={(e) => void updateCourseStatus(course, e.target.value as CourseStatus)}><option value="DRAFT">Rascunho</option><option value="PUBLISHED">Publicado</option><option value="ARCHIVED">Arquivado</option></select></td></tr>)}</tbody></table>{courses.length === 0 && <p className="empty-state">Nenhum curso cadastrado. Crie o primeiro curso.</p>}</div></section>
            <section className="panel subject-panel"><div className="panel-heading"><div><span className="eyebrow">MATRIZ CURRICULAR</span><h2>Disciplinas do curso</h2></div></div><label>Selecione o curso<select value={selectedCourseId} onChange={(e) => setSelectedCourseId(e.target.value)}><option value="">Selecione...</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
              {selectedCourseId && <><form className="inline-form" onSubmit={createSubject}><label>Nome da disciplina<input required minLength={2} maxLength={160} value={subjectForm.title} onChange={(e) => setSubjectForm({ ...subjectForm, title: e.target.value })} placeholder="Ex.: Introdução à Teologia" /></label><label>Descrição<input maxLength={3000} value={subjectForm.description} onChange={(e) => setSubjectForm({ ...subjectForm, description: e.target.value })} placeholder="Ementa resumida (opcional)" /></label><button className="button button-primary" disabled={busy}>Adicionar disciplina</button></form><div className="subject-list">{subjects.map((subject) => <div className="subject-row" key={subject.id}><div><strong>{subject.position + 1}. {subject.title}</strong><small>{subject.description || "Sem descrição"} • {subject._count?.classes ?? 0} turma(s)</small></div><button className="small-danger" disabled={busy || (subject._count?.classes ?? 0) > 0} onClick={() => void deleteSubject(subject)}>Excluir</button></div>)}{subjects.length === 0 && <p className="empty-state">Nenhuma disciplina vinculada a este curso.</p>}</div></>}
            </section>
          </div>}

          {section === "classes" && <div className="academic-grid">
            <section className="panel invite-panel"><div className="panel-heading"><div><span className="eyebrow">OFERTA ACADÊMICA</span><h2>Nova turma</h2></div></div><form onSubmit={createClass}><label>Nome da turma<input required minLength={2} maxLength={140} value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} placeholder="Ex.: Turma 2027.1" /></label><label>Curso<select required value={classForm.courseId} onChange={(e) => { setClassForm({ ...classForm, courseId: e.target.value, subjectId: "" }); setSelectedCourseId(e.target.value); }}><option value="">Selecione o curso</option>{courses.filter((course) => course.status !== "ARCHIVED").map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label><label>Disciplina (opcional)<select value={classForm.subjectId} onChange={(e) => setClassForm({ ...classForm, subjectId: e.target.value })}><option value="">Sem disciplina específica</option>{subjectsForClass.map((subject) => <option key={subject.id} value={subject.id}>{subject.title}</option>)}</select></label><label>Professor responsável<select value={classForm.teacherId} onChange={(e) => setClassForm({ ...classForm, teacherId: e.target.value })}><option value="">A definir</option>{activeTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></label><div className="form-two"><label>Início<input type="datetime-local" value={classForm.startsAt} onChange={(e) => setClassForm({ ...classForm, startsAt: e.target.value })} /></label><label>Término<input type="datetime-local" value={classForm.endsAt} onChange={(e) => setClassForm({ ...classForm, endsAt: e.target.value })} /></label></div><button className="button button-primary button-wide" disabled={busy || courses.filter((course) => course.status !== "ARCHIVED").length === 0}>Criar turma <span>→</span></button></form></section>
            <section className="panel"><div className="panel-heading"><div><span className="eyebrow">TURMAS CADASTRADAS</span><h2>Oferta de turmas</h2></div><span className="count-pill">{classes.length}</span></div><div className="table-scroll"><table><thead><tr><th>Turma</th><th>Curso / disciplina</th><th>Professor</th><th>Alunos</th></tr></thead><tbody>{classes.map((group) => <tr key={group.id}><td><strong>{group.name}</strong><small>{group.startsAt ? new Date(group.startsAt).toLocaleDateString("pt-BR") : "Data não definida"}</small></td><td>{group.course.title}<small>{group.subject?.title ?? "Sem disciplina específica"}</small></td><td>{group.teacher?.name ?? "A definir"}</td><td>{group._count?.enrollments ?? 0}</td></tr>)}</tbody></table>{classes.length === 0 && <p className="empty-state">Nenhuma turma criada até o momento.</p>}</div></section>
          </div>}

          {section === "enrollments" && <div className="academic-grid">
            <section className="panel invite-panel"><div className="panel-heading"><div><span className="eyebrow">VÍNCULO ACADÊMICO</span><h2>Nova matrícula</h2></div></div><p>Somente alunos com conta ativa e turmas da própria instituição podem ser vinculados.</p><form onSubmit={createEnrollment}><label>Aluno<select required value={enrollmentForm.studentId} onChange={(e) => setEnrollmentForm({ ...enrollmentForm, studentId: e.target.value })}><option value="">Selecione o aluno</option>{activeStudents.map((student) => <option key={student.id} value={student.id}>{student.name} — {student.email}</option>)}</select></label><label>Turma<select required value={enrollmentForm.classId} onChange={(e) => setEnrollmentForm({ ...enrollmentForm, classId: e.target.value })}><option value="">Selecione a turma</option>{classes.map((group) => <option key={group.id} value={group.id}>{group.name} — {group.course.title}</option>)}</select></label><button className="button button-primary button-wide" disabled={busy || !activeStudents.length || !classes.length}>Registrar matrícula <span>→</span></button></form></section>
            <section className="panel"><div className="panel-heading"><div><span className="eyebrow">REGISTROS ACADÊMICOS</span><h2>Matrículas</h2></div><span className="count-pill">{enrollments.length}</span></div><div className="table-scroll"><table><thead><tr><th>Aluno</th><th>Turma / curso</th><th>Data</th><th>Situação</th></tr></thead><tbody>{enrollments.map((enrollment) => <tr key={enrollment.id}><td><strong>{enrollment.student.name}</strong><small>{enrollment.student.email}</small></td><td>{enrollment.class.name}<small>{enrollment.class.course.title}</small></td><td>{new Date(enrollment.enrolledAt).toLocaleDateString("pt-BR")}</td><td><select value={enrollment.status} disabled={busy} onChange={(e) => void changeEnrollmentStatus(enrollment, e.target.value as EnrollmentStatus)}><option value="PENDING">Pendente</option><option value="ACTIVE">Ativa</option><option value="COMPLETED">Concluída</option><option value="CANCELLED">Cancelada</option></select></td></tr>)}</tbody></table>{enrollments.length === 0 && <p className="empty-state">Nenhuma matrícula registrada.</p>}</div></section>
          </div>}
        </div>
        <footer className="admin-footer">IVED — Instituto Vocare de Educação e Desenvolvimento <span>Ambiente administrativo e acadêmico</span></footer>
      </main>
    </div>
  );
}
