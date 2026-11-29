import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Download,
  Layers,
  LifeBuoy,
  MessageSquare,
  Play,
  Plus,
  Search,
  Send,
  Users
} from 'lucide-react';
import type { AuthUser } from '../types';
import {
  apiFetch,
  fetchAuthorizedAttachment,
  fetchAuthorizedLessonVideoStreamUrl,
  formatDateBR,
  toEmbedVideoUrl
} from '../utils/api';
import { AIAgentPanel } from './AIAgentPanel';
import { IvedLogo } from './IvedLogo';
import { SupportTicketsPanel } from './SupportTicketsPanel';

interface ProfessorPortalProps {
  user: AuthUser;
}

type ProfTab = 'analytics' | 'ai_agent' | 'content' | 'assessments' | 'gradebook' | 'forum' | 'requests';

export const ProfessorPortal: React.FC<ProfessorPortalProps> = ({ user }) => {
  const [tab, setTab] = useState<ProfTab>('analytics');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedDiscId, setSelectedDiscId] = useState<number>(0);

  // Analytics filters
  const [analyticsCohortFilter, setAnalyticsCohortFilter] = useState<number>(0);
  const [analyticsSearch, setAnalyticsSearch] = useState('');
  const [onlySupportNeeded, setOnlySupportNeeded] = useState(false);
  const [expandedStudentKey, setExpandedStudentKey] = useState<string | null>(null);

  // Content creators
  const [newModTitle, setNewModTitle] = useState('');
  const [newLesson, setNewLesson] = useState({
    moduleId: 0,
    title: '',
    description: '',
    videoUrl: 'https://www.youtube.com/embed/ysz5S6PUM-U',
    durationMinutes: 40
  });
  const [newAttachment, setNewAttachment] = useState({
    lessonId: 0,
    title: '',
    type: 'PDF',
    url: '/assets/aistudio/Apostila_Modulo_1_Introducao_a_Cristologia_c74c5d46.pdf'
  });

  // Assessment creator
  const [newExam, setNewExam] = useState({
    title: '',
    instructions: '',
    timeLimitMinutes: 45,
    dueDate: '2026-12-20'
  });
  const [questions, setQuestions] = useState<any[]>([
    {
      type: 'multipla_escolha',
      prompt: '',
      options: ['', '', '', ''],
      correctOptionIndex: 0,
      points: 5
    }
  ]);

  // Manual grading state
  const [gradeInputs, setGradeInputs] = useState<Record<number, { manualScore: string; feedback: string }>>({});
  const [replyMap, setReplyMap] = useState<Record<number, string>>({});
  const [moduleReplyMap, setModuleReplyMap] = useState<Record<number, string>>({});
  const [replyingTopicId, setReplyingTopicId] = useState<number | null>(null);
  const [forumStatusFilter, setForumStatusFilter] = useState<'all' | 'aberto' | 'respondido'>('all');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/professor/dashboard');
      setData(res);
      if (res.disciplines?.length > 0 && !selectedDiscId) {
        setSelectedDiscId(res.disciplines[0].id);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const currentDisc = data?.disciplines?.find((d: any) => d.id === selectedDiscId) || data?.disciplines?.[0];

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDisc || !newModTitle.trim()) return;
    setError(null);
    try {
      await apiFetch('/api/professor/modules', {
        method: 'POST',
        body: JSON.stringify({ disciplineId: currentDisc.id, title: newModTitle })
      });
      setNewModTitle('');
      setNotice('Módulo criado com sucesso.');
      loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const modId = newLesson.moduleId || currentDisc?.modules?.[0]?.id;
    if (!modId) return;
    setError(null);
    try {
      await apiFetch('/api/professor/lessons', {
        method: 'POST',
        body: JSON.stringify({ ...newLesson, moduleId: modId })
      });
      setNewLesson({ ...newLesson, title: '', description: '' });
      setNotice('Videoaula adicionada ao módulo.');
      loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCreateAttachment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAttachment.lessonId || !newAttachment.title.trim()) return;
    setError(null);
    try {
      await apiFetch('/api/professor/attachments', {
        method: 'POST',
        body: JSON.stringify(newAttachment)
      });
      setNewAttachment({ ...newAttachment, title: '' });
      setNotice('Material de apoio anexado à aula.');
      loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCreateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDisc) return;
    setError(null);
    try {
      await apiFetch('/api/professor/assessments', {
        method: 'POST',
        body: JSON.stringify({
          disciplineId: currentDisc.id,
          ...newExam,
          questions
        })
      });
      setNewExam({ title: '', instructions: '', timeLimitMinutes: 45, dueDate: '2026-12-20' });
      setNotice('Prova publicada para a turma.');
      loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleGradeSubmission = async (subId: number) => {
    const inp = gradeInputs[subId] || { manualScore: '0', feedback: '' };
    setError(null);
    try {
      await apiFetch(`/api/professor/submissions/${subId}/grade`, {
        method: 'POST',
        body: JSON.stringify({
          manualScore: Number(inp.manualScore || 0),
          feedback: inp.feedback
        })
      });
      setNotice('Correção lançada e média recalculada no diário.');
      loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleUpdateGradebook = async (record: any, updates: Partial<{ attendance_pct: number; final_grade: number; status: string }>) => {
    try {
      await apiFetch('/api/professor/gradebook', {
        method: 'POST',
        body: JSON.stringify({
          recordId: record.id,
          attendancePct: updates.attendance_pct ?? record.attendance_pct,
          manualGradeOverride: updates.final_grade ?? record.final_grade,
          status: updates.status ?? record.status
        })
      });
      setNotice('Diário de classe atualizado.');
      loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleReplyForum = async (lessonId: number, commentId: number) => {
    const txt = (replyMap[commentId] || '').trim();
    if (!txt) return;
    try {
      await apiFetch(`/api/lessons/${lessonId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: txt })
      });
      setReplyMap({ ...replyMap, [commentId]: '' });
      setNotice('Resposta publicada no fórum da aula.');
      loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleReplyModuleTopic = async (topicId: number) => {
    const txt = (moduleReplyMap[topicId] || '').trim();
    if (!txt) return;
    setReplyingTopicId(topicId);
    setError(null);
    try {
      await apiFetch(`/api/forum/topics/${topicId}/replies`, {
        method: 'POST',
        body: JSON.stringify({ content: txt })
      });
      setModuleReplyMap((prev) => ({ ...prev, [topicId]: '' }));
      setNotice('Resposta docente publicada no fórum do módulo.');
      loadData();
    } catch (err: any) {
      setError(err.message || 'Erro ao responder tópico do módulo.');
    } finally {
      setReplyingTopicId(null);
    }
  };

  const [previewVideo, setPreviewVideo] = useState<{
    title: string;
    kind: 'stream' | 'embed';
    src: string;
  } | null>(null);
  const [loadingVideoId, setLoadingVideoId] = useState<number | null>(null);

  const handleOpenAttachment = async (att: any) => {
    setError(null);
    try {
      const res = await fetchAuthorizedAttachment(att.id);
      if (res.type === 'blob') {
        const a = document.createElement('a');
        a.href = res.blobUrl;
        a.download = res.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(res.blobUrl), 10000);
      } else {
        const a = document.createElement('a');
        a.href = res.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao abrir material didático.');
    }
  };

  const handlePreviewVideo = async (les: any) => {
    setError(null);
    const rawUrl = String(les.video_url || '').trim();
    if (!rawUrl) {
      setError('Esta aula ainda não possui vídeo vinculado.');
      return;
    }
    if (!rawUrl.startsWith('/assets/aistudio/')) {
      const safeEmbed = toEmbedVideoUrl(rawUrl);
      if (!safeEmbed) {
        setError('Endereço de vídeo inválido. Use uma URL HTTP/HTTPS válida.');
        return;
      }
      setPreviewVideo({ title: les.title, kind: 'embed', src: safeEmbed });
      return;
    }
    setLoadingVideoId(les.id);
    try {
      const streamUrl = await fetchAuthorizedLessonVideoStreamUrl(les.id);
      setPreviewVideo({ title: les.title, kind: 'stream', src: streamUrl });
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar vídeo da aula.');
    } finally {
      setLoadingVideoId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="mx-auto max-w-[1440px] p-8">
        <div className="h-64 animate-pulse rounded-xl border border-[#E7E2DA] bg-white" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-6 lg:flex-row lg:px-8">
      <aside className="w-full shrink-0 lg:w-64">
        <div className="rounded-xl border border-[#E7E2DA] bg-white p-4">
          <div className="flex items-center gap-3 border-b border-[#E7E2DA] pb-3">
            <IvedLogo size="xs" framed />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#5E1914]">Corpo Docente / Tutoria</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-[#1F2937]">{user.name}</p>
              <p className="truncate text-xs text-[#6B7280]">{user.email}</p>
            </div>
          </div>

          <nav className="mt-3 space-y-1">
            {[
              { id: 'analytics' as const, label: 'Desempenho dos Alunos', icon: BarChart3 },
              { id: 'ai_agent' as const, label: 'Agente de IA Avaliador', icon: Bot },
              { id: 'content' as const, label: 'Conteúdo e Aulas', icon: BookOpen },
              { id: 'assessments' as const, label: 'Provas e Correções', icon: ClipboardList },
              { id: 'gradebook' as const, label: 'Diário de Classe', icon: Users },
              { id: 'forum' as const, label: 'Fórum de Dúvidas', icon: MessageSquare },
              { id: 'requests' as const, label: 'Solicitações / Chamados', icon: LifeBuoy }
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
                  <span>{item.label}</span>
                  {item.id === 'analytics' && (data?.analyticsSummary?.studentsNeedingSupport ?? 0) > 0 && (
                    <span
                      className={`ml-auto font-mono text-[11px] font-semibold tabular-nums ${
                        tab === 'analytics' ? 'text-[#F5E6C8]' : 'text-amber-700'
                      }`}
                    >
                      {data.analyticsSummary.studentsNeedingSupport}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      <main className="min-w-0 flex-1 space-y-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-[#5E1914] uppercase">
              {tab === 'analytics'
                ? 'Painel Analítico Docente'
                : tab === 'ai_agent'
                  ? 'Agente de IA Avaliador IVED'
                  : 'Gestão Docente'}
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#1F2937]">
              {tab === 'analytics'
                ? 'Desempenho e Acompanhamento Discente'
                : tab === 'ai_agent'
                  ? 'Geração e Correção Assistida por IA'
                  : currentDisc
                    ? currentDisc.title
                    : 'Minhas Disciplinas'}
            </h1>
          </div>

          {tab !== 'analytics' && tab !== 'ai_agent' && data?.disciplines?.length > 0 && (
            <select
              value={currentDisc?.id || 0}
              onChange={(e) => setSelectedDiscId(Number(e.target.value))}
              className="rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2 text-xs font-semibold text-[#1F2937]"
            >
              {data.disciplines.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.title} — {d.cohort_name}
                </option>
              ))}
            </select>
          )}
        </div>

        {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
        {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

        {/* TAB: ANALYTICS DASHBOARD */}
        {tab === 'analytics' && (() => {
          const summary = data?.analyticsSummary || {
            totalStudents: 0,
            avgProgressPct: 0,
            avgAssessmentScore: null,
            studentsNeedingSupport: 0,
            minPassingGrade: 7
          };
          const courseStats = data?.courseStats || [];
          const allStudents = data?.studentPerformance || [];
          const normQ = analyticsSearch.trim().toLowerCase();
          const filteredStudents = allStudents.filter((st: any) => {
            if (analyticsCohortFilter > 0 && st.cohortId !== analyticsCohortFilter) return false;
            if (onlySupportNeeded && !st.needsSupport) return false;
            if (normQ) {
              const hay = `${st.studentName} ${st.studentEmail} ${st.courseTitle} ${st.cohortName}`.toLowerCase();
              if (!hay.includes(normQ)) return false;
            }
            return true;
          });

          return (
            <div className="space-y-6">
              {/* KPI Strip */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-[#E7E2DA] bg-white p-5">
                  <p className="text-xs font-medium text-[#6B7280]">Alunos Monitorados</p>
                  <p className="font-mono mt-2 text-3xl font-semibold text-[#1F2937] tabular-nums">
                    {summary.totalStudents}
                  </p>
                  <p className="mt-1 text-[11px] text-[#6B7280]">Matrículas em suas turmas</p>
                </div>

                <div className="rounded-xl border border-[#E7E2DA] bg-white p-5">
                  <p className="text-xs font-medium text-[#6B7280]">Progresso Médio nos Cursos</p>
                  <p className="font-mono mt-2 text-3xl font-semibold text-[#5E1914] tabular-nums">
                    {summary.avgProgressPct}%
                  </p>
                  <p className="mt-1 text-[11px] text-[#6B7280]">Baseado nos 8 módulos por curso</p>
                </div>

                <div className="rounded-xl border border-[#E7E2DA] bg-white p-5">
                  <p className="text-xs font-medium text-[#6B7280]">Média nas Avaliações</p>
                  <p className="font-mono mt-2 text-3xl font-semibold text-emerald-700 tabular-nums">
                    {summary.avgAssessmentScore !== null ? Number(summary.avgAssessmentScore).toFixed(2) : '—'}
                  </p>
                  <p className="mt-1 text-[11px] text-[#6B7280]">
                    Mínimo institucional: {Number(summary.minPassingGrade || 7).toFixed(2)}
                  </p>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-amber-900">Precisam de Apoio</p>
                    <AlertTriangle className="h-4 w-4 text-amber-700" />
                  </div>
                  <p className="font-mono mt-2 text-3xl font-semibold text-amber-900 tabular-nums">
                    {summary.studentsNeedingSupport}
                  </p>
                  <button
                    type="button"
                    onClick={() => setOnlySupportNeeded((prev) => !prev)}
                    className="mt-1 text-[11px] font-semibold text-[#5E1914] hover:underline"
                  >
                    {onlySupportNeeded ? 'Mostrar todos os alunos' : 'Filtrar alunos em atenção'}
                  </button>
                </div>
              </div>

              {/* Course / Cohort Stats */}
              {courseStats.length > 0 && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {courseStats.map((cs: any) => {
                    const isSelectedCohort = analyticsCohortFilter === cs.cohortId;
                    return (
                      <div
                        key={cs.cohortId}
                        className={`rounded-xl border bg-white p-5 transition-colors ${
                          isSelectedCohort ? 'border-[#5E1914]' : 'border-[#E7E2DA]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-[11px] font-semibold text-[#5E1914] uppercase">
                              {cs.area} · {cs.cohortName}
                            </p>
                            <h2 className="font-display mt-0.5 text-xl font-semibold text-[#1F2937]">
                              {cs.courseTitle}
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => setAnalyticsCohortFilter(isSelectedCohort ? 0 : cs.cohortId)}
                            className={`shrink-0 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                              isSelectedCohort
                                ? 'border-[#5E1914] bg-[#5E1914] text-white'
                                : 'border-[#D6CFC4] text-[#374151] hover:border-[#5E1914]'
                            }`}
                          >
                            {isSelectedCohort ? 'Limpar filtro' : 'Filtrar turma'}
                          </button>
                        </div>

                        <div className="mt-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#4B5563]">Progresso médio dos módulos</span>
                            <span className="font-mono font-semibold text-[#5E1914] tabular-nums">
                              {cs.avgCompletedModules}/{cs.totalModules} módulos ({cs.avgProgressPct}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 overflow-hidden rounded-sm bg-[#EFEBE4]">
                            <div
                              className="h-full bg-[#5E1914] transition-all duration-300"
                              style={{ width: `${cs.avgProgressPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[#F1EDE6] pt-3 text-xs">
                          <div>
                            <p className="text-[11px] text-[#6B7280]">Alunos</p>
                            <p className="font-mono font-semibold text-[#1F2937] tabular-nums">{cs.totalStudents}</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-[#6B7280]">Média Aval. Final</p>
                            <p className="font-mono font-semibold text-[#1F2937] tabular-nums">
                              {cs.avgFinalExamScore !== null ? Number(cs.avgFinalExamScore).toFixed(2) : '—'}
                              {cs.submittedFinalCount > 0 && (
                                <span className="ml-1 text-[10px] font-normal text-[#6B7280]">
                                  ({cs.passedFinalCount}/{cs.submittedFinalCount} aprov.)
                                </span>
                              )}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-[#6B7280]">Em Atenção</p>
                            <p
                              className={`font-mono font-semibold tabular-nums ${
                                cs.studentsNeedingSupportCount > 0 ? 'text-amber-700' : 'text-emerald-700'
                              }`}
                            >
                              {cs.studentsNeedingSupportCount}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Filters & Student Performance Table */}
              <div className="rounded-xl border border-[#E7E2DA] bg-white">
                <div className="flex flex-col justify-between gap-3 border-b border-[#E7E2DA] p-5 lg:flex-row lg:items-center">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#1F2937]">
                      Progresso Individual e Desempenho
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      Acompanhe a conclusão dos 8 módulos, notas na Avaliação Final e motivos de apoio pedagógico.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
                      <input
                        type="search"
                        value={analyticsSearch}
                        onChange={(e) => setAnalyticsSearch(e.target.value)}
                        placeholder="Buscar aluno ou e-mail..."
                        className="rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] py-1.5 pr-3 pl-8 text-xs text-[#1F2937] focus:border-[#5E1914] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <select
                      value={analyticsCohortFilter}
                      onChange={(e) => setAnalyticsCohortFilter(Number(e.target.value))}
                      className="rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F2937]"
                    >
                      <option value={0}>Todas as Turmas</option>
                      {courseStats.map((cs: any) => (
                        <option key={cs.cohortId} value={cs.cohortId}>
                          {cs.courseTitle} — {cs.cohortName}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setOnlySupportNeeded((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        onlySupportNeeded
                          ? 'border-[#5E1914] bg-[#5E1914] text-white'
                          : 'border-[#D6CFC4] bg-white text-[#374151] hover:border-[#5E1914]'
                      }`}
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>Precisam de Apoio</span>
                    </button>
                  </div>
                </div>

                {filteredStudents.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#6B7280]">
                    Nenhum aluno encontrado com os filtros selecionados.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E7E2DA] bg-[#F9F8F6] font-semibold text-[#5E1914] uppercase">
                        <tr>
                          <th className="px-4 py-3">Discente / Curso</th>
                          <th className="px-4 py-3">Progresso (8 Módulos)</th>
                          <th className="px-4 py-3">Média Modular (8 Aval.)</th>
                          <th className="px-4 py-3">Última Atividade</th>
                          <th className="px-4 py-3">Situação / Apoio</th>
                          <th className="px-4 py-3 text-right">Módulos</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1EDE6]">
                        {filteredStudents.map((st: any) => {
                          const rowKey = `${st.cohortId}-${st.studentId}`;
                          const isExpanded = expandedStudentKey === rowKey;
                          const completedExams = Number(st.completedExamsCount ?? 0);
                          const displayAvg =
                            completedExams >= Number(st.totalModules || 8)
                              ? st.finalAverage
                              : st.partialAverage;

                          return (
                            <React.Fragment key={rowKey}>
                              <tr className="hover:bg-[#F9F8F6]/60">
                                <td className="px-4 py-3.5">
                                  <p className="font-semibold text-[#1F2937]">{st.studentName}</p>
                                  <p className="text-[11px] text-[#6B7280]">{st.studentEmail}</p>
                                  <p className="mt-0.5 text-[11px] font-medium text-[#5E1914]">{st.courseTitle}</p>
                                </td>

                                <td className="px-4 py-3.5">
                                  <div className="flex items-center gap-2 font-mono tabular-nums">
                                    <span className="font-semibold text-[#1F2937]">
                                      {st.completedModules}/{st.totalModules}
                                    </span>
                                    <span className="text-[#5E1914]">({st.modulesCompletionPct}%)</span>
                                  </div>
                                  <div className="mt-1.5 flex gap-0.5">
                                    {(st.moduleBreakdown || []).map((mod: any) => (
                                      <div
                                        key={mod.id}
                                        title={`${mod.title}: ${mod.progressPct}%${mod.moduleScore !== null && mod.moduleScore !== undefined ? ` · Nota ${Number(mod.moduleScore).toFixed(1)}` : ''}`}
                                        className={`h-2 w-4 rounded-sm ${
                                          mod.completed
                                            ? 'bg-emerald-600'
                                            : mod.progressPct > 0
                                              ? 'bg-[#C5A059]'
                                              : 'bg-[#E7E2DA]'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                  <p className="mt-1 font-mono text-[10px] text-[#6B7280] tabular-nums">
                                    Vídeos {st.watchedVideos}/{st.totalVideos} · Mat. {st.accessedMaterials}/
                                    {st.totalMaterials}
                                  </p>
                                </td>

                                <td className="px-4 py-3.5 font-mono tabular-nums">
                                  {displayAvg !== null && displayAvg !== undefined ? (
                                    <div>
                                      <span
                                        className={`font-semibold ${
                                          Number(displayAvg) >= 7 ? 'text-emerald-700' : 'text-red-700'
                                        }`}
                                      >
                                        {Number(displayAvg).toFixed(2)} / 10,00
                                      </span>
                                      <p className="text-[10px] text-[#6B7280]">
                                        {completedExams}/{st.totalModules} avaliações · Média Final{' '}
                                        {Number(st.finalAverage ?? 0).toFixed(2)}
                                      </p>
                                    </div>
                                  ) : (
                                    <span className="text-[#6B7280]">
                                      0/{st.totalModules} avaliações
                                    </span>
                                  )}
                                </td>

                                <td className="px-4 py-3.5 font-mono text-[#4B5563] tabular-nums">
                                  {formatDateBR(st.lastActivityAt)}
                                </td>

                                <td className="px-4 py-3.5">
                                  {st.needsSupport ? (
                                    <div className="space-y-1">
                                      <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                        <span>Precisa de apoio</span>
                                      </span>
                                      <ul className="space-y-0.5 text-[11px] text-[#4B5563]">
                                        {st.supportReasons.map((reason: string, idx: number) => (
                                          <li key={idx}>• {reason}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                      <span>Regular</span>
                                    </span>
                                  )}
                                </td>

                                <td className="px-4 py-3.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedStudentKey(isExpanded ? null : rowKey)}
                                    className="inline-flex items-center gap-1 rounded-md border border-[#D6CFC4] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1F2937] hover:border-[#5E1914]"
                                  >
                                    <Layers className="h-3 w-3 text-[#5E1914]" />
                                    <span>Detalhes</span>
                                    {isExpanded ? (
                                      <ChevronUp className="h-3 w-3" />
                                    ) : (
                                      <ChevronDown className="h-3 w-3" />
                                    )}
                                  </button>
                                </td>
                              </tr>

                              {isExpanded && (
                                <tr className="bg-[#FAF8F4]">
                                  <td colSpan={6} className="px-4 py-4">
                                    <p className="mb-2 text-[11px] font-semibold text-[#5E1914] uppercase">
                                      Detalhamento dos {st.totalModules} Módulos — {st.studentName} · Média Final:{' '}
                                      {Number(st.finalAverage ?? 0).toFixed(2)}
                                    </p>
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                                      {(st.moduleBreakdown || []).map((mod: any) => (
                                        <div
                                          key={mod.id}
                                          className="rounded-lg border border-[#E7E2DA] bg-white p-2.5"
                                        >
                                          <div className="flex items-center justify-between gap-2 text-[11px]">
                                            <span className="truncate font-semibold text-[#1F2937]">{mod.title}</span>
                                            <span
                                              className={`font-mono shrink-0 font-semibold tabular-nums ${
                                                mod.completed ? 'text-emerald-700' : 'text-[#5E1914]'
                                              }`}
                                            >
                                              {mod.moduleScore !== null && mod.moduleScore !== undefined
                                                ? `Nota ${Number(mod.moduleScore).toFixed(1)}`
                                                : `${mod.progressPct}%`}
                                            </span>
                                          </div>
                                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-sm bg-[#EFEBE4]">
                                            <div
                                              className={`h-full ${
                                                mod.completed ? 'bg-emerald-600' : 'bg-[#C5A059]'
                                              }`}
                                              style={{ width: `${mod.progressPct}%` }}
                                            />
                                          </div>
                                          <p className="mt-1 font-mono text-[10px] text-[#6B7280] tabular-nums">
                                            Leitura: {mod.materialRead ? 'OK' : 'Pend.'} · Vídeos {mod.watchedVideos}/
                                            {mod.totalVideos} · Prova: {mod.examSubmitted ? 'OK' : 'Pend.'}
                                          </p>
                                        </div>
                                      ))}
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* TAB: AI AGENT */}
        {tab === 'ai_agent' && <AIAgentPanel />}

        {/* TAB: CONTENT */}
        {tab === 'content' && currentDisc && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-xl border border-[#E7E2DA] bg-white p-6">
                <div className="flex items-center gap-3">
                  <IvedLogo size="xs" framed />
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#1F2937]">
                      Estrutura de Módulos, Aulas e Materiais Oficiais
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      Acervo pedagógico vinculado ao Instituto Vocare de Educação e Desenvolvimento
                    </p>
                  </div>
                </div>
                {previewVideo && (
                  <div className="mt-4 overflow-hidden rounded-lg border border-[#D6CFC4] bg-black">
                    <div className="flex items-center justify-between bg-[#F9F8F6] px-3 py-2 text-xs">
                      <span className="font-semibold text-[#5E1914]">{previewVideo.title}</span>
                      <button
                        type="button"
                        onClick={() => setPreviewVideo(null)}
                        className="font-semibold text-[#6B7280] hover:text-[#1F2937]"
                      >
                        Fechar Vídeo
                      </button>
                    </div>
                    {previewVideo.kind === 'stream' ? (
                      <video
                        key={previewVideo.src}
                        src={previewVideo.src}
                        controls
                        playsInline
                        preload="metadata"
                        className="aspect-video w-full bg-black object-contain"
                      />
                    ) : (
                      <iframe
                        key={previewVideo.src}
                        src={previewVideo.src}
                        title={previewVideo.title}
                        className="aspect-video w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    )}
                  </div>
                )}
                <div className="mt-4 space-y-4">
                  {currentDisc.modules.map((mod: any) => (
                    <div key={mod.id} className="rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4">
                      <p className="text-sm font-semibold text-[#5E1914]">{mod.title}</p>
                      <div className="mt-2 space-y-2">
                        {mod.lessons.map((les: any) => (
                          <div key={les.id} className="rounded-md border border-[#E7E2DA] bg-white p-3 text-xs">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-semibold text-[#1F2937]">{les.title}</p>
                                <p className="mt-0.5 text-[#6B7280]">
                                  {les.duration_minutes} min · {les.attachments?.length || 0} anexo(s)
                                </p>
                              </div>
                              {Boolean(les.video_url) && (
                                <button
                                  type="button"
                                  disabled={loadingVideoId === les.id}
                                  onClick={() => handlePreviewVideo(les)}
                                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#5E1914] px-2 py-1 text-[11px] font-semibold text-[#5E1914] hover:bg-[#5E1914] hover:text-white disabled:opacity-50"
                                >
                                  <Play className="h-3 w-3" />
                                  <span>{loadingVideoId === les.id ? 'Abrindo...' : 'Assistir'}</span>
                                </button>
                              )}
                            </div>
                            {les.attachments?.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {les.attachments.map((att: any) => (
                                  <button
                                    key={att.id}
                                    type="button"
                                    onClick={() => handleOpenAttachment(att)}
                                    className="inline-flex items-center gap-1 rounded border border-[#D6CFC4] bg-[#F9F8F6] px-2 py-1 text-[11px] font-medium text-[#5E1914] hover:border-[#5E1914]"
                                  >
                                    <Download className="h-3 w-3" />
                                    <span>{att.title}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-5">
              {/* New Module */}
              <form onSubmit={handleCreateModule} className="rounded-xl border border-[#E7E2DA] bg-white p-5 space-y-3">
                <h3 className="text-xs font-semibold text-[#5E1914] uppercase">Novo Módulo</h3>
                <input
                  type="text"
                  required
                  value={newModTitle}
                  onChange={(e) => setNewModTitle(e.target.value)}
                  placeholder="Ex: Módulo 03 — Escatologia e Esperança"
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#45110D]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Adicionar Módulo</span>
                </button>
              </form>

              {/* New Lesson */}
              <form onSubmit={handleCreateLesson} className="rounded-xl border border-[#E7E2DA] bg-white p-5 space-y-3">
                <h3 className="text-xs font-semibold text-[#5E1914] uppercase">Nova Videoaula</h3>
                <select
                  value={newLesson.moduleId || currentDisc.modules?.[0]?.id || 0}
                  onChange={(e) => setNewLesson({ ...newLesson, moduleId: Number(e.target.value) })}
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                >
                  {currentDisc.modules.map((m: any) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={newLesson.title}
                  onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })}
                  placeholder="Título da aula"
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  value={newLesson.videoUrl}
                  onChange={(e) => setNewLesson({ ...newLesson, videoUrl: e.target.value })}
                  placeholder="URL YouTube/Vimeo ou /assets/aistudio/..."
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  value={newLesson.description}
                  onChange={(e) => setNewLesson({ ...newLesson, description: e.target.value })}
                  placeholder="Resumo e orientações de estudo"
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#45110D]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Publicar Aula</span>
                </button>
              </form>

              {/* New Attachment */}
              <form onSubmit={handleCreateAttachment} className="rounded-xl border border-[#E7E2DA] bg-white p-5 space-y-3">
                <h3 className="text-xs font-semibold text-[#5E1914] uppercase">Anexar Material na Aula</h3>
                <select
                  value={newAttachment.lessonId}
                  onChange={(e) => setNewAttachment({ ...newAttachment, lessonId: Number(e.target.value) })}
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                >
                  <option value={0}>Selecione a aula...</option>
                  {currentDisc.modules.flatMap((m: any) =>
                    m.lessons.map((l: any) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))
                  )}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={newAttachment.title}
                    onChange={(e) => setNewAttachment({ ...newAttachment, title: e.target.value })}
                    placeholder="Nome do arquivo"
                    className="rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                  />
                  <select
                    value={newAttachment.type}
                    onChange={(e) => setNewAttachment({ ...newAttachment, type: e.target.value })}
                    className="rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                  >
                    <option value="PDF">PDF</option>
                    <option value="Slides">Slides</option>
                    <option value="Jurisprudência">Jurisprudência</option>
                    <option value="Texto Teológico">Texto Teológico</option>
                    <option value="Link Externo">Link Externo</option>
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={newAttachment.url}
                  onChange={(e) => setNewAttachment({ ...newAttachment, url: e.target.value })}
                  placeholder="https://... ou /assets/aistudio/..."
                  className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-lg border border-[#5E1914] px-4 py-2 text-xs font-semibold text-[#5E1914] hover:bg-[#5E1914] hover:text-white"
                >
                  Anexar Material
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB: ASSESSMENTS & GRADING */}
        {tab === 'assessments' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Exam Creator */}
            <form onSubmit={handleCreateAssessment} className="rounded-xl border border-[#E7E2DA] bg-white p-6 space-y-4 lg:col-span-6">
              <h2 className="font-display text-2xl font-semibold text-[#1F2937]">Criador de Prova Online</h2>
              <input
                type="text"
                required
                value={newExam.title}
                onChange={(e) => setNewExam({ ...newExam, title: e.target.value })}
                placeholder="Título da avaliação (ex: Avaliação P2)"
                className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={newExam.instructions}
                onChange={(e) => setNewExam({ ...newExam, instructions: e.target.value })}
                placeholder="Instruções aos alunos"
                className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#374151]">Tempo Limite (min)</label>
                  <input
                    type="number"
                    value={newExam.timeLimitMinutes}
                    onChange={(e) => setNewExam({ ...newExam, timeLimitMinutes: Number(e.target.value) })}
                    className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#374151]">Prazo Final</label>
                  <input
                    type="date"
                    required
                    value={newExam.dueDate}
                    onChange={(e) => setNewExam({ ...newExam, dueDate: e.target.value })}
                    className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-3 border-t border-[#E7E2DA] pt-3">
                {questions.map((q, idx) => (
                  <div key={idx} className="rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={q.type}
                        onChange={(e) => {
                          const copy = [...questions];
                          copy[idx].type = e.target.value;
                          setQuestions(copy);
                        }}
                        className="rounded border border-[#D6CFC4] bg-white px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="multipla_escolha">Múltipla Escolha (Correção Automática)</option>
                        <option value="discursiva">Discursiva (Correção Manual)</option>
                      </select>
                      <input
                        type="number"
                        step="0.5"
                        value={q.points}
                        onChange={(e) => {
                          const copy = [...questions];
                          copy[idx].points = Number(e.target.value);
                          setQuestions(copy);
                        }}
                        className="w-20 rounded border border-[#D6CFC4] bg-white px-2 py-1 text-xs"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      value={q.prompt}
                      onChange={(e) => {
                        const copy = [...questions];
                        copy[idx].prompt = e.target.value;
                        setQuestions(copy);
                      }}
                      placeholder={`Enunciado da questão ${idx + 1}`}
                      className="w-full rounded border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs"
                    />
                    {q.type === 'multipla_escolha' && (
                      <div className="space-y-1">
                        {q.options.map((opt: string, oIdx: number) => (
                          <div key={oIdx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${idx}`}
                              checked={q.correctOptionIndex === oIdx}
                              onChange={() => {
                                const copy = [...questions];
                                copy[idx].correctOptionIndex = oIdx;
                                setQuestions(copy);
                              }}
                            />
                            <input
                              type="text"
                              required
                              value={opt}
                              onChange={(e) => {
                                const copy = [...questions];
                                copy[idx].options[oIdx] = e.target.value;
                                setQuestions(copy);
                              }}
                              placeholder={`Alternativa ${oIdx + 1}`}
                              className="flex-1 rounded border border-[#D6CFC4] bg-white px-2.5 py-1 text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    setQuestions([
                      ...questions,
                      { type: 'discursiva', prompt: '', options: ['', '', '', ''], correctOptionIndex: 0, points: 5 }
                    ])
                  }
                  className="text-xs font-semibold text-[#5E1914] hover:underline"
                >
                  + Adicionar Questão
                </button>
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-[#5E1914] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#45110D]"
              >
                Publicar Avaliação
              </button>
            </form>

            {/* Essay Grading Queue */}
            <div className="rounded-xl border border-[#E7E2DA] bg-white p-6 space-y-4 lg:col-span-6">
              <h2 className="font-display text-2xl font-semibold text-[#1F2937]">Correção de Avaliações</h2>
              {(data?.submissions || []).length === 0 ? (
                <p className="text-xs text-[#6B7280]">Nenhuma prova enviada pelos discentes até o momento.</p>
              ) : (
                data.submissions.map((sub: any) => {
                  const inp = gradeInputs[sub.id] || {
                    manualScore: String(sub.manual_score ?? 0),
                    feedback: sub.professor_feedback || ''
                  };
                  return (
                    <div key={sub.id} className="rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4 space-y-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#1F2937]">
                            {sub.student_name} · {sub.assessment_title}
                          </p>
                          <p className="text-[#6B7280]">
                            Objetivas (auto): <span className="font-mono font-semibold">{sub.auto_score}</span> · Status:{' '}
                            <span className={sub.status === 'corrigida' ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                              {sub.status === 'corrigida' ? 'Corrigida' : 'Pendente de correção'}
                            </span>
                          </p>
                        </div>
                        <span className="font-mono font-semibold text-[#5E1914]">
                          {sub.total_score}/{sub.max_score}
                        </span>
                      </div>

                      {sub.questions
                        .filter((q: any) => q.type === 'discursiva')
                        .map((q: any) => (
                          <div key={q.id} className="rounded border border-[#E7E2DA] bg-white p-3">
                            <p className="font-semibold text-[#374151]">{q.prompt}</p>
                            <p className="mt-1.5 whitespace-pre-wrap text-[#1F2937]">
                              {sub.answers[String(q.id)] || 'Sem resposta.'}
                            </p>
                          </div>
                        ))}

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <input
                          type="number"
                          step="0.5"
                          value={inp.manualScore}
                          onChange={(e) =>
                            setGradeInputs({ ...gradeInputs, [sub.id]: { ...inp, manualScore: e.target.value } })
                          }
                          placeholder="Nota discursiva"
                          className="rounded border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={inp.feedback}
                          onChange={(e) =>
                            setGradeInputs({ ...gradeInputs, [sub.id]: { ...inp, feedback: e.target.value } })
                          }
                          placeholder="Comentário ao aluno"
                          className="rounded border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs sm:col-span-2"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleGradeSubmission(sub.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#45110D]"
                      >
                        <CheckSquare className="h-3.5 w-3.5" />
                        <span>Salvar Nota</span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB: GRADEBOOK */}
        {tab === 'gradebook' && currentDisc && (
          <div className="overflow-x-auto rounded-xl border border-[#E7E2DA] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E7E2DA] bg-[#F9F8F6] text-xs font-semibold text-[#5E1914] uppercase">
                <tr>
                  <th className="px-5 py-3.5">Discente</th>
                  <th className="px-5 py-3.5">CPF</th>
                  <th className="px-5 py-3.5">Frequência (%)</th>
                  <th className="px-5 py-3.5">Média Final</th>
                  <th className="px-5 py-3.5">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE6] text-xs">
                {currentDisc.roster.map((rec: any) => (
                  <tr key={rec.id}>
                    <td className="px-5 py-3 font-semibold text-[#1F2937]">{rec.student_name}</td>
                    <td className="px-5 py-3 font-mono text-[#6B7280]">{rec.cpf}</td>
                    <td className="px-5 py-3">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        defaultValue={rec.attendance_pct}
                        onBlur={(e) => handleUpdateGradebook(rec, { attendance_pct: Number(e.target.value) })}
                        className="w-20 rounded border border-[#D6CFC4] px-2 py-1 font-mono tabular-nums"
                      />
                    </td>
                    <td className="px-5 py-3">
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        max={10}
                        defaultValue={rec.final_grade}
                        onBlur={(e) => handleUpdateGradebook(rec, { final_grade: Number(e.target.value) })}
                        className="w-20 rounded border border-[#D6CFC4] px-2 py-1 font-mono tabular-nums"
                      />
                    </td>
                    <td className="px-5 py-3">
                      <select
                        value={rec.status}
                        onChange={(e) => handleUpdateGradebook(rec, { status: e.target.value })}
                        className="rounded border border-[#D6CFC4] px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="Cursando">Cursando</option>
                        <option value="Aprovado">Aprovado</option>
                        <option value="Reprovado">Reprovado</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB: FORUM */}
        {tab === 'forum' && (
          <div className="space-y-6">
            {/* Module Q&A Forum */}
            <div className="space-y-4 rounded-xl border border-[#E7E2DA] bg-white p-6">
              <div className="flex flex-col justify-between gap-3 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#1F2937]">
                    Fórum de Dúvidas por Módulo
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6B7280]">
                    Perguntas enviadas pelos alunos diretamente nos módulos das suas disciplinas.
                  </p>
                </div>

                <select
                  value={forumStatusFilter}
                  onChange={(e) => setForumStatusFilter(e.target.value as 'all' | 'aberto' | 'respondido')}
                  className="rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F2937]"
                >
                  <option value="all">Todas as dúvidas</option>
                  <option value="aberto">Aguardando resposta</option>
                  <option value="respondido">Respondidas</option>
                </select>
              </div>

              {(() => {
                const topics = (data?.moduleForumTopics || []).filter((t: any) => {
                  if (currentDisc && t.discipline_id !== currentDisc.id) return false;
                  if (forumStatusFilter !== 'all' && t.status !== forumStatusFilter) return false;
                  return true;
                });

                if (topics.length === 0) {
                  return (
                    <p className="text-xs text-[#6B7280]">
                      Nenhuma dúvida de módulo encontrada para esta seleção.
                    </p>
                  );
                }

                return topics.map((t: any) => (
                  <div key={t.id} className="space-y-3 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[#5E1914]">{t.module_title}</span>
                        <span className="mx-1.5 text-[#9CA3AF]">·</span>
                        <span className="text-[#6B7280]">{t.discipline_title}</span>
                        <h3 className="mt-1 text-base font-semibold text-[#1F2937]">{t.title}</h3>
                      </div>
                      <div className="text-right">
                        <span
                          className={`font-semibold ${
                            t.status === 'respondido' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {t.status === 'respondido' ? 'Respondida' : 'Aguardando resposta'}
                        </span>
                        <p className="font-mono mt-0.5 text-[11px] text-[#6B7280] tabular-nums">
                          {formatDateBR(t.created_at)}
                        </p>
                      </div>
                    </div>

                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#1F2937]">
                      <strong>{t.author_name}:</strong> {t.content}
                    </p>

                    {t.replies?.length > 0 && (
                      <div className="space-y-2 border-t border-[#E7E2DA] pt-3">
                        {t.replies.map((rep: any) => (
                          <div
                            key={rep.id}
                            className={`rounded border p-2.5 ${
                              rep.author_role === 'professor' || rep.author_role === 'admin'
                                ? 'border-[#C5A059]/60 bg-white'
                                : 'border-[#E7E2DA] bg-white/70'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-[#1F2937]">
                                {rep.author_name}
                                <span className="ml-1.5 text-[#5E1914]">
                                  · {rep.author_role === 'professor' ? 'Docente' : rep.author_role === 'admin' ? 'Secretaria' : 'Discente'}
                                </span>
                              </span>
                              <span className="font-mono text-[#6B7280] tabular-nums">
                                {formatDateBR(rep.created_at)}
                              </span>
                            </div>
                            <p className="mt-1 whitespace-pre-wrap text-xs text-[#1F2937]">{rep.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={moduleReplyMap[t.id] || ''}
                        onChange={(e) => setModuleReplyMap({ ...moduleReplyMap, [t.id]: e.target.value })}
                        placeholder="Escrever resposta docente para este módulo..."
                        className="flex-1 rounded border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={replyingTopicId === t.id || !(moduleReplyMap[t.id] || '').trim()}
                        onClick={() => handleReplyModuleTopic(t.id)}
                        className="inline-flex items-center gap-1 rounded bg-[#5E1914] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#45110D] disabled:opacity-50"
                      >
                        <Send className="h-3 w-3" />
                        <span>{replyingTopicId === t.id ? 'Enviando...' : 'Responder'}</span>
                      </button>
                    </div>
                  </div>
                ));
              })()}
            </div>

            {/* Lesson Comments */}
            <div className="space-y-4 rounded-xl border border-[#E7E2DA] bg-white p-6">
              <h2 className="font-display text-2xl font-semibold text-[#1F2937]">Comentários Diretos nas Aulas</h2>
              {(data?.recentQuestions || []).length === 0 ? (
                <p className="text-xs text-[#6B7280]">Nenhum comentário enviado nas videoaulas ainda.</p>
              ) : (
                data.recentQuestions.map((q: any) => (
                  <div key={q.id} className="space-y-2 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#5E1914]">
                        {q.discipline_title} · {q.lesson_title}
                      </span>
                      <span className="font-mono text-[#6B7280]">{formatDateBR(q.created_at)}</span>
                    </div>
                    <p className="text-sm text-[#1F2937]">
                      <strong>{q.author_name}:</strong> {q.content}
                    </p>
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={replyMap[q.id] || ''}
                        onChange={(e) => setReplyMap({ ...replyMap, [q.id]: e.target.value })}
                        placeholder="Responder dúvida na aula..."
                        className="flex-1 rounded border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleReplyForum(q.lesson_id, q.id)}
                        className="inline-flex items-center gap-1 rounded bg-[#5E1914] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Send className="h-3 w-3" />
                        <span>Responder</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB: REQUESTS / SUPPORT TICKETS */}
        {tab === 'requests' && <SupportTicketsPanel user={user} />}
      </main>
    </div>
  );
};
