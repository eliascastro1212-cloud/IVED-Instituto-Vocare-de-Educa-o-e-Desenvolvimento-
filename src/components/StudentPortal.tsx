import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Bot,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  Gift,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  Megaphone,
  MessageSquare,
  Play,
  QrCode,
  Search,
  Send,
  Sparkles,
  Video,
  X
} from 'lucide-react';
import type { AuthUser, FaturaItem, IssuedDocumentItem } from '../types';
import {
  apiFetch,
  fetchAuthorizedAttachment,
  fetchAuthorizedLessonVideoStreamUrl,
  formatBRL,
  formatDateBR,
  getBillingTypeLabel,
  getInvoiceStatusLabel,
  toEmbedVideoUrl
} from '../utils/api';
import { downloadModuleStudyGuidePdf, downloadOfficialDocumentPdf } from '../utils/pdfGenerator';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import { IvedLogo } from './IvedLogo';
import { PixCheckoutModal } from './PixCheckoutModal';
import { SupportTicketsPanel } from './SupportTicketsPanel';

interface StudentPortalProps {
  user: AuthUser;
}

type StudentTab =
  | 'overview'
  | 'classroom'
  | 'forum'
  | 'notifications'
  | 'requests'
  | 'assessments'
  | 'grades'
  | 'financial'
  | 'documents';

