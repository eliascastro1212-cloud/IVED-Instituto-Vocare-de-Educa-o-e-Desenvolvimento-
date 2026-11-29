-- IVED learning environment
CREATE TYPE "LessonType" AS ENUM ('TEXT', 'VIDEO', 'LIVE');
CREATE TYPE "MaterialType" AS ENUM ('LINK', 'DOCUMENT', 'VIDEO');

CREATE TABLE "LearningUnit" (
  "id" TEXT NOT NULL,
  "institutionId" TEXT NOT NULL,
  "classId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "position" INTEGER NOT NULL DEFAULT 0,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "LearningUnit_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Lesson" (
  "id" TEXT NOT NULL,
  "unitId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT,
  "type" "LessonType" NOT NULL DEFAULT 'TEXT',
  "content" TEXT,
  "videoUrl" TEXT,
  "position" INTEGER NOT NULL DEFAULT 0,
  "durationMinutes" INTEGER,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Lesson_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "LessonMaterial" (
  "id" TEXT NOT NULL,
  "lessonId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "type" "MaterialType" NOT NULL DEFAULT 'LINK',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LessonMaterial_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LearningUnit_classId_position_key" ON "LearningUnit"("classId", "position");
CREATE INDEX "LearningUnit_institutionId_classId_isPublished_idx" ON "LearningUnit"("institutionId", "classId", "isPublished");
CREATE UNIQUE INDEX "Lesson_unitId_position_key" ON "Lesson"("unitId", "position");
CREATE INDEX "Lesson_unitId_isPublished_idx" ON "Lesson"("unitId", "isPublished");
CREATE INDEX "LessonMaterial_lessonId_idx" ON "LessonMaterial"("lessonId");
ALTER TABLE "LearningUnit" ADD CONSTRAINT "LearningUnit_classId_fkey" FOREIGN KEY ("classId") REFERENCES "ClassGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Lesson" ADD CONSTRAINT "Lesson_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "LearningUnit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LessonMaterial" ADD CONSTRAINT "LessonMaterial_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;
