import React, { useEffect, useState } from 'react';
import { Bot, CheckCircle2, FileText, RefreshCw, Save, Sparkles } from 'lucide-react';
import { apiFetch } from '../utils/api';

interface WorkspaceQuestion {
  id?: number;
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  rationale: string;
  points?: number;
}

interface WorkspaceModule {
  moduleId: number;
  globalOrder: number;
  moduleTitle: string;
  workloadHours: number;
  summary: string;
  didacticContent: string;
  disciplineId: number;
  disciplineTitle: string;
  cohortId: number;
  cohortName: string;
  courseId: number;
  courseTitle: string;
  area: string;
  existingExam: {
    id: number;
    title: string;
    instructions: string;
    dueDate: string;
    generatedByAi: boolean;
    submissionCount: number;
    questions: WorkspaceQuestion[];
  } | null;
}

export const AIAgentPanel: React.FC = () => {
  const [modules, setModules] = useState<WorkspaceModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [courseFilter, setCourseFilter] = useState<string>('ALL');
  const [selectedModuleId, setSelectedModuleId] = useState<number>(0);
  const [instructionsNote, setInstructionsNote] = useState('');

  // Draft editor state
  const [draftTitle, setDraftTitle] = useState('');
  const [draftInstructions, setDraftInstructions] = useState('');
  const [draftDueDate, setDraftDueDate] = useState('2026-12-30');
  const [draftQuestions, setDraftQuestions] = useState<WorkspaceQuestion[]>([]);
  const [draftGeneratedByAi, setDraftGeneratedByAi] = useState(false);
  const [agentSummary, setAgentSummary] = useState<string | null>(null);
  const [modelUsed, setModelUsed] = useState<string | null>(null);

  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadWorkspace = async (preserveSelected = true) => {
    setLoading(true);
    try {
      const res = await apiFetch<{ modules: WorkspaceModule[] }>('/api/ai/assessments/workspace');
      setModules(res.modules);
      if (res.modules.length > 0) {
        const target =
          preserveSelected && res.modules.some((m) => m.moduleId === selectedModuleId)
            ? res.modules.find((m) => m.moduleId === selectedModuleId)!
            : res.modules[0];
        selectModuleIntoEditor(target);
      }
    } catch (err: any) {
      setFeedbackMsg({ type: 'err', text: err.message || 'Falha ao carregar módulos do Agente de IA.' });
    } finally {
      setLoading(false);
    }
  };

  const selectModuleIntoEditor = (mod: WorkspaceModule) => {
    setSelectedModuleId(mod.moduleId);
    setAgentSummary(null);
    setModelUsed(null);
    if (mod.existingExam) {
      setDraftTitle(mod.existingExam.title);
      setDraftInstructions(mod.existingExam.instructions);
      setDraftDueDate(mod.existingExam.dueDate || '2026-12-30');
      setDraftQuestions(
        mod.existingExam.questions.map((q) => ({
          prompt: q.prompt,
          options: [...q.options],
          correctOptionIndex: q.correctOptionIndex,
          rationale: q.rationale || ''
        }))
      );
      setDraftGeneratedByAi(mod.existingExam.generatedByAi);
    } else {
      setDraftTitle(`Avaliação do ${mod.moduleTitle}`);
      setDraftInstructions(
        'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0).'
      );
      setDraftDueDate('2026-12-30');
      setDraftQuestions([]);
      setDraftGeneratedByAi(false);
    }
  };

  useEffect(() => {
    loadWorkspace(false);
  }, []);

  const courseOptions = Array.from(new Set(modules.map((m) => m.courseTitle)));
  const filteredModules = modules.filter((m) => courseFilter === 'ALL' || m.courseTitle === courseFilter);
  const selectedModule = modules.find((m) => m.moduleId === selectedModuleId) || null;

  const handleGenerateWithAI = async () => {
    if (!selectedModule) return;
    setGenerating(true);
    setFeedbackMsg(null);
    try {
      const res = await apiFetch<{
        draft: {
          moduleId: number;
          title: string;
          instructions: string;
          dueDate: string;
          agentSummary: string;
          modelUsed: string;
          questions: WorkspaceQuestion[];
        };
      }>('/api/ai/assessments/generate', {
        method: 'POST',
        body: JSON.stringify({
          moduleId: selectedModule.moduleId,
          instructionsNote: instructionsNote.trim()
        })
      });

      setDraftTitle(res.draft.title);
      setDraftInstructions(res.draft.instructions);
      setDraftDueDate(res.draft.dueDate || '2026-12-30');
      setDraftQuestions(
        res.draft.questions.map((q) => ({
          prompt: q.prompt,
          options: q.options.slice(0, 4),
          correctOptionIndex: Number(q.correctOptionIndex ?? 0),
          rationale: q.rationale || ''
        }))
      );
      setDraftGeneratedByAi(true);
      setAgentSummary(res.draft.agentSummary);
      setModelUsed(res.draft.modelUsed);
      setFeedbackMsg({
        type: 'ok',
        text: 'Rascunho de 10 questões gerado com sucesso pelo Agente de IA Avaliador. Revise os itens antes de publicar no módulo.'
      });
    } catch (err: any) {
      setFeedbackMsg({
        type: 'err',
        text: err.message || 'Não foi possível gerar a avaliação com IA no momento.'
      });
    } finally {
      setGenerating(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedModule) return;
    if (draftQuestions.length !== 10) {
      setFeedbackMsg({ type: 'err', text: 'A avaliação do módulo deve conter exatamente 10 questões objetivas.' });
      return;
    }
    setPublishing(true);
    setFeedbackMsg(null);
    try {
      await apiFetch('/api/ai/assessments/publish', {
        method: 'POST',
        body: JSON.stringify({
          moduleId: selectedModule.moduleId,
          title: draftTitle,
          instructions: draftInstructions,
          dueDate: draftDueDate,
          questions: draftQuestions,
          generatedByAi: draftGeneratedByAi
        })
      });
      setFeedbackMsg({
        type: 'ok',
        text: `Avaliação de "${selectedModule.moduleTitle}" publicada com 10 questões e gabarito comentado.`
      });
      await loadWorkspace(true);
    } catch (err: any) {
      setFeedbackMsg({ type: 'err', text: err.message || 'Falha ao publicar avaliação.' });
    } finally {
      setPublishing(false);
    }
  };

  const updateQuestion = (qIdx: number, updater: (prev: WorkspaceQuestion) => WorkspaceQuestion) => {
    setDraftQuestions((prev) => prev.map((q, idx) => (idx === qIdx ? updater(q) : q)));
  };

  if (loading && modules.length === 0) {
    return (
      <div className="rounded-xl border border-[#E7E2DA] bg-white p-8 text-sm text-[#6B7280]">
        Carregando base curricular do Agente de IA Avaliador...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E7E2DA] bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#EFEBE4] pb-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
              <Bot className="h-4 w-4 text-[#C5A059]" />
              <span>Agente de IA Avaliador · IVED / Escriba</span>
            </div>
            <h2 className="font-display mt-1 text-2xl font-semibold text-[#1F2937]">
              Geração e Curadoria de Avaliações por Módulo
            </h2>
            <p className="mt-1 text-xs text-[#6B7280]">
              Gere 10 questões objetivas alinhadas ao material didático de cada módulo, revise o gabarito comentado e publique diretamente no AVA. Todas as submissões dos alunos são corrigidas automaticamente com feedback pedagógico.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={courseFilter}
              onChange={(e) => {
                const val = e.target.value;
                setCourseFilter(val);
                const first = modules.find((m) => val === 'ALL' || m.courseTitle === val);
                if (first) selectModuleIntoEditor(first);
              }}
              className="rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] px-3 py-2 text-xs font-semibold text-[#1F2937]"
            >
              <option value="ALL">Todos os Cursos ({modules.length} módulos)</option>
              {courseOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => loadWorkspace(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F9F8F6]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Atualizar</span>
            </button>
          </div>
        </div>

        {feedbackMsg && (
          <div
            className={`mt-4 rounded-lg border px-4 py-3 text-xs font-medium ${
              feedbackMsg.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {feedbackMsg.text}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Module Selector Sidebar */}
          <div className="space-y-2 lg:col-span-4">
            <p className="text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
              Selecione o Módulo ({filteredModules.length})
            </p>
            <div className="max-h-[680px] space-y-2 overflow-y-auto pr-1">
              {filteredModules.map((mod) => {
                const isSelected = mod.moduleId === selectedModuleId;
                return (
                  <button
                    key={mod.moduleId}
                    type="button"
                    onClick={() => {
                      setFeedbackMsg(null);
                      selectModuleIntoEditor(mod);
                    }}
                    className={`w-full rounded-lg border p-3.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#5E1914] bg-[#FDFBF8]'
                        : 'border-[#E7E2DA] bg-white hover:border-[#C5A059]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B7280]">
                      <span className="truncate font-medium text-[#5E1914]">{mod.courseTitle}</span>
                      <span className="font-mono shrink-0 tabular-nums">{mod.workloadHours}h</span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#1F2937]">{mod.moduleTitle}</p>
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#6B7280]">
                      <span>
                        {mod.existingExam
                          ? `${mod.existingExam.questions.length} questões publicadas`
                          : 'Sem avaliação publicada'}
                      </span>
                      {mod.existingExam?.generatedByAi && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#9A742B]">Curadoria IA</span>
                        </>
                      )}
                      {mod.existingExam && mod.existingExam.submissionCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{mod.existingExam.submissionCount} entregas</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Pane: Module Material Context + AI Generator + 10-Question Editor */}
          <div className="space-y-5 lg:col-span-8">
            {selectedModule ? (
              <>
                <div className="rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wider text-[#5E1914] uppercase">
                        {selectedModule.courseTitle} · {selectedModule.cohortName} ·{' '}
                        <span className="font-mono tabular-nums">{selectedModule.workloadHours}h</span>
                      </p>
                      <h3 className="font-display mt-1 text-xl font-semibold text-[#1F2937]">
                        {selectedModule.moduleTitle}
                      </h3>
                    </div>
                    {selectedModule.existingExam && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                        <span>Publicada ({selectedModule.existingExam.questions.length} questões)</span>
                      </div>
                    )}
                  </div>

                  {selectedModule.summary && (
                    <p className="mt-2 text-xs leading-relaxed text-[#4B5563]">
                      <strong className="text-[#1F2937]">Ementa do Módulo:</strong> {selectedModule.summary}
                    </p>
                  )}

                  {selectedModule.didacticContent && (
                    <details className="mt-3 rounded-lg border border-[#E7E2DA] bg-white px-4 py-2.5">
                      <summary className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#5E1914]">
                        <FileText className="h-3.5 w-3.5" />
                        <span>Visualizar Base do Material Didático usado pelo Agente</span>
                      </summary>
                      <div className="mt-3 max-h-52 overflow-y-auto whitespace-pre-line border-t border-[#EFEBE4] pt-3 text-xs leading-relaxed text-[#374151]">
                        {selectedModule.didacticContent}
                      </div>
                    </details>
                  )}

                  <div className="mt-4 space-y-3 border-t border-[#E7E2DA] pt-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">
                        Diretriz Pedagógica para o Agente de IA (opcional)
                      </label>
                      <input
                        type="text"
                        value={instructionsNote}
                        onChange={(e) => setInstructionsNote(e.target.value)}
                        placeholder="Ex: Enfatizar aplicação pastoral, textos bíblicos de referência ou requisitos de quórum estatutário..."
                        className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={generating}
                        onClick={handleGenerateWithAI}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#5E1914] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#45110D] disabled:opacity-60"
                      >
                        <Sparkles className="h-4 w-4 text-[#E5C98B]" />
                        <span>
                          {generating ? 'Gerando 10 Questões com IA...' : 'Gerar 10 Questões com IA'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={publishing || draftQuestions.length !== 10}
                        onClick={handlePublish}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#5E1914] bg-white px-4 py-2.5 text-xs font-semibold text-[#5E1914] transition-colors hover:bg-[#5E1914] hover:text-white disabled:opacity-50"
                      >
                        <Save className="h-4 w-4" />
                        <span>
                          {publishing ? 'Publicando...' : 'Publicar Avaliação no Módulo'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {agentSummary && (
                  <div className="rounded-lg border border-[#C5A059] bg-[#FDFBF7] px-4 py-3 text-xs text-[#374151]">
                    <p className="font-semibold text-[#5E1914]">
                      Parecer do Agente Avaliador {modelUsed ? `· ${modelUsed}` : ''}
                    </p>
                    <p className="mt-1 leading-relaxed">{agentSummary}</p>
                  </div>
                )}

                {/* Exam Metadata + 10 Questions Editor */}
                <div className="space-y-4 rounded-lg border border-[#E7E2DA] bg-white p-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">
                        Título da Avaliação
                      </label>
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        className="w-full rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] px-3 py-2 text-xs font-medium text-[#1F2937]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">
                        Prazo Sugerido
                      </label>
                      <input
                        type="date"
                        value={draftDueDate}
                        onChange={(e) => setDraftDueDate(e.target.value)}
                        className="w-full rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] px-3 py-2 font-mono text-xs text-[#1F2937]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">
                      Instruções ao Aluno
                    </label>
                    <textarea
                      rows={2}
                      value={draftInstructions}
                      onChange={(e) => setDraftInstructions(e.target.value)}
                      className="w-full rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] px-3 py-2 text-xs text-[#1F2937]"
                    />
                  </div>

                  <div className="border-t border-[#EFEBE4] pt-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
                        Questões Objetivas ({draftQuestions.length}/10 · 1,0 ponto cada)
                      </h4>
                      <span className="font-mono text-xs text-[#6B7280] tabular-nums">
                        Nota máxima: 10,0
                      </span>
                    </div>

                    {draftQuestions.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[#D6CFC4] bg-[#F9F8F6] p-6 text-center text-xs text-[#6B7280]">
                        Clique em &ldquo;Gerar 10 Questões com IA&rdquo; acima para criar uma nova avaliação objetiva baseada no conteúdo deste módulo.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {draftQuestions.map((q, qIdx) => (
                          <div
                            key={qIdx}
                            className="rounded-lg border border-[#E7E2DA] bg-[#FCFBF9] p-4 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-semibold text-[#5E1914] tabular-nums">
                                Questão {String(qIdx + 1).padStart(2, '0')} · 1,0 pt
                              </span>
                              <span className="text-[11px] font-medium text-[#6B7280]">
                                Gabarito: Alternativa {String.fromCharCode(65 + q.correctOptionIndex)}
                              </span>
                            </div>

                            <textarea
                              rows={2}
                              value={q.prompt}
                              onChange={(e) =>
                                updateQuestion(qIdx, (prev) => ({ ...prev, prompt: e.target.value }))
                              }
                              className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs text-[#1F2937]"
                            />

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {q.options.map((opt, oIdx) => (
                                <div key={oIdx} className="flex items-center gap-2">
                                  <input
                                    type="radio"
                                    name={`correct-q-${qIdx}`}
                                    checked={q.correctOptionIndex === oIdx}
                                    onChange={() =>
                                      updateQuestion(qIdx, (prev) => ({
                                        ...prev,
                                        correctOptionIndex: oIdx
                                      }))
                                    }
                                    title="Marcar alternativa correta"
                                    className="accent-[#5E1914]"
                                  />
                                  <span className="font-mono text-xs font-semibold text-[#6B7280]">
                                    {String.fromCharCode(65 + oIdx)})
                                  </span>
                                  <input
                                    type="text"
                                    value={opt}
                                    onChange={(e) =>
                                      updateQuestion(qIdx, (prev) => ({
                                        ...prev,
                                        options: prev.options.map((item, idx) =>
                                          idx === oIdx ? e.target.value : item
                                        )
                                      }))
                                    }
                                    className={`w-full rounded-md border px-2.5 py-1.5 text-xs ${
                                      q.correctOptionIndex === oIdx
                                        ? 'border-[#5E1914] bg-white font-medium text-[#1F2937]'
                                        : 'border-[#D6CFC4] bg-white text-[#374151]'
                                    }`}
                                  />
                                </div>
                              ))}
                            </div>

                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-[#6B7280]">
                                Justificativa Pedagógica do Gabarito
                              </label>
                              <input
                                type="text"
                                value={q.rationale}
                                onChange={(e) =>
                                  updateQuestion(qIdx, (prev) => ({ ...prev, rationale: e.target.value }))
                                }
                                placeholder="Fundamentação apresentada ao aluno após o envio..."
                                className="w-full rounded-md border border-[#D6CFC4] bg-white px-2.5 py-1.5 text-xs text-[#4B5563]"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-8 text-center text-xs text-[#6B7280]">
                Selecione um módulo à esquerda para gerar ou revisar sua avaliação.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
