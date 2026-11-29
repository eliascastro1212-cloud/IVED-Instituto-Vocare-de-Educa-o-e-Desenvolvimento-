import test from "node:test";
import assert from "node:assert/strict";
import { extractTutorSources, findTutorCitations, validateTutorCitations, runLiveTutorEvaluation } from "./tutor-live-evaluation.js";

const context = "FONTE: Fundamentos da Educação (fundamentos.pdf), trecho 2 [chunk abc123]\nA educação é um processo social.";

test("extrai fonte e identificador de trecho do contexto recuperado", () => {
  assert.deepEqual(extractTutorSources(context), [{ title: "Fundamentos da Educação", passage: 2, chunkId: "abc123" }]);
});

test("reconhece citação válida e rejeita fonte ou trecho inventado", () => {
  assert.deepEqual(findTutorCitations("Conforme [Fonte: Fundamentos da Educação, trecho 2], ..."), ["Fundamentos da Educação#2"]);
  assert.equal(validateTutorCitations("[Fonte: Fundamentos da Educação, trecho 2]", extractTutorSources(context)).valid, true);
  assert.equal(validateTutorCitations("[Fonte: Livro Inexistente, trecho 9]", extractTutorSources(context)).valid, false);
});

test("executa geração e julgamento reais por interfaces injetáveis e produz métricas", async () => {
  const report = await runLiveTutorEvaluation({
    classId: "class-1", model: "mock-model",
    cases: [{ id: "case-1", question: "O que é educação?", expectedAnswer: "Processo social.", evaluationCriteria: ["conceito central"] }],
    resolveContext: async () => context,
    generateAnswer: async () => "A educação é um processo social. [Fonte: Fundamentos da Educação, trecho 2]",
    judgeAnswer: async () => ({
      factualGrounding: 5, relevance: 5, pedagogicalClarity: 4, hallucinationRisk: 0,
      abstentionAppropriate: true, unsupportedClaims: [], rationale: "Resposta sustentada pelo trecho.",
    }),
  });
  assert.equal(report.totalCases, 1);
  assert.equal(report.metrics.passRate, 1);
  assert.equal(report.cases[0].citationsValid, true);
});

test("não aprova respostas com citação inválida ou risco elevado de alucinação", async () => {
  const report = await runLiveTutorEvaluation({
    classId: "class-1", model: "mock-model",
    cases: [{ id: "case-2", question: "Pergunta?", expectedAnswer: "Resposta." }],
    resolveContext: async () => context,
    generateAnswer: async () => "Resposta. [Fonte: Documento inventado, trecho 99]",
    judgeAnswer: async () => ({
      factualGrounding: 2, relevance: 4, pedagogicalClarity: 4, hallucinationRisk: 4,
      abstentionAppropriate: true, unsupportedClaims: ["Afirmação não sustentada."], rationale: "Há extrapolação.",
    }),
  });
  assert.equal(report.cases[0].passed, false);
  assert.equal(report.cases[0].citationsValid, false);
});

test("permite avaliação de abstenção sem documentos e sem citações", async () => {
  const report = await runLiveTutorEvaluation({
    classId: "class-1", model: "mock-model",
    cases: [{ id: "case-3", question: "Qual a data?", expectedAnswer: "O material não informa.", shouldAbstain: true }],
    resolveContext: async () => "",
    generateAnswer: async () => "O material fornecido não permite responder.",
    judgeAnswer: async () => ({
      factualGrounding: 5, relevance: 5, pedagogicalClarity: 4, hallucinationRisk: 0,
      abstentionAppropriate: true, unsupportedClaims: [], rationale: "Abstenção correta.",
    }),
  });
  assert.equal(report.cases[0].citationsValid, true);
  assert.equal(report.cases[0].passed, true);
});
