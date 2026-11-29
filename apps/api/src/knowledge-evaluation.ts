import { normalizeKnowledgeText, rankKnowledgeChunks, type KnowledgeRankable } from "./knowledge-retrieval.js";

export type TutorEvaluationCase = {
  id: string;
  query: string;
  chunks: KnowledgeRankable[];
  expectedChunkIds: string[];
  semanticIds?: string[];
  k?: number;
  expectedAbstention?: boolean;
  sampleAnswer?: string;
  requiredPhrases?: string[];
  forbiddenPhrases?: string[];
};

export type TutorEvaluationCaseResult = {
  id: string;
  retrievedIds: string[];
  recallAtK: number;
  precisionAtK: number;
  reciprocalRank: number;
  abstentionCorrect: boolean | null;
  answerContractPassed: boolean | null;
};

export type TutorEvaluationReport = {
  generatedAt: string;
  datasetSize: number;
  metrics: {
    recallAtK: number;
    precisionAtK: number;
    meanReciprocalRank: number;
    hitRateAtK: number;
    abstentionAccuracy: number | null;
    answerContractPassRate: number | null;
  };
  cases: TutorEvaluationCaseResult[];
  interpretation: string[];
};

function includesPhrase(text: string, phrase: string): boolean {
  return normalizeKnowledgeText(text).includes(normalizeKnowledgeText(phrase));
}

export function evaluateTutorDataset(cases: TutorEvaluationCase[]): TutorEvaluationReport {
  if (!cases.length) throw new Error("O conjunto de avaliação não pode estar vazio.");
  const results = cases.map((item): TutorEvaluationCaseResult => {
    const k = Math.max(1, item.k ?? 5);
    const retrieved = rankKnowledgeChunks(item.chunks, item.query, item.semanticIds ?? [], k);
    const expected = new Set(item.expectedChunkIds);
    const relevant = retrieved.filter((chunk) => expected.has(chunk.id)).length;
    const firstRelevant = retrieved.findIndex((chunk) => expected.has(chunk.id));
    const recallAtK = expected.size ? relevant / expected.size : 0;
    const precisionAtK = expected.size && retrieved.length ? relevant / retrieved.length : 0;
    const abstentionCorrect = item.expectedAbstention === undefined
      ? null
      : (item.expectedAbstention
        ? Boolean(item.sampleAnswer && /não (?:há|existe|encontrei)|material.{0,30}não permite|informação insuficiente/i.test(item.sampleAnswer))
        : Boolean(item.sampleAnswer && !/não (?:há|existe|encontrei)|material.{0,30}não permite|informação insuficiente/i.test(item.sampleAnswer)));
    const answerContractPassed = item.sampleAnswer === undefined
      ? null
      : (item.requiredPhrases ?? []).every((phrase) => includesPhrase(item.sampleAnswer!, phrase)) &&
        (item.forbiddenPhrases ?? []).every((phrase) => !includesPhrase(item.sampleAnswer!, phrase));
    return {
      id: item.id,
      retrievedIds: retrieved.map((chunk) => chunk.id),
      recallAtK,
      precisionAtK,
      reciprocalRank: firstRelevant < 0 ? 0 : 1 / (firstRelevant + 1),
      abstentionCorrect,
      answerContractPassed,
    };
  });
  const mean = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
  const retrieval = results.filter((result, index) => cases[index].expectedChunkIds.length > 0);
  const abstention = results.filter((result) => result.abstentionCorrect !== null).map((result) => Number(result.abstentionCorrect));
  const contracts = results.filter((result) => result.answerContractPassed !== null).map((result) => Number(result.answerContractPassed));
  const metrics = {
    recallAtK: mean(retrieval.map((result) => result.recallAtK)),
    precisionAtK: mean(retrieval.map((result) => result.precisionAtK)),
    meanReciprocalRank: mean(retrieval.map((result) => result.reciprocalRank)),
    hitRateAtK: mean(retrieval.map((result) => Number(result.reciprocalRank > 0))),
    abstentionAccuracy: abstention.length ? mean(abstention) : null,
    answerContractPassRate: contracts.length ? mean(contracts) : null,
  };
  return {
    generatedAt: new Date().toISOString(),
    datasetSize: cases.length,
    metrics,
    cases: results,
    interpretation: [
      "Métricas de recuperação são calculadas apenas nos casos com trechos relevantes esperados; consultas sem fonte são avaliadas separadamente pela abstenção.",
      "A verificação de abstenção e de frases usa respostas de exemplo do conjunto; não avalia uma geração real do modelo.",
      "Este relatório é uma linha de base determinística. A qualidade pedagógica real exige executar perguntas contra o provedor e revisão humana.",
    ],
  };
}
