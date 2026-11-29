const STOP_WORDS = new Set([
  "para", "como", "mais", "menos", "sobre", "qual", "quais", "quando", "onde",
  "porque", "isso", "essa", "este", "esta", "dos", "das", "com", "sem", "uma",
  "uns", "the", "and", "that", "this", "from", "what",
]);

export function normalizeKnowledgeText(value: string): string {
  return value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function tokenizeKnowledgeQuery(query: string): string[] {
  return [...new Set(normalizeKnowledgeText(query).match(/[a-z0-9]{4,}/g) ?? [])]
    .filter((term) => !STOP_WORDS.has(term))
    .slice(0, 24);
}

export type KnowledgeRankable = { id: string; position: number; content: string };

export function rankKnowledgeChunks<T extends KnowledgeRankable>(
  chunks: T[],
  query: string,
  semanticIds: string[] = [],
  limit = 12,
): T[] {
  const terms = tokenizeKnowledgeQuery(query);
  const lexical = chunks.map((chunk) => {
    const normalized = normalizeKnowledgeText(chunk.content);
    let score = 0;
    for (const term of terms) {
      const occurrences = normalized.split(term).length - 1;
      if (occurrences) score += Math.min(occurrences, 4) * (term.length > 7 ? 1.5 : 1);
    }
    return { chunk, score };
  }).sort((a, b) => b.score - a.score || b.chunk.position - a.chunk.position);

  const lexicalRank = new Map(lexical.filter((item) => item.score > 0).map((item, index) => [item.chunk.id, index + 1]));
  const lexicalScore = new Map(lexical.map((item) => [item.chunk.id, item.score]));
  const semanticRank = new Map(semanticIds.map((id, index) => [id, index + 1]));
  const ranked = chunks.map((chunk) => {
    const lRank = lexicalRank.get(chunk.id);
    const sRank = semanticRank.get(chunk.id);
    const reciprocalRank = (lRank ? 1 / (60 + lRank) : 0) + (sRank ? 1 / (60 + sRank) : 0);
    return { chunk, reciprocalRank, lexicalScore: lexicalScore.get(chunk.id) ?? 0 };
  }).filter((item) => item.reciprocalRank > 0 || item.lexicalScore > 0);

  if (!ranked.length) return lexical.slice(0, 6).map((item) => item.chunk);
  return ranked.sort((a, b) =>
    b.reciprocalRank - a.reciprocalRank ||
    b.lexicalScore - a.lexicalScore ||
    b.chunk.position - a.chunk.position
  ).slice(0, Math.max(0, limit)).map((item) => item.chunk);
}
