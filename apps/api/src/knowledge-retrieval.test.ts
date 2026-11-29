import test from "node:test";
import assert from "node:assert/strict";
import { normalizeKnowledgeText, tokenizeKnowledgeQuery, rankKnowledgeChunks } from "./knowledge-retrieval.js";

test("normaliza acentos e caixa sem alterar o significado textual", () => {
  assert.equal(normalizeKnowledgeText("Avaliação da Aprendizagem"), "avaliacao da aprendizagem");
});

test("remove palavras comuns e limita os termos da consulta", () => {
  assert.deepEqual(tokenizeKnowledgeQuery("Como avaliar a aprendizagem dos alunos?"), ["avaliar", "aprendizagem", "alunos"]);
  assert.equal(tokenizeKnowledgeQuery(Array.from({ length: 40 }, (_, i) => "termo" + i).join(" ")).length, 24);
});

test("combina ranking lexical e semântico por RRF", () => {
  const chunks = [
    { id: "lexical", position: 0, content: "A avaliação formativa acompanha o desenvolvimento da aprendizagem." },
    { id: "semantic", position: 1, content: "O acompanhamento contínuo permite orientar o progresso do estudante." },
    { id: "other", position: 2, content: "Conteúdo sem relação com o assunto consultado." },
  ];
  const ranked = rankKnowledgeChunks(chunks, "avaliação formativa", ["semantic", "other"]);
  assert.deepEqual(ranked.map((item) => item.id), ["semantic", "lexical", "other"]);
});

test("não retorna trechos irrelevantes quando existe consulta sem correspondência", () => {
  const chunks = Array.from({ length: 8 }, (_, i) => ({ id: String(i), position: i, content: "Conteúdo completamente distinto." }));
  assert.deepEqual(rankKnowledgeChunks(chunks, "termo inexistente"), chunks.slice(-6).reverse());
});

test("respeita o limite de resultados", () => {
  const chunks = Array.from({ length: 20 }, (_, i) => ({ id: String(i), position: i, content: "pedagogia aprendizagem avaliação " + i }));
  assert.equal(rankKnowledgeChunks(chunks, "pedagogia aprendizagem avaliação", [], 5).length, 5);
});

test("inclui resultados exclusivamente semânticos", () => {
  const chunks = [
    { id: "a", position: 0, content: "Tema sem relação lexical." },
    { id: "b", position: 1, content: "Outro assunto." },
  ];
  assert.deepEqual(rankKnowledgeChunks(chunks, "busca por significado", ["b"]).map((item) => item.id), ["b"]);
});
