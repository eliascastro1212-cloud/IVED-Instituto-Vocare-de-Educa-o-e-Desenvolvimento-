import test from "node:test";
import assert from "node:assert/strict";
import { evaluateTutorDataset } from "./knowledge-evaluation.js";
import { tutorEvaluationCases } from "./knowledge-evaluation.fixtures.js";

test("avalia recuperação e calcula métricas agregadas", () => {
  const report = evaluateTutorDataset(tutorEvaluationCases);
  assert.equal(report.datasetSize, 4);
  assert.equal(report.metrics.recallAtK, 1);
  assert.equal(report.metrics.meanReciprocalRank, 1);
  assert.equal(report.metrics.hitRateAtK, 1);
  assert.equal(report.metrics.abstentionAccuracy, 1);
  assert.equal(report.metrics.answerContractPassRate, 1);
});

test("retorna métricas de precisão dentro do intervalo válido", () => {
  const report = evaluateTutorDataset(tutorEvaluationCases);
  assert.ok(report.metrics.precisionAtK >= 0 && report.metrics.precisionAtK <= 1);
});

test("rejeita conjunto de avaliação vazio", () => {
  assert.throws(() => evaluateTutorDataset([]), /não pode estar vazio/);
});

test("marca como falha uma resposta que viola termos obrigatórios", () => {
  const report = evaluateTutorDataset([{
    id: "falha-controlada",
    query: "aprendizagem significativa",
    chunks: [{ id: "x", position: 0, content: "Aprendizagem significativa relaciona conhecimentos prévios." }],
    expectedChunkIds: ["x"],
    sampleAnswer: "A aprendizagem é importante.",
    requiredPhrases: ["conhecimentos prévios"],
  }]);
  assert.equal(report.cases[0].answerContractPassed, false);
});
