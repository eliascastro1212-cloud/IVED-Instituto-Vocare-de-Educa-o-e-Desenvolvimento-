CREATE TABLE "TutorEvaluationRun" (
  "id" TEXT NOT NULL,
  "institutionId" TEXT NOT NULL,
  "classId" TEXT NOT NULL,
  "createdById" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "promptVersion" TEXT NOT NULL DEFAULT 'live-eval-v1',
  "embeddingModel" TEXT,
  "corpusVersion" TEXT,
  "totalCases" INTEGER NOT NULL,
  "passedCases" INTEGER NOT NULL,
  "averageGrounding" DOUBLE PRECISION NOT NULL,
  "averageRelevance" DOUBLE PRECISION NOT NULL,
  "averagePedagogicalClarity" DOUBLE PRECISION NOT NULL,
  "averageHallucinationRisk" DOUBLE PRECISION NOT NULL,
  "citationValidityRate" DOUBLE PRECISION NOT NULL,
  "abstentionAccuracy" DOUBLE PRECISION NOT NULL,
  "passRate" DOUBLE PRECISION NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TutorEvaluationRun_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "TutorEvaluationCase" (
  "id" TEXT NOT NULL,
  "runId" TEXT NOT NULL,
  "caseKey" TEXT NOT NULL,
  "factualGrounding" INTEGER NOT NULL,
  "relevance" INTEGER NOT NULL,
  "pedagogicalClarity" INTEGER NOT NULL,
  "hallucinationRisk" INTEGER NOT NULL,
  "citationsValid" BOOLEAN NOT NULL,
  "citationCount" INTEGER NOT NULL,
  "sourceCount" INTEGER NOT NULL,
  "abstentionAppropriate" BOOLEAN NOT NULL,
  "passed" BOOLEAN NOT NULL,
  "failureCodes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  CONSTRAINT "TutorEvaluationCase_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TutorEvaluationRun_institutionId_createdAt_idx" ON "TutorEvaluationRun"("institutionId", "createdAt");
CREATE INDEX "TutorEvaluationRun_institutionId_classId_createdAt_idx" ON "TutorEvaluationRun"("institutionId", "classId", "createdAt");
CREATE INDEX "TutorEvaluationRun_model_createdAt_idx" ON "TutorEvaluationRun"("model", "createdAt");
CREATE INDEX "TutorEvaluationCase_runId_passed_idx" ON "TutorEvaluationCase"("runId", "passed");
ALTER TABLE "TutorEvaluationRun" ADD CONSTRAINT "TutorEvaluationRun_classId_fkey" FOREIGN KEY ("classId") REFERENCES "ClassGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TutorEvaluationRun" ADD CONSTRAINT "TutorEvaluationRun_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TutorEvaluationCase" ADD CONSTRAINT "TutorEvaluationCase_runId_fkey" FOREIGN KEY ("runId") REFERENCES "TutorEvaluationRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;
