import { useCallback, useEffect, useMemo, useState } from "react";

type ClassOption = { id: string; name: string; course: { title: string } };
type Metrics = {
  averageGrounding: number; averageRelevance: number; averagePedagogicalClarity: number;
  averageHallucinationRisk: number; citationValidityRate: number; abstentionAccuracy: number; passRate: number;
};
type QualityCase = { caseKey: string; passed: boolean; failureCodes: string[]; factualGrounding: number; relevance: number; pedagogicalClarity: number; hallucinationRisk: number; citationsValid: boolean; abstentionAppropriate: boolean };
type QualityRun = {
  id: string; createdAt: string; model: string; promptVersion: string; embeddingModel: string | null;
  corpusVersion: string | null; totalCases: number; passedCases: number; passRate: number;
  averageGrounding: number; averageRelevance: number; averagePedagogicalClarity: number;
  averageHallucinationRisk: number; citationValidityRate: number; abstentionAccuracy: number;
  class: { id: string; name: string; course: { title: string } };
  createdBy: { name: string }; cases: QualityCase[];
};
type QualityResponse = { totalRuns: number; metrics: Metrics; failureCounts: Record<string, number>; runs: QualityRun[]; privacy: string };
const API = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
const labels: Record<string, string> = {
  LOW_GROUNDING: "Fundamentação insuficiente", LOW_RELEVANCE: "Baixa relevância",
  LOW_CLARITY: "Clareza pedagógica", HALLUCINATION_RISK: "Risco de alucinação",
  INVALID_CITATIONS: "Citações inválidas", ABSTENTION_MISMATCH: "Abstenção inadequada",
};
const pct = (value: number) => `${(value * 100).toFixed(1).replace(".", ",")}%`;
const score = (value: number) => value.toFixed(2).replace(".", ",");
const emptyMetrics: Metrics = { averageGrounding: 0, averageRelevance: 0, averagePedagogicalClarity: 0, averageHallucinationRisk: 0, citationValidityRate: 0, abstentionAccuracy: 0, passRate: 0 };

