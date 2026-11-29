import { FormEvent, useCallback, useEffect, useState } from "react";

type KnowledgeDocument = {
  id: string;
  title: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  isPublished: boolean;
  createdAt: string;
  uploadedBy?: { name: string };
  _count?: { chunks: number };
};
const API = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
const formatSize = (bytes: number) => bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / (1024 * 1024)).toFixed(1) + " MB";
export default function KnowledgeBase({ classId, canManage }: { classId: string; canManage: boolean }) {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    try {
      const response = await fetch(API + "/api/knowledge/classes/" + classId + "/documents", { credentials: "include" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar a biblioteca.");
      setDocuments(data.documents ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao carregar a biblioteca."); }
  }, [classId]);
  useEffect(() => { setDocuments([]); setError(""); setNotice(""); void load(); }, [load]);
  async function upload(event: FormEvent) {
    event.preventDefault();
    if (!file || busy) return;
    if (file.size > 15 * 1024 * 1024) { setError("O arquivo ultrapassa o limite de 15 MB."); return; }
    setBusy(true); setError(""); setNotice("");
    const body = new FormData();
    body.append("file", file);
    if (title.trim()) body.append("title", title.trim());
    try {
      const response = await fetch(API + "/api/knowledge/classes/" + classId + "/documents", { method: "POST", credentials: "include", body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Não foi possível processar o arquivo.");
      setNotice(data.message ?? "Material processado e adicionado à biblioteca.");
      setTitle(""); setFile(null);
      const input = document.getElementById("knowledge-file") as HTMLInputElement | null;
      if (input) input.value = "";
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao processar o arquivo."); }
    finally { setBusy(false); }
  }
  async function changePublication(documentId: string, isPublished: boolean) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(API + "/api/knowledge/documents/" + documentId + "/publish", {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !isPublished }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Não foi possível alterar a publicação.");
      setNotice(!isPublished ? "Material publicado para o TutorIA e os alunos da turma." : "Material retirado da biblioteca dos alunos.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao atualizar publicação."); }
    finally { setBusy(false); }
  }
  async function reindex() {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(API + "/api/knowledge/classes/" + classId + "/reindex", { method: "POST", credentials: "include" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Não foi possível gerar os embeddings.");
      setNotice(data.remaining > 0 ? `${data.indexed} trechos indexados semanticamente. Restam ${data.remaining}; execute novamente para continuar.` : `${data.indexed} trechos indexados. A base está atualizada semanticamente.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao indexar materiais existentes."); }
    finally { setBusy(false); }
  }
  async function remove(documentId: string) {
    if (!window.confirm("Excluir este material e seus trechos indexados? Esta ação não pode ser desfeita.")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(API + "/api/knowledge/documents/" + documentId, { method: "DELETE", credentials: "include" });
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error ?? "Não foi possível excluir o documento."); }
      setNotice("Material removido da base de conhecimento.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao excluir material."); }
    finally { setBusy(false); }
  }
  return <div className="knowledge-layout">
    <section className="knowledge-intro"><div className="knowledge-symbol">▤</div><div><span className="eyebrow">BIBLIOTECA DIDÁTICA DO IVED</span><h2>Base de Conhecimento do TutorIA</h2><p>Materiais organizados por turma, processados e recuperados conforme a dúvida, atividade ou avaliação.</p></div></section>
    {error && <div className="alert alert-error" role="alert">{error}</div>}
    {notice && <div className="alert alert-success" role="status">{notice}</div>}
    {canManage && <form className="knowledge-upload" onSubmit={upload}>
      <div className="panel-heading"><div><span className="eyebrow">ALIMENTAR O TUTOR INTELIGENTE</span><h3>Adicionar material didático</h3></div><span className="knowledge-limit">Até 15 MB</span></div>
      <p>Envie apostilas, textos e documentos. O sistema extrai o texto, divide o conteúdo em trechos e prepara a recuperação contextualizada pelo TutorIA.</p>
      <label>Título para identificação (opcional)<input value={title} maxLength={180} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Unidade 1 — Fundamentos da disciplina" /></label>
      <label className="knowledge-file-label"><span>Selecionar arquivo</span><input id="knowledge-file" type="file" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required /><small>{file ? file.name + " · " + formatSize(file.size) : "PDF, DOCX, TXT ou Markdown. Máximo de 15 MB."}</small></label>
      <button className="button button-primary" disabled={busy || !file}>{busy ? "Processando material..." : "Processar e adicionar à biblioteca"}</button>
      <small className="knowledge-privacy">O arquivo original não é mantido nesta versão. O texto extraído e seus trechos são armazenados no banco de dados do IVED.</small>
    </form>}
    <section className="knowledge-list"><div className="panel-heading"><div><span className="eyebrow">ACERVO DA TURMA</span><h3>Materiais disponíveis <span className="knowledge-count">{documents.length}</span></h3></div><div className="knowledge-list-tools">{canManage && <button type="button" className="text-action" disabled={busy} onClick={() => void reindex()}>Indexar materiais anteriores</button>}<button type="button" className="text-action" onClick={() => void load()}>Atualizar</button></div></div>
      {documents.length === 0 ? <div className="knowledge-empty"><span>▤</span><strong>Nenhum material na biblioteca</strong><p>{canManage ? "Adicione o primeiro PDF, DOCX ou texto para ampliar a base de conhecimento do TutorIA." : "O professor ainda não disponibilizou materiais complementares para o TutorIA."}</p></div> :
        <div className="knowledge-documents">{documents.map((item) => <article className="knowledge-document" key={item.id}><div className="knowledge-file-icon">{item.mimeType === "application/pdf" ? "PDF" : item.mimeType.includes("wordprocessing") ? "DOCX" : item.mimeType === "text/markdown" ? "MD" : "TXT"}</div><div className="knowledge-document-info"><strong>{item.title}</strong><span>{item.originalName} · {formatSize(item.sizeBytes)} · {item._count?.chunks ?? 0} trechos</span><small>Adicionado em {new Date(item.createdAt).toLocaleDateString("pt-BR")}{item.uploadedBy?.name ? " por " + item.uploadedBy.name : ""}</small></div><span className={item.isPublished ? "knowledge-published" : "knowledge-draft"}>{item.isPublished ? "Publicado" : "Rascunho"}</span>{canManage && <div className="knowledge-actions"><button type="button" className="button button-outline" disabled={busy} onClick={() => void changePublication(item.id, item.isPublished)}>{item.isPublished ? "Retirar" : "Publicar"}</button><button type="button" className="text-action danger-text" disabled={busy} onClick={() => void remove(item.id)}>Excluir</button></div>}</article>)}</div>}
    </section>
    <aside className="knowledge-how"><strong>Como o TutorIA utiliza esta biblioteca</strong><ol><li>O professor adiciona e revisa os materiais.</li><li>O IVED extrai e divide o texto em trechos indexados.</li><li>Ao receber uma pergunta, o TutorIA recupera os trechos mais relacionados.</li><li>O aluno consulta somente materiais publicados para sua turma.</li></ol></aside>
  </div>;
}
