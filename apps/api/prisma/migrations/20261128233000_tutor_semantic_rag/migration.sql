-- pgvector enables semantic retrieval while retaining PostgreSQL as the source of truth.
CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE "KnowledgeChunk"
  ADD COLUMN "embedding" vector(1536),
  ADD COLUMN "embeddingModel" TEXT;

CREATE INDEX "KnowledgeChunk_embedding_hnsw_idx"
  ON "KnowledgeChunk" USING hnsw ("embedding" vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);
