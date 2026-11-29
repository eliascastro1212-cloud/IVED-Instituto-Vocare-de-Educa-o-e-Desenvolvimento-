const DEFAULT_EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMENSIONS = 1536;

export function embeddingModel() {
  return process.env.TUTORAI_EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODEL;
}

export async function embedTexts(inputs: string[]): Promise<{ model: string; embeddings: number[][] }> {
  if (!inputs.length) return { model: embeddingModel(), embeddings: [] };
  const apiKey = process.env.TUTORAI_API_KEY;
  if (!apiKey) throw new Error("TUTORAI_NOT_CONFIGURED");
  const baseUrl = (process.env.TUTORAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const model = embeddingModel();
  const embeddings: number[][] = [];
  for (let offset = 0; offset < inputs.length; offset += 64) {
    const batch = inputs.slice(offset, offset + 64);
    const response = await fetch(baseUrl + "/embeddings", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({ model, input: batch, dimensions: EMBEDDING_DIMENSIONS, encoding_format: "float" }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("TutorIA embeddings provider error:", response.status, detail.slice(0, 400));
      throw new Error("TUTORAI_EMBEDDING_ERROR");
    }
    const payload = await response.json() as { data?: Array<{ index: number; embedding: number[] }> };
    if (!Array.isArray(payload.data) || payload.data.length !== batch.length) throw new Error("TUTORAI_EMBEDDING_INVALID");
    const ordered = [...payload.data].sort((a, b) => a.index - b.index);
    for (const item of ordered) {
      if (!Array.isArray(item.embedding) || item.embedding.length !== EMBEDDING_DIMENSIONS || item.embedding.some((n) => !Number.isFinite(n))) {
        throw new Error("TUTORAI_EMBEDDING_INVALID");
      }
      embeddings.push(item.embedding);
    }
  }
  return { model, embeddings };
}
