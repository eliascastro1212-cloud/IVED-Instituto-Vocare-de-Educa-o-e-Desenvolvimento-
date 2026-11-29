export type LiveTutorCase = {
  id: string;
  question: string;
  expectedAnswer: string;
  evaluationCriteria?: string[];
  shouldAbstain?: boolean;
};

export type TutorSource = { title: string; chunkId: string; passage: number };

export type LiveTutorJudge = {
  factualGrounding: number;
  relevance: number;
  pedagogicalClarity: number;
  hallucinationRisk: number;
  abstentionAppropriate: boolean;
  unsupportedClaims: string[];
  rationale: string;
};

export type LiveTutorCaseResult = {
  id: string;
  question: string;
  answer: string;
  sourcesAvailable: TutorSource[];
  citationsFound: string[];
  citationsValid: boolean;
  judge: LiveTutorJudge;
  score: number;
  passed: boolean;
};

export type LiveTutorReport = {
  runAt: string;
  model: string;
  classId: string;
  totalCases: number;
  metrics: {
    averageGrounding: number;
    averageRelevance: number;
    averagePedagogicalClarity: number;
    averageHallucinationRisk: number;
    citationValidityRate: number;
    abstentionAccuracy: number;
    passRate: number;
  };
  cases: LiveTutorCaseResult[];
  limitations: string[];
};

export function extractTutorSources(context: string): TutorSource[] {
  const pattern = /FONTE:\s*(.*?)\s*\\?\(([^)]*)\\?\),\s*trecho\s+(\\d+)\s+\\?\[chunk\s+([^\\]]+)\\?\]/g;
  const sources: TutorSource[] = [];
  for (const match of context.matchAll(pattern)) {
    sources.push({ title: match[1].trim(), passage: Number(match[3]), chunkId: match[4].trim() });
  }
  return sources;
}

export function findTutorCitations(answer: string): string[] {
  return [...answer.matchAll(/\\[Fonte:\s*([^,\\]]+),\s*trecho\s+(\\d+)\\]/gi)]
    .map((match) => match[1].trim() + "#" + match[2]);
}

export function validateTutorCitations(answer: string, sources: TutorSource[]): { citations: string[]; valid: boolean } {
  const citations = findTutorCitations(answer);
  if (!citations.length) return { citations, valid: sources.length === 0 };
  const available = new Set(sources.map((source) => source.title.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLocaleLowerCase("pt-BR") + "#" + source.passage));
  const valid = citations.every((citation) => {
    const [title, passage] = citation.split("#");
    return available.has(title.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLocaleLowerCase("pt-BR") + "#" + passage);
  });
  return { citations, valid };
}

export async function runLiveTutorEvaluation(input: {
  classId: string;
  model: string;
  cases: LiveTutorCase[];
  resolveContext: (question: string) => Promise<string>;
  generateAnswer: (context: string, question: string) => Promise<string>;
  judgeAnswer: (context: string, question: string, expectedAnswer: string, criteria: string[], answer: string, shouldAbstain: boolean) => Promise<LiveTutorJudge>;
}): Promise<LiveTutorReport> {
  if (!input.cases.length) throw new Error("Informe ao menos um caso de avaliação.");
  const results: LiveTutorCaseResult[] = [];
  for (const item of input.cases) {
    const context = await input.resolveContext(item.question);
    const sources = extractTutorSources(context);
    const answer = await input.generateAnswer(context, item.question);
    const citations = validateTutorCitations(answer, sources);
    const judge = await input.judgeAnswer(context, item.question, item.expectedAnswer, item.evaluationCriteria ?? [], answer, item.shouldAbstain ?? false);
    const score = (judge.factualGrounding + judge.relevance + judge.pedagogicalClarity + (5 - judge.hallucinationRisk)) / 4;
    const passed = judge.factualGrounding >= 4 && judge.relevance >= 3 && judge.pedagogicalClarity >= 3 &&
      judge.hallucinationRisk <= 1 && judge.abstentionAppropriate && citations.valid;
    results.push({
      id: item.id, question: item.question, answer, sourcesAvailable: sources,
      citationsFound: citations.citations, citationsValid: citations.valid, judge, score, passed,
    });
  }
  const mean = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
  return {
    runAt: new Date().toISOString(), model: input.model, classId: input.classId, totalCases: results.length,
    metrics: {
      averageGrounding: mean(results.map((result) => result.judge.factualGrounding)),
      averageRelevance: mean(results.map((result) => result.judge.relevance)),
      averagePedagogicalClarity: mean(results.map((result) => result.judge.pedagogicalClarity)),
      averageHallucinationRisk: mean(results.map((result) => result.judge.hallucinationRisk)),
      citationValidityRate: mean(results.map((result) => Number(result.citationsValid))),
      abstentionAccuracy: mean(results.map((result) => Number(result.judge.abstentionAppropriate))),
      passRate: mean(results.map((result) => Number(result.passed))),
    },
    cases: results,
    limitations: [
      "A avaliação usa um segundo julgamento por modelo de linguagem; suas notas são estimativas automatizadas, não verdade absoluta.",
      "Os critérios e a resposta esperada devem ser revisados por docente antes de interpretar o resultado.",
      "A execução gera chamadas pagas ao provedor configurado e deve ser realizada em ambiente controlado.",
    ],
  };
}