export default function TutorQualityDashboard({ classes }: { classes: ClassOption[] }) {
  const [classId, setClassId] = useState("");
  const [model, setModel] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<QualityResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const query = new URLSearchParams();
      if (classId) query.set("classId", classId);
      if (model) query.set("model", model);
      if (from) query.set("from", new Date(from + "T00:00:00.000Z").toISOString());
      if (to) query.set("to", new Date(to + "T23:59:59.999Z").toISOString());
      query.set("limit", "100");
      const response = await fetch(API + "/api/tutor/quality?" + query.toString(), { credentials: "include" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Não foi possível carregar o painel de qualidade.");
      setData(result as QualityResponse);
    } catch (err) { setError(err instanceof Error ? err.message : "Falha ao consultar o histórico."); }
    finally { setBusy(false); }
  }, [classId, model, from, to]);

  useEffect(() => { void load(); }, [load]);
  const models = useMemo(() => [...new Set((data?.runs ?? []).map((run) => run.model))], [data]);
  const comparisons = useMemo(() => {
    const groups = new Map<string, { model: string; promptVersion: string; embeddingModel: string; corpusVersion: string; runs: QualityRun[] }>();
    for (const run of data?.runs ?? []) {
      const embedding = run.embeddingModel ?? "não informado";
      const corpus = run.corpusVersion ?? "não informado";
      const key = [run.model, run.promptVersion, embedding, corpus].join("|");
      const group = groups.get(key) ?? { model: run.model, promptVersion: run.promptVersion, embeddingModel: embedding, corpusVersion: corpus, runs: [] };
      group.runs.push(run); groups.set(key, group);
    }
    return [...groups.values()].map((group) => ({
      ...group,
      passRate: group.runs.reduce((sum, run) => sum + run.passRate, 0) / group.runs.length,
      grounding: group.runs.reduce((sum, run) => sum + run.averageGrounding, 0) / group.runs.length,
      hallucination: group.runs.reduce((sum, run) => sum + run.averageHallucinationRisk, 0) / group.runs.length,
      citations: group.runs.reduce((sum, run) => sum + run.citationValidityRate, 0) / group.runs.length,
    })).sort((a, b) => b.passRate - a.passRate);
  }, [data]);
  const metrics = data?.metrics ?? emptyMetrics;
  const csvHref = useMemo(() => {
    if (!data?.runs.length) return "";
    const rows = [["Data", "Turma", "Curso", "Modelo", "Versão do prompt", "Casos", "Aprovados", "Taxa de aprovação", "Fundamentação", "Relevância", "Clareza", "Risco de alucinação", "Citações válidas", "Abstenção correta"]];
    for (const run of data.runs) rows.push([
      new Date(run.createdAt).toLocaleString("pt-BR"), run.class.name, run.class.course.title, run.model,
      run.promptVersion, String(run.totalCases), String(run.passedCases), pct(run.passRate),
      score(run.averageGrounding), score(run.averageRelevance), score(run.averagePedagogicalClarity),
      score(run.averageHallucinationRisk), pct(run.citationValidityRate), pct(run.abstentionAccuracy),
    ]);
    return "data:text/csv;charset=utf-8,\uFEFF" + encodeURIComponent(rows.map((row) => row.map((cell) => '"' + cell.replace(/"/g, '""') + '"').join(";")).join("\n"));
  }, [data]);

  const cards: [string, string, string][] = [
    ["Aprovação geral", pct(metrics.passRate), "Meta de aprovação dos casos"],
    ["Fundamentação", score(metrics.averageGrounding) + "/5", "Aderência ao material didático"],
    ["Relevância", score(metrics.averageRelevance) + "/5", "Adequação à pergunta"],
    ["Clareza pedagógica", score(metrics.averagePedagogicalClarity) + "/5", "Qualidade da explicação"],
    ["Risco de alucinação", score(metrics.averageHallucinationRisk) + "/5", "Quanto menor, melhor"],
    ["Citações válidas", pct(metrics.citationValidityRate), "Rastreabilidade das fontes"],
    ["Abstenção adequada", pct(metrics.abstentionAccuracy), "Reconhecimento de insuficiência"],
  ];

  return <div className="tutor-quality">
    <section className="panel tutor-quality-intro">
      <div><span className="eyebrow">GOVERNANÇA E DESEMPENHO DA IA</span><h2>Inteligência e qualidade do TutorIA</h2>
      <p>Acompanhe avaliações reais, compare resultados e identifique padrões de falha. O painel considera somente execuções registradas após a ativação deste histórico.</p></div>
      <div className="quality-run-total"><strong>{data?.totalRuns ?? 0}</strong><span>execuções no filtro</span></div>
    </section>

    <section className="panel tutor-quality-filters">
      <div className="panel-heading"><div><span className="eyebrow">CONSULTA</span><h2>Filtros do relatório</h2></div><button className="button button-outline" onClick={() => void load()} disabled={busy}>{busy ? "Atualizando..." : "↻ Atualizar"}</button></div>
      <div className="quality-filter-grid">
        <label>Turma<select value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">Todas as turmas</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.course.title}</option>)}</select></label>
        <label>Modelo<select value={model} onChange={(e) => setModel(e.target.value)}><option value="">Todos os modelos</option>{models.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label>De<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>Até<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
    </section>
    {error && <div className="alert alert-error" role="alert">{error}</div>}

    <section className="quality-metric-grid">
      {cards.map(([title, value, hint]) => <article className="panel quality-metric" key={title}><span>{title}</span><strong>{value}</strong><small>{hint}</small></article>)}
    </section>

    <div className="quality-lower-grid">
      <section className="panel">
        <div className="panel-heading"><div><span className="eyebrow">DIAGNÓSTICO</span><h2>Falhas recorrentes</h2></div></div>
        {Object.keys(data?.failureCounts ?? {}).length ? <div className="quality-failures">{Object.entries(data!.failureCounts).sort((a,b) => b[1]-a[1]).map(([code,count]) => <div className="quality-failure" key={code}><div><strong>{labels[code] ?? code}</strong><small>{code}</small></div><b>{count}</b></div>)}</div> : <p className="empty-state">Nenhuma falha registrada nos resultados deste filtro.</p>}
      </section>
      <section className="panel">
        <div className="panel-heading"><div><span className="eyebrow">CRITÉRIOS DE LEITURA</span><h2>Como interpretar</h2></div></div>
        <ul className="quality-guidance"><li><strong>Fundamentação, relevância e clareza:</strong> escala de 0 a 5; valores maiores são melhores.</li><li><strong>Risco de alucinação:</strong> escala de 0 a 5; valores menores são melhores.</li><li><strong>Citações e abstenção:</strong> proporção de casos avaliados como válidos ou adequados.</li><li><strong>Aprovação:</strong> caso aprovado quando atende simultaneamente aos critérios definidos pelo motor.</li></ul>
      </section>
    </div>

    <section className="panel tutor-quality-history">
      <div className="panel-heading"><div><span className="eyebrow">ANÁLISE COMPARATIVA</span><h2>Comparação de modelos e versões</h2></div></div>
      <p className="quality-privacy-note">Agrupamento por modelo, versão do prompt, modelo de embeddings e versão do corpus. Para comparar alternativas, mantenha o filtro de modelo em “Todos os modelos” e use períodos e turmas equivalentes.</p>
      <div className="table-scroll"><table><thead><tr><th>Modelo</th><th>Prompt</th><th>Embeddings</th><th>Corpus</th><th>Execuções</th><th>Aprovação média</th><th>Fundamentação</th><th>Risco de alucinação</th><th>Citações válidas</th></tr></thead><tbody>
        {comparisons.map((item) => <tr key={[item.model,item.promptVersion,item.embeddingModel,item.corpusVersion].join("|")}><td><strong>{item.model}</strong></td><td>{item.promptVersion}</td><td>{item.embeddingModel}</td><td>{item.corpusVersion}</td><td>{item.runs.length}</td><td>{pct(item.passRate)}</td><td>{score(item.grounding)}/5</td><td>{score(item.hallucination)}/5</td><td>{pct(item.citations)}</td></tr>)}
      </tbody></table>{!comparisons.length && <p className="empty-state">Ainda não há execuções suficientes para comparação.</p>}</div>
    </section>

    <section className="panel tutor-quality-history">
      <div className="panel-heading"><div><span className="eyebrow">RASTREABILIDADE</span><h2>Histórico de avaliações</h2></div>{csvHref && <a className="button button-outline" href={csvHref} download="ived-tutoria-qualidade.csv">Exportar CSV ↓</a>}</div>
      <div className="table-scroll"><table><thead><tr><th>Execução</th><th>Turma</th><th>Modelo / versão</th><th>Casos</th><th>Aprovação</th><th>Fundamentação</th><th>Clareza</th></tr></thead><tbody>
        {(data?.runs ?? []).map((run) => <tr key={run.id}><td><strong>{new Date(run.createdAt).toLocaleString("pt-BR")}</strong><small>Por {run.createdBy.name}</small></td><td>{run.class.name}<small>{run.class.course.title}</small></td><td>{run.model}<small>{run.promptVersion} · {run.embeddingModel ?? "embedding não informado"}</small></td><td>{run.passedCases}/{run.totalCases}</td><td><span className={run.passRate >= 0.8 ? "quality-status quality-good" : "quality-status quality-warning"}>{pct(run.passRate)}</span></td><td>{score(run.averageGrounding)}/5</td><td>{score(run.averagePedagogicalClarity)}/5</td></tr>)}
      </tbody></table>{!data?.runs.length && <p className="empty-state">{busy ? "Carregando histórico..." : "Nenhuma avaliação registrada para os filtros selecionados."}</p>}</div>
      <p className="quality-privacy-note">Privacidade: {data?.privacy ?? "O histórico armazena métricas e códigos de falha, não perguntas, respostas ou dados pessoais de alunos."}</p>
    </section>
  </div>;
}