export const StudentPortal: React.FC<StudentPortalProps> = ({ user }) => {
  const [tab, setTab] = useState<StudentTab>('overview');
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Classroom state
  const [selectedCohortId, setSelectedCohortId] = useState<number>(0);
  const [classroom, setClassroom] = useState<any>(null);
  const [classroomBlocked, setClassroomBlocked] = useState(false);
  const [classroomDeniedReason, setClassroomDeniedReason] = useState<string | null>(null);
  const [selectedModuleId, setSelectedModuleId] = useState<number>(0);
  const [moduleSubTab, setModuleSubTab] = useState<'apostila' | 'videoaulas' | 'bonus' | 'forum' | 'avaliacao'>('apostila');
  const [markingMaterialId, setMarkingMaterialId] = useState<number | null>(null);
  const [inlineTopicTitle, setInlineTopicTitle] = useState('');
  const [inlineTopicContent, setInlineTopicContent] = useState('');
  const [creatingInlineTopic, setCreatingInlineTopic] = useState(false);
  const [inlineReplyMap, setInlineReplyMap] = useState<Record<number, string>>({});
  const [replyingInlineTopicId, setReplyingInlineTopicId] = useState<number | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<any>(null);
  const [lessonVideoUrl, setLessonVideoUrl] = useState<string | null>(null);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [previewPdf, setPreviewPdf] = useState<{ attachmentId: number; title: string; blobUrl: string } | null>(null);
  const [loadingAttachmentId, setLoadingAttachmentId] = useState<number | null>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');

  // Module Forum state
  const [forumModules, setForumModules] = useState<any[]>([]);
  const [forumTopics, setForumTopics] = useState<any[]>([]);
  const [forumLoading, setForumLoading] = useState(false);
  const [forumBlocked, setForumBlocked] = useState(false);
  const [forumDeniedReason, setForumDeniedReason] = useState<string | null>(null);
  const [forumFilterModuleId, setForumFilterModuleId] = useState<number>(0);
  const [forumFilterStatus, setForumFilterStatus] = useState<'all' | 'aberto' | 'respondido'>('all');
  const [forumSearch, setForumSearch] = useState('');
  const [newTopicModuleId, setNewTopicModuleId] = useState<number>(0);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicContent, setNewTopicContent] = useState('');
  const [creatingTopic, setCreatingTopic] = useState(false);
  const [topicReplyMap, setTopicReplyMap] = useState<Record<number, string>>({});
  const [replyingTopicId, setReplyingTopicId] = useState<number | null>(null);

  // Notifications state
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState<number>(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notifCategoryFilter, setNotifCategoryFilter] = useState<'all' | 'conteudo' | 'forum' | 'secretaria'>('all');
  const [markingAllNotifs, setMarkingAllNotifs] = useState(false);

  // Assessment state
  const [activeAssessment, setActiveAssessment] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [timeLeftSec, setTimeLeftSec] = useState<number | null>(null);
  const [submittingExam, setSubmittingExam] = useState(false);
  const [examResultSummary, setExamResultSummary] = useState<{
    correctCount: number;
    totalQuestions: number;
    passed: boolean;
    minPassingGrade: number;
    totalScore: number;
  } | null>(null);

  // Financial & Documents state
  const [checkoutFatura, setCheckoutFatura] = useState<FaturaItem | null>(null);
  const [activatingRecurringId, setActivatingRecurringId] = useState<number | null>(null);
  const [docEligibility, setDocEligibility] = useState<any[]>([]);
  const [issuedDocs, setIssuedDocs] = useState<IssuedDocumentItem[]>([]);
  const [issuingDoc, setIssuingDoc] = useState(false);
  const [previewDocModal, setPreviewDocModal] = useState<IssuedDocumentItem | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const trackedVideosRef = useRef<Set<number>>(new Set());

  // Classroom content topic search state
  const [contentSearchQuery, setContentSearchQuery] = useState('');
  const [contentSearchType, setContentSearchType] = useState<'all' | 'videos' | 'materials'>('all');
  const [contentSearchResults, setContentSearchResults] = useState<any[]>([]);
  const [contentSearching, setContentSearching] = useState(false);
  const [contentSearchError, setContentSearchError] = useState<string | null>(null);
  const [classroomTreeFilter, setClassroomTreeFilter] = useState('');
  const pendingNavigationRef = useRef<{ cohortId: number; lessonId: number; attachmentId?: number; moduleId?: number } | null>(null);

  const clearPreviewPdf = () => {
    setPreviewPdf((prev) => {
      if (prev?.blobUrl) URL.revokeObjectURL(prev.blobUrl);
      return null;
    });
  };

  const clearLessonVideo = () => {
    setLessonVideoUrl(null);
    setVideoError(null);
  };

  useEffect(() => {
    return () => {
      setPreviewPdf((prev) => {
        if (prev?.blobUrl) URL.revokeObjectURL(prev.blobUrl);
        return null;
      });
    };
  }, []);

  const syncClassroomProgressState = (
    progressSummary: any,
    updates?: { lessonId?: number; videoWatched?: boolean; completed?: boolean; accessedAttachmentId?: number }
  ) => {
    const moduleStatsMap = new Map<number, any>(
      (progressSummary?.modules || []).map((m: any) => [m.id, m])
    );

    setClassroom((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        ...(progressSummary ? { progressSummary } : {}),
        disciplines: prev.disciplines.map((d: any) => ({
          ...d,
          modules: d.modules.map((m: any) => ({
            ...m,
            moduleStats: moduleStatsMap.get(m.id) ?? m.moduleStats,
            lessons: m.lessons.map((l: any) => {
              const isTargetLesson = updates?.lessonId === l.id;
              return {
                ...l,
                ...(isTargetLesson && updates?.videoWatched !== undefined
                  ? { video_watched: updates.videoWatched ? 1 : 0 }
                  : {}),
                ...(isTargetLesson && updates?.completed !== undefined
                  ? { completed: updates.completed ? 1 : 0 }
                  : {}),
                attachments: (l.attachments || []).map((att: any) =>
                  updates?.accessedAttachmentId === att.id ? { ...att, accessed: 1 } : att
                )
              };
            })
          }))
        }))
      };
    });

    if (updates) {
      setSelectedLesson((prev: any) => {
        if (!prev) return prev;
        const isTargetLesson = updates.lessonId === prev.id;
        return {
          ...prev,
          ...(isTargetLesson && updates.videoWatched !== undefined
            ? { video_watched: updates.videoWatched ? 1 : 0 }
            : {}),
          ...(isTargetLesson && updates.completed !== undefined
            ? { completed: updates.completed ? 1 : 0 }
            : {}),
          attachments: (prev.attachments || []).map((att: any) =>
            updates.accessedAttachmentId === att.id ? { ...att, accessed: 1 } : att
          )
        };
      });
    }
  };

  const refreshProgressSilently = async (cohortId?: number) => {
    try {
      const requests: Promise<any>[] = [apiFetch('/api/student/dashboard')];
      if (cohortId) {
        requests.push(apiFetch(`/api/student/classroom/${cohortId}`));
      }
      const [dash, cls] = await Promise.all(requests);
      if (dash) setDashboard(dash);
      if (cls) {
        setClassroom((prev: any) => {
          if (!prev) return cls;
          return {
            ...cls,
            disciplines: cls.disciplines
          };
        });
        setSelectedLesson((prev: any) => {
          if (!prev) return prev;
          const updated = cls.disciplines
            ?.flatMap((d: any) => d.modules.flatMap((m: any) => m.lessons))
            ?.find((l: any) => l.id === prev.id);
          return updated || prev;
        });
      }
    } catch {
      // Ignore silent refresh errors
    }
  };

  const trackLessonVideoWatched = async (lessonId: number) => {
    if (!lessonId || trackedVideosRef.current.has(lessonId)) return;
    trackedVideosRef.current.add(lessonId);
    try {
      const res = await apiFetch<{
        videoWatched: boolean;
        lessonCompleted: boolean;
        progressSummary: any;
      }>(`/api/student/lessons/${lessonId}/track-video`, {
        method: 'POST'
      });
      syncClassroomProgressState(res.progressSummary, {
        lessonId,
        videoWatched: res.videoWatched,
        completed: res.lessonCompleted
      });
      void refreshProgressSilently();
      void loadDocuments();
    } catch {
      trackedVideosRef.current.delete(lessonId);
    }
  };

  const openAuthorizedPdfPreview = async (att: any) => {
    setLoadingAttachmentId(att.id);
    setError(null);
    try {
      const res = await fetchAuthorizedAttachment(att.id);
      if (res.type === 'blob') {
        setPreviewPdf((prev) => {
          if (prev?.blobUrl) URL.revokeObjectURL(prev.blobUrl);
          return { attachmentId: att.id, title: att.title, blobUrl: res.blobUrl };
        });
        syncClassroomProgressState(null, { accessedAttachmentId: att.id });
        void refreshProgressSilently(selectedCohortId);
      } else {
        setError('Este anexo é um link externo. Utilize "Abrir / Baixar".');
      }
    } catch (err: any) {
      setError(err.message || 'Não foi possível carregar o material didático.');
    } finally {
      setLoadingAttachmentId(null);
    }
  };

  const handleOpenOrDownloadAttachment = async (att: any) => {
    setLoadingAttachmentId(att.id);
    setError(null);
    try {
      const res = await fetchAuthorizedAttachment(att.id);
      syncClassroomProgressState(null, { accessedAttachmentId: att.id });
      void refreshProgressSilently(selectedCohortId);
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
      setError(err.message || 'Acesso negado ao material didático.');
    } finally {
      setLoadingAttachmentId(null);
    }
  };

  const loadNotifications = async (silent = false) => {
    if (!silent) setNotificationsLoading(true);
    try {
      const res = await apiFetch<{ notifications: any[]; unreadCount: number }>('/api/student/notifications');
      setNotifications(res.notifications || []);
      setUnreadNotificationsCount(Number(res.unreadCount || 0));
    } catch {
      // ignore transient background polling errors
    } finally {
      if (!silent) setNotificationsLoading(false);
    }
  };

  const loadDocuments = async () => {
    try {
      const docsData = await apiFetch('/api/student/documents');
      setDocEligibility(docsData.eligibility || []);
      setIssuedDocs(docsData.issued || []);
    } catch {
      // ignore background refresh error
    }
  };

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch('/api/student/dashboard');
      setDashboard(data);
      setUnreadNotificationsCount(Number(data.unreadNotificationsCount || 0));
      if (data.enrollments?.length > 0 && !selectedCohortId) {
        setSelectedCohortId(data.enrollments[0].cohort_id);
      }
      await loadDocuments();
      void loadNotifications(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    const poll = setInterval(() => {
      void loadNotifications(true);
    }, 30000);
    return () => clearInterval(poll);
  }, []);

  useEffect(() => {
    if (tab === 'notifications') {
      void loadNotifications(false);
    } else if (tab === 'documents') {
      void loadDocuments();
    }
  }, [tab]);

  useEffect(() => {
    const q = contentSearchQuery.trim();
    if (q.length < 2) {
      setContentSearchResults([]);
      setContentSearchError(null);
      setContentSearching(false);
      return;
    }

    let cancelled = false;
    setContentSearching(true);
    setContentSearchError(null);
    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch<{ results: any[] }>(
          `/api/student/classroom-search?q=${encodeURIComponent(q)}&type=${contentSearchType}`
        );
        if (!cancelled) {
          setContentSearchResults(res.results || []);
        }
      } catch (err: any) {
        if (!cancelled) {
          setContentSearchError(err.message || 'Não foi possível pesquisar os conteúdos.');
        }
      } finally {
        if (!cancelled) {
          setContentSearching(false);
        }
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [contentSearchQuery, contentSearchType]);

  const openSpecificLessonAndOptionalAttachment = async (lesson: any, attachmentId?: number) => {
    await selectLesson(lesson);
    if (attachmentId && Array.isArray(lesson.attachments)) {
      const att = lesson.attachments.find((a: any) => a.id === attachmentId);
      if (att) {
        const isPdf = att.type === 'PDF' || String(att.url || '').toLowerCase().endsWith('.pdf');
        if (isPdf && String(att.url || '').startsWith('/assets/')) {
          void openAuthorizedPdfPreview(att);
        } else {
          void handleOpenOrDownloadAttachment(att);
        }
      }
    }
  };

  const handleOpenSearchResult = (result: any) => {
    const targetCohortId = Number(result.cohortId);
    const targetLessonId = Number(result.lessonId);
    const targetAttachmentId = result.attachmentId ? Number(result.attachmentId) : undefined;
    setModuleSubTab(result.kind === 'video' ? 'videoaulas' : 'apostila');

    if (tab === 'classroom' && selectedCohortId === targetCohortId && classroom) {
      const allMods = (classroom.disciplines || []).flatMap((d: any) => d.modules || []);
      const parentMod = allMods.find((m: any) => (m.lessons || []).some((l: any) => l.id === targetLessonId));
      if (parentMod) setSelectedModuleId(parentMod.id);
      const allLessons = allMods.flatMap((m: any) => m.lessons || []);
      const found = allLessons.find((l: any) => l.id === targetLessonId);
      if (found) {
        void openSpecificLessonAndOptionalAttachment(found, targetAttachmentId);
        setContentSearchQuery('');
        return;
      }
    }

    pendingNavigationRef.current = {
      cohortId: targetCohortId,
      lessonId: targetLessonId,
      attachmentId: targetAttachmentId
    };
    setContentSearchQuery('');
    setSelectedCohortId(targetCohortId);
    setTab('classroom');
  };

  const loadClassroom = async (cohortId: number) => {
    if (!cohortId) return;
    setClassroomBlocked(false);
    setClassroomDeniedReason(null);
    clearPreviewPdf();
    try {
      const res = await apiFetch(`/api/student/classroom/${cohortId}`);
      setClassroom(res);

      const allMods = (res.disciplines || []).flatMap((d: any) => d.modules || []);
      const pending = pendingNavigationRef.current;
      const allLessons = allMods.flatMap((m: any) => m.lessons || []);
      const pendingLesson =
        pending && pending.cohortId === cohortId
          ? allLessons.find((l: any) => l.id === pending.lessonId)
          : null;

      if (pendingLesson) {
        const parentMod = allMods.find((m: any) => (m.lessons || []).some((l: any) => l.id === pendingLesson.id));
        if (parentMod) setSelectedModuleId(parentMod.id);
        const targetAttachmentId = pending?.attachmentId;
        pendingNavigationRef.current = null;
        await openSpecificLessonAndOptionalAttachment(pendingLesson, targetAttachmentId);
      } else {
        const targetMod =
          (pending?.moduleId && allMods.find((m: any) => m.id === pending.moduleId)) ||
          allMods.find((m: any) => !m.moduleStats?.isLocked && !m.moduleStats?.completed) ||
          allMods.find((m: any) => !m.moduleStats?.isLocked) ||
          allMods[0];
        if (pending) pendingNavigationRef.current = null;
        if (targetMod) {
          setSelectedModuleId(targetMod.id);
          const firstLesson = targetMod.lessons?.[0] || null;
          if (firstLesson) {
            await selectLesson(firstLesson);
          } else {
            setSelectedLesson(null);
          }
        } else {
          setSelectedModuleId(0);
          setSelectedLesson(null);
        }
      }
    } catch (err: any) {
      if (err.financialBlocked) {
        setClassroomBlocked(true);
        setClassroom(null);
      } else if (err.status === 403) {
        setClassroomDeniedReason(err.message || 'Acesso restrito a alunos com matrícula ativa.');
        setClassroom(null);
      } else {
        setError(err.message);
      }
    }
  };

  useEffect(() => {
    if (tab === 'classroom' && selectedCohortId) {
      loadClassroom(selectedCohortId);
    }
  }, [tab, selectedCohortId]);

  const selectLesson = async (lesson: any) => {
    setSelectedLesson(lesson);
    clearPreviewPdf();
    clearLessonVideo();

    if (String(lesson.video_url || '').startsWith('/assets/aistudio/')) {
      setLoadingVideo(true);
      fetchAuthorizedLessonVideoStreamUrl(lesson.id)
        .then((streamUrl) => {
          setLessonVideoUrl(streamUrl);
        })
        .catch((err: any) => {
          setVideoError(err?.message || 'Não foi possível carregar a videoaula.');
        })
        .finally(() => {
          setLoadingVideo(false);
        });
    } else {
      setLoadingVideo(false);
    }

    const defaultPdf = lesson.attachments?.find(
      (att: any) => att.type === 'PDF' && String(att.url || '').startsWith('/assets/')
    );
    if (defaultPdf) {
      void openAuthorizedPdfPreview(defaultPdf);
    }
    try {
      const res = await apiFetch<{ comments: any[] }>(`/api/lessons/${lesson.id}/comments`);
      setComments(res.comments);
    } catch {
      setComments([]);
    }
  };

  useEffect(() => {
    if (
      tab !== 'classroom' ||
      moduleSubTab !== 'videoaulas' ||
      !selectedLesson ||
      selectedLesson.video_watched === 1 ||
      String(selectedLesson.video_url || '').startsWith('/assets/aistudio/')
    ) {
      return;
    }
    const timer = setTimeout(() => {
      void trackLessonVideoWatched(selectedLesson.id);
    }, 5000);
    return () => clearTimeout(timer);
  }, [tab, moduleSubTab, selectedLesson?.id, selectedLesson?.video_url, selectedLesson?.video_watched]);

  const handleToggleLessonComplete = async (lessonId: number) => {
    try {
      const res = await apiFetch<{ completed: boolean; videoWatched?: boolean; progressSummary?: any }>(
        `/api/student/lessons/${lessonId}/toggle`,
        {
          method: 'POST'
        }
      );
      syncClassroomProgressState(res.progressSummary, {
        lessonId,
        videoWatched: res.videoWatched ?? res.completed,
        completed: res.completed
      });
      if (!res.completed) {
        trackedVideosRef.current.delete(lessonId);
      }
      const [dash] = await Promise.all([apiFetch('/api/student/dashboard'), loadDocuments()]);
      setDashboard(dash);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLesson || !newComment.trim()) return;
    try {
      const res = await apiFetch<{ comment: any }>(`/api/lessons/${selectedLesson.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: newComment })
      });
      setComments([...comments, res.comment]);
      setNewComment('');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const openAssessment = async (assessmentId: number, retake = false) => {
    setError(null);
    setFeedbackMsg(null);
    setExamResultSummary(null);
    try {
      const res = await apiFetch(
        `/api/student/assessments/${assessmentId}${retake ? '?retake=1' : ''}`
      );
      setActiveAssessment(res);
      const parsedAnswers = res.submission
        ? res.submission.answers || (res.submission.answers_json ? JSON.parse(res.submission.answers_json) : {})
        : {};
      setAnswers(parsedAnswers);
      if (!res.submission && res.assessment.time_limit_minutes) {
        setTimeLeftSec(res.assessment.time_limit_minutes * 60);
      } else {
        setTimeLeftSec(null);
      }
      setTab('assessments');
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    if (timeLeftSec === null || timeLeftSec <= 0 || activeAssessment?.submission) return;
    const timer = setInterval(() => {
      setTimeLeftSec((prev) => (prev && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeftSec, activeAssessment]);

  const handleMarkModuleMaterialRead = async (moduleId: number, downloadedPdf = false) => {
    setMarkingMaterialId(moduleId);
    setError(null);
    try {
      const res = await apiFetch<{ progressSummary?: any }>(
        `/api/student/modules/${moduleId}/material-read`,
        {
          method: 'POST',
          body: JSON.stringify({ downloadedPdf })
        }
      );
      if (res.progressSummary) {
        syncClassroomProgressState(res.progressSummary);
      }
      await Promise.all([refreshProgressSilently(selectedCohortId), loadDocuments()]);
      setFeedbackMsg(
        downloadedPdf
          ? 'Apostila oficial em PDF gerada e leitura do material didático registrada.'
          : 'Leitura do material didático concluída com sucesso.'
      );
    } catch (err: any) {
      setError(err.message || 'Não foi possível registrar a leitura do material.');
    } finally {
      setMarkingMaterialId(null);
    }
  };

  const handleInlineCreateModuleTopic = async (moduleId: number, e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineTopicTitle.trim() || !inlineTopicContent.trim()) return;
    setCreatingInlineTopic(true);
    setError(null);
    try {
      const res = await apiFetch<{ topic: any }>(`/api/modules/${moduleId}/forum/topics`, {
        method: 'POST',
        body: JSON.stringify({ title: inlineTopicTitle, content: inlineTopicContent })
      });
      if (res.topic) {
        setClassroom((prev: any) => {
          if (!prev) return prev;
          return {
            ...prev,
            disciplines: prev.disciplines.map((d: any) => ({
              ...d,
              modules: d.modules.map((m: any) =>
                m.id === moduleId
                  ? { ...m, forumTopics: [res.topic, ...(m.forumTopics || [])] }
                  : m
              )
            }))
          };
        });
      }
      setInlineTopicTitle('');
      setInlineTopicContent('');
      setFeedbackMsg('Tópico publicado no Fórum de Discussão deste módulo.');
    } catch (err: any) {
      setError(err.message || 'Erro ao publicar tópico no módulo.');
    } finally {
      setCreatingInlineTopic(false);
    }
  };

  const handleInlineReplyModuleTopic = async (moduleId: number, topicId: number) => {
    const content = (inlineReplyMap[topicId] || '').trim();
    if (!content) return;
    setReplyingInlineTopicId(topicId);
    setError(null);
    try {
      const res = await apiFetch<{ reply: any; topicStatus: string }>(`/api/forum/topics/${topicId}/replies`, {
        method: 'POST',
        body: JSON.stringify({ content })
      });
      setClassroom((prev: any) => {
        if (!prev) return prev;
        return {
          ...prev,
          disciplines: prev.disciplines.map((d: any) => ({
            ...d,
            modules: d.modules.map((m: any) =>
              m.id === moduleId
                ? {
                    ...m,
                    forumTopics: (m.forumTopics || []).map((t: any) =>
                      t.id === topicId
                        ? { ...t, status: res.topicStatus || t.status, replies: [...(t.replies || []), res.reply] }
                        : t
                    )
                  }
                : m
            )
          }))
        };
      });
      setInlineReplyMap((prev) => ({ ...prev, [topicId]: '' }));
    } catch (err: any) {
      setError(err.message || 'Não foi possível enviar a resposta.');
    } finally {
      setReplyingInlineTopicId(null);
    }
  };

  const handleSubmitExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssessment) return;
    setError(null);
    setFeedbackMsg(null);

    const kind = activeAssessment.assessment?.assessment_kind;
    if (kind === 'module_exam' || kind === 'course_final') {
      const unanswered = (activeAssessment.questions || []).filter(
        (q: any) => typeof answers[String(q.id)] !== 'number'
      );
      if (unanswered.length > 0) {
        setError(
          `Responda todas as ${activeAssessment.questions.length} questões objetivas antes de enviar (faltam ${unanswered.length}).`
        );
        return;
      }
    }

    setSubmittingExam(true);
    try {
      const res = await apiFetch<{
        submission: any;
        correctCount: number;
        totalQuestions: number;
        passed: boolean;
        minPassingGrade: number;
      }>(`/api/student/assessments/${activeAssessment.assessment.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers })
      });

      const refreshed = await apiFetch(`/api/student/assessments/${activeAssessment.assessment.id}`);
      setActiveAssessment(refreshed);
      setExamResultSummary({
        correctCount: res.correctCount,
        totalQuestions: res.totalQuestions,
        passed: res.passed,
        minPassingGrade: res.minPassingGrade,
        totalScore: Number(res.submission?.total_score ?? 0)
      });
      setTimeLeftSec(null);
      await loadDashboard();
      if (selectedCohortId) {
        await refreshProgressSilently(selectedCohortId);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmittingExam(false);
    }
  };

  const handleIssueDocument = async (cohortId: number, docType: string) => {
    setIssuingDoc(true);
    setError(null);
    setFeedbackMsg(null);
    try {
      const res = await apiFetch<{ document: IssuedDocumentItem }>('/api/student/documents/issue', {
        method: 'POST',
        body: JSON.stringify({ cohortId, docType })
      });
      setIssuedDocs([res.document, ...issuedDocs]);
      if (res.document.approved) {
        await downloadOfficialDocumentPdf(res.document);
        setFeedbackMsg(`Documento emitido e validado (${res.document.verification_hash}).`);
      } else {
        setFeedbackMsg('Solicitação registrada. Aguardando homologação final da Secretaria.');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIssuingDoc(false);
    }
  };

  const handleActivateRecurring = async (enrollmentId: number) => {
    setActivatingRecurringId(enrollmentId);
    setError(null);
    setFeedbackMsg(null);
    try {
      const res = await apiFetch<{ fatura: FaturaItem; subscriptionId: string }>(
        `/api/enrollments/${enrollmentId}/activate-recurring`,
        {
          method: 'POST',
          body: JSON.stringify({ billingType: 'PIX' })
        }
      );
      await loadDashboard();
      setCheckoutFatura(res.fatura);
      setFeedbackMsg(`Recorrência mensal Asaas ativada (${res.subscriptionId}) com QR Code Pix.`);
    } catch (err: any) {
      setError(err.message || 'Erro ao ativar recorrência mensal.');
    } finally {
      setActivatingRecurringId(null);
    }
  };

  const loadCohortForum = async (cohortId: number) => {
    if (!cohortId) return;
    setForumLoading(true);
    setForumBlocked(false);
    setForumDeniedReason(null);
    setError(null);
    try {
      const res = await apiFetch<{ modules: any[]; topics: any[] }>(`/api/student/cohorts/${cohortId}/forum`);
      setForumModules(res.modules || []);
      setForumTopics(res.topics || []);
      if ((res.modules || []).length > 0 && !newTopicModuleId) {
        setNewTopicModuleId(res.modules[0].id);
      }
    } catch (err: any) {
      if (err.financialBlocked) {
        setForumBlocked(true);
        setForumTopics([]);
      } else if (err.status === 403) {
        setForumDeniedReason(err.message || 'Acesso restrito a alunos com matrícula ativa.');
        setForumTopics([]);
      } else {
        setError(err.message || 'Erro ao carregar o fórum dos módulos.');
      }
    } finally {
      setForumLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'forum' && selectedCohortId) {
      void loadCohortForum(selectedCohortId);
    }
  }, [tab, selectedCohortId]);

  const handleCreateForumTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetModId = newTopicModuleId || forumFilterModuleId || forumModules[0]?.id;
    if (!targetModId) return;
    setCreatingTopic(true);
    setError(null);
    setFeedbackMsg(null);
    try {
      const res = await apiFetch<{ topic: any }>(`/api/modules/${targetModId}/forum/topics`, {
        method: 'POST',
        body: JSON.stringify({
          title: newTopicTitle,
          content: newTopicContent
        })
      });
      if (res.topic) {
        setForumTopics((prev) => [res.topic, ...prev]);
      } else {
        await loadCohortForum(selectedCohortId);
      }
      setNewTopicTitle('');
      setNewTopicContent('');
      setFeedbackMsg('Dúvida publicada no fórum do módulo. O docente responsável já pode responder.');
    } catch (err: any) {
      setError(err.message || 'Não foi possível enviar sua dúvida.');
    } finally {
      setCreatingTopic(false);
    }
  };

  const handlePostForumReply = async (topicId: number) => {
    const content = (topicReplyMap[topicId] || '').trim();
    if (!content) return;
    setReplyingTopicId(topicId);
    setError(null);
    try {
      const res = await apiFetch<{ reply: any; topicStatus: string }>(`/api/forum/topics/${topicId}/replies`, {
        method: 'POST',
        body: JSON.stringify({ content })
      });
      setForumTopics((prev) =>
        prev.map((t) =>
          t.id === topicId
            ? {
                ...t,
                status: res.topicStatus || t.status,
                replies: [...(t.replies || []), res.reply]
              }
            : t
        )
      );
      setTopicReplyMap((prev) => ({ ...prev, [topicId]: '' }));
    } catch (err: any) {
      setError(err.message || 'Não foi possível publicar a resposta.');
    } finally {
      setReplyingTopicId(null);
    }
  };

  const openModuleForum = (moduleId: number) => {
    setForumFilterModuleId(moduleId);
    setNewTopicModuleId(moduleId);
    setTab('forum');
  };

  const handleMarkNotificationRead = async (notifId: number) => {
    try {
      const res = await apiFetch<{ ok: boolean; unreadCount: number }>(`/api/student/notifications/${notifId}/read`, {
        method: 'POST'
      });
      setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, is_read: 1 } : n)));
      setUnreadNotificationsCount(Number(res.unreadCount || 0));
    } catch (err: any) {
      setError(err.message || 'Não foi possível atualizar a notificação.');
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    setMarkingAllNotifs(true);
    try {
      await apiFetch('/api/student/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      setUnreadNotificationsCount(0);
      setFeedbackMsg('Todas as notificações foram marcadas como lidas.');
    } catch (err: any) {
      setError(err.message || 'Não foi possível marcar as notificações como lidas.');
    } finally {
      setMarkingAllNotifs(false);
    }
  };

  const handleOpenNotificationTarget = async (notif: any) => {
    if (notif.is_read === 0) {
      await handleMarkNotificationRead(notif.id);
    }
    if (notif.cohort_id) {
      setSelectedCohortId(Number(notif.cohort_id));
    }
    const validTabs: StudentTab[] = [
      'overview',
      'classroom',
      'forum',
      'requests',
      'assessments',
      'grades',
      'financial',
      'documents'
    ];
    const target: StudentTab = validTabs.includes(notif.link_tab) ? notif.link_tab : 'overview';
    setTab(target);
  };

  const navItems: Array<{ id: StudentTab; label: string; icon: any }> = [
    { id: 'overview', label: 'Visão Geral', icon: LayoutDashboard },
    { id: 'classroom', label: 'Sala de Aula (AVA)', icon: BookOpen },
    { id: 'forum', label: 'Fórum dos Módulos', icon: MessageSquare },
    { id: 'notifications', label: 'Notificações', icon: Bell },
    { id: 'requests', label: 'Solicitações / Chamados', icon: LifeBuoy },
    { id: 'assessments', label: 'Avaliações Online', icon: ClipboardList },
    { id: 'grades', label: 'Boletim', icon: GraduationCap },
    { id: 'financial', label: 'Financeiro', icon: CreditCard },
    { id: 'documents', label: 'Certificados e Histórico', icon: Award }
  ];

  if (loading && !dashboard) {
    return (
      <div className="mx-auto max-w-[1440px] p-8">
        <div className="h-64 animate-pulse rounded-xl border border-[#E7E2DA] bg-white" />
      </div>
    );
  }

  const overdueInvoices = (dashboard?.invoices || []).filter((i: FaturaItem) => i.status === 'OVERDUE');
  const primaryEnrollment = dashboard?.enrollments?.[0];
  const flatLessons: any[] = classroom
    ? classroom.disciplines.flatMap((d: any) => d.modules.flatMap((m: any) => m.lessons))
    : [];
  const currentLessonIndex = selectedLesson ? flatLessons.findIndex((l) => l.id === selectedLesson.id) : -1;
  const prevLesson = currentLessonIndex > 0 ? flatLessons[currentLessonIndex - 1] : null;
  const nextLesson =
    currentLessonIndex >= 0 && currentLessonIndex < flatLessons.length - 1
      ? flatLessons[currentLessonIndex + 1]
      : null;

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-6 lg:flex-row lg:px-8">
      {/* Sidebar */}
      <aside className="w-full shrink-0 lg:w-64">
        <div className="rounded-xl border border-[#E7E2DA] bg-white p-4">
          <div className="flex items-center gap-3 border-b border-[#E7E2DA] pb-3">
            <IvedLogo size="xs" framed />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#5E1914]">Área do Discente</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-[#1F2937]">{user.name}</p>
              <p className="truncate text-xs text-[#6B7280]">{user.email}</p>
            </div>
          </div>

          <nav className="mt-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#5E1914] text-white'
                      : 'text-[#374151] hover:bg-[#F9F8F6] hover:text-[#5E1914]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {item.id === 'notifications' && unreadNotificationsCount > 0 && (
                    <span
                      className={`ml-auto font-mono text-[11px] font-semibold tabular-nums ${
                        active ? 'text-[#F5E6C8]' : 'text-[#5E1914]'
                      }`}
                    >
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 space-y-6">
        {/* Global Content Search Bar (Videos & Reading Materials) */}
        <section className="rounded-xl border border-[#E7E2DA] bg-white p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <input
                type="search"
                value={contentSearchQuery}
                onChange={(e) => setContentSearchQuery(e.target.value)}
                placeholder="Pesquisar tópico nos vídeos e materiais de leitura (ex.: concílio, LGPD, tipologia, estatuto)..."
                aria-label="Pesquisar tópicos em vídeos e materiais de leitura"
                className="w-full rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] py-2.5 pr-9 pl-10 text-xs text-[#1F2937] focus:border-[#5E1914] focus:bg-white focus:outline-none sm:text-sm"
              />
              {contentSearchQuery && (
                <button
                  type="button"
                  onClick={() => setContentSearchQuery('')}
                  aria-label="Limpar pesquisa"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#6B7280] hover:bg-[#EFEBE4] hover:text-[#1F2937]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-1">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'videos', label: 'Vídeos' },
                  { id: 'materials', label: 'Materiais de Leitura' }
                ] as const
              ).map((flt) => (
                <button
                  key={flt.id}
                  type="button"
                  onClick={() => setContentSearchType(flt.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    contentSearchType === flt.id
                      ? 'bg-[#5E1914] text-white'
                      : 'text-[#4B5563] hover:bg-white hover:text-[#1F2937]'
                  }`}
                >
                  {flt.label}
                </button>
              ))}
            </div>
          </div>

          {contentSearchQuery.trim().length === 1 && (
            <p className="mt-2 text-xs text-[#6B7280]">
              Digite pelo menos 2 caracteres para buscar nos módulos, videoaulas e apostilas.
            </p>
          )}

          {contentSearchQuery.trim().length >= 2 && (
            <div className="mt-3 border-t border-[#F1EDE6] pt-3">
              {contentSearching ? (
                <p className="text-xs text-[#6B7280]">Pesquisando tópicos nos módulos...</p>
              ) : contentSearchError ? (
                <p className="text-xs text-red-700">{contentSearchError}</p>
              ) : contentSearchResults.length === 0 ? (
                <p className="text-xs text-[#6B7280]">
                  Nenhum vídeo ou material de leitura encontrado para &ldquo;{contentSearchQuery.trim()}&rdquo;.
                </p>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                    <span className="font-mono font-semibold text-[#5E1914] tabular-nums">
                      {contentSearchResults.length} resultado(s) para &ldquo;{contentSearchQuery.trim()}&rdquo;
                    </span>
                    <button
                      type="button"
                      onClick={() => setContentSearchQuery('')}
                      className="font-semibold text-[#5E1914] hover:underline"
                    >
                      Fechar resultados
                    </button>
                  </div>

                  <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                    {contentSearchResults.map((res, idx) => {
                      const isVideo = res.kind === 'video';
                      return (
                        <div
                          key={`${res.kind}-${res.lessonId}-${res.attachmentId || 0}-${idx}`}
                          className="flex flex-col justify-between gap-3 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-3.5 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span className="inline-flex items-center gap-1 font-semibold text-[#5E1914]">
                                {isVideo ? <Video className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                                <span>{isVideo ? 'Videoaula' : `Material de Leitura · ${res.attachmentType || 'PDF'}`}</span>
                              </span>
                              <span className="text-[#9CA3AF]">·</span>
                              <span className="truncate text-[#4B5563]">{res.courseTitle}</span>
                              <span className="text-[#9CA3AF]">·</span>
                              <span className="truncate text-[#6B7280]">{res.moduleTitle}</span>
                              {isVideo && res.durationMinutes && (
                                <>
                                  <span className="text-[#9CA3AF]">·</span>
                                  <span className="font-mono text-[#6B7280] tabular-nums">
                                    {res.durationMinutes} min
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="mt-1 text-xs font-semibold text-[#1F2937]">{res.title}</p>
                            <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#4B5563]">
                              {res.snippet}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenSearchResult(res)}
                            className="shrink-0 rounded-lg bg-[#5E1914] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#45110D]"
                          >
                            {isVideo ? 'Assistir Aula' : 'Abrir Material'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}
        {feedbackMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {feedbackMsg}
          </div>
        )}

        {overdueInvoices.length > 0 && (
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <p className="text-sm font-semibold text-amber-900">
                  Pendência Financeira Identificada ({overdueInvoices.length} fatura em atraso)
                </p>
                <p className="text-xs text-amber-800">
                  Regularize via Pix QR Code ou Boleto para evitar suspensão do acesso às aulas.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTab('financial')}
              className="shrink-0 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#45110D]"
            >
              Regularizar Agora
            </button>
          </div>
        )}

        {/* TAB: OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#5E1914] uppercase">Painel do Aluno</p>
                <h1 className="font-display text-3xl font-semibold text-[#1F2937]">
                  Bem-vindo(a), {user.name.split(' ')[0]}
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setTab('notifications')}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2 text-xs font-semibold text-[#1F2937] hover:border-[#5E1914] hover:text-[#5E1914]"
                >
                  <Bell className="h-4 w-4 text-[#5E1914]" />
                  <span>Avisos</span>
                  <span className="font-mono text-[11px] font-semibold text-[#5E1914] tabular-nums">
                    ({unreadNotificationsCount})
                  </span>
                </button>
                {primaryEnrollment && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCohortId(primaryEnrollment.cohort_id);
                      setTab('documents');
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#C5A059] bg-white px-4 py-2 text-xs font-semibold text-[#5E1914] hover:bg-[#F9F8F6]"
                  >
                    <Award className="h-4 w-4" />
                    <span>Certificados e Histórico</span>
                  </button>
                )}
              </div>
            </div>

            {/* Continue Watching & Enrollments */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-[#E7E2DA] bg-white p-6 lg:col-span-7">
                <p className="text-xs font-semibold text-[#5E1914]">Continuar de Onde Parou</p>
                {primaryEnrollment ? (
                  <div className="mt-3">
                    <p className="text-xs text-[#6B7280]">
                      {primaryEnrollment.area} · {primaryEnrollment.cohort_name}
                    </p>
                    <h2 className="font-display mt-1 text-2xl font-semibold text-[#1F2937]">
                      {primaryEnrollment.course_title}
                    </h2>

                    {(() => {
                      const modPct = primaryEnrollment.modulesCompletionPct ?? 0;
                      const doneMods = primaryEnrollment.completedModules ?? 0;
                      const totalMods = primaryEnrollment.totalModules ?? 8;
                      const completedExamsCount = primaryEnrollment.completedExamsCount ?? 0;
                      const partialAvg = primaryEnrollment.partialAverage;
                      const finalAvg = Number(primaryEnrollment.finalAverage ?? 0);
                      const all8Completed = Boolean(primaryEnrollment.all8ModulesCompleted);
                      const certEligible = Boolean(primaryEnrollment.certificateEligibleByGrades);

                      return (
                        <div className="mt-4 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4">
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F2937]">
                              <Layers className="h-3.5 w-3.5 text-[#5E1914]" />
                              <span>Trilha Sequencial dos {totalMods} Módulos</span>
                            </span>
                            <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                              <span className="font-semibold text-[#5E1914]">
                                {modPct}% ({doneMods}/{totalMods} módulos)
                              </span>
                              <span className="text-[#9CA3AF]">·</span>
                              <span className="font-semibold text-[#1F2937]">
                                Média Final: {finalAvg.toFixed(2)}
                              </span>
                            </div>
                          </div>

                          {/* Segmented 8-Module Visual Track + Final Average Milestone */}
                          <div
                            className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-9"
                            role="progressbar"
                            aria-valuenow={modPct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label="Progresso granular dos 8 módulos"
                          >
                            {(primaryEnrollment.modules || []).map((mod: any, mIdx: number) => (
                              <button
                                key={mod.id}
                                type="button"
                                disabled={Boolean(mod.isLocked)}
                                onClick={() => {
                                  if (mod.isLocked) return;
                                  setSelectedCohortId(primaryEnrollment.cohort_id);
                                  setSelectedModuleId(mod.id);
                                  setTab('classroom');
                                }}
                                title={
                                  mod.isLocked
                                    ? `${mod.title}: Bloqueado (${(mod.lockReasons || []).join('; ')})`
                                    : `${mod.title}: ${mod.progressPct}%`
                                }
                                className={`group flex flex-col justify-between rounded-md border p-1.5 text-left transition-colors ${
                                  mod.isLocked
                                    ? 'cursor-not-allowed border-[#E7E2DA] bg-[#F3EFE8]/70 opacity-70'
                                    : mod.completed
                                      ? 'border-emerald-300 bg-emerald-50/80 hover:border-emerald-500'
                                      : mod.progressPct > 0
                                        ? 'border-[#C5A059] bg-white hover:border-[#5E1914]'
                                        : 'border-[#E7E2DA] bg-white hover:border-[#C5A059]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-mono text-[10px] font-semibold text-[#5E1914] tabular-nums">
                                    M{String(mIdx + 1).padStart(2, '0')}
                                  </span>
                                  {mod.isLocked ? (
                                    <Lock className="h-3 w-3 shrink-0 text-[#6B7280]" />
                                  ) : mod.completed ? (
                                    <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                                  ) : (
                                    <span className="font-mono text-[10px] text-[#6B7280] tabular-nums">
                                      {mod.progressPct}%
                                    </span>
                                  )}
                                </div>
                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-sm bg-[#E7E2DA]">
                                  <div
                                    className={`h-full transition-all duration-300 ${
                                      mod.completed
                                        ? 'bg-emerald-600'
                                        : mod.progressPct > 0
                                          ? 'bg-[#C5A059]'
                                          : 'bg-transparent'
                                    }`}
                                    style={{ width: `${mod.progressPct}%` }}
                                  />
                                </div>
                              </button>
                            ))}

                            <button
                              type="button"
                              onClick={() => setTab(certEligible ? 'documents' : 'grades')}
                              className={`col-span-4 flex flex-col justify-between rounded-md border p-1.5 text-left sm:col-span-1 ${
                                certEligible
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                                  : all8Completed
                                    ? 'border-[#5E1914] bg-[#5E1914] text-white'
                                    : 'border-dashed border-[#D6CFC4] bg-[#F3EFE8] text-[#6B7280]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-[10px] font-semibold">MÉDIA</span>
                                {certEligible ? (
                                  <Award className="h-3 w-3 shrink-0 text-emerald-700" />
                                ) : (
                                  <GraduationCap className="h-3 w-3 shrink-0" />
                                )}
                              </div>
                              <span className="font-mono mt-1 truncate text-[10px] font-semibold tabular-nums">
                                {finalAvg.toFixed(2)}
                              </span>
                            </button>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#4B5563]">
                            <span className="font-mono tabular-nums">
                              Leituras: {primaryEnrollment.totalReads ?? 0}/{totalMods}
                            </span>
                            <span className="text-[#9CA3AF]">·</span>
                            <span className="font-mono tabular-nums">
                              Vídeos: {primaryEnrollment.watchedVideos ?? 0}/{primaryEnrollment.totalVideos ?? 0}
                            </span>
                            <span className="text-[#9CA3AF]">·</span>
                            <span className="font-mono tabular-nums">
                              Provas: {completedExamsCount}/{totalMods}
                            </span>
                            {partialAvg !== null && partialAvg !== undefined && (
                              <>
                                <span className="text-[#9CA3AF]">·</span>
                                <span className="font-mono font-medium text-[#5E1914] tabular-nums">
                                  Média Parcial: {Number(partialAvg).toFixed(2)}
                                </span>
                              </>
                            )}
                          </div>

                          {primaryEnrollment.modules?.length > 0 && (
                            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#E7E2DA] pt-3 sm:grid-cols-2">
                              {primaryEnrollment.modules.map((mod: any) => (
                                <div
                                  key={mod.id}
                                  className={`rounded-md border px-3 py-2 ${
                                    mod.isLocked ? 'border-[#E7E2DA] bg-[#F6F4EF] opacity-80' : 'border-[#E7E2DA] bg-white'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2 text-[11px]">
                                    <span className="flex min-w-0 items-center gap-1.5 font-medium text-[#1F2937]">
                                      {mod.isLocked ? (
                                        <Lock className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                                      ) : mod.completed ? (
                                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                      ) : (
                                        <span className="inline-block h-2 w-2 shrink-0 rounded-sm bg-[#C5A059]" />
                                      )}
                                      <span className="truncate">{mod.title}</span>
                                    </span>
                                    <span
                                      className={`font-mono shrink-0 font-semibold tabular-nums ${
                                        mod.completed ? 'text-emerald-700' : 'text-[#5E1914]'
                                      }`}
                                    >
                                      {mod.moduleScore !== null && mod.moduleScore !== undefined
                                        ? `${Number(mod.moduleScore).toFixed(1)}/10`
                                        : `${mod.progressPct}%`}
                                    </span>
                                  </div>
                                  <p className="mt-1 font-mono text-[10px] text-[#6B7280] tabular-nums">
                                    Apostila: {mod.materialRead ? 'OK' : 'Pend.'} · Vídeo:{' '}
                                    {mod.videosWatched ? 'OK' : `${mod.watchedVideos}/${mod.totalVideos}`} · Prova:{' '}
                                    {mod.examSubmitted ? 'OK' : 'Pend.'}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}

                          {certEligible ? (
                            <div className="mt-3 flex flex-col justify-between gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 sm:flex-row sm:items-center">
                              <div className="flex items-center gap-2 font-medium">
                                <Award className="h-4 w-4 shrink-0 text-emerald-700" />
                                <span>
                                  8/8 módulos concluídos e Média Final {finalAvg.toFixed(2)} (&gt;= 7,00)! Certificado
                                  Frente e Verso liberado.
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCohortId(primaryEnrollment.cohort_id);
                                  setTab('documents');
                                }}
                                className="shrink-0 rounded-lg bg-[#5E1914] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#45110D]"
                              >
                                Emitir Certificado (PDF)
                              </button>
                            </div>
                          ) : (
                            <div className="mt-3 flex flex-col justify-between gap-2 rounded-lg border border-[#E7E2DA] bg-white px-3.5 py-2.5 text-xs text-[#374151] sm:flex-row sm:items-center">
                              <div className="flex items-center gap-2">
                                <GraduationCap className="h-4 w-4 shrink-0 text-[#5E1914]" />
                                <span>
                                  Módulo ativo: <strong>{primaryEnrollment.activeModuleTitle || 'Módulo 1'}</strong> ·
                                  Certificado liberado ao concluir os 8 módulos com Média Final &gt;= 7,00.
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {primaryEnrollment.status !== 'ativa' || primaryEnrollment.isBlocked ? (
                      <div className="mt-5 flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                        <Lock className="h-4 w-4 shrink-0 text-[#5E1914]" />
                        <span>
                          {primaryEnrollment.isBlocked
                            ? 'Acesso às videoaulas e apostilas suspenso por pendência financeira. Regularize na aba Financeiro.'
                            : 'Sua matrícula não está com status ativo no momento. Contate a Secretaria Acadêmica para reativação.'}
                        </span>
                      </div>
                    ) : (
                      primaryEnrollment.nextLesson && (
                        <div className="mt-5 flex flex-col justify-between gap-4 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4 sm:flex-row sm:items-center">
                          <div>
                            <p className="text-xs text-[#6B7280]">{primaryEnrollment.nextLesson.module_title || primaryEnrollment.nextLesson.discipline_title}</p>
                            <p className="text-sm font-semibold text-[#1F2937]">{primaryEnrollment.nextLesson.title}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCohortId(primaryEnrollment.cohort_id);
                              if (primaryEnrollment.nextLesson.module_id) {
                                setSelectedModuleId(primaryEnrollment.nextLesson.module_id);
                              }
                              setTab('classroom');
                            }}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#45110D]"
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>Continuar Módulo</span>
                          </button>
                        </div>
                      )
                    )}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-[#6B7280]">Nenhuma matrícula ativa encontrada.</p>
                )}
              </div>

              <div className="rounded-xl border border-[#E7E2DA] bg-white p-6 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#5E1914]">Avaliações dos 8 Módulos</p>
                  <button
                    type="button"
                    onClick={() => setTab('assessments')}
                    className="text-xs font-semibold text-[#5E1914] hover:underline"
                  >
                    Ver Todas
                  </button>
                </div>
                <div className="mt-3 space-y-3">
                  {(dashboard?.upcomingAssessments || []).length === 0 ? (
                    <p className="text-xs text-[#6B7280]">Nenhuma avaliação agendada no momento.</p>
                  ) : (
                    dashboard.upcomingAssessments.slice(0, 8).map((ass: any) => {
                      const minGrade = Number(ass.minPassingGrade || 7);
                      const hasSubmission = Boolean(ass.submission_id);
                      const passed = hasSubmission && Number(ass.total_score || 0) >= minGrade;
                      const canRetake =
                        (ass.assessment_kind === 'module_exam' || ass.assessment_kind === 'course_final') &&
                        hasSubmission &&
                        !passed &&
                        ass.isUnlocked;

                      return (
                        <div
                          key={ass.id}
                          className="flex items-center justify-between gap-3 border-b border-[#F1EDE6] pb-2.5 last:border-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#1F2937]">{ass.title}</p>
                            <p className="text-[11px] text-[#6B7280]">
                              {ass.course_title || ass.discipline_title} · {ass.question_count || 10} objetivas (1,0 pt/cada)
                            </p>
                          </div>
                          {hasSubmission ? (
                            <div className="flex shrink-0 items-center gap-2">
                              <span
                                className={`font-mono text-xs font-semibold tabular-nums ${
                                  passed ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {Number(ass.total_score).toFixed(1)}/10
                              </span>
                              {canRetake && (
                                <button
                                  type="button"
                                  onClick={() => void openAssessment(ass.id, true)}
                                  className="rounded-md border border-[#5E1914] px-2 py-1 text-[11px] font-semibold text-[#5E1914] hover:bg-[#5E1914] hover:text-white"
                                >
                                  Refazer
                                </button>
                              )}
                            </div>
                          ) : ass.isUnlocked ? (
                            <button
                              type="button"
                              onClick={() => void openAssessment(ass.id)}
                              className="shrink-0 rounded-md border border-[#5E1914] px-2.5 py-1 text-xs font-semibold text-[#5E1914] hover:bg-[#5E1914] hover:text-white"
                            >
                              Responder
                            </button>
                          ) : (
                            <span
                              title={(ass.lockReasons || []).join(' · ')}
                              className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-[#6B7280] tabular-nums"
                            >
                              <Lock className="h-3 w-3" />
                              <span>Bloqueada</span>
                            </span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Grades & Finance Summary */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-[#E7E2DA] bg-white p-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#5E1914]">Resumo de Notas</p>
                  <button type="button" onClick={() => setTab('grades')} className="text-xs font-semibold text-[#5E1914] hover:underline">
                    Ver Boletim Completo
                  </button>
                </div>
                <div className="mt-3 space-y-2.5">
                  {(dashboard?.grades || []).length === 0 ? (
                    <p className="text-xs text-[#6B7280]">Nenhuma disciplina cursada no momento.</p>
                  ) : (
                    dashboard.grades.map((g: any) => (
                      <div key={g.id} className="flex items-center justify-between border-b border-[#F1EDE6] pb-2 text-xs last:border-0">
                        <span className="font-medium text-[#1F2937]">{g.discipline_title}</span>
                        <div className="flex items-center gap-3 font-mono tabular-nums">
                          <span className="text-[#6B7280]">Freq. {g.attendance_pct}%</span>
                          <span className="font-semibold text-[#5E1914]">{Number(g.final_grade).toFixed(1)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[#E7E2DA] bg-white p-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#5E1914]">Situação Financeira</p>
                  <button type="button" onClick={() => setTab('financial')} className="text-xs font-semibold text-[#5E1914] hover:underline">
                    Gerenciar Faturas
                  </button>
                </div>
                <div className="mt-3 space-y-2.5">
                  {(dashboard?.invoices || []).length === 0 ? (
                    <p className="text-xs text-[#6B7280]">Nenhuma fatura registrada até o momento.</p>
                  ) : (
                    dashboard.invoices.slice(0, 3).map((inv: FaturaItem) => {
                      const st = getInvoiceStatusLabel(inv.status);
                      return (
                        <div key={inv.id} className="flex items-center justify-between border-b border-[#F1EDE6] pb-2 text-xs last:border-0">
                          <div className="min-w-0 pr-3">
                            <p className="truncate font-medium text-[#1F2937]">{inv.description}</p>
                            <p className="text-[11px] text-[#6B7280]">Venc. {formatDateBR(inv.due_date)}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            <span className="font-mono font-semibold tabular-nums">{formatBRL(inv.amount_cents)}</span>
                            <span
                              className={`font-semibold ${
                                st.tone === 'success'
                                  ? 'text-emerald-700'
                                  : st.tone === 'danger'
                                    ? 'text-red-700'
                                    : 'text-amber-700'
                              }`}
                            >
                              {st.label}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Avisos e Atualizações Recentes */}
            <div className="rounded-xl border border-[#E7E2DA] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1EDE6] pb-3">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#5E1914]" />
                  <p className="text-xs font-semibold text-[#5E1914] uppercase">
                    Notificações Recentes
                  </p>
                  {unreadNotificationsCount > 0 && (
                    <span className="font-mono text-xs font-semibold text-[#5E1914] tabular-nums">
                      · {unreadNotificationsCount} não lida(s)
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setTab('notifications')}
                  className="text-xs font-semibold text-[#5E1914] hover:underline"
                >
                  Abrir Central de Notificações
                </button>
              </div>

              <div className="mt-3 divide-y divide-[#F1EDE6]">
                {notifications.filter((n) => n.is_read === 0).length === 0 ? (
                  <p className="py-2 text-xs text-[#6B7280]">
                    Você não possui alertas pendentes no momento. Acompanhe o histórico completo na Central de Notificações.
                  </p>
                ) : (
                  notifications
                    .filter((n) => n.is_read === 0)
                    .slice(0, 3)
                    .map((n) => {
                      const catLabel =
                        n.category === 'conteudo'
                          ? 'Novo Conteúdo'
                          : n.category === 'forum'
                            ? 'Resposta no Fórum'
                            : 'Aviso da Secretaria';
                      return (
                        <div
                          key={n.id}
                          className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-[#5E1914]">
                              {catLabel}
                              <span className="mx-1.5 text-[#9CA3AF]">·</span>
                              <span className="font-mono font-normal text-[#6B7280] tabular-nums">
                                {formatDateBR(n.created_at)}
                              </span>
                            </p>
                            <p className="mt-0.5 truncate text-xs font-semibold text-[#1F2937]">{n.title}</p>
                            <p className="mt-0.5 line-clamp-1 text-xs text-[#4B5563]">{n.message}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenNotificationTarget(n)}
                            className="shrink-0 rounded-md border border-[#5E1914] px-3 py-1.5 text-xs font-semibold text-[#5E1914] whitespace-nowrap hover:bg-[#5E1914] hover:text-white"
                          >
                            Visualizar
                          </button>
                        </div>
                      );
                    })
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB: CLASSROOM (AVA) */}
        {tab === 'classroom' && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold text-[#5E1914] uppercase">Ambiente Virtual de Aprendizagem</p>
                <h1 className="font-display text-3xl font-semibold text-[#1F2937]">Sala de Aula</h1>
              </div>

              {dashboard?.enrollments?.length > 1 && (
                <select
                  value={selectedCohortId}
                  onChange={(e) => setSelectedCohortId(Number(e.target.value))}
                  className="rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2 text-xs font-semibold"
                >
                  {dashboard.enrollments.map((enr: any) => (
                    <option key={enr.cohort_id} value={enr.cohort_id}>
                      {enr.cohort_name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {classroomBlocked ? (
              <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
                <Lock className="mx-auto h-10 w-10 text-[#5E1914]" />
                <h2 className="font-display mt-3 text-2xl font-semibold text-[#1F2937]">
                  Acesso Temporariamente Suspenso por Inadimplência
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#4B5563]">
                  Há mensalidades vencidas vinculadas a esta matrícula. Após a compensação via Pix QR Code, o acesso é reativado automaticamente.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('financial')}
                  className="mt-5 rounded-lg bg-[#5E1914] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#45110D]"
                >
                  Ir para Faturas e Gerar Pix
                </button>
              </div>
            ) : classroomDeniedReason ? (
              <div className="rounded-xl border border-amber-200 bg-white p-8 text-center">
                <Lock className="mx-auto h-10 w-10 text-[#5E1914]" />
                <h2 className="font-display mt-3 text-2xl font-semibold text-[#1F2937]">
                  Acesso Restrito a Alunos Ativos
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#4B5563]">{classroomDeniedReason}</p>
              </div>
            ) : classroom ? (() => {
              const allClassroomModules: any[] = (classroom.disciplines || []).flatMap((d: any) =>
                (d.modules || []).map((m: any) => ({
                  ...m,
                  disciplineTitle: d.title,
                  professorName: d.professor_name
                }))
              );
              const selectedModule =
                allClassroomModules.find((m) => m.id === selectedModuleId) || allClassroomModules[0] || null;
              const selectedModIndex = selectedModule
                ? allClassroomModules.findIndex((m) => m.id === selectedModule.id)
                : -1;
              const prevUnlockedMod = selectedModIndex > 0 ? allClassroomModules[selectedModIndex - 1] : null;
              const hasBonus = Boolean(selectedModule && (selectedModule.bonusMaterials || []).length > 0);
              const effectiveSubTab =
                moduleSubTab === 'bonus' && !hasBonus ? 'apostila' : moduleSubTab;

              const selectModule = async (mod: any) => {
                setSelectedModuleId(mod.id);
                if (moduleSubTab === 'bonus' && (mod.bonusMaterials || []).length === 0) {
                  setModuleSubTab('apostila');
                }
                if (!mod.moduleStats?.isLocked && mod.lessons?.[0]) {
                  await selectLesson(mod.lessons[0]);
                }
              };

              const moduleRegularAttachments = (selectedModule?.lessons || []).flatMap((les: any) =>
                (les.attachments || []).map((att: any) => ({ ...att, lesson_title: les.title }))
              );

              const activeModLesson =
                selectedModule &&
                selectedLesson &&
                (selectedModule.lessons || []).some((l: any) => l.id === selectedLesson.id)
                  ? selectedLesson
                  : selectedModule?.lessons?.[0] || null;

              return (
                <div className="space-y-6">
                  {classroom.progressSummary && (
                    <div className="rounded-xl border border-[#E7E2DA] bg-white p-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <p className="text-xs font-semibold text-[#5E1914] uppercase">
                            Trilha Sequencial dos {classroom.progressSummary.totalModules} Módulos
                          </p>
                          <p className="mt-0.5 text-xs text-[#6B7280]">
                            Conclua Material Didático, Videoaulas e Avaliação do módulo atual (10 questões) para liberar o módulo seguinte. Certificado liberado com Média Final &gt;= 7,00.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-baseline gap-3 font-mono tabular-nums">
                          <span className="text-xl font-semibold text-[#5E1914]">
                            {classroom.progressSummary.modulesCompletionPct}%
                          </span>
                          <span className="text-xs text-[#6B7280]">
                            ({classroom.progressSummary.completedModules}/{classroom.progressSummary.totalModules} módulos)
                          </span>
                          <span className="text-[#D6CFC4]">|</span>
                          <span className="text-xs font-semibold text-[#1F2937]">
                            Média Final: {Number(classroom.progressSummary.finalAverage ?? 0).toFixed(2)}
                          </span>
                        </div>
                      </div>

                      <div
                        className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8"
                        role="progressbar"
                        aria-valuenow={classroom.progressSummary.modulesCompletionPct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="Progresso individual dos 8 módulos"
                      >
                        {allClassroomModules.map((mod: any, idx: number) => {
                          const isCurrent = selectedModule?.id === mod.id;
                          const isLocked = Boolean(mod.moduleStats?.isLocked);
                          const isCompleted = Boolean(mod.moduleStats?.completed);
                          const modScore = mod.moduleStats?.moduleScore;
                          const modPct = mod.moduleStats?.progressPct ?? 0;

                          return (
                            <button
                              key={mod.id}
                              type="button"
                              onClick={() => void selectModule(mod)}
                              className={`rounded-lg border p-2 text-left transition-colors ${
                                isCurrent
                                  ? 'border-[#5E1914] bg-[#FAF6F2] ring-1 ring-[#5E1914]'
                                  : isLocked
                                    ? 'border-[#E7E2DA] bg-[#F4F1EB] opacity-75 hover:border-[#C5A059]'
                                    : isCompleted
                                      ? 'border-emerald-300 bg-emerald-50/70 hover:border-emerald-500'
                                      : 'border-[#E7E2DA] bg-[#F9F8F6] hover:border-[#C5A059]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-[11px] font-semibold text-[#5E1914] tabular-nums">
                                  Mód. {String(idx + 1).padStart(2, '0')}
                                </span>
                                {isLocked ? (
                                  <Lock className="h-3 w-3 shrink-0 text-[#6B7280]" />
                                ) : modScore !== null && modScore !== undefined ? (
                                  <span className="font-mono text-[11px] font-semibold text-emerald-700 tabular-nums">
                                    {Number(modScore).toFixed(1)}
                                  </span>
                                ) : (
                                  <span className="font-mono text-[11px] font-semibold text-[#4B5563] tabular-nums">
                                    {modPct}%
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 truncate text-[11px] font-medium text-[#1F2937]" title={mod.title}>
                                {mod.title.replace(/^Módulo\s*\d+\s*[—–-]\s*/i, '')}
                              </p>
                              <div className="mt-1.5 h-1.5 overflow-hidden rounded-sm bg-[#E7E2DA]">
                                <div
                                  className={`h-full transition-all duration-300 ${
                                    isCompleted ? 'bg-emerald-600' : 'bg-[#5E1914]'
                                  }`}
                                  style={{ width: `${modPct}%` }}
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#4B5563]">
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                          <BookOpen className="h-3.5 w-3.5 text-[#5E1914]" />
                          <span>
                            Apostilas lidas: {classroom.progressSummary.totalReads ?? 0}/{classroom.progressSummary.totalModules}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                          <Video className="h-3.5 w-3.5 text-[#5E1914]" />
                          <span>
                            Vídeos assistidos: {classroom.progressSummary.watchedVideos}/{classroom.progressSummary.totalVideos}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                          <ClipboardList className="h-3.5 w-3.5 text-[#5E1914]" />
                          <span>
                            Avaliações: {classroom.progressSummary.completedExamsCount ?? 0}/{classroom.progressSummary.totalModules}
                          </span>
                        </span>
                        {classroom.progressSummary.partialAverage !== null &&
                          classroom.progressSummary.partialAverage !== undefined && (
                            <span className="font-mono font-semibold text-[#5E1914] tabular-nums">
                              Média Parcial: {Number(classroom.progressSummary.partialAverage).toFixed(2)}
                            </span>
                          )}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Active Module Workspace */}
                    <div className="space-y-6 lg:col-span-8">
                      {!selectedModule ? (
                        <div className="rounded-xl border border-[#E7E2DA] bg-white p-8 text-center text-sm text-[#6B7280]">
                          Selecione um módulo na trilha ao lado para iniciar os estudos.
                        </div>
                      ) : selectedModule.moduleStats?.isLocked ? (
                        <div className="rounded-xl border border-amber-300 bg-white p-8 text-center">
                          <Lock className="mx-auto h-10 w-10 text-[#5E1914]" />
                          <p className="mt-3 text-xs font-semibold text-[#5E1914] uppercase">
                            Módulo Bloqueado pela Trilha Sequencial
                          </p>
                          <h2 className="font-display mt-1 text-2xl font-semibold text-[#1F2937]">
                            {selectedModule.title}
                          </h2>
                          {selectedModule.summary && (
                            <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-[#4B5563]">
                              {selectedModule.summary}
                            </p>
                          )}

                          <div className="mx-auto mt-5 max-w-lg rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4 text-left">
                            <p className="text-xs font-semibold text-[#5E1914]">
                              Pendências obrigatórias para desbloqueio:
                            </p>
                            <ul className="mt-2 space-y-1.5 text-xs text-[#374151]">
                              {(selectedModule.moduleStats.lockReasons || []).map((reason: string, idx: number) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                                  <span>{reason}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {prevUnlockedMod && (
                            <button
                              type="button"
                              onClick={() => void selectModule(prevUnlockedMod)}
                              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#5E1914] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#45110D]"
                            >
                              <ChevronLeft className="h-4 w-4" />
                              <span>Ir para {prevUnlockedMod.title}</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <>
                          {/* Module Header + 3-Step Checklist + 5 Sub-Tabs */}
                          <div className="rounded-xl border border-[#E7E2DA] bg-white p-6">
                            <div className="flex flex-col justify-between gap-3 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-start">
                              <div>
                                <p className="text-xs font-semibold text-[#5E1914]">
                                  {selectedModule.disciplineTitle} ·{' '}
                                  <span className="font-mono tabular-nums">
                                    {selectedModule.workload_hours || 3}h
                                  </span>{' '}
                                  · {selectedModule.professorName || 'Corpo Docente IVED'}
                                </p>
                                <h2 className="font-display mt-1 text-2xl font-semibold text-[#1F2937]">
                                  {selectedModule.title}
                                </h2>
                                {selectedModule.summary && (
                                  <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563]">
                                    {selectedModule.summary}
                                  </p>
                                )}
                              </div>
                              <div className="shrink-0 text-left sm:text-right">
                                <span className="font-mono text-xs font-semibold text-[#5E1914] tabular-nums">
                                  Progresso: {selectedModule.moduleStats?.progressPct ?? 0}%
                                </span>
                              </div>
                            </div>

                            {/* 3-Step Requirement Status */}
                            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                              <div
                                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                                  selectedModule.moduleStats?.materialRead
                                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                                    : 'border-[#E7E2DA] bg-[#F9F8F6] text-[#374151]'
                                }`}
                              >
                                <span className="font-medium">1. Material Didático</span>
                                <span className="font-mono text-[11px] font-semibold">
                                  {selectedModule.moduleStats?.materialRead ? 'Concluído' : 'Pendente'}
                                </span>
                              </div>
                              <div
                                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                                  selectedModule.moduleStats?.videosWatched
                                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                                    : 'border-[#E7E2DA] bg-[#F9F8F6] text-[#374151]'
                                }`}
                              >
                                <span className="font-medium">2. Videoaulas</span>
                                <span className="font-mono text-[11px] font-semibold tabular-nums">
                                  {selectedModule.moduleStats?.videosWatched
                                    ? 'Concluído'
                                    : `${selectedModule.moduleStats?.watchedVideos ?? 0}/${selectedModule.moduleStats?.totalVideos ?? 0}`}
                                </span>
                              </div>
                              <div
                                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                                  selectedModule.moduleStats?.examSubmitted
                                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                                    : 'border-[#E7E2DA] bg-[#F9F8F6] text-[#374151]'
                                }`}
                              >
                                <span className="font-medium">3. Avaliação (10 q.)</span>
                                <span className="font-mono text-[11px] font-semibold tabular-nums">
                                  {selectedModule.moduleStats?.examSubmitted &&
                                  selectedModule.moduleStats?.moduleScore !== null
                                    ? `${Number(selectedModule.moduleStats.moduleScore).toFixed(1)}/10`
                                    : 'Pendente'}
                                </span>
                              </div>
                            </div>

                            {/* Internal 5-Section Module Navigation (Bonus strictly conditional!) */}
                            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F1EDE6] pt-4">
                              {(
                                [
                                  { id: 'apostila', label: 'Material Didático (Apostila)', icon: BookOpen },
                                  {
                                    id: 'videoaulas',
                                    label: `Videoaulas (${(selectedModule.lessons || []).length})`,
                                    icon: Video
                                  },
                                  ...(hasBonus
                                    ? [
                                        {
                                          id: 'bonus' as const,
                                          label: `Materiais Bônus (${selectedModule.bonusMaterials.length})`,
                                          icon: Gift
                                        }
                                      ]
                                    : []),
                                  {
                                    id: 'forum',
                                    label: `Fórum do Módulo (${(selectedModule.forumTopics || []).length})`,
                                    icon: MessageSquare
                                  },
                                  { id: 'avaliacao', label: 'Avaliação do Módulo', icon: ClipboardList }
                                ] as const
                              ).map((sub) => {
                                const SubIcon = sub.icon;
                                const isSubActive = effectiveSubTab === sub.id;
                                return (
                                  <button
                                    key={sub.id}
                                    type="button"
                                    onClick={() => setModuleSubTab(sub.id)}
                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                                      isSubActive
                                        ? 'border-[#5E1914] bg-[#5E1914] text-white'
                                        : 'border-[#E7E2DA] bg-[#F9F8F6] text-[#374151] hover:border-[#5E1914] hover:text-[#5E1914]'
                                    }`}
                                  >
                                    <SubIcon className="h-3.5 w-3.5 shrink-0" />
                                    <span>{sub.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* SUB-TAB 1: APOSTILA / MATERIAL DIDÁTICO */}
                          {effectiveSubTab === 'apostila' && (
                            <div className="space-y-5 rounded-xl border border-[#E7E2DA] bg-white p-6">
                              <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-center">
                                <div className="flex items-center gap-3">
                                  <IvedLogo size="xs" framed />
                                  <div>
                                    <p className="text-[11px] font-semibold tracking-wider text-[#5E1914] uppercase">
                                      IVED · Marca Editorial Escriba
                                    </p>
                                    <h3 className="font-display text-xl font-semibold text-[#1F2937]">
                                      Apostila Oficial do Módulo
                                    </h3>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={markingMaterialId === selectedModule.id}
                                    onClick={() => void handleMarkModuleMaterialRead(selectedModule.id, false)}
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                                      selectedModule.moduleStats?.materialRead
                                        ? 'border border-emerald-300 bg-emerald-50 text-emerald-800'
                                        : 'border border-[#5E1914] bg-white text-[#5E1914] hover:bg-[#5E1914] hover:text-white'
                                    }`}
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>
                                      {markingMaterialId === selectedModule.id
                                        ? 'Registrando...'
                                        : selectedModule.moduleStats?.materialRead
                                          ? 'Leitura Concluída'
                                          : 'Marcar Leitura Concluída'}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      void downloadModuleStudyGuidePdf({
                                        courseTitle: classroom.cohort?.course_title || selectedModule.disciplineTitle,
                                        disciplineTitle: selectedModule.disciplineTitle,
                                        professorName: selectedModule.professorName || 'Corpo Docente IVED',
                                        moduleTitle: selectedModule.title,
                                        workloadHours: selectedModule.workload_hours,
                                        summary: selectedModule.summary,
                                        didacticContent: selectedModule.didactic_content,
                                        studentName: user.name,
                                        lessons: selectedModule.lessons || []
                                      });
                                      void handleMarkModuleMaterialRead(selectedModule.id, true);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#45110D]"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Baixar Apostila em PDF</span>
                                  </button>
                                </div>
                              </div>

                              {/* Didactic Content Reader */}
                              <article className="space-y-4 rounded-lg border border-[#E7E2DA] bg-[#FCFBF8] p-6">
                                {String(selectedModule.didactic_content || selectedModule.summary || '')
                                  .split(/\n\n+/)
                                  .map((rawBlock: string, idx: number) => {
                                    const block = rawBlock.trim();
                                    if (!block) return null;
                                    const isHeading =
                                      /^\d+(\.\d+)?\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(block) ||
                                      (block.length < 90 && !block.endsWith('.'));
                                    if (isHeading) {
                                      return (
                                        <h4
                                          key={idx}
                                          className="font-display pt-2 text-lg font-semibold text-[#5E1914]"
                                        >
                                          {block}
                                        </h4>
                                      );
                                    }
                                    return (
                                      <p key={idx} className="text-sm leading-relaxed text-[#1F2937]">
                                        {block}
                                      </p>
                                    );
                                  })}
                              </article>

                              {/* Regular Attachments */}
                              {moduleRegularAttachments.length > 0 && (
                                <div className="border-t border-[#E7E2DA] pt-4">
                                  <h4 className="text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
                                    Arquivos e Leituras Complementares do Módulo
                                  </h4>
                                  <div className="mt-3 space-y-2">
                                    {moduleRegularAttachments.map((att: any) => {
                                      const isPdf =
                                        att.type === 'PDF' || String(att.url || '').toLowerCase().endsWith('.pdf');
                                      const isPreviewing = previewPdf?.attachmentId === att.id;
                                      const isBusy = loadingAttachmentId === att.id;
                                      return (
                                        <div
                                          key={att.id}
                                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] px-4 py-2.5 text-xs"
                                        >
                                          <div>
                                            <span className="font-semibold text-[#1F2937]">{att.title}</span>
                                            <span className="mx-2 text-[#9CA3AF]">·</span>
                                            <span className="text-[#5E1914]">{att.type}</span>
                                            {att.accessed === 1 && (
                                              <>
                                                <span className="mx-2 text-[#9CA3AF]">·</span>
                                                <span className="font-medium text-emerald-700">Acessado</span>
                                              </>
                                            )}
                                          </div>
                                          <div className="flex items-center gap-2">
                                            {isPdf && (
                                              <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() =>
                                                  isPreviewing ? clearPreviewPdf() : openAuthorizedPdfPreview(att)
                                                }
                                                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-semibold transition-colors disabled:opacity-50 ${
                                                  isPreviewing
                                                    ? 'border-[#5E1914] bg-[#5E1914] text-white'
                                                    : 'border-[#D6CFC4] bg-white text-[#5E1914] hover:border-[#5E1914]'
                                                }`}
                                              >
                                                <FileText className="h-3.5 w-3.5" />
                                                <span>
                                                  {isPreviewing ? 'Fechar Leitor' : isBusy ? 'Carregando...' : 'Ler na Sala'}
                                                </span>
                                              </button>
                                            )}
                                            <button
                                              type="button"
                                              disabled={isBusy}
                                              onClick={() => handleOpenOrDownloadAttachment(att)}
                                              className="inline-flex items-center gap-1 rounded-md border border-[#D6CFC4] bg-white px-2.5 py-1 font-semibold text-[#1F2937] hover:border-[#5E1914] hover:text-[#5E1914] disabled:opacity-50"
                                            >
                                              <Download className="h-3.5 w-3.5 text-[#5E1914]" />
                                              <span>Abrir / Baixar</span>
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>

                                  {previewPdf && (
                                    <div className="mt-4 overflow-hidden rounded-lg border border-[#D6CFC4] bg-white">
                                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E2DA] bg-[#F9F8F6] px-4 py-2 text-xs">
                                        <div className="flex items-center gap-2.5">
                                          <IvedLogo size="xs" />
                                          <div>
                                            <span className="font-semibold text-[#5E1914]">{previewPdf.title}</span>
                                            <p className="text-[10px] text-[#6B7280]">Material Didático Oficial IVED</p>
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                          <a
                                            href={previewPdf.blobUrl}
                                            download={`${previewPdf.title.replace(/[^a-zA-Z0-9À-ÿ _-]/g, '').trim() || 'apostila-ived'}.pdf`}
                                            className="font-semibold text-[#5E1914] hover:underline"
                                          >
                                            Baixar PDF
                                          </a>
                                          <button
                                            type="button"
                                            onClick={clearPreviewPdf}
                                            className="font-semibold text-[#6B7280] hover:text-[#1F2937]"
                                          >
                                            Recolher
                                          </button>
                                        </div>
                                      </div>
                                      <object
                                        data={previewPdf.blobUrl}
                                        type="application/pdf"
                                        className="h-[520px] w-full bg-[#EFEBE4]"
                                      >
                                        <iframe
                                          src={previewPdf.blobUrl}
                                          title={previewPdf.title}
                                          className="h-[520px] w-full bg-[#EFEBE4]"
                                        />
                                      </object>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* SUB-TAB 2: VIDEOAULAS */}
                          {effectiveSubTab === 'videoaulas' && (
                            <div className="space-y-5">
                              {(selectedModule.lessons || []).length > 1 && (
                                <div className="flex flex-wrap gap-2 rounded-xl border border-[#E7E2DA] bg-white p-4">
                                  {(selectedModule.lessons || []).map((les: any, idx: number) => {
                                    const activeLes = activeModLesson?.id === les.id;
                                    return (
                                      <button
                                        key={les.id}
                                        type="button"
                                        onClick={() => void selectLesson(les)}
                                        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                                          activeLes
                                            ? 'border-[#5E1914] bg-[#5E1914] text-white'
                                            : 'border-[#E7E2DA] bg-[#F9F8F6] text-[#1F2937] hover:border-[#5E1914]'
                                        }`}
                                      >
                                        <Play className="h-3 w-3" />
                                        <span>
                                          Aula {idx + 1}: {les.title}
                                        </span>
                                        {les.completed === 1 && (
                                          <CheckCircle2
                                            className={`h-3.5 w-3.5 ${
                                              activeLes ? 'text-[#F5E6C8]' : 'text-emerald-600'
                                            }`}
                                          />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                              {activeModLesson ? (
                                <>
                                  <div className="overflow-hidden rounded-xl border border-[#E7E2DA] bg-white">
                                    <div className="aspect-video w-full bg-[#111827]">
                                      {String(activeModLesson.video_url || '').startsWith('/assets/aistudio/') ? (
                                        loadingVideo ? (
                                          <div className="flex h-full w-full items-center justify-center text-xs text-white/80">
                                            Carregando videoaula protegida...
                                          </div>
                                        ) : videoError ? (
                                          <div className="flex h-full w-full items-center justify-center px-6 text-center text-xs text-red-200">
                                            {videoError}
                                          </div>
                                        ) : lessonVideoUrl ? (
                                          <video
                                            key={lessonVideoUrl}
                                            src={lessonVideoUrl}
                                            controls
                                            controlsList="nodownload"
                                            playsInline
                                            preload="metadata"
                                            onTimeUpdate={(e) => {
                                              const v = e.currentTarget;
                                              if (
                                                v.duration > 0 &&
                                                v.currentTime / v.duration >= 0.8 &&
                                                activeModLesson.video_watched !== 1
                                              ) {
                                                void trackLessonVideoWatched(activeModLesson.id);
                                              }
                                            }}
                                            onEnded={() => {
                                              if (activeModLesson.video_watched !== 1) {
                                                void trackLessonVideoWatched(activeModLesson.id);
                                              }
                                            }}
                                            className="h-full w-full bg-black object-contain"
                                          />
                                        ) : null
                                      ) : (
                                        <iframe
                                          src={toEmbedVideoUrl(activeModLesson.video_url)}
                                          title={activeModLesson.title}
                                          className="h-full w-full"
                                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                          allowFullScreen
                                        />
                                      )}
                                    </div>
                                    <div className="p-6">
                                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                        <div>
                                          <p className="font-mono text-xs text-[#6B7280] tabular-nums">
                                            Duração estimada: {activeModLesson.duration_minutes} min ·{' '}
                                            <span
                                              className={
                                                activeModLesson.video_watched === 1
                                                  ? 'font-semibold text-emerald-700'
                                                  : ''
                                              }
                                            >
                                              {activeModLesson.video_watched === 1
                                                ? 'Vídeo assistido'
                                                : 'Vídeo em andamento'}
                                            </span>
                                          </p>
                                          <h3 className="font-display mt-1 text-2xl font-semibold text-[#1F2937]">
                                            {activeModLesson.title}
                                          </h3>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => handleToggleLessonComplete(activeModLesson.id)}
                                          className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                                            activeModLesson.completed === 1
                                              ? 'border border-emerald-300 bg-emerald-50 text-emerald-800'
                                              : 'bg-[#5E1914] text-white hover:bg-[#45110D]'
                                          }`}
                                        >
                                          <CheckCircle2 className="h-4 w-4" />
                                          <span>
                                            {activeModLesson.completed === 1
                                              ? 'Aula Concluída'
                                              : 'Marcar aula como concluída'}
                                          </span>
                                        </button>
                                      </div>

                                      <p className="mt-4 text-sm leading-relaxed text-[#4B5563]">
                                        {activeModLesson.description}
                                      </p>

                                      {(prevLesson || nextLesson) && (
                                        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1EDE6] pt-4">
                                          <button
                                            type="button"
                                            disabled={!prevLesson}
                                            onClick={() => prevLesson && void selectLesson(prevLesson)}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs font-semibold text-[#374151] hover:border-[#5E1914] hover:text-[#5E1914] disabled:cursor-not-allowed disabled:opacity-40"
                                          >
                                            <ChevronLeft className="h-3.5 w-3.5" />
                                            <span>Aula Anterior</span>
                                          </button>
                                          <button
                                            type="button"
                                            disabled={!nextLesson}
                                            onClick={() => nextLesson && void selectLesson(nextLesson)}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#5E1914] bg-white px-3 py-1.5 text-xs font-semibold text-[#5E1914] hover:bg-[#5E1914] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                                          >
                                            <span>Próxima Aula</span>
                                            <ChevronRight className="h-3.5 w-3.5" />
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Lesson Q&A Comments */}
                                  <div className="rounded-xl border border-[#E7E2DA] bg-white p-6">
                                    <div className="flex items-center gap-2 text-xs font-semibold text-[#5E1914] uppercase">
                                      <MessageSquare className="h-4 w-4" />
                                      <span>Comentários da Videoaula</span>
                                    </div>
                                    <div className="mt-4 space-y-3">
                                      {comments.length === 0 ? (
                                        <p className="text-xs text-[#6B7280]">
                                          Nenhum comentário enviado nesta aula ainda.
                                        </p>
                                      ) : (
                                        comments.map((c) => (
                                          <div
                                            key={c.id}
                                            className="rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-3.5"
                                          >
                                            <div className="flex items-center justify-between text-xs">
                                              <span className="font-semibold text-[#1F2937]">
                                                {c.author_name}
                                                <span className="ml-2 font-normal text-[#5E1914]">
                                                  ·{' '}
                                                  {c.author_role === 'professor'
                                                    ? 'Docente'
                                                    : c.author_role === 'admin'
                                                      ? 'Secretaria'
                                                      : 'Discente'}
                                                </span>
                                              </span>
                                              <span className="font-mono text-[11px] text-[#6B7280]">
                                                {formatDateBR(c.created_at)}
                                              </span>
                                            </div>
                                            <p className="mt-1.5 text-sm text-[#374151]">{c.content}</p>
                                          </div>
                                        ))
                                      )}
                                    </div>

                                    <form onSubmit={handlePostComment} className="mt-4 flex gap-2">
                                      <input
                                        type="text"
                                        value={newComment}
                                        onChange={(e) => setNewComment(e.target.value)}
                                        placeholder="Escreva sua dúvida sobre esta videoaula..."
                                        className="flex-1 rounded-lg border border-[#D6CFC4] px-3.5 py-2 text-sm focus:border-[#5E1914] focus:outline-none"
                                      />
                                      <button
                                        type="submit"
                                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#45110D]"
                                      >
                                        <Send className="h-3.5 w-3.5" />
                                        <span>Enviar</span>
                                      </button>
                                    </form>
                                  </div>
                                </>
                              ) : (
                                <div className="rounded-xl border border-[#E7E2DA] bg-white p-8 text-center text-sm text-[#6B7280]">
                                  Nenhuma videoaula vinculada a este módulo.
                                </div>
                              )}
                            </div>
                          )}

                          {/* SUB-TAB 3: MATERIAIS BÔNUS (STRICTLY CONDITIONAL) */}
                          {effectiveSubTab === 'bonus' && hasBonus && (
                            <div className="space-y-4 rounded-xl border border-[#C5A059] bg-white p-6">
                              <div className="flex items-center gap-3 border-b border-[#E7E2DA] pb-4">
                                <Gift className="h-5 w-5 text-[#5E1914]" />
                                <div>
                                  <p className="text-[11px] font-semibold tracking-wider text-[#5E1914] uppercase">
                                    Acervo Complementar · IVED &amp; Escriba
                                  </p>
                                  <h3 className="font-display text-xl font-semibold text-[#1F2937]">
                                    Materiais Bônus do Módulo
                                  </h3>
                                </div>
                              </div>

                              <div className="space-y-3">
                                {selectedModule.bonusMaterials.map((att: any) => {
                                  const isPdf =
                                    att.type === 'PDF' || String(att.url || '').toLowerCase().endsWith('.pdf');
                                  const isBusy = loadingAttachmentId === att.id;
                                  return (
                                    <div
                                      key={att.id}
                                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E7E2DA] bg-[#FAF8F4] px-4 py-3 text-xs"
                                    >
                                      <div>
                                        <p className="font-semibold text-[#1F2937]">{att.title}</p>
                                        <p className="mt-0.5 text-[11px] text-[#6B7280]">
                                          Bônus exclusivo · {att.type}
                                          {att.lesson_title ? ` · ${att.lesson_title}` : ''}
                                          {att.accessed === 1 ? ' · Visualizado' : ''}
                                        </p>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        {isPdf && (
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => openAuthorizedPdfPreview(att)}
                                            className="inline-flex items-center gap-1 rounded-md border border-[#D6CFC4] bg-white px-3 py-1.5 font-semibold text-[#5E1914] hover:border-[#5E1914] disabled:opacity-50"
                                          >
                                            <Eye className="h-3.5 w-3.5" />
                                            <span>Visualizar</span>
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => handleOpenOrDownloadAttachment(att)}
                                          className="inline-flex items-center gap-1 rounded-md bg-[#5E1914] px-3 py-1.5 font-semibold text-white hover:bg-[#45110D] disabled:opacity-50"
                                        >
                                          <Download className="h-3.5 w-3.5" />
                                          <span>Baixar Bônus</span>
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* SUB-TAB 4: FÓRUM DE DISCUSSÃO DO MÓDULO */}
                          {effectiveSubTab === 'forum' && (
                            <div className="space-y-5 rounded-xl border border-[#E7E2DA] bg-white p-6">
                              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E2DA] pb-4">
                                <div>
                                  <p className="text-[11px] font-semibold text-[#5E1914] uppercase">
                                    Discussão Exclusiva deste Módulo
                                  </p>
                                  <h3 className="font-display text-xl font-semibold text-[#1F2937]">
                                    Fórum — {selectedModule.title}
                                  </h3>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openModuleForum(selectedModule.id)}
                                  className="text-xs font-semibold text-[#5E1914] hover:underline"
                                >
                                  Abrir Fórum Completo
                                </button>
                              </div>

                              <form
                                onSubmit={(e) => void handleInlineCreateModuleTopic(selectedModule.id, e)}
                                className="space-y-3 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4"
                              >
                                <p className="text-xs font-semibold text-[#1F2937]">
                                  Publicar nova reflexão ou dúvida neste módulo
                                </p>
                                <input
                                  type="text"
                                  required
                                  minLength={3}
                                  maxLength={160}
                                  value={inlineTopicTitle}
                                  onChange={(e) => setInlineTopicTitle(e.target.value)}
                                  placeholder="Título da questão ou reflexão..."
                                  className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs focus:border-[#5E1914] focus:outline-none"
                                />
                                <textarea
                                  rows={3}
                                  required
                                  minLength={5}
                                  maxLength={4000}
                                  value={inlineTopicContent}
                                  onChange={(e) => setInlineTopicContent(e.target.value)}
                                  placeholder="Descreva sua dúvida ou ponto de estudo sobre este módulo..."
                                  className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs focus:border-[#5E1914] focus:outline-none"
                                />
                                <button
                                  type="submit"
                                  disabled={creatingInlineTopic}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#45110D] disabled:opacity-60"
                                >
                                  <Send className="h-3.5 w-3.5" />
                                  <span>{creatingInlineTopic ? 'Publicando...' : 'Publicar no Fórum do Módulo'}</span>
                                </button>
                              </form>

                              <div className="space-y-3">
                                {(selectedModule.forumTopics || []).length === 0 ? (
                                  <p className="py-4 text-center text-xs text-[#6B7280]">
                                    Nenhum tópico publicado neste módulo ainda. Inicie a discussão acima.
                                  </p>
                                ) : (
                                  (selectedModule.forumTopics || []).map((topic: any) => (
                                    <article
                                      key={topic.id}
                                      className="space-y-3 rounded-lg border border-[#E7E2DA] bg-[#FCFBF9] p-4"
                                    >
                                      <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                          <h4 className="text-sm font-semibold text-[#1F2937]">{topic.title}</h4>
                                          <p className="mt-0.5 text-[11px] text-[#6B7280]">
                                            Por <strong>{topic.author_name}</strong> · {formatDateBR(topic.created_at)}
                                          </p>
                                        </div>
                                        <span
                                          className={`text-[11px] font-semibold ${
                                            topic.status === 'respondido' ? 'text-emerald-700' : 'text-amber-700'
                                          }`}
                                        >
                                          {topic.status === 'respondido' ? 'Respondido' : 'Aguardando Docente'}
                                        </span>
                                      </div>
                                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#374151]">
                                        {topic.content}
                                      </p>

                                      {(topic.replies || []).length > 0 && (
                                        <div className="space-y-2 border-t border-[#E7E2DA] pt-3">
                                          {topic.replies.map((rep: any) => (
                                            <div
                                              key={rep.id}
                                              className="rounded-md border border-[#E7E2DA] bg-white p-3 text-xs"
                                            >
                                              <p className="font-semibold text-[#5E1914]">
                                                {rep.author_name}{' '}
                                                <span className="font-normal text-[#6B7280]">
                                                  · {formatDateBR(rep.created_at)}
                                                </span>
                                              </p>
                                              <p className="mt-1 whitespace-pre-wrap text-[#1F2937]">{rep.content}</p>
                                            </div>
                                          ))}
                                        </div>
                                      )}

                                      <div className="flex gap-2 border-t border-[#F1EDE6] pt-2">
                                        <input
                                          type="text"
                                          value={inlineReplyMap[topic.id] || ''}
                                          onChange={(e) =>
                                            setInlineReplyMap((prev) => ({ ...prev, [topic.id]: e.target.value }))
                                          }
                                          placeholder="Responder neste tópico..."
                                          className="flex-1 rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs focus:border-[#5E1914] focus:outline-none"
                                        />
                                        <button
                                          type="button"
                                          disabled={replyingInlineTopicId === topic.id}
                                          onClick={() => void handleInlineReplyModuleTopic(selectedModule.id, topic.id)}
                                          className="rounded-lg border border-[#5E1914] px-3 py-1.5 text-xs font-semibold text-[#5E1914] hover:bg-[#5E1914] hover:text-white disabled:opacity-50"
                                        >
                                          Responder
                                        </button>
                                      </div>
                                    </article>
                                  ))
                                )}
                              </div>
                            </div>
                          )}

                          {/* SUB-TAB 5: AVALIAÇÃO DO MÓDULO (10 QUESTÕES OBJETIVAS) */}
                          {effectiveSubTab === 'avaliacao' && (
                            <div className="space-y-4 rounded-xl border border-[#E7E2DA] bg-white p-6">
                              {selectedModule.moduleExam ? (() => {
                                const mExam = selectedModule.moduleExam;
                                const minGrade = Number(mExam.minPassingGrade || 7);
                                const hasSub = Boolean(mExam.submission_id);
                                const score = Number(mExam.total_score ?? 0);
                                const passed = hasSub && score >= minGrade;

                                return (
                                  <>
                                    <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-center">
                                      <div>
                                        <p className="text-[11px] font-semibold text-[#5E1914] uppercase">
                                          Avaliação Modular · {mExam.question_count || 10} Questões Objetivas (1,0 pt cada)
                                        </p>
                                        <h3 className="font-display mt-1 text-2xl font-semibold text-[#1F2937]">
                                          {mExam.title}
                                        </h3>
                                      </div>
                                      {hasSub && (
                                        <div className="text-left sm:text-right">
                                          <p className="text-[11px] text-[#6B7280]">Nota Obtida</p>
                                          <p
                                            className={`font-mono text-2xl font-semibold tabular-nums ${
                                              passed ? 'text-emerald-700' : 'text-amber-700'
                                            }`}
                                          >
                                            {score.toFixed(1)} / 10,0
                                          </p>
                                        </div>
                                      )}
                                    </div>

                                    {hasSub && (mExam.ai_feedback || mExam.aiReview) && (
                                      <div className="space-y-2 rounded-lg border border-[#C5A059]/60 bg-[#FAF8F4] p-4 text-xs">
                                        <div className="flex items-center gap-2 font-semibold text-[#5E1914]">
                                          <Bot className="h-4 w-4" />
                                          <span>
                                            Devolutiva Pedagógica · {mExam.graded_by || 'Agente de IA Avaliador IVED'}
                                          </span>
                                        </div>
                                        {mExam.ai_feedback && (
                                          <p className="leading-relaxed text-[#1F2937]">{mExam.ai_feedback}</p>
                                        )}
                                        {Array.isArray(mExam.aiReview?.strengths) &&
                                          mExam.aiReview.strengths.length > 0 && (
                                            <p className="text-[#374151]">
                                              <strong>Pontos Fortes:</strong> {mExam.aiReview.strengths.join(' · ')}
                                            </p>
                                          )}
                                        {Array.isArray(mExam.aiReview?.recommendations) &&
                                          mExam.aiReview.recommendations.length > 0 && (
                                            <p className="text-[#374151]">
                                              <strong>Recomendações:</strong>{' '}
                                              {mExam.aiReview.recommendations.join(' · ')}
                                            </p>
                                          )}
                                      </div>
                                    )}

                                    <div className="flex flex-wrap items-center gap-3 pt-2">
                                      <button
                                        type="button"
                                        onClick={() => void openAssessment(mExam.id)}
                                        className="inline-flex items-center gap-2 rounded-lg bg-[#5E1914] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#45110D]"
                                      >
                                        <ClipboardList className="h-4 w-4" />
                                        <span>
                                          {hasSub
                                            ? 'Ver Gabarito e Comentários'
                                            : 'Iniciar Avaliação do Módulo (10 Questões)'}
                                        </span>
                                      </button>
                                      {hasSub && !passed && (
                                        <button
                                          type="button"
                                          onClick={() => void openAssessment(mExam.id, true)}
                                          className="rounded-lg border border-[#5E1914] px-4 py-2.5 text-xs font-semibold text-[#5E1914] hover:bg-[#5E1914] hover:text-white"
                                        >
                                          Refazer Avaliação
                                        </button>
                                      )}
                                    </div>
                                  </>
                                );
                              })() : (
                                <p className="text-xs text-[#6B7280]">
                                  Nenhuma avaliação cadastrada para este módulo ainda.
                                </p>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    {/* Right Sidebar: 8-Module Sequential Tree */}
                    <div className="space-y-4 lg:col-span-4">
                      <div className="rounded-xl border border-[#E7E2DA] bg-white p-3.5">
                        <div className="relative">
                          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
                          <input
                            type="search"
                            value={classroomTreeFilter}
                            onChange={(e) => setClassroomTreeFilter(e.target.value)}
                            placeholder="Filtrar módulos, aulas ou apostilas..."
                            className="w-full rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] py-2 pr-3 pl-8 text-xs text-[#1F2937] focus:border-[#5E1914] focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>

                      {classroom.disciplines.map((disc: any) => {
                        const normFilter = classroomTreeFilter
                          .trim()
                          .normalize('NFD')
                          .replace(/[\u0300-\u036f]/g, '')
                          .toLowerCase();

                        const visibleModules = disc.modules.filter((mod: any) => {
                          if (!normFilter) return true;
                          const modText = String(mod.title || '')
                            .normalize('NFD')
                            .replace(/[\u0300-\u036f]/g, '')
                            .toLowerCase();
                          if (modText.includes(normFilter)) return true;
                          return (mod.lessons || []).some((les: any) => {
                            const lesText = `${les.title || ''} ${les.description || ''} ${(les.attachments || [])
                              .map((a: any) => a.title)
                              .join(' ')}`
                              .normalize('NFD')
                              .replace(/[\u0300-\u036f]/g, '')
                              .toLowerCase();
                            return lesText.includes(normFilter);
                          });
                        });

                        if (normFilter && visibleModules.length === 0) return null;

                        return (
                          <div key={disc.id} className="rounded-xl border border-[#E7E2DA] bg-white p-4">
                            <div className="border-b border-[#E7E2DA] pb-3">
                              <p className="text-xs text-[#6B7280]">
                                {disc.professor_name} · {disc.workload_hours}h
                              </p>
                              <h3 className="font-display mt-0.5 text-lg font-semibold text-[#1F2937]">
                                {disc.title}
                              </h3>
                            </div>

                            <div className="mt-3 space-y-2.5">
                              {visibleModules.map((mod: any) => {
                                const isLocked = Boolean(mod.moduleStats?.isLocked);
                                const modPct = mod.moduleStats?.progressPct ?? 0;
                                const modCompleted = Boolean(mod.moduleStats?.completed);
                                const isActiveMod = selectedModule?.id === mod.id;

                                return (
                                  <div
                                    key={mod.id}
                                    className={`rounded-lg border p-3 transition-colors ${
                                      isActiveMod
                                        ? 'border-[#5E1914] bg-[#FAF6F2]'
                                        : isLocked
                                          ? 'border-[#E7E2DA] bg-[#F4F1EB] opacity-75'
                                          : 'border-[#F1EDE6] bg-[#FCFAF7]'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => void selectModule(mod)}
                                      className="flex w-full items-center justify-between gap-2 text-left"
                                    >
                                      <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-[#1F2937]">
                                        {isLocked ? (
                                          <Lock className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                                        ) : modCompleted ? (
                                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                        ) : null}
                                        <span className="truncate">{mod.title}</span>
                                      </span>
                                      <span
                                        className={`font-mono shrink-0 text-[11px] font-semibold tabular-nums ${
                                          modCompleted ? 'text-emerald-700' : 'text-[#5E1914]'
                                        }`}
                                      >
                                        {mod.moduleStats?.moduleScore !== null &&
                                        mod.moduleStats?.moduleScore !== undefined
                                          ? `${Number(mod.moduleStats.moduleScore).toFixed(1)}`
                                          : `${modPct}%`}
                                      </span>
                                    </button>

                                    {mod.moduleStats && (
                                      <p className="mt-1 font-mono text-[10px] text-[#6B7280] tabular-nums">
                                        {isLocked
                                          ? (mod.moduleStats.lockReasons || [])[0] || 'Bloqueado'
                                          : `Apostila: ${mod.moduleStats.materialRead ? 'OK' : 'Pend.'} · Vídeo: ${mod.moduleStats.watchedVideos}/${mod.moduleStats.totalVideos} · Prova: ${mod.moduleStats.examSubmitted ? 'OK' : 'Pend.'}`}
                                      </p>
                                    )}

                                    {!isLocked && (
                                      <div className="mt-2 space-y-1">
                                        {(mod.lessons || []).map((les: any) => {
                                          const isSelected = activeModLesson?.id === les.id && isActiveMod;
                                          return (
                                            <button
                                              key={les.id}
                                              type="button"
                                              onClick={() => {
                                                setSelectedModuleId(mod.id);
                                                setModuleSubTab('videoaulas');
                                                void selectLesson(les);
                                              }}
                                              className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[11px] transition-colors ${
                                                isSelected
                                                  ? 'bg-[#5E1914] text-white'
                                                  : 'text-[#374151] hover:bg-white'
                                              }`}
                                            >
                                              <span className="truncate">{les.title}</span>
                                              {les.completed === 1 && (
                                                <CheckCircle2
                                                  className={`h-3 w-3 shrink-0 ${
                                                    isSelected ? 'text-[#E5C98B]' : 'text-emerald-600'
                                                  }`}
                                                />
                                              )}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })() : null}
          </div>
        )}

        {/* TAB: MODULE FORUM */}
        {tab === 'forum' && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold text-[#5E1914] uppercase">Tutoria Acadêmica por Módulo</p>
                <h1 className="font-display text-3xl font-semibold text-[#1F2937]">Fórum dos Módulos</h1>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Envie dúvidas direcionadas a cada módulo para receber orientação do professor responsável.
                </p>
              </div>

              {dashboard?.enrollments?.length > 1 && (
                <select
                  value={selectedCohortId}
                  onChange={(e) => {
                    setSelectedCohortId(Number(e.target.value));
                    setForumFilterModuleId(0);
                    setNewTopicModuleId(0);
                  }}
                  className="rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2 text-xs font-semibold"
                >
                  {dashboard.enrollments.map((enr: any) => (
                    <option key={enr.cohort_id} value={enr.cohort_id}>
                      {enr.cohort_name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {forumBlocked ? (
              <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
                <Lock className="mx-auto h-10 w-10 text-[#5E1914]" />
                <h2 className="font-display mt-3 text-2xl font-semibold text-[#1F2937]">
                  Fórum Suspenso por Pendência Financeira
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#4B5563]">
                  Regularize suas mensalidades no módulo Financeiro para liberar o envio e consulta de dúvidas nos módulos.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('financial')}
                  className="mt-5 rounded-lg bg-[#5E1914] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#45110D]"
                >
                  Ir para Financeiro
                </button>
              </div>
            ) : forumDeniedReason ? (
              <div className="rounded-xl border border-amber-200 bg-white p-8 text-center">
                <Lock className="mx-auto h-10 w-10 text-[#5E1914]" />
                <h2 className="font-display mt-3 text-2xl font-semibold text-[#1F2937]">
                  Acesso Restrito a Alunos Ativos
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#4B5563]">{forumDeniedReason}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* New Module Question Form */}
                <form
                  onSubmit={handleCreateForumTopic}
                  className="h-fit space-y-4 rounded-xl border border-[#E7E2DA] bg-white p-5 lg:col-span-5"
                >
                  <div className="border-b border-[#F1EDE6] pb-3">
                    <p className="text-xs font-semibold text-[#5E1914] uppercase">Nova Dúvida no Módulo</p>
                    <p className="mt-0.5 text-xs text-[#6B7280]">
                      Escolha o módulo correspondente para encaminhar sua pergunta ao docente.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#374151]">Módulo</label>
                    <select
                      value={newTopicModuleId || forumModules[0]?.id || 0}
                      onChange={(e) => setNewTopicModuleId(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs font-medium text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                    >
                      {forumModules.map((mod) => (
                        <option key={mod.id} value={mod.id}>
                          {mod.title} — {mod.professor_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#374151]">Assunto da dúvida</label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={160}
                      value={newTopicTitle}
                      onChange={(e) => setNewTopicTitle(e.target.value)}
                      placeholder="Ex: Dúvida sobre a tipologia bíblica na página 8"
                      className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#374151]">Descrição detalhada</label>
                    <textarea
                      rows={4}
                      required
                      minLength={5}
                      maxLength={4000}
                      value={newTopicContent}
                      onChange={(e) => setNewTopicContent(e.target.value)}
                      placeholder="Explique o trecho da apostila, videoaula ou conceito em que precisa de esclarecimento..."
                      className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs leading-relaxed text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={creatingTopic || forumModules.length === 0}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E1914] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#45110D] disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{creatingTopic ? 'Publicando...' : 'Publicar Dúvida no Fórum'}</span>
                  </button>
                </form>

                {/* Module Forum Feed */}
                <div className="space-y-4 lg:col-span-7">
                  <div className="flex flex-col gap-3 rounded-xl border border-[#E7E2DA] bg-white p-4 sm:flex-row sm:items-center">
                    <select
                      value={forumFilterModuleId}
                      onChange={(e) => setForumFilterModuleId(Number(e.target.value))}
                      className="rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs font-medium text-[#1F2937]"
                    >
                      <option value={0}>Todos os módulos</option>
                      {forumModules.map((mod) => (
                        <option key={mod.id} value={mod.id}>
                          {mod.title}
                        </option>
                      ))}
                    </select>

                    <select
                      value={forumFilterStatus}
                      onChange={(e) => setForumFilterStatus(e.target.value as 'all' | 'aberto' | 'respondido')}
                      className="rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs font-medium text-[#1F2937]"
                    >
                      <option value="all">Todas as situações</option>
                      <option value="aberto">Aguardando docente</option>
                      <option value="respondido">Respondidas</option>
                    </select>

                    <input
                      type="search"
                      value={forumSearch}
                      onChange={(e) => setForumSearch(e.target.value)}
                      placeholder="Buscar dúvida ou resposta..."
                      className="flex-1 rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                    />
                  </div>

                  {forumLoading ? (
                    <div className="h-40 animate-pulse rounded-xl border border-[#E7E2DA] bg-white" />
                  ) : (
                    (() => {
                      const query = forumSearch.trim().toLowerCase();
                      const visibleTopics = forumTopics.filter((t) => {
                        if (forumFilterModuleId && t.module_id !== forumFilterModuleId) return false;
                        if (forumFilterStatus !== 'all' && t.status !== forumFilterStatus) return false;
                        if (query) {
                          const haystack = `${t.title} ${t.content} ${t.module_title} ${(t.replies || [])
                            .map((r: any) => r.content)
                            .join(' ')}`.toLowerCase();
                          if (!haystack.includes(query)) return false;
                        }
                        return true;
                      });

                      if (visibleTopics.length === 0) {
                        return (
                          <div className="rounded-xl border border-[#E7E2DA] bg-white p-8 text-center text-xs text-[#6B7280]">
                            Nenhuma dúvida encontrada para este filtro. Use o formulário ao lado para iniciar um tópico.
                          </div>
                        );
                      }

                      return visibleTopics.map((topic) => (
                        <article
                          key={topic.id}
                          className="space-y-3 rounded-xl border border-[#E7E2DA] bg-white p-5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#F1EDE6] pb-3">
                            <div>
                              <p className="text-[11px] font-semibold text-[#5E1914]">
                                {topic.module_title}
                                <span className="mx-1.5 text-[#9CA3AF]">·</span>
                                <span className="font-normal text-[#6B7280]">{topic.discipline_title}</span>
                              </p>
                              <h2 className="font-display mt-1 text-xl font-semibold text-[#1F2937]">
                                {topic.title}
                              </h2>
                            </div>
                            <span
                              className={`text-xs font-semibold ${
                                topic.status === 'respondido' ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {topic.status === 'respondido' ? 'Respondida pelo Docente' : 'Aguardando Docente'}
                            </span>
                          </div>

                          <div className="text-xs text-[#4B5563]">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B7280]">
                              <span>
                                Postado por <strong className="text-[#1F2937]">{topic.author_name}</strong> ·{' '}
                                {topic.author_role === 'professor'
                                  ? 'Docente'
                                  : topic.author_role === 'admin'
                                    ? 'Secretaria'
                                    : 'Discente'}
                              </span>
                              <span className="font-mono tabular-nums">{formatDateBR(topic.created_at)}</span>
                            </div>
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#1F2937]">
                              {topic.content}
                            </p>
                          </div>

                          {topic.replies?.length > 0 && (
                            <div className="space-y-2.5 border-t border-[#F1EDE6] pt-3">
                              {topic.replies.map((rep: any) => {
                                const isStaff = rep.author_role === 'professor' || rep.author_role === 'admin';
                                return (
                                  <div
                                    key={rep.id}
                                    className={`rounded-lg border p-3.5 text-xs ${
                                      isStaff
                                        ? 'border-[#C5A059]/60 bg-[#FCFAF5]'
                                        : 'border-[#E7E2DA] bg-[#F9F8F6]'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2 text-[11px]">
                                      <span className="font-semibold text-[#1F2937]">
                                        {rep.author_name}
                                        <span className="ml-2 font-semibold text-[#5E1914]">
                                          ·{' '}
                                          {rep.author_role === 'professor'
                                            ? 'Docente Responsável'
                                            : rep.author_role === 'admin'
                                              ? 'Secretaria'
                                              : 'Discente'}
                                        </span>
                                      </span>
                                      <span className="font-mono text-[#6B7280] tabular-nums">
                                        {formatDateBR(rep.created_at)}
                                      </span>
                                    </div>
                                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#1F2937]">
                                      {rep.content}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          <div className="flex gap-2 border-t border-[#F1EDE6] pt-3">
                            <input
                              type="text"
                              value={topicReplyMap[topic.id] || ''}
                              onChange={(e) =>
                                setTopicReplyMap((prev) => ({ ...prev, [topic.id]: e.target.value }))
                              }
                              placeholder="Adicionar complemento ou réplica neste tópico..."
                              className="flex-1 rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={replyingTopicId === topic.id || !(topicReplyMap[topic.id] || '').trim()}
                              onClick={() => handlePostForumReply(topic.id)}
                              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#5E1914] bg-white px-3.5 py-2 text-xs font-semibold text-[#5E1914] hover:bg-[#5E1914] hover:text-white disabled:opacity-50"
                            >
                              <Send className="h-3.5 w-3.5" />
                              <span>{replyingTopicId === topic.id ? 'Enviando...' : 'Responder'}</span>
                            </button>
                          </div>
                        </article>
                      ));
                    })()
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: NOTIFICATIONS */}
        {tab === 'notifications' && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold text-[#5E1914] uppercase">Comunicação Acadêmica</p>
                <h1 className="font-display text-3xl font-semibold text-[#1F2937]">Central de Notificações</h1>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Alertas automáticos de novos conteúdos publicados, respostas de docentes no fórum e comunicados da Secretaria.
                </p>
              </div>

              <button
                type="button"
                disabled={markingAllNotifs || unreadNotificationsCount === 0}
                onClick={handleMarkAllNotificationsRead}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#5E1914] bg-white px-4 py-2 text-xs font-semibold text-[#5E1914] whitespace-nowrap hover:bg-[#5E1914] hover:text-white disabled:opacity-50"
              >
                <CheckCheck className="h-4 w-4" />
                <span>{markingAllNotifs ? 'Atualizando...' : 'Marcar todas como lidas'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'Todas' },
                  { id: 'conteudo', label: 'Novos Conteúdos' },
                  { id: 'forum', label: 'Respostas no Fórum' },
                  { id: 'secretaria', label: 'Avisos da Secretaria' }
                ] as const
              ).map((flt) => {
                const count =
                  flt.id === 'all'
                    ? unreadNotificationsCount
                    : notifications.filter((n) => n.category === flt.id && n.is_read === 0).length;
                const active = notifCategoryFilter === flt.id;
                return (
                  <button
                    key={flt.id}
                    type="button"
                    onClick={() => setNotifCategoryFilter(flt.id)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#5E1914] bg-[#5E1914] text-white'
                        : 'border-[#E7E2DA] bg-white text-[#374151] hover:border-[#5E1914] hover:text-[#5E1914]'
                    }`}
                  >
                    <span>{flt.label}</span>
                    {count > 0 && (
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          active ? 'text-[#F5E6C8]' : 'text-[#5E1914]'
                        }`}
                      >
                        ({count})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {notificationsLoading ? (
              <div className="h-40 animate-pulse rounded-xl border border-[#E7E2DA] bg-white" />
            ) : (
              (() => {
                const visibleNotifs = notifications.filter(
                  (n) => notifCategoryFilter === 'all' || n.category === notifCategoryFilter
                );

                if (visibleNotifs.length === 0) {
                  return (
                    <div className="rounded-xl border border-[#E7E2DA] bg-white p-8 text-center text-xs text-[#6B7280]">
                      Nenhuma notificação encontrada nesta categoria.
                    </div>
                  );
                }

                return (
                  <div className="space-y-3">
                    {visibleNotifs.map((n) => {
                      const isUnread = n.is_read === 0;
                      const CatIcon =
                        n.category === 'conteudo'
                          ? BookOpen
                          : n.category === 'forum'
                            ? MessageSquare
                            : Megaphone;
                      const catLabel =
                        n.category === 'conteudo'
                          ? 'Novo Conteúdo'
                          : n.category === 'forum'
                            ? 'Fórum / Dúvidas'
                            : 'Secretaria Acadêmica';

                      return (
                        <article
                          key={n.id}
                          className={`rounded-xl border bg-white p-5 transition-colors ${
                            isUnread ? 'border-[#C5A059] bg-[#FCFAF5]' : 'border-[#E7E2DA] opacity-90'
                          }`}
                        >
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                <span className="inline-flex items-center gap-1.5 font-semibold text-[#5E1914]">
                                  <CatIcon className="h-3.5 w-3.5" />
                                  <span>{catLabel}</span>
                                </span>
                                {n.cohort_name && (
                                  <>
                                    <span className="text-[#9CA3AF]">·</span>
                                    <span className="text-[#4B5563]">{n.cohort_name}</span>
                                  </>
                                )}
                                <span className="text-[#9CA3AF]">·</span>
                                <span className="font-mono text-[#6B7280] tabular-nums">
                                  {formatDateBR(n.created_at)}
                                </span>
                                {isUnread && (
                                  <>
                                    <span className="text-[#9CA3AF]">·</span>
                                    <span className="font-semibold text-[#5E1914]">Não lida</span>
                                  </>
                                )}
                              </div>

                              <h2 className="mt-1.5 text-sm font-semibold text-[#1F2937]">{n.title}</h2>
                              <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-[#4B5563]">
                                {n.message}
                              </p>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleOpenNotificationTarget(n)}
                                className="rounded-lg bg-[#5E1914] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#45110D]"
                              >
                                Abrir seção
                              </button>
                              {isUnread && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkNotificationRead(n.id)}
                                  className="rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs font-semibold text-[#374151] whitespace-nowrap hover:border-[#5E1914] hover:text-[#5E1914]"
                                >
                                  Marcar lida
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* TAB: REQUESTS / SUPPORT TICKETS */}
        {tab === 'requests' && <SupportTicketsPanel user={user} />}

        {/* TAB: ASSESSMENTS */}
        {tab === 'assessments' && (
          <div className="space-y-6">
            <div className="border-b border-[#E7E2DA] pb-4">
              <p className="text-xs font-semibold text-[#5E1914] uppercase">
                Avaliações Modulares · 10 Questões Objetivas por Módulo
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#1F2937]">Avaliações Online</h1>
              <p className="mt-1 text-xs text-[#6B7280]">
                Cada um dos 8 módulos possui uma avaliação com 10 perguntas objetivas (1,0 ponto cada, escala 0,0 a 10,0).
                A Média Final = (M1 + ... + M8) / 8 precisa ser igual ou superior a 7,00 para liberar o Certificado.
              </p>
            </div>

            {activeAssessment ? (
              <div className="rounded-xl border border-[#E7E2DA] bg-white p-6">
                <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs text-[#6B7280]">
                      {activeAssessment.assessment.course_title || activeAssessment.assessment.discipline_title}
                      {activeAssessment.assessment.module_title ? ` · ${activeAssessment.assessment.module_title}` : ''}
                      {` · ${activeAssessment.questions.length} questões objetivas · 1,00 pt cada · Ref. mínima ${Number(activeAssessment.minPassingGrade || 7).toFixed(2)}`}
                    </p>
                    <h2 className="font-display text-2xl font-semibold text-[#1F2937]">
                      {activeAssessment.assessment.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-3">
                    {timeLeftSec !== null && !activeAssessment.submission && (
                      <div className="flex items-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#F9F8F6] px-3 py-1.5 font-mono text-xs font-semibold text-[#5E1914] tabular-nums">
                        <Clock className="h-3.5 w-3.5" />
                        <span>
                          {String(Math.floor(timeLeftSec / 60)).padStart(2, '0')}:
                          {String(timeLeftSec % 60).padStart(2, '0')}
                        </span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveAssessment(null);
                        setExamResultSummary(null);
                      }}
                      className="rounded-lg border border-[#D6CFC4] px-3 py-1.5 text-xs font-semibold text-[#374151]"
                    >
                      Voltar à Lista
                    </button>
                  </div>
                </div>

                <p className="mt-4 text-sm text-[#4B5563]">{activeAssessment.assessment.instructions}</p>

                {timeLeftSec === 0 && !activeAssessment.submission && (
                  <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
                    Tempo recomendado encerrado — revise suas respostas e clique em &ldquo;Finalizar e Enviar
                    Avaliação&rdquo;.
                  </div>
                )}

                {activeAssessment.submission && (() => {
                  const minGrade = Number(activeAssessment.minPassingGrade || 7);
                  const totalScore = Number(activeAssessment.submission.total_score ?? 0);
                  const passed = totalScore >= minGrade;
                  const canRetake = Boolean(activeAssessment.canRetake);
                  const aiReview = activeAssessment.submission.aiReview;

                  return (
                    <div
                      className={`mt-4 space-y-3 rounded-xl border p-4 text-sm text-[#1F2937] ${
                        passed ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'
                      }`}
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <p className={`font-semibold ${passed ? 'text-emerald-900' : 'text-amber-900'}`}>
                            {passed
                              ? 'Avaliação Registrada com Aproveitamento (>= 7,00)'
                              : `Nota abaixo da referência mínima (${minGrade.toFixed(2)}) — Você pode refazer para melhorar sua média`}
                          </p>
                          <p className="font-mono mt-1 text-xs tabular-nums">
                            Nota obtida: <strong>{totalScore.toFixed(2)}</strong> /{' '}
                            {Number(activeAssessment.assessment.max_score).toFixed(2)}
                            {examResultSummary &&
                              ` · Acertos: ${examResultSummary.correctCount}/${examResultSummary.totalQuestions}`}
                            {activeAssessment.submission.attempts_count
                              ? ` · Tentativa #${activeAssessment.submission.attempts_count}`
                              : ''}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2">
                          {canRetake && (
                            <button
                              type="button"
                              onClick={() => void openAssessment(activeAssessment.assessment.id, true)}
                              className="rounded-lg bg-[#5E1914] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#45110D]"
                            >
                              Refazer Avaliação
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setTab('classroom')}
                            className="rounded-lg border border-[#5E1914] bg-white px-3.5 py-2 text-xs font-semibold text-[#5E1914] hover:bg-[#5E1914] hover:text-white"
                          >
                            Voltar à Sala de Aula
                          </button>
                        </div>
                      </div>

                      {(activeAssessment.submission.ai_feedback || aiReview) && (
                        <div className="space-y-1.5 rounded-lg border border-[#C5A059]/60 bg-white/80 p-3 text-xs text-[#1F2937]">
                          <p className="flex items-center gap-1.5 font-semibold text-[#5E1914]">
                            <Bot className="h-3.5 w-3.5" />
                            <span>{activeAssessment.submission.graded_by || 'Correção automática · Agente de IA IVED'}</span>
                          </p>
                          {activeAssessment.submission.ai_feedback && (
                            <p className="leading-relaxed">{activeAssessment.submission.ai_feedback}</p>
                          )}
                          {Array.isArray(aiReview?.strengths) && aiReview.strengths.length > 0 && (
                            <p>
                              <strong>Pontos fortes:</strong> {aiReview.strengths.join(' · ')}
                            </p>
                          )}
                          {Array.isArray(aiReview?.recommendations) && aiReview.recommendations.length > 0 && (
                            <p>
                              <strong>Recomendações:</strong> {aiReview.recommendations.join(' · ')}
                            </p>
                          )}
                        </div>
                      )}

                      {activeAssessment.submission.professor_feedback && (
                        <p className="text-xs text-[#374151]">
                          <strong>Parecer do Professor:</strong> {activeAssessment.submission.professor_feedback}
                        </p>
                      )}
                    </div>
                  );
                })()}

                <form onSubmit={handleSubmitExam} className="mt-6 space-y-6">
                  {activeAssessment.questions.map((q: any, idx: number) => {
                    const submittedAns = activeAssessment.submission ? answers[String(q.id)] : undefined;
                    const questionCorrect =
                      activeAssessment.submission &&
                      typeof submittedAns === 'number' &&
                      submittedAns === q.correct_option_index;

                    return (
                      <div key={q.id} className="border-b border-[#F1EDE6] pb-5 last:border-0">
                        <div className="flex items-baseline justify-between gap-4">
                          <p className="text-sm font-semibold text-[#1F2937]">
                            {idx + 1}. {q.prompt}
                          </p>
                          <div className="flex shrink-0 items-center gap-2 font-mono text-xs tabular-nums">
                            {activeAssessment.submission && q.type === 'multipla_escolha' && (
                              <span className={questionCorrect ? 'font-semibold text-emerald-700' : 'font-semibold text-red-700'}>
                                {questionCorrect ? 'Correta' : 'Incorreta'}
                              </span>
                            )}
                            <span className="text-[#6B7280]">{Number(q.points).toFixed(2)} pt</span>
                          </div>
                        </div>

                        {q.type === 'multipla_escolha' ? (
                          <div className="mt-3 space-y-2">
                            {(q.options || []).map((opt: string, optIdx: number) => {
                              const checked = answers[String(q.id)] === optIdx;
                              const isCorrect =
                                Boolean(activeAssessment.submission) && q.correct_option_index === optIdx;
                              const isWrongSelected =
                                Boolean(activeAssessment.submission) && checked && q.correct_option_index !== optIdx;

                              return (
                                <label
                                  key={optIdx}
                                  className={`flex cursor-pointer items-start justify-between gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm ${
                                    isCorrect
                                      ? 'border-emerald-300 bg-emerald-50'
                                      : isWrongSelected
                                        ? 'border-red-300 bg-red-50'
                                        : checked
                                          ? 'border-[#5E1914] bg-[#F9F8F6]'
                                          : 'border-[#E7E2DA] bg-white'
                                  }`}
                                >
                                  <span className="flex items-start gap-2.5">
                                    <input
                                      type="radio"
                                      name={`q-${q.id}`}
                                      disabled={Boolean(activeAssessment.submission)}
                                      checked={checked}
                                      onChange={() => setAnswers({ ...answers, [String(q.id)]: optIdx })}
                                      className="mt-1 text-[#5E1914] focus:ring-[#5E1914]"
                                    />
                                    <span>{opt}</span>
                                  </span>
                                  {isCorrect && (
                                    <span className="shrink-0 text-[11px] font-semibold text-emerald-800">
                                      Gabarito
                                    </span>
                                  )}
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          <textarea
                            rows={4}
                            disabled={Boolean(activeAssessment.submission)}
                            value={String(answers[String(q.id)] || '')}
                            onChange={(e) => setAnswers({ ...answers, [String(q.id)]: e.target.value })}
                            placeholder="Redija sua resposta fundamentada..."
                            className="mt-3 w-full rounded-lg border border-[#D6CFC4] p-3 text-sm focus:border-[#5E1914] focus:outline-none disabled:bg-[#F9F8F6]"
                          />
                        )}

                        {activeAssessment.submission && q.rationale && (
                          <p className="mt-2.5 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] px-3.5 py-2 text-xs text-[#374151]">
                            <strong className="text-[#5E1914]">Gabarito comentado:</strong> {q.rationale}
                          </p>
                        )}
                      </div>
                    );
                  })}

                  {!activeAssessment.submission && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E2DA] pt-4">
                      <span className="font-mono text-xs text-[#6B7280] tabular-nums">
                        Respondidas:{' '}
                        {
                          activeAssessment.questions.filter(
                            (q: any) =>
                              answers[String(q.id)] !== undefined && answers[String(q.id)] !== ''
                          ).length
                        }
                        /{activeAssessment.questions.length}
                      </span>
                      <button
                        type="submit"
                        disabled={submittingExam}
                        className="rounded-lg bg-[#5E1914] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#45110D] disabled:opacity-60"
                      >
                        {submittingExam ? 'Enviando e corrigindo...' : 'Finalizar e Enviar Avaliação'}
                      </button>
                    </div>
                  )}
                </form>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {(dashboard?.upcomingAssessments || []).map((ass: any) => {
                  const isModular = ass.assessment_kind === 'module_exam';
                  const isCourseFinal = ass.assessment_kind === 'course_final';
                  const minGrade = Number(ass.minPassingGrade || 7);
                  const hasSubmission = Boolean(ass.submission_id);
                  const totalScore = Number(ass.total_score ?? 0);
                  const passed = hasSubmission && totalScore >= minGrade;
                  const canRetake = (isModular || isCourseFinal) && hasSubmission && !passed && ass.isUnlocked;

                  return (
                    <div
                      key={ass.id}
                      className="flex flex-col justify-between rounded-xl border border-[#E7E2DA] bg-white p-5"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#5E1914]">
                          {ass.course_title || ass.discipline_title}
                          {ass.module_global_order ? ` · Módulo ${ass.module_global_order}` : ''}
                        </p>
                        <h3 className="font-display mt-1 text-xl font-semibold text-[#1F2937]">{ass.title}</h3>
                        <p className="mt-2 text-xs text-[#6B7280]">
                          {ass.question_count || 10} perguntas objetivas · 1,00 pt cada · Ref. {minGrade.toFixed(2)}
                          {ass.time_limit_minutes ? ` · Tempo: ${ass.time_limit_minutes} min` : ''}
                        </p>

                        {!ass.isUnlocked && Array.isArray(ass.lockReasons) && ass.lockReasons.length > 0 && (
                          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                            {ass.lockReasons[0]}
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1EDE6] pt-3">
                        <span className="text-xs font-medium text-[#4B5563]">
                          {hasSubmission
                            ? ass.submission_status === 'corrigida'
                              ? passed
                                ? `Aprovado · Nota ${totalScore.toFixed(2)}/${Number(ass.max_score).toFixed(2)}`
                                : `Nota ${totalScore.toFixed(2)}/${Number(ass.max_score).toFixed(2)} (ref. ${minGrade.toFixed(2)})`
                              : 'Aguardando correção'
                            : ass.isUnlocked
                              ? 'Liberada para realização'
                              : 'Bloqueada pela trilha sequencial'}
                        </span>

                        {!ass.isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (ass.cohort_id) setSelectedCohortId(ass.cohort_id);
                              if (ass.module_id) setSelectedModuleId(ass.module_id);
                              setTab('classroom');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] px-3.5 py-2 text-xs font-semibold text-[#5E1914] hover:border-[#5E1914]"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            <span>Ver Pré-requisitos</span>
                          </button>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void openAssessment(ass.id)}
                              className="rounded-lg bg-[#5E1914] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#45110D]"
                            >
                              {hasSubmission ? 'Ver Gabarito' : 'Iniciar Avaliação'}
                            </button>
                            {canRetake && (
                              <button
                                type="button"
                                onClick={() => void openAssessment(ass.id, true)}
                                className="rounded-lg border border-[#5E1914] px-3 py-2 text-xs font-semibold text-[#5E1914] hover:bg-[#5E1914] hover:text-white"
                              >
                                Refazer
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: GRADES */}
        {tab === 'grades' && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-3 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold text-[#5E1914] uppercase">Desempenho Modular (8 Módulos)</p>
                <h1 className="font-display text-3xl font-semibold text-[#1F2937]">Boletim Escolar</h1>
              </div>
              {primaryEnrollment && (
                <button
                  type="button"
                  disabled={issuingDoc || primaryEnrollment.isBlocked}
                  onClick={() => handleIssueDocument(primaryEnrollment.cohort_id, 'historico_escolar')}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#45110D] disabled:cursor-not-allowed disabled:bg-[#9CA3AF]"
                >
                  <FileText className="h-4 w-4" />
                  <span>Emitir Histórico Acadêmico (PDF)</span>
                </button>
              )}
            </div>

            {(dashboard?.enrollments || []).map((enr: any) => {
              const mods = enr.modules || [];
              const finalAvg = Number(enr.finalAverage ?? 0);
              const partialAvg = enr.partialAverage;
              const eligible = Boolean(enr.certificateEligibleByGrades);
              return (
                <div key={enr.id} className="overflow-hidden rounded-xl border border-[#E7E2DA] bg-white">
                  <div className="flex flex-col justify-between gap-3 border-b border-[#E7E2DA] bg-[#F9F8F6] px-5 py-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-[11px] font-semibold text-[#5E1914] uppercase">
                        {enr.area} · {enr.cohort_name}
                      </p>
                      <h2 className="font-display text-xl font-semibold text-[#1F2937]">{enr.course_title}</h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
                      {partialAvg !== null && partialAvg !== undefined && (
                        <span className="text-[#4B5563]">
                          Média Parcial: <strong>{Number(partialAvg).toFixed(2)}</strong>
                        </span>
                      )}
                      <span className="text-[#5E1914]">
                        Média Final (M1–M8 / 8): <strong className="text-sm">{finalAvg.toFixed(2)}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E7E2DA] bg-white text-[11px] font-semibold text-[#5E1914] uppercase">
                        <tr>
                          <th className="px-5 py-3">#</th>
                          <th className="px-5 py-3">Módulo</th>
                          <th className="px-5 py-3 text-right">C.H.</th>
                          <th className="px-5 py-3">Requisitos</th>
                          <th className="px-5 py-3 text-right">Nota</th>
                          <th className="px-5 py-3">Situação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1EDE6]">
                        {mods.map((m: any, idx: number) => (
                          <tr key={m.id || idx} className="hover:bg-[#F9F8F6]/60">
                            <td className="px-5 py-3 font-mono text-[#6B7280] tabular-nums">
                              {String(m.globalOrder ?? idx + 1).padStart(2, '0')}
                            </td>
                            <td className="px-5 py-3 font-semibold text-[#1F2937]">{m.title}</td>
                            <td className="px-5 py-3 text-right font-mono tabular-nums">{m.workloadHours}h</td>
                            <td className="px-5 py-3 font-mono text-[11px] text-[#4B5563] tabular-nums">
                              Apostila: {m.materialRead ? 'OK' : 'Pend.'} · Vídeo:{' '}
                              {m.videosWatched ? 'OK' : `${m.watchedVideos}/${m.totalVideos}`} · Prova:{' '}
                              {m.examSubmitted ? 'OK' : 'Pend.'}
                            </td>
                            <td className="px-5 py-3 text-right font-mono font-semibold text-[#5E1914] tabular-nums">
                              {m.moduleScore !== null && m.moduleScore !== undefined
                                ? `${Number(m.moduleScore).toFixed(1)} / 10,0`
                                : '—'}
                            </td>
                            <td className="px-5 py-3 font-semibold">
                              <span
                                className={
                                  m.completed
                                    ? 'text-emerald-700'
                                    : m.isLocked
                                      ? 'text-[#6B7280]'
                                      : 'text-[#5E1914]'
                                }
                              >
                                {m.completed ? 'Concluído' : m.isLocked ? 'Bloqueado' : 'Em Curso'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E2DA] bg-[#FAF8F4] px-5 py-3 text-xs">
                    <span className="font-mono text-[#4B5563] tabular-nums">
                      Fórmula oficial: (M1 + M2 + M3 + M4 + M5 + M6 + M7 + M8) / 8 ={' '}
                      <strong className="text-[#5E1914]">{finalAvg.toFixed(2)}</strong>
                    </span>
                    <span className={`font-semibold ${eligible ? 'text-emerald-700' : 'text-[#5E1914]'}`}>
                      {eligible
                        ? 'Apto para emissão do Certificado Frente e Verso'
                        : 'Critério de aprovação: 8/8 módulos concluídos e Média Final >= 7,00'}
                    </span>
                  </div>
                </div>
              );
            })}

            {(dashboard?.grades || []).length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-[#E7E2DA] bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E7E2DA] bg-[#F9F8F6] text-xs font-semibold text-[#5E1914] uppercase">
                    <tr>
                      <th className="px-5 py-3.5">Disciplina</th>
                      <th className="px-5 py-3.5">Docente</th>
                      <th className="px-5 py-3.5 text-right">C.H.</th>
                      <th className="px-5 py-3.5 text-right">Frequência</th>
                      <th className="px-5 py-3.5 text-right">Média Final</th>
                      <th className="px-5 py-3.5">Situação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EDE6] text-xs">
                    {(dashboard?.grades || []).map((g: any) => (
                      <tr key={g.id} className="hover:bg-[#F9F8F6]/60">
                        <td className="px-5 py-3.5 font-semibold text-[#1F2937]">{g.discipline_title}</td>
                        <td className="px-5 py-3.5 text-[#4B5563]">{g.professor_name}</td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums">{g.workload_hours}h</td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums">{g.attendance_pct}%</td>
                        <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#5E1914] tabular-nums">
                          {Number(g.final_grade).toFixed(1)}
                        </td>
                        <td className="px-5 py-3.5 font-semibold">
                          <span
                            className={
                              g.status === 'Aprovado'
                                ? 'text-emerald-700'
                                : g.status === 'Reprovado'
                                  ? 'text-red-700'
                                  : 'text-[#5E1914]'
                            }
                          >
                            {g.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB: FINANCIAL */}
        {tab === 'financial' && (
          <div className="space-y-6">
            <div className="border-b border-[#E7E2DA] pb-4">
              <p className="text-xs font-semibold text-[#5E1914] uppercase">Portal Financeiro · Asaas Pix & Assinaturas</p>
              <h1 className="font-display text-3xl font-semibold text-[#1F2937]">Mensalidades e Faturas</h1>
            </div>

            {feedbackMsg && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
                {feedbackMsg}
              </div>
            )}

            {/* Recurring Subscriptions by Course */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(dashboard?.enrollments || []).map((enr: any) => {
                const courseInvoices = (dashboard?.invoices || []).filter(
                  (inv: FaturaItem) => inv.enrollment_id === enr.id
                );
                const paidCount = courseInvoices.filter(
                  (inv: FaturaItem) => inv.status === 'RECEIVED' || inv.status === 'CONFIRMED'
                ).length;
                const totalInst = Math.max(1, Number(enr.installment_count || 3));
                const monthlyCents = Math.round(Number(enr.total_price_cents || 19700) / totalInst);
                const activeSubId = courseInvoices.find((inv: FaturaItem) => inv.asaas_subscription_id)?.asaas_subscription_id;
                const nextOpenInvoice = courseInvoices.find(
                  (inv: FaturaItem) => inv.status === 'PENDING' || inv.status === 'OVERDUE'
                );

                return (
                  <div key={enr.id} className="rounded-xl border border-[#E7E2DA] bg-white p-5">
                    <div className="flex items-start justify-between gap-3 border-b border-[#E7E2DA] pb-3">
                      <div>
                        <p className="text-xs font-semibold text-[#5E1914]">
                          Curso Livre · Área {enr.area}
                        </p>
                        <h2 className="font-display text-xl font-semibold text-[#1F2937]">{enr.course_title}</h2>
                        <p className="mt-0.5 text-xs text-[#6B7280]">{enr.cohort_name}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-sm font-semibold text-[#5E1914] tabular-nums">
                          {totalInst}x {formatBRL(monthlyCents)}
                        </p>
                        <p className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                          {paidCount}/{totalInst} pagas
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="text-[#4B5563]">
                          Modalidade:{' '}
                          <strong className="text-[#1F2937]">
                            {enr.payment_mode === 'recorrente' ? 'Recorrente Mensal (Asaas)' : 'Pagamento Único'}
                          </strong>
                        </p>
                        {activeSubId && (
                          <p className="mt-0.5 font-mono text-[11px] text-[#6B7280]">Assinatura: {activeSubId}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {nextOpenInvoice ? (
                          <button
                            type="button"
                            onClick={() => setCheckoutFatura(nextOpenInvoice)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-3 py-2 text-xs font-semibold text-white hover:bg-[#45110D]"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            <span>Pagar Fatura Asaas</span>
                          </button>
                        ) : paidCount < totalInst ? (
                          <button
                            type="button"
                            disabled={activatingRecurringId === enr.id}
                            onClick={() => handleActivateRecurring(enr.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-3 py-2 text-xs font-semibold text-white hover:bg-[#45110D] disabled:opacity-60"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            <span>
                              {activatingRecurringId === enr.id ? 'Gerando...' : 'Gerar Próxima Mensalidade Pix'}
                            </span>
                          </button>
                        ) : (
                          <span className="font-semibold text-emerald-700">Plano Quitado</span>
                        )}

                        {enr.payment_mode !== 'recorrente' && enr.allows_recurring === 1 && paidCount === 0 && (
                          <button
                            type="button"
                            disabled={activatingRecurringId === enr.id}
                            onClick={() => handleActivateRecurring(enr.id)}
                            className="rounded-lg border border-[#C5A059] px-3 py-2 text-xs font-semibold text-[#5E1914] hover:bg-[#F9F8F6]"
                          >
                            Ativar Recorrência
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#E7E2DA] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E7E2DA] bg-[#F9F8F6] text-xs font-semibold text-[#5E1914] uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Descrição</th>
                    <th className="px-5 py-3.5">Modalidade & Assinatura</th>
                    <th className="px-5 py-3.5">Vencimento</th>
                    <th className="px-5 py-3.5 text-right">Valor</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Pagamento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDE6] text-xs">
                  {(dashboard?.invoices || []).map((inv: FaturaItem) => {
                    const st = getInvoiceStatusLabel(inv.status);
                    const isPaid = inv.status === 'RECEIVED' || inv.status === 'CONFIRMED';
                    return (
                      <tr key={inv.id} className="hover:bg-[#F9F8F6]/60">
                        <td className="px-5 py-3.5 font-semibold text-[#1F2937]">{inv.description}</td>
                        <td className="px-5 py-3.5 text-[#4B5563]">
                          <p>
                            {inv.payment_mode === 'recorrente' ? 'Recorrente' : 'Único'} ·{' '}
                            {getBillingTypeLabel(inv.billing_type, inv.card_installments)}
                          </p>
                          {inv.card_last4 && (
                            <p className="font-mono text-[10px] text-[#5E1914]">
                              {inv.card_brand || 'Cartão'} •••• {inv.card_last4}
                            </p>
                          )}
                          {inv.asaas_subscription_id && (
                            <p className="font-mono text-[10px] text-[#6B7280]">{inv.asaas_subscription_id}</p>
                          )}
                        </td>
                        <td className="px-5 py-3.5 font-mono tabular-nums">{formatDateBR(inv.due_date)}</td>
                        <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums">
                          {formatBRL(inv.amount_cents)}
                        </td>
                        <td className="px-5 py-3.5 font-semibold">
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
                          {inv.last_webhook_event && (
                            <p className="font-mono text-[10px] font-normal text-[#6B7280]">{inv.last_webhook_event}</p>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setCheckoutFatura(inv)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                              isPaid
                                ? 'border border-[#D6CFC4] text-[#374151] hover:bg-[#F9F8F6]'
                                : 'bg-[#5E1914] text-white hover:bg-[#45110D]'
                            }`}
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            <span>{isPaid ? 'Comprovante' : 'Pagar / Pix'}</span>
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

        {/* TAB: DOCUMENTS (CERTIFICADOS, HISTÓRICO ACADÊMICO E SECRETARIA DIGITAL) */}
        {tab === 'documents' && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-end">
              <div className="flex items-center gap-3.5">
                <IvedLogo size="sm" framed />
                <div>
                  <p className="text-xs font-semibold text-[#5E1914] uppercase">
                    Emissão de Certificados, Histórico Acadêmico e Declarações em PDF
                  </p>
                  <h1 className="font-display text-3xl font-semibold text-[#1F2937]">
                    Certificados &amp; Secretaria Digital
                  </h1>
                </div>
              </div>
              <div className="text-left text-xs text-[#4B5563] sm:text-right">
                <p className="font-semibold text-[#5E1914]">Dr. Prof. Elias dos Santos Castro</p>
                <p>Diretor Acadêmico — IVED · Signatário Oficial</p>
              </div>
            </div>

            {docEligibility.map((el) => {
              const latestCertificate = issuedDocs.find(
                (d) =>
                  d.cohort_id === el.cohortId &&
                  d.doc_type === 'certificado_conclusao' &&
                  d.approved === 1
              );
              const latestTranscript = issuedDocs.find(
                (d) =>
                  d.cohort_id === el.cohortId &&
                  d.doc_type === 'historico_escolar' &&
                  d.approved === 1
              );
              const finalAverage = Number(el.finalAverage ?? el.finalExamScore ?? 0);

              return (
                <div key={el.cohortId} className="space-y-5 rounded-xl border border-[#E7E2DA] bg-white p-6">
                  <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 lg:flex-row lg:items-center">
                    <div>
                      <p className="text-xs text-[#6B7280]">
                        {el.area} · {el.cohortName} · {el.workloadHours}h
                      </p>
                      <h2 className="font-display text-2xl font-semibold text-[#1F2937]">{el.courseTitle}</h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-[#4B5563] tabular-nums">
                      <span>
                        Conclusão:{' '}
                        <strong className={el.progressPct === 100 ? 'text-emerald-700' : 'text-[#5E1914]'}>
                          {el.progressPct}%
                        </strong>{' '}
                        ({el.completedModules ?? 0}/{el.totalModules ?? 8} módulos)
                      </span>
                      <span>
                        Média Final:{' '}
                        <strong className={el.finalExamPassed ? 'text-emerald-700' : 'text-[#5E1914]'}>
                          {el.completedExamsCount > 0 ? `${finalAverage.toFixed(2)}/10,00` : 'Pendente'}
                        </strong>
                      </span>
                      <span>
                        Financeiro:{' '}
                        <strong className={el.financialRegular ? 'text-emerald-700' : 'text-amber-700'}>
                          {el.financialRegular ? 'Regular' : 'Pendência / Suspenso'}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {/* Completion & Certificate Eligibility Strip */}
                  <div
                    className={`flex flex-col justify-between gap-3 rounded-lg border px-4 py-3 text-xs sm:flex-row sm:items-center ${
                      el.canCertificate
                        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                        : 'border-[#E7E2DA] bg-[#F9F8F6] text-[#374151]'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="font-semibold">
                        {el.canCertificate
                          ? '8/8 Módulos Concluídos e Aprovado — Certificado Frente e Verso Liberado'
                          : !el.isCompleted100 || !el.all8Completed
                            ? `Progresso atual: ${el.completedModules ?? 0}/${el.totalModules ?? 8} módulos (${el.progressPct}%) · ${el.completedExamsCount ?? 0}/8 avaliações — Conclua os 8 módulos e atinja Média Final >= 7,00`
                            : !el.finalExamPassed
                              ? `8/8 módulos concluídos · Média Final atual: ${finalAverage.toFixed(2)} (necessário mínimo ${Number(el.minGrade || 7).toFixed(2)} para liberar o Certificado)`
                              : 'Curso concluído e aprovado — Regularize pendências financeiras para liberar o Certificado'}
                      </p>
                      <p className="text-[11px] text-[#4B5563]">
                        Discente: <strong>{user.name}</strong> ·{' '}
                        {el.completionDate
                          ? `Data de conclusão registrada: ${formatDateBR(el.completionDate)}`
                          : 'Data de conclusão será registrada automaticamente ao concluir os 8 módulos'}
                      </p>
                    </div>
                    {latestCertificate && (
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewDocModal(latestCertificate)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#5E1914] bg-white px-3 py-2 text-xs font-semibold text-[#5E1914] hover:bg-[#F9F8F6]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Visualizar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadOfficialDocumentPdf(latestCertificate)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#45110D]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Baixar ({latestCertificate.verification_hash})</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Action Cards: Certificate Frente/Verso, Histórico Escolar, Declaração de Situação Acadêmica */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="flex flex-col justify-between rounded-lg border border-[#C5A059]/60 bg-[#FAF9F6] p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#1F2937]">Certificado (Frente e Verso)</p>
                          <Award className="h-4 w-4 shrink-0 text-[#5E1914]" />
                        </div>
                        <p className="mt-1 text-xs text-[#6B7280]">
                          Frente institucional IVED/Escriba ({el.workloadHours}h) e Verso com todas as 8 notas modulares e assinatura de Dr. Prof. Elias dos Santos Castro. Requer Média Final &gt;= {Number(el.minGrade || 7).toFixed(2)}.
                        </p>
                        {el.canCertificate && el.completionDate && (
                          <p className="mt-2 font-mono text-[11px] text-emerald-800 tabular-nums">
                            Concluído em: {formatDateBR(el.completionDate)}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={issuingDoc || !el.canCertificate}
                        onClick={() => handleIssueDocument(el.cohortId, 'certificado_conclusao')}
                        className="mt-4 rounded-lg bg-[#5E1914] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#45110D] disabled:cursor-not-allowed disabled:bg-[#9CA3AF]"
                      >
                        {el.canCertificate
                          ? latestCertificate
                            ? 'Emitir Nova Via (PDF)'
                            : 'Emitir Certificado (PDF)'
                          : !el.isCompleted100 || !el.all8Completed
                            ? `Requer 8/8 módulos (${el.progressPct}%)`
                            : !el.finalExamPassed
                              ? `Média ${finalAverage.toFixed(2)} (< ${Number(el.minGrade || 7).toFixed(2)})`
                              : 'Pendência Financeira'}
                      </button>
                    </div>

                    <div className="flex flex-col justify-between rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#1F2937]">Histórico Escolar</p>
                          <GraduationCap className="h-4 w-4 shrink-0 text-[#5E1914]" />
                        </div>
                        <p className="mt-1 text-xs text-[#6B7280]">
                          Documento oficial com cada um dos 8 módulos, nota obtida por módulo, Média Final e status acadêmico.
                        </p>
                        {latestTranscript && (
                          <div className="mt-2 flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setPreviewDocModal(latestTranscript)}
                              className="text-[11px] font-semibold text-[#5E1914] underline"
                            >
                              Visualizar
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadOfficialDocumentPdf(latestTranscript)}
                              className="font-mono text-[11px] font-semibold text-[#5E1914] underline"
                            >
                              PDF ({latestTranscript.verification_hash})
                            </button>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={issuingDoc || !el.canTranscript}
                        onClick={() => handleIssueDocument(el.cohortId, 'historico_escolar')}
                        className="mt-4 rounded-lg bg-[#5E1914] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#45110D] disabled:cursor-not-allowed disabled:bg-[#9CA3AF]"
                      >
                        {el.canTranscript ? 'Emitir Histórico Escolar (PDF)' : 'Acesso Suspenso'}
                      </button>
                    </div>

                    <div className="flex flex-col justify-between rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#1F2937]">Declaração de Situação Acadêmica</p>
                          <FileText className="h-4 w-4 shrink-0 text-[#5E1914]" />
                        </div>
                        <p className="mt-1 text-xs text-[#6B7280]">
                          Reflete dinamicamente sua situação atual ({el.academicStatusLabel || 'Em Curso'}), módulo ativo e médias parcial/final.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={issuingDoc || el.isAccessBlocked}
                        onClick={() => handleIssueDocument(el.cohortId, 'declaracao_matricula')}
                        className="mt-4 rounded-lg bg-[#5E1914] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#45110D] disabled:cursor-not-allowed disabled:bg-[#9CA3AF]"
                      >
                        {el.isAccessBlocked ? 'Acesso Suspenso' : 'Emitir Declaração (PDF)'}
                      </button>
                    </div>
                  </div>

                  {/* Analytical 8-Module Academic Transcript Preview */}
                  {Array.isArray(el.modules) && el.modules.length > 0 && (
                    <div className="overflow-x-auto rounded-lg border border-[#E7E2DA]">
                      <div className="flex items-center justify-between border-b border-[#E7E2DA] bg-[#F9F8F6] px-4 py-2.5">
                        <span className="text-[11px] font-semibold tracking-wider text-[#5E1914] uppercase">
                          Prévia do Histórico Modular (8 Módulos)
                        </span>
                        <span className="font-mono text-[11px] text-[#4B5563] tabular-nums">
                          Média Final (M1–M8 / 8): <strong className="text-[#5E1914]">{finalAverage.toFixed(2)}</strong>
                        </span>
                      </div>
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#E7E2DA] bg-white text-[11px] font-semibold text-[#4B5563] uppercase">
                          <tr>
                            <th className="px-4 py-2.5">#</th>
                            <th className="px-4 py-2.5">Módulo</th>
                            <th className="px-4 py-2.5 text-right">C.H.</th>
                            <th className="px-4 py-2.5 text-right">Nota Obtida</th>
                            <th className="px-4 py-2.5">Situação</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1EDE6]">
                          {el.modules.map((m: any, idx: number) => {
                            const score = m.score ?? m.moduleScore;
                            return (
                              <tr key={m.orderIndex || m.title || idx}>
                                <td className="px-4 py-2.5 font-mono text-[#6B7280] tabular-nums">
                                  {String(m.orderIndex ?? idx + 1).padStart(2, '0')}
                                </td>
                                <td className="px-4 py-2.5 font-medium text-[#1F2937]">{m.title}</td>
                                <td className="px-4 py-2.5 text-right font-mono tabular-nums">{m.workloadHours}h</td>
                                <td className="px-4 py-2.5 text-right font-mono font-semibold text-[#5E1914] tabular-nums">
                                  {score !== null && score !== undefined
                                    ? `${Number(score).toFixed(1)} / 10,0`
                                    : '—'}
                                </td>
                                <td className="px-4 py-2.5 font-semibold text-[#1F2937]">{m.status}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="rounded-xl border border-[#E7E2DA] bg-white px-5 py-3.5 text-xs text-[#4B5563]">
              <strong>Nota sobre certificação de Curso Livre:</strong> Os certificados emitidos pelo IVED atestam a conclusão de curso livre on-line (30h) e não equivalem a diploma de graduação, pós-graduação ou habilitação profissional regulamentada.
            </div>

            {/* Issued Documents History */}
            <div className="rounded-xl border border-[#E7E2DA] bg-white p-6">
              <h3 className="text-xs font-semibold text-[#5E1914] uppercase">Documentos Emitidos</h3>
              <div className="mt-3 space-y-2">
                {issuedDocs.length === 0 ? (
                  <p className="text-xs text-[#6B7280]">Nenhum documento emitido até o momento.</p>
                ) : (
                  issuedDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-[#E7E2DA] px-4 py-3 text-xs sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-semibold text-[#1F2937]">
                          {doc.doc_type === 'declaracao_matricula'
                            ? 'Declaração de Situação Acadêmica'
                            : doc.doc_type === 'historico_escolar'
                              ? 'Histórico Escolar'
                              : 'Certificado de Conclusão (Frente e Verso)'}
                          {doc.snapshot?.courseTitle ? ` — ${doc.snapshot.courseTitle}` : ''}
                        </p>
                        <p className="font-mono mt-0.5 text-[11px] text-[#6B7280]">
                          Código: {doc.verification_hash} · Emitido em {formatDateBR(doc.issued_at)}
                          {doc.snapshot?.completionDate && doc.doc_type === 'certificado_conclusao'
                            ? ` · Concluído em ${formatDateBR(doc.snapshot.completionDate)}`
                            : ''}
                        </p>
                      </div>
                      {doc.approved ? (
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewDocModal(doc)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F2937] hover:border-[#5E1914] hover:text-[#5E1914]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Visualizar / Imprimir</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadOfficialDocumentPdf(doc)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#5E1914] px-3 py-1.5 text-xs font-semibold text-[#5E1914] hover:bg-[#5E1914] hover:text-white"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Baixar PDF</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-amber-700">Aguardando Secretaria</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <PixCheckoutModal
        fatura={checkoutFatura}
        onClose={() => setCheckoutFatura(null)}
        onUpdated={(updated) => {
          setCheckoutFatura(updated);
          loadDashboard();
        }}
      />

      <DocumentPreviewModal
        documentRecord={previewDocModal}
        onClose={() => setPreviewDocModal(null)}
      />
    </div>
  );
};
