import { FormEvent, useCallback, useEffect, useState } from "react";
import AssessmentCenter from "./AssessmentCenter";
import TutorIA, { type TutorAssessmentDraft } from "./TutorIA";
import KnowledgeBase from "./KnowledgeBase";

type Role = "SUPER_ADMIN" | "ADMIN" | "SECRETARY" | "COORDINATOR" | "TEACHER" | "STUDENT";
type Identity = { id: string; name: string; email: string; role: Role; institutionId: string };
type LearningClass = { id: string; name: string; course: { title: string }; subject: { title: string } | null; teacher: { name: string } | null; _count: { enrollments: number; learningUnits: number } };
type Material = { id: string; title: string; url: string; type: "LINK" | "DOCUMENT" | "VIDEO" };
type Lesson = { id: string; title: string; summary: string | null; type: "TEXT" | "VIDEO" | "LIVE"; content: string | null; videoUrl: string | null; durationMinutes: number | null; position: number; isPublished: boolean; materials: Material[]; progress?: { completedAt: string }[] };
type Unit = { id: string; title: string; description: string | null; position: number; isPublished: boolean; lessons: Lesson[] };
const API = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(API + path, { ...init, credentials: "include", headers: { "Content-Type": "application/json", ...init.headers } });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Não foi possível concluir a solicitação.");
  return data as T;
}
export default function LearningEnvironment({ user, onLogout, embedded = false }: { user: Identity; onLogout: () => void; embedded?: boolean }) {
  const canEdit = user.role !== "STUDENT";
  const [classes, setClasses] = useState<LearningClass[]>([]);
  const [selected, setSelected] = useState("");
  const [units, setUnits] = useState<Unit[]>([]);
  const [activeLesson, setActiveLesson] = useState("");
  const [activeTab, setActiveTab] = useState<"content" | "assessments" | "tutor" | "knowledge">("content");
  const [assessmentDraft, setAssessmentDraft] = useState<TutorAssessmentDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [unitForm, setUnitForm] = useState({ title: "", description: "" });
  const [lessonForm, setLessonForm] = useState({ unitId: "", title: "", summary: "", type: "TEXT" as Lesson["type"], content: "", videoUrl: "", durationMinutes: "" });
  const [materialForm, setMaterialForm] = useState({ lessonId: "", title: "", url: "", type: "LINK" as Material["type"] });
  const loadClasses = useCallback(async () => {
    try { const result = await request<{ classes: LearningClass[] }>("/api/learning/classes"); setClasses(result.classes); if (!selected && result.classes[0]) setSelected(result.classes[0].id); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível carregar as turmas."); }
  }, [selected]);
  const loadContent = useCallback(async (classId: string) => {
    if (!classId) { setUnits([]); return; }
    try { const result = await request<{ units: Unit[] }>("/api/learning/classes/" + classId + "/content"); setUnits(result.units); setActiveLesson((current) => result.units.some((u) => u.lessons.some((l) => l.id === current)) ? current : result.units.flatMap((u) => u.lessons)[0]?.id ?? ""); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível carregar o conteúdo."); }
  }, []);
  useEffect(() => { void loadClasses(); }, [loadClasses]);
  useEffect(() => { void loadContent(selected); }, [selected, loadContent]);
  async function submit(path: string, body: unknown, success: string, after: () => Promise<void>) {
    setBusy(true); setError(""); setNotice("");
    try { await request(path, { method: "POST", body: JSON.stringify(body) }); setNotice(success); await after(); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  }
  async function toggle(path: string, isPublished: boolean, label: string) {
    setBusy(true); setError(""); setNotice("");
    try { await request(path, { method: "PATCH", body: JSON.stringify({ isPublished: !isPublished }) }); setNotice(label + (!isPublished ? " publicada." : " retirada da publicação.")); await loadContent(selected); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível alterar a publicação."); }
    finally { setBusy(false); }
  }
  function createUnit(event: FormEvent) { event.preventDefault(); void submit("/api/learning/classes/" + selected + "/units", unitForm, "Unidade criada como rascunho.", async () => { setUnitForm({ title: "", description: "" }); await loadContent(selected); }); }
  function createLesson(event: FormEvent) { event.preventDefault(); void submit("/api/learning/units/" + lessonForm.unitId + "/lessons", { ...lessonForm, durationMinutes: lessonForm.durationMinutes ? Number(lessonForm.durationMinutes) : null }, "Aula criada como rascunho.", async () => { setLessonForm({ unitId: "", title: "", summary: "", type: "TEXT", content: "", videoUrl: "", durationMinutes: "" }); await loadContent(selected); }); }
  function createMaterial(event: FormEvent) { event.preventDefault(); void submit("/api/learning/lessons/" + materialForm.lessonId + "/materials", materialForm, "Material adicionado à aula.", async () => { setMaterialForm({ lessonId: "", title: "", url: "", type: "LINK" }); await loadContent(selected); }); }
  const currentLesson = units.flatMap((unit) => unit.lessons).find((lesson) => lesson.id === activeLesson);
  return <div className={embedded ? "learning-embedded" : "learning-shell"}>
    {!embedded && <header className="learning-header"><a className="brand" href="/"><span className="brand-mark">V</span><span><strong>IVED</strong><small>AMBIENTE DE APRENDIZAGEM</small></span></a><div className="learning-user"><span>{user.name}</span><button className="button button-outline" onClick={onLogout}>Sair</button></div></header>}
    <main className="learning-main">
      <div className="learning-heading"><div><span className="eyebrow">IVED • ENSINO E APRENDIZAGEM</span><h1>Ambiente de aprendizagem</h1><p>Conteúdos organizados para acompanhar cada etapa da jornada acadêmica.</p></div><span className="learning-role">{user.role === "STUDENT" ? "Área do aluno" : user.role === "TEACHER" ? "Área do professor" : "Gestão pedagógica"}</span></div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}{notice && <div className="alert alert-success" role="status">{notice}</div>}
      <section className="learning-class-picker"><div><span className="eyebrow">MINHAS TURMAS</span><h2>Salas de aprendizagem</h2></div><select value={selected} onChange={(e) => setSelected(e.target.value)}><option value="">Selecione uma turma</option>{classes.map((group) => <option key={group.id} value={group.id}>{group.course.title} · {group.name}</option>)}</select></section>
      {selected && <div className="learning-tabs"><button className={activeTab==="content"?"active":""} onClick={()=>setActiveTab("content")}>Conteúdo e aulas</button><button className={activeTab==="assessments"?"active":""} onClick={()=>setActiveTab("assessments")}>Atividades e avaliações</button><button className={activeTab==="tutor"?"active":""} onClick={()=>setActiveTab("tutor")}>✦ TutorIA</button><button className={activeTab==="knowledge"?"active":""} onClick={()=>setActiveTab("knowledge")}>Base de conhecimento</button></div>}
      {selected ? <>{activeTab === "content" ? <>
      <div className="learning-layout">
        <aside className="learning-outline"><div className="outline-title"><strong>Conteúdo programático</strong><span>{units.length} unidade(s)</span></div>
          {units.map((unit) => <section className="outline-unit" key={unit.id}><div className="outline-unit-title"><div><strong>{unit.position + 1}. {unit.title}</strong><small>{unit.lessons.length} aula(s) {unit.isPublished ? "· Publicada" : "· Rascunho"}</small></div>{canEdit && <button className="text-action" disabled={busy} onClick={() => void toggle("/api/learning/units/" + unit.id + "/publish", unit.isPublished, "Unidade")}>{unit.isPublished ? "Retirar" : "Publicar"}</button>}</div>
            {unit.lessons.map((lesson) => <button key={lesson.id} className={"lesson-link " + (activeLesson === lesson.id ? "selected" : "")} onClick={() => setActiveLesson(lesson.id)}><span>{lesson.type === "VIDEO" ? "▶" : lesson.type === "LIVE" ? "◷" : "▤"}</span><span>{lesson.title}<small>{lesson.durationMinutes ? lesson.durationMinutes + " min" : lesson.type === "VIDEO" ? "Vídeo" : "Material de estudo"}</small></span></button>)}
          </section>)}
          {units.length === 0 && <p className="empty-state">{canEdit ? "Crie a primeira unidade para organizar o conteúdo desta turma." : "Ainda não há conteúdo publicado nesta turma."}</p>}
        </aside>
        <section className="lesson-view">{currentLesson ? <><div className="lesson-kicker">AULA {currentLesson.position + 1} · {currentLesson.type === "TEXT" ? "TEXTO" : currentLesson.type === "VIDEO" ? "VÍDEO" : "AULA AO VIVO"}</div><h2>{currentLesson.title}</h2>{currentLesson.summary && <p className="lesson-summary">{currentLesson.summary}</p>}{currentLesson.type === "VIDEO" && currentLesson.videoUrl && <div className="video-link-panel"><span>▶</span><div><strong>Aula em vídeo</strong><small>O conteúdo será aberto no serviço de vídeo indicado pelo professor.</small><a href={currentLesson.videoUrl} target="_blank" rel="noreferrer">Assistir à aula ↗</a></div></div>}{currentLesson.content && <div className="lesson-content">{currentLesson.content}</div>}{currentLesson.materials.length > 0 && <div className="lesson-materials"><h3>Materiais complementares</h3>{currentLesson.materials.map((material) => <a key={material.id} href={material.url} target="_blank" rel="noreferrer"><span>↗</span><span><strong>{material.title}</strong><small>{material.type === "DOCUMENT" ? "Documento" : material.type === "VIDEO" ? "Vídeo" : "Link externo"}</small></span></a>)}</div>}{user.role === "STUDENT" && <div className="lesson-progress-action">{currentLesson.progress?.length ? <span className="lesson-completed">✓ Aula concluída</span> : <button className="button button-primary" disabled={busy} onClick={() => void submit("/api/learning/lessons/" + currentLesson.id + "/progress", {}, "Aula marcada como concluída.", async () => { await loadContent(selected); })}>Marcar aula como concluída</button>}</div>}{canEdit && <div className="lesson-publish"><span>{currentLesson.isPublished ? "Aula publicada para os alunos" : "Aula em rascunho"}</span><button className="button button-outline" disabled={busy} onClick={() => void toggle("/api/learning/lessons/" + currentLesson.id + "/publish", currentLesson.isPublished, "Aula")}>{currentLesson.isPublished ? "Retirar publicação" : "Publicar aula"}</button></div>}</> : <div className="lesson-empty"><span>▤</span><h2>Seu espaço de estudos</h2><p>{canEdit ? "Selecione uma aula ou crie a primeira unidade e organize o conteúdo da turma." : "Selecione uma aula publicada no conteúdo programático para começar."}</p></div>}</section>
      </div>
      {canEdit && <section className="learning-authoring"><div className="panel-heading"><div><span className="eyebrow">AUTORIA PEDAGÓGICA</span><h2>Organizar conteúdo da turma</h2></div></div><div className="authoring-grid">
        <form className="authoring-card" onSubmit={createUnit}><h3>1. Nova unidade</h3><label>Título<input required minLength={2} maxLength={160} value={unitForm.title} onChange={(e) => setUnitForm({ ...unitForm, title: e.target.value })} placeholder="Ex.: Fundamentos introdutórios" /></label><label>Descrição<textarea rows={3} maxLength={3000} value={unitForm.description} onChange={(e) => setUnitForm({ ...unitForm, description: e.target.value })} /></label><button className="button button-primary" disabled={busy}>Criar unidade</button></form>
        <form className="authoring-card" onSubmit={createLesson}><h3>2. Nova aula</h3><label>Unidade<select required value={lessonForm.unitId} onChange={(e) => setLessonForm({ ...lessonForm, unitId: e.target.value })}><option value="">Selecione</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.title}</option>)}</select></label><label>Título<input required minLength={2} maxLength={180} value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} /></label><label>Formato<select value={lessonForm.type} onChange={(e) => setLessonForm({ ...lessonForm, type: e.target.value as Lesson["type"] })}><option value="TEXT">Aula textual</option><option value="VIDEO">Aula em vídeo</option><option value="LIVE">Encontro ao vivo</option></select></label>{lessonForm.type === "VIDEO" && <label>URL do vídeo<input type="url" required value={lessonForm.videoUrl} onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })} /></label>}<label>Resumo<input maxLength={1000} value={lessonForm.summary} onChange={(e) => setLessonForm({ ...lessonForm, summary: e.target.value })} /></label><label>Conteúdo<textarea rows={4} maxLength={30000} value={lessonForm.content} onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })} placeholder="Texto, orientações e explicações da aula" /></label><label>Duração estimada (minutos)<input type="number" min="1" max="600" value={lessonForm.durationMinutes} onChange={(e) => setLessonForm({ ...lessonForm, durationMinutes: e.target.value })} /></label><button className="button button-primary" disabled={busy || !units.length}>Criar aula</button></form>
        <form className="authoring-card" onSubmit={createMaterial}><h3>3. Material complementar</h3><label>Aula<select required value={materialForm.lessonId} onChange={(e) => setMaterialForm({ ...materialForm, lessonId: e.target.value })}><option value="">Selecione</option>{units.flatMap((unit) => unit.lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{unit.title} · {lesson.title}</option>))}</select></label><label>Nome do material<input required minLength={2} maxLength={180} value={materialForm.title} onChange={(e) => setMaterialForm({ ...materialForm, title: e.target.value })} /></label><label>URL do material<input required type="url" value={materialForm.url} onChange={(e) => setMaterialForm({ ...materialForm, url: e.target.value })} placeholder="https://" /></label><label>Tipo<select value={materialForm.type} onChange={(e) => setMaterialForm({ ...materialForm, type: e.target.value as Material["type"] })}><option value="LINK">Link</option><option value="DOCUMENT">Documento</option><option value="VIDEO">Vídeo</option></select></label><button className="button button-primary" disabled={busy || !units.some((unit) => unit.lessons.length)}>Adicionar material</button></form>
      </div><p className="authoring-note">Unidades e aulas começam como rascunho. Publique cada item para disponibilizá-lo aos alunos matriculados.</p></section>}
      </> : activeTab === "assessments" ? <AssessmentCenter classId={selected} role={user.role} draft={assessmentDraft} onDraftApplied={() => setAssessmentDraft(null)} /> : activeTab === "tutor" ? <TutorIA classId={selected} role={user.role} onUseDraft={(draft) => { setAssessmentDraft(draft); setActiveTab("assessments"); }} /> : <KnowledgeBase classId={selected} canManage={canEdit} />}</> : <div className="learning-empty"><h2>Nenhuma turma disponível</h2><p>{user.role === "STUDENT" ? "Quando sua matrícula estiver ativa, a turma aparecerá aqui." : "Você ainda não está vinculado a uma turma como professor."}</p></div>}
    </main>
  </div>;
}
