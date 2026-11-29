import { FormEvent, useState } from "react";

type Role = "SUPER_ADMIN" | "ADMIN" | "SECRETARY" | "COORDINATOR" | "TEACHER" | "STUDENT";
type Message = { role: "user" | "assistant"; content: string };
type DraftQuestion = {
  prompt: string;
  type: "SINGLE_CHOICE" | "TRUE_FALSE" | "ESSAY";
  points: number;
  options: { label: string; isCorrect: boolean }[];
  expectedAnswer: string;
  rubric: { criterion: string; description: string; points: number }[];
  commentedAnswer: string;
  sourceReference: string;
};
export type TutorAssessmentDraft = { title: string; instructions: string; learningObjectives: string[]; questions: DraftQuestion[] };
type Draft = TutorAssessmentDraft;
const API = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(API + path, {
    method: "POST", credentials: "include",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Não foi possível concluir a solicitação.");
  return data as T;
}
export default function TutorIA({ classId, role, onUseDraft }: { classId: string; role: Role; onUseDraft?: (draft: TutorAssessmentDraft) => void }) {
  const canCreate = role !== "STUDENT";
  const [mode, setMode] = useState<"STUDY" | "PRACTICE" | "EXAM">("STUDY");
  const [messages, setMessages] = useState<Message[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [warning, setWarning] = useState("");
  const [form, setForm] = useState({ title: "Avaliação de aprendizagem", difficulty: "MEDIUM", format: "MIXED", questionCount: 5, instructions: "" });

  async function send(event: FormEvent) {
    event.preventDefault();
    const value = message.trim();
    if (!value || busy) return;
    const next = [...messages, { role: "user" as const, content: value }];
    setMessages(next); setMessage(""); setBusy(true); setError("");
    try {
      const result = await post<{ answer: string }>("/api/tutor/chat", {
        classId, message: value, mode, history: messages.slice(-10),
      });
      setMessages([...next, { role: "assistant", content: result.answer }]);
    } catch (e) {
      setMessages(messages);
      setMessage(value);
      setError(e instanceof Error ? e.message : "Não foi possível obter a resposta do TutorIA.");
    } finally { setBusy(false); }
  }
  async function generate(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setWarning(""); setDraft(null);
    try {
      const result = await post<{ draft: Draft; warning: string }>("/api/tutor/assessment-draft", {
        classId, ...form, questionCount: Number(form.questionCount),
      });
      setDraft(result.draft); setWarning(result.warning);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível gerar a avaliação."); }
    finally { setBusy(false); }
  }
  return <div className="tutoria-layout">
    <section className="tutoria-panel">
      <div className="tutoria-header"><div className="tutoria-avatar">IA</div><div><span className="eyebrow">TUTOR INTELIGENTE DO IVED</span><h2>TutorIA</h2><p>Aprenda com orientação baseada no material da sua turma.</p></div><span className="tutoria-status">Tutor pedagógico</span></div>
      <div className="tutoria-mode"><label>Modo de aprendizagem<select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}><option value="STUDY">Estudo — explicações e exemplos</option><option value="PRACTICE">Treino — dicas sem entregar a resposta</option><option value="EXAM">Revisão — resolução passo a passo</option></select></label><button type="button" className="text-action" onClick={() => setMessages([])} disabled={!messages.length || busy}>Limpar conversa</button></div>
      <div className="tutoria-messages" aria-live="polite">
        {messages.length === 0 && <div className="tutoria-welcome"><span>✦</span><h3>Olá! Vamos aprender juntos?</h3><p>Sou o TutorIA. Posso explicar conceitos, ajudar você a revisar uma aula e orientar seu raciocínio sem substituir seu esforço de aprendizagem.</p><div className="tutoria-suggestions">{["Resuma os conceitos principais desta turma.", "Explique um conceito de forma mais simples.", "Faça uma pergunta para testar minha compreensão."] .map((item) => <button key={item} type="button" onClick={() => setMessage(item)}>{item}</button>)}</div></div>}
        {messages.map((item, index) => <article className={"tutoria-message " + item.role} key={index}><strong>{item.role === "user" ? "Você" : "TutorIA"}</strong><div>{item.content}</div></article>)}
        {busy && <div className="tutoria-thinking"><span></span><span></span><span></span> TutorIA está organizando a resposta...</div>}
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <form className="tutoria-composer" onSubmit={send}><textarea rows={3} maxLength={5000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Digite sua dúvida sobre o conteúdo da turma..." /><div><small>As respostas são fundamentadas nos materiais didáticos disponíveis nesta sala.</small><button className="button button-primary" disabled={busy || !message.trim()}>Enviar pergunta <span>→</span></button></div></form>
    </section>
    {canCreate && <aside className="tutoria-teacher">
      <div className="panel-heading"><div><span className="eyebrow">ASSISTENTE DO PROFESSOR</span><h2>Elaborar avaliação</h2></div><span className="tutoria-spark">✦</span></div>
      <p>Gere um rascunho de prova ou simulado alinhado exclusivamente ao material da sala. O gabarito comentado fica disponível somente nesta área de autoria.</p>
      <form onSubmit={generate}>
        <label>Título<input required minLength={3} maxLength={180} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <div className="tutoria-form-row"><label>Dificuldade<select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}><option value="EASY">Fácil</option><option value="MEDIUM">Médio</option><option value="HARD">Difícil</option></select></label><label>Formato<select value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })}><option value="MIXED">Misto</option><option value="MULTIPLE_CHOICE">Múltipla escolha</option><option value="TRUE_FALSE">Verdadeiro/Falso</option><option value="ESSAY">Dissertativa</option><option value="CASE_STUDY">Estudo de caso</option></select></label></div>
        <label>Quantidade de questões<input type="number" min={1} max={20} value={form.questionCount} onChange={(e) => setForm({ ...form, questionCount: Number(e.target.value) })} /></label>
        <label>Orientações adicionais<textarea rows={3} maxLength={2000} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} placeholder="Ex.: priorize aplicação prática dos conceitos." /></label>
        <button className="button button-primary button-wide" disabled={busy}>✦ Gerar avaliação com TutorIA</button>
      </form>
      {warning && <div className="alert alert-success">{warning}</div>}
      {draft && <div className="tutoria-draft"><div className="tutoria-draft-head"><span className="eyebrow">RASCUNHO PARA REVISÃO DOCENTE</span><div><button type="button" className="button button-outline" onClick={() => void navigator.clipboard.writeText(JSON.stringify(draft, null, 2))}>Copiar JSON</button>{onUseDraft && <button type="button" className="button button-primary" onClick={() => onUseDraft(draft)}>Usar no criador de avaliações</button>}</div></div><h3>{draft.title}</h3><p>{draft.instructions}</p><strong>Objetivos de aprendizagem</strong><ul>{draft.learningObjectives.map((item, i) => <li key={i}>{item}</li>)}</ul>
        {draft.questions.map((q, i) => <article className="tutoria-draft-question" key={i}><strong>Questão {i + 1} · {q.points} ponto(s)</strong><p>{q.prompt}</p>{q.options.map((option, j) => <div className={option.isCorrect ? "tutoria-option correct" : "tutoria-option"} key={j}>{String.fromCharCode(65 + j)}. {option.label}{option.isCorrect ? " ✓" : ""}</div>)}<details><summary>Gabarito comentado e critérios de correção</summary><p>{q.commentedAnswer}</p>{q.expectedAnswer && <p><strong>Resposta esperada:</strong> {q.expectedAnswer}</p>}{q.rubric.map((r, j) => <p key={j}><strong>{r.criterion} ({r.points}):</strong> {r.description}</p>)}</details><small>Referência: {q.sourceReference}</small></article>)}
      </div>}
    </aside>}
  </div>;
}
