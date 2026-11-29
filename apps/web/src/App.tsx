import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type Role = "SUPER_ADMIN" | "ADMIN" | "SECRETARY" | "COORDINATOR" | "TEACHER" | "STUDENT";
type Status = "INVITED" | "ACTIVE" | "SUSPENDED" | "DISABLED";
type User = { id: string; name: string; email: string; role: Role; status: Status; createdAt: string; lastLoginAt: string | null };
type Identity = { id: string; name: string; email: string; role: Role; institutionId: string };
type Overview = { students: number; teachers: number; courses: number; classes: number; activeEnrollments: number };
const API = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
const roleNames: Record<Role, string> = { SUPER_ADMIN: "Superadministrador", ADMIN: "Administrador", SECRETARY: "Secretaria", COORDINATOR: "Coordenação", TEACHER: "Professor", STUDENT: "Aluno" };
const statusNames: Record<Status, string> = { INVITED: "Convite pendente", ACTIVE: "Ativo", SUSPENDED: "Suspenso", DISABLED: "Desativado" };

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...init, credentials: "include",
    headers: { "Content-Type": "application/json", ...init.headers },
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Não foi possível concluir a solicitação.");
  return data as T;
}

export default function App() {
  const [user, setUser] = useState<Identity | null>(null);
  const [loading, setLoading] = useState(true);
  const [login, setLogin] = useState({ institutionSlug: "", email: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [loginNotice, setLoginNotice] = useState("");
  const activationToken = new URLSearchParams(window.location.search).get("token");
  const [activationPassword, setActivationPassword] = useState("");
  const [activationConfirm, setActivationConfirm] = useState("");
  const [activationMessage, setActivationMessage] = useState("");
  const [section, setSection] = useState<"overview" | "users">("overview");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [invite, setInvite] = useState({ name: "", email: "", role: "STUDENT" as Role });
  const [invitationUrl, setInvitationUrl] = useState("");

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const initials = useMemo(() => user?.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() ?? "IV", [user]);

  const loadDashboard = useCallback(async () => {
    if (!user || !isAdmin) return;
    setError("");
    try {
      const [summary, directory] = await Promise.all([
        request<Overview>("/api/admin/overview"),
        request<{ users: User[] }>("/api/admin/users"),
      ]);
      setOverview(summary);
      setUsers(directory.users);
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao carregar o painel."); }
  }, [user, isAdmin]);

  useEffect(() => {
    request<{ user: Identity }>("/api/auth/me").then((data) => setUser(data.user)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);
  useEffect(() => { if (user && isAdmin) void loadDashboard(); }, [user, isAdmin, loadDashboard]);

  async function handleActivation(event: FormEvent) {
    event.preventDefault(); setBusy(true); setActivationMessage("");
    if (activationPassword !== activationConfirm) { setActivationMessage("As senhas informadas não coincidem."); setBusy(false); return; }
    try {
      await request("/api/auth/activate", { method: "POST", body: JSON.stringify({ token: activationToken, password: activationPassword }) });
      window.history.replaceState({}, "", window.location.pathname);
      setActivationMessage("Conta ativada com sucesso. Agora entre com seu e-mail e a nova senha.");
      setLoginNotice("Conta ativada com sucesso. Entre com seu e-mail e a senha que acabou de criar.");
      setLogin((current) => ({ ...current, password: "" }));
    } catch (e) { setActivationMessage(e instanceof Error ? e.message : "Não foi possível ativar a conta."); }
    finally { setBusy(false); }
  }

  async function handleLogin(event: FormEvent) {
    event.preventDefault(); setBusy(true); setLoginError("");
    try {
      const data = await request<{ user: Identity }>("/api/auth/login", { method: "POST", body: JSON.stringify(login) });
      setUser(data.user);
    } catch (e) { setLoginError(e instanceof Error ? e.message : "Não foi possível entrar."); }
    finally { setBusy(false); }
  }
  async function handleLogout() {
    setBusy(true);
    try { await request("/api/auth/logout", { method: "POST" }); setUser(null); setOverview(null); setUsers([]); }
    catch (e) { setError(e instanceof Error ? e.message : "Falha ao sair."); }
    finally { setBusy(false); }
  }
  async function handleInvite(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice(""); setInvitationUrl("");
    try {
      const result = await request<{ invitation: { token: string; expiresAt: string } }>("/api/admin/users", { method: "POST", body: JSON.stringify(invite) });
      const url = `${window.location.origin}/ativar-conta?token=${encodeURIComponent(result.invitation.token)}`;
      setInvitationUrl(url);
      setNotice("Convite criado. Copie o link e encaminhe ao usuário; o envio automático de e-mail ainda não está integrado.");
      setInvite({ name: "", email: "", role: "STUDENT" });
      await loadDashboard();
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível criar o convite."); }
    finally { setBusy(false); }
  }
  async function changeStatus(target: User, status: Status) {
    setBusy(true); setError(""); setNotice("");
    try {
      await request(`/api/admin/users/${target.id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      setNotice(`Situação de ${target.name} atualizada.`);
      await loadDashboard();
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível alterar a situação."); }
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
      <section className="login-brand-panel">
        <a className="brand brand-light" href="/"><span className="brand-mark">V</span><span><strong>IVED</strong><small>INSTITUTO VOCARE</small></span></a>
        <div className="login-message"><span className="eyebrow">INSTITUTO VOCARE DE EDUCAÇÃO E DESENVOLVIMENTO</span><h1>Conhecimento que abre caminhos.</h1><p>Um ambiente integrado para aprender, ensinar e desenvolver novas possibilidades.</p></div>
        <small className="panel-foot">EDUCAÇÃO • DESENVOLVIMENTO • EXCELÊNCIA</small>
      </section>
      <section className="login-form-panel">
        <form className="login-form" onSubmit={handleLogin}>
          <span className="eyebrow">AMBIENTE ACADÊMICO</span><h2>Bem-vindo de volta.</h2><p>Informe seus dados para acessar o portal.</p>
          {loginNotice && <div className="alert alert-success" role="status">{loginNotice}</div>}{loginError && <div className="alert alert-error" role="alert">{loginError}</div>}
          <label>Identificador da instituição<input required value={login.institutionSlug} onChange={(e) => setLogin({ ...login, institutionSlug: e.target.value })} placeholder="ex.: instituto-vocare" autoComplete="organization" /></label>
          <label>E-mail<input required type="email" value={login.email} onChange={(e) => setLogin({ ...login, email: e.target.value })} placeholder="seuemail@exemplo.com" autoComplete="username" /></label>
          <label>Senha<input required type="password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} placeholder="Sua senha" autoComplete="current-password" /></label>
          <button className="button button-primary button-wide" disabled={busy}>{busy ? "Acessando..." : "Entrar no portal"} <span>→</span></button>
          <a className="back-link" href="/">← Voltar ao site institucional</a>
        </form>
      </section>
    </main>
  );

  if (!isAdmin) return (
    <main className="access-denied"><div className="brand-mark">V</div><span className="eyebrow">PORTAL IVED</span><h1>Olá, {user.name.split(" ")[0]}.</h1><p>Sua sessão está ativa. O ambiente específico para o perfil <strong>{roleNames[user.role]}</strong> está em desenvolvimento.</p><button className="button button-primary" onClick={handleLogout} disabled={busy}>Sair do portal</button></main>
  );

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <a className="brand" href="/"><span className="brand-mark">V</span><span><strong>IVED</strong><small>INSTITUTO VOCARE</small></span></a>
        <div className="side-label">GESTÃO INSTITUCIONAL</div>
        <button className={section === "overview" ? "nav-item active" : "nav-item"} onClick={() => setSection("overview")}><span>◫</span> Visão geral</button>
        <button className={section === "users" ? "nav-item active" : "nav-item"} onClick={() => setSection("users")}><span>♙</span> Usuários e acessos</button>
        <div className="side-label side-label-spaced">ACADÊMICO</div>
        <div className="nav-item nav-disabled"><span>▤</span> Cursos <small>EM BREVE</small></div>
        <div className="nav-item nav-disabled"><span>▦</span> Turmas <small>EM BREVE</small></div>
        <div className="nav-item nav-disabled"><span>◇</span> Matrículas <small>EM BREVE</small></div>
        <div className="sidebar-bottom"><div className="profile-mini"><span className="avatar">{initials}</span><div><strong>{user.name}</strong><small>{roleNames[user.role]}</small></div></div><button className="logout-button" onClick={handleLogout} disabled={busy}>↗ Sair</button></div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar"><div><span className="eyebrow">INSTITUTO VOCARE</span><strong>Portal administrativo</strong></div><div className="top-user"><span className="avatar">{initials}</span><span>{user.name}</span></div></header>
        <div className="content-wrap">
          <div className="page-title-row"><div><span className="eyebrow">{section === "overview" ? "ACOMPANHAMENTO INSTITUCIONAL" : "CONTROLE DE ACESSO"}</span><h1>{section === "overview" ? "Visão geral" : "Usuários e acessos"}</h1><p>{section === "overview" ? "Acompanhe os principais indicadores da instituição." : "Gerencie os perfis, convites e permissões de acesso."}</p></div><button className="button button-outline" onClick={() => void loadDashboard()} disabled={busy}>↻ Atualizar</button></div>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {notice && <div className="alert alert-success" role="status">{notice}</div>}
          {section === "overview" && <>
            <div className="metric-grid">
              {[["Alunos", overview?.students, "♙"], ["Professores", overview?.teachers, "▣"], ["Cursos", overview?.courses, "▤"], ["Turmas", overview?.classes, "▦"]].map(([label, value, icon]) => <article className="metric-card" key={String(label)}><span className="metric-icon">{icon}</span><span>{label}</span><strong>{value ?? "—"}</strong><small>Cadastros na instituição</small></article>)}
            </div>
            <div className="dashboard-lower">
              <section className="panel"><div className="panel-heading"><div><span className="eyebrow">ACESSOS</span><h2>Matrículas ativas</h2></div><span className="panel-symbol">↗</span></div><strong className="large-number">{overview?.activeEnrollments ?? "—"}</strong><p>Vínculos acadêmicos ativos em turmas.</p></section>
              <section className="panel"><div className="panel-heading"><div><span className="eyebrow">GESTÃO</span><h2>Acesso rápido</h2></div></div><p>Administre os acessos de alunos, professores e equipe institucional.</p><button className="button button-primary" onClick={() => setSection("users")}>Gerenciar usuários <span>→</span></button></section>
            </div>
            <section className="panel note-panel"><span className="eyebrow">PRÓXIMAS ETAPAS</span><h2>Estrutura acadêmica em expansão</h2><p>Os módulos de cursos, disciplinas, turmas, matrículas e auditoria serão habilitados após a implementação de seus serviços e regras de negócio.</p></section>
          </>}
          {section === "users" && <div className="users-layout">
            <section className="panel invite-panel"><div className="panel-heading"><div><span className="eyebrow">NOVO ACESSO</span><h2>Convidar usuário</h2></div></div><p>O usuário receberá um convite para definir sua própria senha.</p>
              <form onSubmit={handleInvite}><label>Nome completo<input required minLength={3} maxLength={120} value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} /></label><label>E-mail<input required type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} /></label><label>Perfil<select value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value as Role })}><option value="STUDENT">Aluno</option><option value="TEACHER">Professor</option><option value="SECRETARY">Secretaria</option><option value="COORDINATOR">Coordenação</option></select></label><button className="button button-primary button-wide" disabled={busy}>Criar convite <span>→</span></button></form>
              {invitationUrl && <div className="invite-link-box"><strong>Link de ativação</strong><input readOnly value={invitationUrl} onFocus={(e) => e.currentTarget.select()} /><button className="button button-outline button-wide" onClick={() => void navigator.clipboard.writeText(invitationUrl)}>Copiar link</button></div>}
            </section>
            <section className="panel directory-panel"><div className="panel-heading"><div><span className="eyebrow">BASE INSTITUCIONAL</span><h2>Usuários cadastrados</h2></div><span className="count-pill">{users.length}</span></div><div className="table-scroll"><table><thead><tr><th>Usuário</th><th>Perfil</th><th>Situação</th><th>Ação</th></tr></thead><tbody>{users.map((person) => <tr key={person.id}><td><strong>{person.name}</strong><small>{person.email}</small></td><td>{roleNames[person.role]}</td><td><span className={`status status-${person.status.toLowerCase()}`}>{statusNames[person.status]}</span></td><td>{person.status === "INVITED" ? <span className="muted-action">Aguardando ativação</span> : <select aria-label={`Situação de ${person.name}`} value={person.status} disabled={busy || person.role === "ADMIN" || person.role === "SUPER_ADMIN"} onChange={(e) => void changeStatus(person, e.target.value as Status)}><option value="ACTIVE">Ativo</option><option value="SUSPENDED">Suspender</option><option value="DISABLED">Desativar</option></select>}</td></tr>)}</tbody></table>{users.length === 0 && <p className="empty-state">Nenhum usuário cadastrado ainda.</p>}</div></section>
          </div>}
        </div>
        <footer className="admin-footer">IVED — Instituto Vocare de Educação e Desenvolvimento <span>Ambiente administrativo</span></footer>
      </main>
    </div>
  );
}
