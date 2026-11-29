import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  CreditCard,
  Download,
  History,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  Megaphone,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Unlock,
  Users,
  Webhook
} from 'lucide-react';
import type { AuthUser, FaturaItem, IssuedDocumentItem } from '../types';
import { apiFetch, formatBRL, formatDateBR, getBillingTypeLabel, getInvoiceStatusLabel } from '../utils/api';
import { downloadOfficialDocumentPdf } from '../utils/pdfGenerator';
import { AIAgentPanel } from './AIAgentPanel';
import { IvedLogo } from './IvedLogo';
import { PixCheckoutModal } from './PixCheckoutModal';
import { SupportTicketsPanel } from './SupportTicketsPanel';

interface AdminPortalProps {
  user: AuthUser;
  onSetupReopened?: () => void;
}

type AdminTab = 'overview' | 'academic' | 'ai_agent' | 'enrollments' | 'financial' | 'documents' | 'requests' | 'audit';

export const AdminPortal: React.FC<AdminPortalProps> = ({ user, onSetupReopened }) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [dash, setDash] = useState<any>(null);
  const [fin, setFin] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Forms
  const [newCourse, setNewCourse] = useState({
    title: '',
    area: 'Teológica',
    modality: 'Curso Livre',
    workloadHours: 30,
    syllabus: '',
    totalPriceReais: 197,
    installmentCount: 3,
    allowsSingle: true,
    allowsRecurring: true
  });
  const [newCohort, setNewCohort] = useState({
    courseId: 0,
    name: '',
    startDate: '2026-09-01',
    endDate: '2027-08-30',
    status: 'aberta'
  });
  const [newDisc, setNewDisc] = useState({
    cohortId: 0,
    professorId: 0,
    title: '',
    workloadHours: 60,
    syllabus: ''
  });
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'professor',
    specialty: ''
  });

  const [invoiceFilter, setInvoiceFilter] = useState<'ALL' | 'OVERDUE' | 'PENDING' | 'PAID'>('ALL');
  const [checkoutFatura, setCheckoutFatura] = useState<FaturaItem | null>(null);
  const [simulatingId, setSimulatingId] = useState<number | null>(null);
  const [activatingEnrollmentId, setActivatingEnrollmentId] = useState<number | null>(null);
  const [passwordInputs, setPasswordInputs] = useState<Record<number, string>>({});
  const [resettingUserId, setResettingUserId] = useState<number | null>(null);
  const [confirmReopenSetup, setConfirmReopenSetup] = useState(false);
  const [reopeningSetup, setReopeningSetup] = useState(false);
  const [broadcastForm, setBroadcastForm] = useState({
    targetType: 'all' as 'all' | 'cohort' | 'student',
    cohortId: 0,
    studentId: 0,
    title: '',
    message: '',
    linkTab: 'overview' as 'overview' | 'classroom' | 'forum' | 'assessments' | 'financial' | 'documents'
  });
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  // Audit Log state
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditCounts, setAuditCounts] = useState<Record<string, number>>({
    all: 0,
    aluno: 0,
    certificado: 0,
    solicitacao: 0,
    sistema: 0
  });
  const [auditCategory, setAuditCategory] = useState<'all' | 'aluno' | 'certificado' | 'solicitacao' | 'sistema'>('all');
  const [auditQuery, setAuditQuery] = useState('');
  const [auditLoading, setAuditLoading] = useState(false);

  const loadAuditLogs = async (
    cat: 'all' | 'aluno' | 'certificado' | 'solicitacao' | 'sistema' = auditCategory,
    q: string = auditQuery
  ) => {
    setAuditLoading(true);
    try {
      const params = new URLSearchParams({ category: cat, limit: '150' });
      if (q.trim()) params.set('q', q.trim());
      const res = await apiFetch<{ logs: any[]; countsByCategory: Record<string, number> }>(
        `/api/admin/audit-logs?${params.toString()}`
      );
      setAuditLogs(res.logs || []);
      if (res.countsByCategory) {
        setAuditCounts(res.countsByCategory);
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar log de auditoria.');
    } finally {
      setAuditLoading(false);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [dRes, fRes] = await Promise.all([apiFetch('/api/admin/dashboard'), apiFetch('/api/admin/financial')]);
      setDash(dRes);
      setFin(fRes);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (tab !== 'audit') return;
    const timer = setTimeout(() => {
      void loadAuditLogs(auditCategory, auditQuery);
    }, 180);
    return () => clearTimeout(timer);
  }, [tab, auditCategory, auditQuery]);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/courses', { method: 'POST', body: JSON.stringify(newCourse) });
      setNewCourse({ ...newCourse, title: '', syllabus: '' });
      setNotice('Curso cadastrado com sucesso.');
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCreateCohort = async (e: React.FormEvent) => {
    e.preventDefault();
    const courseId = newCohort.courseId || dash?.courses?.[0]?.id;
    try {
      await apiFetch('/api/admin/cohorts', { method: 'POST', body: JSON.stringify({ ...newCohort, courseId }) });
      setNewCohort({ ...newCohort, name: '' });
      setNotice('Turma criada com sucesso.');
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCreateDiscipline = async (e: React.FormEvent) => {
    e.preventDefault();
    const cohortId = newDisc.cohortId || dash?.cohorts?.[0]?.id;
    const professors = (dash?.users || []).filter((u: any) => u.role === 'professor');
    const professorId = newDisc.professorId || professors[0]?.id;
    try {
      await apiFetch('/api/admin/disciplines', {
        method: 'POST',
        body: JSON.stringify({ ...newDisc, cohortId, professorId })
      });
      setNewDisc({ ...newDisc, title: '', syllabus: '' });
      setNotice('Disciplina vinculada à turma.');
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(newUser) });
      setNewUser({ name: '', email: '', password: '', role: 'professor', specialty: '' });
      setNotice('Usuário cadastrado.');
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleToggleSetting = async (key: string, value: string) => {
    try {
      await apiFetch('/api/admin/settings', { method: 'PATCH', body: JSON.stringify({ [key]: value }) });
      setNotice('Política institucional atualizada.');
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleToggleEnrollmentBlock = async (enrollmentId: number) => {
    try {
      await apiFetch(`/api/admin/enrollments/${enrollmentId}/toggle-block`, { method: 'POST' });
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleToggleEnrollmentStatus = async (enrollmentId: number) => {
    try {
      await apiFetch(`/api/admin/enrollments/${enrollmentId}/toggle-status`, { method: 'POST' });
      setNotice('Status da matrícula atualizado.');
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleResetUserPassword = async (targetUser: { id: number; name: string; email: string }) => {
    const newPass = passwordInputs[targetUser.id] || '';
    if (newPass.length < 6) {
      setError(`A nova senha para ${targetUser.name} deve ter pelo menos 6 caracteres.`);
      return;
    }
    setResettingUserId(targetUser.id);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ message: string }>(`/api/admin/users/${targetUser.id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ password: newPass })
      });
      setPasswordInputs((prev) => ({ ...prev, [targetUser.id]: '' }));
      setNotice(res.message || `Senha de ${targetUser.email} redefinida.`);
    } catch (err: any) {
      setError(err.message || 'Erro ao redefinir senha.');
    } finally {
      setResettingUserId(null);
    }
  };

  const handleReopenInitialSetup = async () => {
    setReopeningSetup(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch('/api/admin/auth/reopen-setup', { method: 'POST' });
      setConfirmReopenSetup(false);
      onSetupReopened?.();
    } catch (err: any) {
      setError(err.message || 'Não foi possível reabrir a configuração inicial.');
      setReopeningSetup(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingBroadcast(true);
    setError(null);
    setNotice(null);
    try {
      const students = (dash?.users || []).filter((u: any) => u.role === 'aluno');
      const fallbackCohortId = broadcastForm.cohortId || dash?.cohorts?.[0]?.id || 0;
      const fallbackStudentId = broadcastForm.studentId || students?.[0]?.id || 0;
      const res = await apiFetch<{ ok: boolean; sentCount: number; message: string }>(
        '/api/admin/notifications/broadcast',
        {
          method: 'POST',
          body: JSON.stringify({
            targetType: broadcastForm.targetType,
            cohortId: broadcastForm.targetType === 'cohort' ? fallbackCohortId : undefined,
            studentId: broadcastForm.targetType === 'student' ? fallbackStudentId : undefined,
            title: broadcastForm.title,
            message: broadcastForm.message,
            linkTab: broadcastForm.linkTab
          })
        }
      );
      setBroadcastForm((prev) => ({ ...prev, title: '', message: '' }));
      setNotice(res.message || `Aviso enviado para ${res.sentCount} aluno(s).`);
    } catch (err: any) {
      setError(err.message || 'Não foi possível enviar o comunicado aos alunos.');
    } finally {
      setSendingBroadcast(false);
    }
  };

  const handleManualPay = async (faturaId: number) => {
    try {
      await apiFetch(`/api/admin/invoices/${faturaId}/manual-pay`, { method: 'POST' });
      setNotice(`Baixa manual confirmada para a Fatura #${faturaId}.`);
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSimulateWebhook = async (faturaId: number, event: string) => {
    setSimulatingId(faturaId);
    setError(null);
    try {
      await apiFetch('/api/admin/webhooks/simulate', {
        method: 'POST',
        body: JSON.stringify({ faturaId, event })
      });
      setNotice(`Webhook ${event} processado para a Fatura #${faturaId}.`);
      loadAll();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSimulatingId(null);
    }
  };

  const handleActivateRecurring = async (enrollmentId: number) => {
    setActivatingEnrollmentId(enrollmentId);
    setError(null);
    try {
      const res = await apiFetch<{ fatura: FaturaItem; subscriptionId: string }>(
        `/api/enrollments/${enrollmentId}/activate-recurring`,
        {
          method: 'POST',
          body: JSON.stringify({ billingType: 'PIX' })
        }
      );
      setNotice(`Assinatura recorrente Asaas (${res.subscriptionId}) atualizada com QR Code Pix.`);
      setCheckoutFatura(res.fatura);
      loadAll();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActivatingEnrollmentId(null);
    }
  };

  const handleApproveDoc = async (docId: number) => {
    await apiFetch(`/api/admin/documents/${docId}/approve`, { method: 'POST' });
    setNotice('Documento homologado pela Secretaria.');
    loadAll();
  };

  if (loading && !dash) {
    return (
      <div className="mx-auto max-w-[1440px] p-8">
        <div className="h-64 animate-pulse rounded-xl border border-[#E7E2DA] bg-white" />
      </div>
    );
  }

  const filteredInvoices = (fin?.faturas || []).filter((f: FaturaItem) => {
    if (invoiceFilter === 'ALL') return true;
    if (invoiceFilter === 'OVERDUE') return f.status === 'OVERDUE';
    if (invoiceFilter === 'PENDING') return f.status === 'PENDING';
    return f.status === 'RECEIVED' || f.status === 'CONFIRMED';
  });

  const professors = (dash?.users || []).filter((u: any) => u.role === 'professor');

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-6 lg:flex-row lg:px-8">
      <aside className="w-full shrink-0 lg:w-64">
        <div className="rounded-xl border border-[#E7E2DA] bg-white p-4">
          <div className="flex items-center gap-3 border-b border-[#E7E2DA] pb-3">
            <IvedLogo size="xs" framed />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#5E1914]">Secretaria Acadêmica &amp; Admin</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-[#1F2937]">{user.name}</p>
              <p className="truncate text-xs text-[#6B7280]">{user.email}</p>
            </div>
          </div>

          <nav className="mt-3 space-y-1">
            {[
              { id: 'overview' as const, label: 'Painel Geral', icon: LayoutDashboard },
              { id: 'academic' as const, label: 'Cursos, Turmas e Docentes', icon: BookOpen },
              { id: 'ai_agent' as const, label: 'Agente de IA Avaliador', icon: Bot },
              { id: 'enrollments' as const, label: 'Matrículas e Políticas', icon: Users },
              { id: 'financial' as const, label: 'Financeiro & Webhooks Asaas', icon: CreditCard },
              { id: 'documents' as const, label: 'Secretaria Digital', icon: Award },
              { id: 'requests' as const, label: 'Chamados & Fale Conosco', icon: LifeBuoy },
              { id: 'audit' as const, label: 'Log de Auditoria', icon: History }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                    tab === item.id
                      ? 'bg-[#5E1914] text-white'
                      : 'text-[#374151] hover:bg-[#F9F8F6] hover:text-[#5E1914]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      <main className="min-w-0 flex-1 space-y-6">
        {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
        {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

        {/* TAB: OVERVIEW */}
        {tab === 'overview' && dash && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold text-[#5E1914] uppercase">Gestão Institucional IVED</p>
                <h1 className="font-display text-3xl font-semibold text-[#1F2937]">Painel da Secretaria</h1>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTab('academic')}
                  className="rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#45110D]"
                >
                  + Novo Curso / Turma
                </button>
                <button
                  type="button"
                  onClick={() => setTab('enrollments')}
                  className="rounded-lg border border-[#D6CFC4] bg-white px-4 py-2 text-xs font-semibold text-[#1F2937] hover:border-[#5E1914]"
                >
                  Senhas e Matrículas
                </button>
                <button
                  type="button"
                  onClick={() => setTab('financial')}
                  className="rounded-lg border border-[#D6CFC4] bg-white px-4 py-2 text-xs font-semibold text-[#1F2937] hover:border-[#5E1914]"
                >
                  Webhooks & Faturas Asaas
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#E7E2DA] bg-white p-5">
                <p className="text-xs font-medium text-[#6B7280]">Alunos Ativos</p>
                <p className="font-mono mt-2 text-3xl font-semibold text-[#1F2937] tabular-nums">
                  {dash.kpis.activeStudents}
                </p>
              </div>
              <div className="rounded-xl border border-[#E7E2DA] bg-white p-5">
                <p className="text-xs font-medium text-[#6B7280]">Receita Recebida</p>
                <p className="font-mono mt-2 text-3xl font-semibold text-emerald-700 tabular-nums">
                  {formatBRL(dash.kpis.receivedTotalCents)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E7E2DA] bg-white p-5">
                <p className="text-xs font-medium text-[#6B7280]">Inadimplência</p>
                <p className="font-mono mt-2 text-3xl font-semibold text-red-700 tabular-nums">
                  {formatBRL(dash.kpis.overdueTotalCents)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E7E2DA] bg-white p-5">
                <p className="text-xs font-medium text-[#6B7280]">A Receber (Pendente)</p>
                <p className="font-mono mt-2 text-3xl font-semibold text-[#5E1914] tabular-nums">
                  {formatBRL(dash.kpis.pendingTotalCents)}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E7E2DA] bg-white p-6">
              <h2 className="font-display text-2xl font-semibold text-[#1F2937]">Matrículas Recentes</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2DA] text-[#6B7280] uppercase">
                    <tr>
                      <th className="py-2.5 pr-4">Discente</th>
                      <th className="py-2.5 pr-4">Curso / Turma</th>
                      <th className="py-2.5 pr-4">Plano</th>
                      <th className="py-2.5 pr-4">Data</th>
                      <th className="py-2.5">Acesso</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EDE6]">
                    {dash.recentEnrollments.map((e: any) => (
                      <tr key={e.id}>
                        <td className="py-3 pr-4 font-semibold text-[#1F2937]">{e.student_name}</td>
                        <td className="py-3 pr-4 text-[#4B5563]">
                          {e.course_title} · {e.cohort_name}
                        </td>
                        <td className="py-3 pr-4">{e.payment_mode === 'recorrente' ? 'Recorrente' : 'Único'}</td>
                        <td className="py-3 pr-4 font-mono tabular-nums">{formatDateBR(e.enrolled_at)}</td>
                        <td className="py-3 font-semibold">
                          <span
                            className={
                              e.status !== 'ativa'
                                ? 'text-amber-700'
                                : e.financial_blocked
                                  ? 'text-red-700'
                                  : 'text-emerald-700'
                            }
                          >
                            {e.status !== 'ativa' ? 'Trancada' : e.financial_blocked ? 'Bloqueado' : 'Regular'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: ACADEMIC STRUCTURE */}
        {tab === 'academic' && dash && (
          <div className="space-y-6">
            <div className="border-b border-[#E7E2DA] pb-4">
              <p className="text-xs font-semibold text-[#5E1914] uppercase">Estrutura Curricular · Portfólio Prioritário 2026</p>
              <h1 className="font-display text-3xl font-semibold text-[#1F2937]">Cursos Livres, Turmas, Disciplinas e Usuários</h1>
              <p className="mt-1 text-xs text-[#6B7280]">
                Oferta inicial estruturada exclusivamente nos dois cursos livres de 30h: Cristologia: A Pessoa e a Obra de Cristo (R$ 197) e Direito Eclesiástico Aplicado: Gestão Jurídica de Igrejas (R$ 247).
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <form onSubmit={handleCreateCourse} className="rounded-xl border border-[#E7E2DA] bg-white p-6 space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#1F2937]">Cadastrar Curso</h2>
                <input
                  type="text"
                  required
                  value={newCourse.title}
                  onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
                  placeholder="Título do curso"
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={newCourse.area}
                    onChange={(e) => setNewCourse({ ...newCourse, area: e.target.value })}
                    className="rounded-lg border border-[#D6CFC4] px-2.5 py-2 text-xs"
                  >
                    <option value="Teológica">Área Teológica</option>
                    <option value="Jurídica">Área Jurídica</option>
                  </select>
                  <input
                    type="text"
                    readOnly
                    value="Curso Livre"
                    className="rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] px-2.5 py-2 text-xs text-[#4B5563]"
                  />
                  <input
                    type="number"
                    value={newCourse.workloadHours}
                    onChange={(e) => setNewCourse({ ...newCourse, workloadHours: Number(e.target.value) })}
                    placeholder="Horas"
                    className="rounded-lg border border-[#D6CFC4] px-2.5 py-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    value={newCourse.totalPriceReais}
                    onChange={(e) => setNewCourse({ ...newCourse, totalPriceReais: Number(e.target.value) })}
                    placeholder="Valor total (R$)"
                    className="rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    value={newCourse.installmentCount}
                    onChange={(e) => setNewCourse({ ...newCourse, installmentCount: Number(e.target.value) })}
                    placeholder="Parcelas"
                    className="rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  value={newCourse.syllabus}
                  onChange={(e) => setNewCourse({ ...newCourse, syllabus: e.target.value })}
                  placeholder="Ementa resumida do curso"
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                />
                <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Salvar Curso</span>
                </button>
              </form>

              <form onSubmit={handleCreateCohort} className="rounded-xl border border-[#E7E2DA] bg-white p-6 space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#1F2937]">Abrir Nova Turma</h2>
                <select
                  value={newCohort.courseId || dash.courses?.[0]?.id || 0}
                  onChange={(e) => setNewCohort({ ...newCohort, courseId: Number(e.target.value) })}
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                >
                  {dash.courses.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={newCohort.name}
                  onChange={(e) => setNewCohort({ ...newCohort, name: e.target.value })}
                  placeholder="Ex: Turma Piloto 2026.2 — Cristologia"
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="date"
                    value={newCohort.startDate}
                    onChange={(e) => setNewCohort({ ...newCohort, startDate: e.target.value })}
                    className="rounded-lg border border-[#D6CFC4] px-2.5 py-2 text-xs"
                  />
                  <input
                    type="date"
                    value={newCohort.endDate}
                    onChange={(e) => setNewCohort({ ...newCohort, endDate: e.target.value })}
                    className="rounded-lg border border-[#D6CFC4] px-2.5 py-2 text-xs"
                  />
                  <select
                    value={newCohort.status}
                    onChange={(e) => setNewCohort({ ...newCohort, status: e.target.value })}
                    className="rounded-lg border border-[#D6CFC4] px-2.5 py-2 text-xs"
                  >
                    <option value="aberta">Aberta</option>
                    <option value="em_andamento">Em andamento</option>
                    <option value="encerrada">Encerrada</option>
                  </select>
                </div>
                <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Criar Turma</span>
                </button>
              </form>

              <form onSubmit={handleCreateDiscipline} className="rounded-xl border border-[#E7E2DA] bg-white p-6 space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#1F2937]">Vincular Disciplina</h2>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newDisc.cohortId || dash.cohorts?.[0]?.id || 0}
                    onChange={(e) => setNewDisc({ ...newDisc, cohortId: Number(e.target.value) })}
                    className="rounded-lg border border-[#D6CFC4] px-2.5 py-2 text-xs"
                  >
                    {dash.cohorts.map((ch: any) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newDisc.professorId || professors[0]?.id || 0}
                    onChange={(e) => setNewDisc({ ...newDisc, professorId: Number(e.target.value) })}
                    className="rounded-lg border border-[#D6CFC4] px-2.5 py-2 text-xs"
                  >
                    {professors.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    value={newDisc.title}
                    onChange={(e) => setNewDisc({ ...newDisc, title: e.target.value })}
                    placeholder="Nome da disciplina"
                    className="col-span-2 rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    value={newDisc.workloadHours}
                    onChange={(e) => setNewDisc({ ...newDisc, workloadHours: Number(e.target.value) })}
                    placeholder="C.H."
                    className="rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  value={newDisc.syllabus}
                  onChange={(e) => setNewDisc({ ...newDisc, syllabus: e.target.value })}
                  placeholder="Ementa da disciplina"
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                />
                <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Cadastrar Disciplina</span>
                </button>
              </form>

              <form onSubmit={handleCreateUser} className="rounded-xl border border-[#E7E2DA] bg-white p-6 space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#1F2937]">Novo Usuário (Docente / Secretaria)</h2>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={newUser.name}
                    onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                    placeholder="Nome completo"
                    className="rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                  />
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                    className="rounded-lg border border-[#D6CFC4] px-2.5 py-2 text-xs"
                  >
                    <option value="professor">Professor / Tutor</option>
                    <option value="admin">Secretaria / Admin</option>
                    <option value="aluno">Aluno</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="email"
                    required
                    value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    placeholder="E-mail institucional"
                    className="rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    placeholder="Senha inicial"
                    className="rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                  />
                </div>
                <input
                  type="text"
                  value={newUser.specialty}
                  onChange={(e) => setNewUser({ ...newUser, specialty: e.target.value })}
                  placeholder="Titulação / Área de atuação"
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                />
                <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Cadastrar Usuário</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB: ENROLLMENTS & POLICIES */}
        {tab === 'enrollments' && dash && (
          <div className="space-y-6">
            <div className="border-b border-[#E7E2DA] pb-4">
              <p className="text-xs font-semibold text-[#5E1914] uppercase">Governança e Regras</p>
              <h1 className="font-display text-3xl font-semibold text-[#1F2937]">Matrículas e Políticas Acadêmicas</h1>
            </div>

            <div className="rounded-xl border border-[#E7E2DA] bg-white p-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#5E1914] uppercase">
                <Settings className="h-4 w-4" />
                <span>Regras Configuráveis da Secretaria</span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4">
                  <div>
                    <p className="text-sm font-semibold text-[#1F2937]">Bloqueio Automático por Inadimplência</p>
                    <p className="text-xs text-[#6B7280]">Suspende acesso ao AVA quando webhook Asaas sinaliza atraso.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleSetting(
                        'block_on_overdue',
                        dash.settings.block_on_overdue === 'true' ? 'false' : 'true'
                      )
                    }
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                      dash.settings.block_on_overdue === 'true'
                        ? 'bg-[#5E1914] text-white'
                        : 'border border-[#D6CFC4] bg-white text-[#374151]'
                    }`}
                  >
                    {dash.settings.block_on_overdue === 'true' ? 'Ativo' : 'Somente Alerta'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4">
                  <div>
                    <p className="text-sm font-semibold text-[#1F2937]">Liberação Automática de Certificado</p>
                    <p className="text-xs text-[#6B7280]">Quando 100% aulas + média mínima + quitação financeira.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleSetting(
                        'certificate_auto_release',
                        dash.settings.certificate_auto_release === 'true' ? 'false' : 'true'
                      )
                    }
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                      dash.settings.certificate_auto_release === 'true'
                        ? 'bg-[#5E1914] text-white'
                        : 'border border-[#D6CFC4] bg-white text-[#374151]'
                    }`}
                  >
                    {dash.settings.certificate_auto_release === 'true' ? 'Automática' : 'Aprovação Manual'}
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#E7E2DA] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E7E2DA] bg-[#F9F8F6] font-semibold text-[#5E1914] uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Aluno</th>
                    <th className="px-5 py-3.5">CPF</th>
                    <th className="px-5 py-3.5">Turma</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Controle de Acesso</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDE6]">
                  {dash.recentEnrollments.map((e: any) => (
                    <tr key={e.id}>
                      <td className="px-5 py-3 font-semibold text-[#1F2937]">{e.student_name}</td>
                      <td className="px-5 py-3 font-mono text-[#6B7280]">{e.cpf}</td>
                      <td className="px-5 py-3 text-[#4B5563]">{e.cohort_name}</td>
                      <td className="px-5 py-3 font-semibold">
                        <span
                          className={
                            e.status !== 'ativa'
                              ? 'text-amber-700'
                              : e.financial_blocked
                                ? 'text-red-700'
                                : 'text-emerald-700'
                          }
                        >
                          {e.status !== 'ativa'
                            ? 'Matrícula Trancada'
                            : e.financial_blocked
                              ? 'Bloqueado Financeiramente'
                              : 'Ativo'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleEnrollmentStatus(e.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D6CFC4] px-3 py-1.5 text-xs font-semibold text-[#1F2937] hover:border-[#5E1914]"
                          >
                            <span>{e.status === 'ativa' ? 'Trancar' : 'Reativar'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleEnrollmentBlock(e.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CFC4] px-3 py-1.5 text-xs font-semibold text-[#1F2937] hover:border-[#5E1914]"
                          >
                            {e.financial_blocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                            <span>{e.financial_blocked ? 'Desbloquear' : 'Bloquear'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Password Reset & Reopen Initial Setup */}
            <div className="rounded-xl border border-[#E7E2DA] bg-white p-6 space-y-5">
              <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#5E1914] uppercase">
                    <KeyRound className="h-4 w-4" />
                    <span>Redefinição de Senhas e Acesso Inicial</span>
                  </div>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    Defina uma nova senha para qualquer perfil (Secretaria, Docente ou Aluno) ou reabra a configuração inicial de primeiro acesso.
                  </p>
                </div>

                {!confirmReopenSetup ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReopenSetup(true)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#F9F8F6] px-3.5 py-2 text-xs font-semibold text-[#5E1914] whitespace-nowrap hover:border-[#5E1914]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reabrir Configuração Inicial</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={reopeningSetup}
                      onClick={handleReopenInitialSetup}
                      className="rounded-lg bg-[#5E1914] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#45110D] disabled:opacity-60"
                    >
                      {reopeningSetup ? 'Reabrindo...' : 'Confirmar e Definir Nova Senha Agora'}
                    </button>
                    <button
                      type="button"
                      disabled={reopeningSetup}
                      onClick={() => setConfirmReopenSetup(false)}
                      className="rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F9F8F6]"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2DA] text-[#6B7280] uppercase">
                    <tr>
                      <th className="py-2.5 pr-4">Usuário</th>
                      <th className="py-2.5 pr-4">E-mail de Acesso</th>
                      <th className="py-2.5 pr-4">Perfil</th>
                      <th className="py-2.5 text-right">Nova Senha (mín. 6 caracteres)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EDE6]">
                    {(dash.users || []).map((u: any) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-4 font-semibold text-[#1F2937]">{u.name}</td>
                        <td className="py-3 pr-4 font-mono text-[#4B5563]">{u.email}</td>
                        <td className="py-3 pr-4 font-medium text-[#5E1914]">
                          {u.role === 'admin' ? 'Secretaria / Admin' : u.role === 'professor' ? 'Docente' : 'Aluno'}
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <input
                              type="password"
                              minLength={6}
                              value={passwordInputs[u.id] || ''}
                              onChange={(e) =>
                                setPasswordInputs((prev) => ({ ...prev, [u.id]: e.target.value }))
                              }
                              placeholder="Nova senha"
                              className="w-36 rounded-lg border border-[#D6CFC4] bg-white px-2.5 py-1.5 text-xs focus:border-[#5E1914] focus:outline-none sm:w-44"
                            />
                            <button
                              type="button"
                              disabled={resettingUserId === u.id}
                              onClick={() => handleResetUserPassword(u)}
                              className="shrink-0 rounded-lg bg-[#5E1914] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#45110D] disabled:opacity-60"
                            >
                              {resettingUserId === u.id ? 'Salvando...' : 'Redefinir'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Comunicados e Avisos da Secretaria aos Alunos */}
            <form
              onSubmit={handleSendBroadcast}
              className="rounded-xl border border-[#E7E2DA] bg-white p-6 space-y-4"
            >
              <div className="border-b border-[#E7E2DA] pb-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#5E1914] uppercase">
                  <Megaphone className="h-4 w-4" />
                  <span>Enviar Aviso da Secretaria aos Alunos</span>
                </div>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Envie comunicados oficiais diretamente para a Central de Notificações do Portal do Aluno (todos os discentes, uma turma ou um aluno específico).
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Destinatários</label>
                  <select
                    value={broadcastForm.targetType}
                    onChange={(e) =>
                      setBroadcastForm((prev) => ({
                        ...prev,
                        targetType: e.target.value as 'all' | 'cohort' | 'student'
                      }))
                    }
                    className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                  >
                    <option value="all">Todos os Discentes</option>
                    <option value="cohort">Turma Específica</option>
                    <option value="student">Aluno Específico</option>
                  </select>
                </div>

                {broadcastForm.targetType === 'cohort' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Turma</label>
                    <select
                      value={broadcastForm.cohortId || dash?.cohorts?.[0]?.id || ''}
                      onChange={(e) =>
                        setBroadcastForm((prev) => ({ ...prev, cohortId: Number(e.target.value) }))
                      }
                      className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                    >
                      {(dash?.cohorts || []).map((c: any) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.course_title})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {broadcastForm.targetType === 'student' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Discente</label>
                    <select
                      value={
                        broadcastForm.studentId ||
                        (dash?.users || []).find((u: any) => u.role === 'aluno')?.id ||
                        ''
                      }
                      onChange={(e) =>
                        setBroadcastForm((prev) => ({ ...prev, studentId: Number(e.target.value) }))
                      }
                      className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                    >
                      {(dash?.users || [])
                        .filter((u: any) => u.role === 'aluno')
                        .map((st: any) => (
                          <option key={st.id} value={st.id}>
                            {st.name} ({st.email})
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Atalho de Destino no Portal</label>
                  <select
                    value={broadcastForm.linkTab}
                    onChange={(e) =>
                      setBroadcastForm((prev) => ({
                        ...prev,
                        linkTab: e.target.value as
                          | 'overview'
                          | 'classroom'
                          | 'forum'
                          | 'assessments'
                          | 'financial'
                          | 'documents'
                      }))
                    }
                    className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                  >
                    <option value="overview">Visão Geral</option>
                    <option value="classroom">Sala de Aula (AVA)</option>
                    <option value="forum">Fórum dos Módulos</option>
                    <option value="assessments">Avaliações Online</option>
                    <option value="financial">Financeiro</option>
                    <option value="documents">Secretaria Digital</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Título do Comunicado</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={160}
                  value={broadcastForm.title}
                  onChange={(e) => setBroadcastForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Ex.: Calendário de Provas Finais ou Aviso de Secretaria"
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Mensagem aos Discentes</label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  maxLength={1500}
                  value={broadcastForm.message}
                  onChange={(e) => setBroadcastForm((prev) => ({ ...prev, message: e.target.value }))}
                  placeholder="Escreva as orientações, prazos ou comunicados oficiais da Secretaria..."
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={sendingBroadcast}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#5E1914] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#45110D] disabled:opacity-60"
                >
                  <Megaphone className="h-3.5 w-3.5" />
                  <span>{sendingBroadcast ? 'Enviando...' : 'Enviar Comunicado'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB: FINANCIAL & ASAAS WEBHOOKS */}
        {tab === 'financial' && fin && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold text-[#5E1914] uppercase">Gateway Asaas · Faturas & Assinaturas</p>
                <h1 className="font-display text-3xl font-semibold text-[#1F2937]">Gestão Financeira e Webhooks</h1>
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-[#E7E2DA] bg-white p-1">
                {[
                  { id: 'ALL' as const, label: 'Todas' },
                  { id: 'PENDING' as const, label: 'Pendentes' },
                  { id: 'OVERDUE' as const, label: 'Inadimplentes' },
                  { id: 'PAID' as const, label: 'Pagas' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setInvoiceFilter(f.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                      invoiceFilter === f.id ? 'bg-[#5E1914] text-white' : 'text-[#4B5563] hover:bg-[#F9F8F6]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Asaas Webhook Endpoint Info */}
            <div className="rounded-xl border border-[#C5A059]/60 bg-white p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#5E1914] uppercase">
                    <Webhook className="h-4 w-4" />
                    <span>Integração Asaas Webhooks & Checkout</span>
                  </div>
                  <p className="mt-1 text-xs text-[#4B5563]">
                    Endpoint configurado para receber eventos <code className="font-mono">PAYMENT_RECEIVED</code>,{' '}
                    <code className="font-mono">PAYMENT_CONFIRMED</code>,{' '}
                    <code className="font-mono">PAYMENT_OVERDUE</code> e renovações recorrentes{' '}
                    <code className="font-mono">PAYMENT_CREATED</code>:
                  </p>
                  <p className="mt-2 inline-block rounded-md border border-[#E7E2DA] bg-[#F9F8F6] px-3 py-1.5 font-mono text-xs font-semibold text-[#1F2937]">
                    POST {fin.asaasConfig.webhookEndpointUrl}
                  </p>
                </div>
                <div className="shrink-0 text-xs">
                  <p className="text-[#6B7280]">
                    API Asaas:{' '}
                    <strong className="text-[#1F2937]">
                      {fin.asaasConfig.hasLiveApiKey ? 'Chave Configurada (Live/Sandbox)' : 'Modo Sandbox Local (QR Pix Ativo)'}
                    </strong>
                  </p>
                  <p className="mt-0.5 text-[#6B7280]">
                    Token Webhook:{' '}
                    <strong className="text-[#1F2937]">
                      {fin.asaasConfig.hasWebhookToken ? 'Validação asaas-access-token ativa' : 'Aberto para testes'}
                    </strong>
                  </p>
                </div>
              </div>
            </div>

            {/* Recurring Subscriptions (Cristologia & Direito Eclesiástico) */}
            {Array.isArray(fin.subscriptions) && fin.subscriptions.length > 0 && (
              <div className="rounded-xl border border-[#E7E2DA] bg-white p-5">
                <div className="flex flex-col justify-between gap-2 border-b border-[#E7E2DA] pb-3 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-xs font-semibold text-[#5E1914] uppercase">
                      Assinaturas Recorrentes de Mensalidades (Pix Asaas)
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6B7280]">
                      Gestão automática de parcelas mensais para os cursos livres de Cristologia e Direito Eclesiástico.
                    </p>
                  </div>
                </div>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E7E2DA] text-[#6B7280]">
                      <tr>
                        <th className="py-2">Discente</th>
                        <th className="py-2">Curso Livre</th>
                        <th className="py-2">Assinatura Asaas</th>
                        <th className="py-2 text-right">Parcelas</th>
                        <th className="py-2 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1EDE6]">
                      {fin.subscriptions.map((sub: any) => {
                        const totalInst = Math.max(1, Number(sub.installment_count || 3));
                        const monthlyCents = Math.round(Number(sub.total_price_cents || 19700) / totalInst);
                        return (
                          <tr key={sub.enrollment_id}>
                            <td className="py-2.5">
                              <p className="font-semibold text-[#1F2937]">{sub.student_name}</p>
                              <p className="text-[11px] text-[#6B7280]">{sub.student_email}</p>
                            </td>
                            <td className="py-2.5">
                              <p className="font-semibold text-[#1F2937]">{sub.course_title}</p>
                              <p className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                                {totalInst}x {formatBRL(monthlyCents)}/mês
                              </p>
                            </td>
                            <td className="py-2.5 font-mono text-[11px] text-[#4B5563]">
                              {sub.asaas_subscription_id || (sub.payment_mode === 'recorrente' ? 'Pendente checkout' : 'Pagamento Único')}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums">
                              {sub.paid_installments}/{totalInst} pagas ({sub.issued_installments} emitidas)
                            </td>
                            <td className="py-2.5 text-right">
                              <button
                                type="button"
                                disabled={activatingEnrollmentId === sub.enrollment_id || sub.issued_installments >= totalInst}
                                onClick={() => handleActivateRecurring(sub.enrollment_id)}
                                className="inline-flex items-center gap-1 rounded border border-[#C5A059] px-2.5 py-1 font-semibold text-[#5E1914] hover:bg-[#F9F8F6] disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <QrCode className="h-3 w-3" />
                                <span>
                                  {activatingEnrollmentId === sub.enrollment_id
                                    ? 'Processando...'
                                    : sub.payment_mode === 'recorrente'
                                      ? 'Gerar / Ver Pix Recorrente'
                                      : 'Ativar Recorrência Pix'}
                                </span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Revenue by Course */}
            <div className="rounded-xl border border-[#E7E2DA] bg-white p-5">
              <h2 className="text-xs font-semibold text-[#5E1914] uppercase">Receitas por Curso</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2DA] text-[#6B7280]">
                    <tr>
                      <th className="py-2">Curso</th>
                      <th className="py-2 text-right">Recebido</th>
                      <th className="py-2 text-right">Pendente</th>
                      <th className="py-2 text-right">Em Atraso</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EDE6]">
                    {fin.revenueByCourse.map((rc: any) => (
                      <tr key={rc.id}>
                        <td className="py-2.5 font-semibold text-[#1F2937]">{rc.title}</td>
                        <td className="py-2.5 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                          {formatBRL(rc.received_cents)}
                        </td>
                        <td className="py-2.5 text-right font-mono text-amber-700 tabular-nums">
                          {formatBRL(rc.pending_cents)}
                        </td>
                        <td className="py-2.5 text-right font-mono text-red-700 tabular-nums">
                          {formatBRL(rc.overdue_cents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Invoices Table (Faturas) */}
            <div className="overflow-x-auto rounded-xl border border-[#E7E2DA] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E7E2DA] bg-[#F9F8F6] font-semibold text-[#5E1914] uppercase">
                  <tr>
                    <th className="px-4 py-3">Fatura / Aluno</th>
                    <th className="px-4 py-3">Plano & Gateway</th>
                    <th className="px-4 py-3">Vencimento</th>
                    <th className="px-4 py-3 text-right">Valor</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Ações & Simulador Webhook</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDE6]">
                  {filteredInvoices.map((f: FaturaItem) => {
                    const st = getInvoiceStatusLabel(f.status);
                    const isPaid = f.status === 'RECEIVED' || f.status === 'CONFIRMED';
                    return (
                      <tr key={f.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#1F2937]">{f.student_name}</p>
                          <p className="text-[#6B7280]">{f.description}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#1F2937]">
                            {f.payment_mode === 'recorrente' ? 'Recorrente' : 'Único'} ·{' '}
                            {getBillingTypeLabel(f.billing_type, f.card_installments)}
                          </p>
                          {f.card_last4 && (
                            <p className="font-mono text-[10px] text-[#5E1914]">
                              {f.card_brand || 'Cartão'} •••• {f.card_last4}
                            </p>
                          )}
                          <p className="font-mono text-[11px] text-[#6B7280]">{f.asaas_payment_id || '—'}</p>
                          {f.asaas_subscription_id && (
                            <p className="font-mono text-[10px] text-[#5E1914]">{f.asaas_subscription_id}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">{formatDateBR(f.due_date)}</td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                          {formatBRL(f.amount_cents)}
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          <span
                            className={
                              st.tone === 'success'
                                ? 'text-emerald-700'
                                : st.tone === 'danger'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }
                          >
                            {st.label}
                          </span>
                          {f.last_webhook_event && (
                            <p className="font-mono text-[10px] font-normal text-[#6B7280]">{f.last_webhook_event}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setCheckoutFatura(f)}
                              className="inline-flex items-center gap-1 rounded border border-[#D6CFC4] px-2.5 py-1 font-semibold text-[#1F2937] hover:border-[#5E1914]"
                            >
                              <QrCode className="h-3 w-3" />
                              <span>Checkout</span>
                            </button>
                            {!isPaid && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleManualPay(f.id)}
                                  className="rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100"
                                >
                                  Baixa Manual
                                </button>
                                <button
                                  type="button"
                                  disabled={simulatingId === f.id}
                                  onClick={() => handleSimulateWebhook(f.id, 'PAYMENT_RECEIVED')}
                                  className="rounded bg-[#5E1914] px-2.5 py-1 font-semibold text-white hover:bg-[#45110D]"
                                >
                                  Simular Webhook Pago
                                </button>
                              </>
                            )}
                            {f.status === 'PENDING' && (
                              <button
                                type="button"
                                disabled={simulatingId === f.id}
                                onClick={() => handleSimulateWebhook(f.id, 'PAYMENT_OVERDUE')}
                                className="rounded border border-red-200 px-2.5 py-1 font-semibold text-red-700 hover:bg-red-50"
                              >
                                Simular Atraso
                              </button>
                            )}
                            {f.payment_mode === 'recorrente' && (
                              <button
                                type="button"
                                disabled={simulatingId === f.id}
                                onClick={() => handleSimulateWebhook(f.id, 'PAYMENT_CREATED')}
                                className="rounded border border-[#C5A059] px-2.5 py-1 font-semibold text-[#5E1914] hover:bg-[#F9F8F6]"
                              >
                                + Gerar Mensalidade
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Webhook Logs */}
            <div className="rounded-xl border border-[#E7E2DA] bg-white p-5">
              <h3 className="text-xs font-semibold text-[#5E1914] uppercase">Histórico de Eventos Webhook Asaas</h3>
              <div className="mt-3 space-y-2 text-xs">
                {fin.webhookLogs.map((log: any) => (
                  <div key={log.id} className="flex flex-col justify-between gap-2 border-b border-[#F1EDE6] pb-2 sm:flex-row">
                    <div>
                      <span className="font-mono font-semibold text-[#5E1914]">{log.event_type}</span>
                      <span className="mx-2 text-[#9CA3AF]">·</span>
                      <span className="text-[#1F2937]">{log.payload_summary}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[#6B7280]">{formatDateBR(log.received_at)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB: DOCUMENTS */}
        {tab === 'documents' && dash && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-end">
              <div className="flex items-center gap-3.5">
                <IvedLogo size="sm" framed />
                <div>
                  <p className="text-xs font-semibold text-[#5E1914] uppercase">Controle de Emissões</p>
                  <h1 className="font-display text-3xl font-semibold text-[#1F2937]">Secretaria Digital</h1>
                </div>
              </div>
              <div className="text-left text-xs text-[#4B5563] sm:text-right">
                <p className="font-semibold text-[#5E1914]">
                  {dash.settings?.director_name && dash.settings.director_name !== 'Prof. Dr. Henrique Valadares'
                    ? dash.settings.director_name
                    : 'Dr. Prof. Elias dos Santos Castro'}
                </p>
                <p>{dash.settings?.director_title || 'Diretor Acadêmico — IVED'} · Signatário Oficial</p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#E7E2DA] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E7E2DA] bg-[#F9F8F6] font-semibold text-[#5E1914] uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Discente</th>
                    <th className="px-5 py-3.5">Tipo de Documento</th>
                    <th className="px-5 py-3.5">Código Hash</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDE6]">
                  {dash.documents.map((doc: IssuedDocumentItem) => (
                    <tr key={doc.id}>
                      <td className="px-5 py-3 font-semibold text-[#1F2937]">{doc.student_name}</td>
                      <td className="px-5 py-3">
                        {doc.doc_type === 'declaracao_matricula'
                          ? 'Declaração de Matrícula'
                          : doc.doc_type === 'historico_escolar'
                            ? 'Histórico Escolar'
                            : 'Certificado de Conclusão'}
                      </td>
                      <td className="px-5 py-3 font-mono font-semibold text-[#5E1914]">{doc.verification_hash}</td>
                      <td className="px-5 py-3 font-semibold">
                        <span className={doc.approved ? 'text-emerald-700' : 'text-amber-700'}>
                          {doc.approved ? 'Autenticado' : 'Aguardando Aprovação'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          {!doc.approved && (
                            <button
                              type="button"
                              onClick={() => handleApproveDoc(doc.id)}
                              className="rounded bg-[#5E1914] px-3 py-1 font-semibold text-white"
                            >
                              Homologar
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => downloadOfficialDocumentPdf(doc)}
                            className="inline-flex items-center gap-1 rounded border border-[#D6CFC4] px-3 py-1 font-semibold text-[#1F2937] hover:border-[#5E1914]"
                          >
                            <Download className="h-3 w-3" />
                            <span>PDF</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: REQUESTS & PUBLIC CONTACTS */}
        {tab === 'requests' && <SupportTicketsPanel user={user} />}

        {/* TAB: AUDIT LOG */}
        {tab === 'audit' && (() => {
          const categoryLabelMap: Record<string, string> = {
            aluno: 'Registros de Alunos',
            certificado: 'Certificados e Documentos',
            solicitacao: 'Solicitações Atendidas',
            sistema: 'Sistema e Segurança'
          };
          const roleLabelMap: Record<string, string> = {
            admin: 'Secretaria / Admin',
            professor: 'Docente',
            aluno: 'Discente',
            sistema: 'Sistema'
          };

          const handleExportAuditCsv = () => {
            const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
            const header = [
              'ID',
              'Data/Hora',
              'Categoria',
              'Ação',
              'Responsável',
              'Perfil',
              'Aluno Envolvido',
              'Detalhamento'
            ];
            const rows = auditLogs.map((log) => [
              log.id,
              log.created_at,
              categoryLabelMap[log.category] || log.category,
              log.action,
              log.actor_name,
              roleLabelMap[log.actor_role] || log.actor_role,
              log.target_student_name || '',
              log.summary
            ]);
            const csv = [header, ...rows].map((r) => r.map(escapeCsv).join(';')).join('\n');
            const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ived-log-auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
          };

          return (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-semibold text-[#5E1914] uppercase">
                    Conformidade e Segurança Acadêmica
                  </p>
                  <h1 className="font-display text-3xl font-semibold text-[#1F2937]">Log de Auditoria</h1>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    Registro cronológico de alterações em registros de alunos, emissões e homologações de certificados
                    e solicitações atendidas.
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={auditLoading}
                    onClick={() => void loadAuditLogs(auditCategory, auditQuery)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2 text-xs font-semibold text-[#1F2937] hover:border-[#5E1914] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${auditLoading ? 'animate-spin' : ''}`} />
                    <span>Atualizar</span>
                  </button>
                  <button
                    type="button"
                    disabled={auditLogs.length === 0}
                    onClick={handleExportAuditCsv}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#45110D] disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Exportar CSV</span>
                  </button>
                </div>
              </div>

              {/* KPI Summary */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-xl border border-[#E7E2DA] bg-white p-4">
                  <p className="text-xs font-medium text-[#6B7280]">Total de Eventos</p>
                  <p className="font-mono mt-1.5 text-2xl font-semibold text-[#1F2937] tabular-nums">
                    {auditCounts.all ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E7E2DA] bg-white p-4">
                  <p className="text-xs font-medium text-[#6B7280]">Registros de Alunos</p>
                  <p className="font-mono mt-1.5 text-2xl font-semibold text-[#5E1914] tabular-nums">
                    {auditCounts.aluno ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E7E2DA] bg-white p-4">
                  <p className="text-xs font-medium text-[#6B7280]">Certificados e Documentos</p>
                  <p className="font-mono mt-1.5 text-2xl font-semibold text-emerald-700 tabular-nums">
                    {auditCounts.certificado ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E7E2DA] bg-white p-4">
                  <p className="text-xs font-medium text-[#6B7280]">Solicitações Atendidas</p>
                  <p className="font-mono mt-1.5 text-2xl font-semibold text-[#1F2937] tabular-nums">
                    {auditCounts.solicitacao ?? 0}
                  </p>
                </div>
              </div>

              {/* Category Filters & Search */}
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E7E2DA] bg-white p-4 lg:flex-row lg:items-center">
                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-1">
                  {(
                    [
                      { id: 'all', label: 'Todos' },
                      { id: 'aluno', label: 'Registros de Alunos' },
                      { id: 'certificado', label: 'Certificados' },
                      { id: 'solicitacao', label: 'Solicitações' },
                      { id: 'sistema', label: 'Sistema' }
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setAuditCategory(cat.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        auditCategory === cat.id
                          ? 'bg-[#5E1914] text-white'
                          : 'text-[#4B5563] hover:bg-white hover:text-[#1F2937]'
                      }`}
                    >
                      {cat.label} ({auditCounts[cat.id] ?? 0})
                    </button>
                  ))}
                </div>

                <div className="relative w-full lg:w-80">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
                  <input
                    type="search"
                    value={auditQuery}
                    onChange={(e) => setAuditQuery(e.target.value)}
                    placeholder="Filtrar por aluno, responsável ou ação..."
                    className="w-full rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] py-2 pr-3 pl-8 text-xs text-[#1F2937] focus:border-[#5E1914] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Audit Logs Table */}
              <div className="overflow-x-auto rounded-xl border border-[#E7E2DA] bg-white">
                {auditLoading && auditLogs.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#6B7280]">Carregando registros de auditoria...</div>
                ) : auditLogs.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#6B7280]">
                    Nenhum evento de auditoria encontrado para os filtros aplicados.
                  </div>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E7E2DA] bg-[#F9F8F6] font-semibold text-[#5E1914] uppercase">
                      <tr>
                        <th className="px-4 py-3.5">Data / Hora</th>
                        <th className="px-4 py-3.5">Categoria</th>
                        <th className="px-4 py-3.5">Ação</th>
                        <th className="px-4 py-3.5">Responsável</th>
                        <th className="px-4 py-3.5">Aluno Envolvido</th>
                        <th className="px-4 py-3.5">Detalhamento</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1EDE6]">
                      {auditLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-[#F9F8F6]/60">
                          <td className="px-4 py-3 font-mono whitespace-nowrap text-[#4B5563] tabular-nums">
                            {formatDateBR(log.created_at)}
                            <span className="block text-[10px] text-[#6B7280]">
                              {String(log.created_at || '').slice(11, 19)}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold whitespace-nowrap">
                            <span
                              className={
                                log.category === 'certificado'
                                  ? 'text-emerald-700'
                                  : log.category === 'solicitacao'
                                    ? 'text-amber-700'
                                    : log.category === 'aluno'
                                      ? 'text-[#5E1914]'
                                      : 'text-[#374151]'
                              }
                            >
                              {categoryLabelMap[log.category] || log.category}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] font-semibold text-[#1F2937]">
                            {log.action}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#1F2937]">{log.actor_name}</p>
                            <p className="text-[10px] text-[#6B7280]">
                              {roleLabelMap[log.actor_role] || log.actor_role}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            {log.target_student_name ? (
                              <div>
                                <p className="font-medium text-[#1F2937]">{log.target_student_name}</p>
                                {log.target_student_email && (
                                  <p className="text-[10px] text-[#6B7280]">{log.target_student_email}</p>
                                )}
                              </div>
                            ) : (
                              <span className="text-[#9CA3AF]">—</span>
                            )}
                          </td>
                          <td className="max-w-md px-4 py-3 leading-relaxed text-[#374151]">{log.summary}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          );
        })()}

        {/* TAB: AI AGENT */}
        {tab === 'ai_agent' && <AIAgentPanel />}
      </main>

      <PixCheckoutModal
        fatura={checkoutFatura}
        onClose={() => setCheckoutFatura(null)}
        onUpdated={(updated) => {
          setCheckoutFatura(updated);
          loadAll();
        }}
      />
    </div>
  );
};
