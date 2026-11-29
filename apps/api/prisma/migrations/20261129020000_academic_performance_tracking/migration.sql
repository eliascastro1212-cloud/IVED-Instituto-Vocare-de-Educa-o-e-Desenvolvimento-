ALTER TABLE "Assessment" ADD COLUMN "weight" DOUBLE PRECISION NOT NULL DEFAULT 1;

CREATE TABLE "ClassAcademicSettings" (
  "id" TEXT NOT NULL,
  "classId" TEXT NOT NULL,
  "passingAverage" DOUBLE PRECISION NOT NULL DEFAULT 7,
  "recoveryMinimum" DOUBLE PRECISION NOT NULL DEFAULT 4,
  "completionRequiredPercent" INTEGER NOT NULL DEFAULT 100,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ClassAcademicSettings_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "StudentLessonProgress" (
  "id" TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "lessonId" TEXT NOT NULL,
  "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StudentLessonProgress_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Certificate" (
  "id" TEXT NOT NULL,
  "enrollmentId" TEXT NOT NULL,
  "institutionId" TEXT NOT NULL,
  "classId" TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "courseTitle" TEXT NOT NULL,
  "studentName" TEXT NOT NULL,
  "verificationCode" TEXT NOT NULL,
  "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Certificate_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ClassAcademicSettings_classId_key" ON "ClassAcademicSettings"("classId");
CREATE UNIQUE INDEX "StudentLessonProgress_studentId_lessonId_key" ON "StudentLessonProgress"("studentId", "lessonId");
CREATE INDEX "StudentLessonProgress_lessonId_completedAt_idx" ON "StudentLessonProgress"("lessonId", "completedAt");
CREATE UNIQUE INDEX "Certificate_enrollmentId_key" ON "Certificate"("enrollmentId");
CREATE UNIQUE INDEX "Certificate_verificationCode_key" ON "Certificate"("verificationCode");
CREATE INDEX "Certificate_institutionId_classId_issuedAt_idx" ON "Certificate"("institutionId", "classId", "issuedAt");
CREATE INDEX "Certificate_studentId_issuedAt_idx" ON "Certificate"("studentId", "issuedAt");
ALTER TABLE "ClassAcademicSettings" ADD CONSTRAINT "ClassAcademicSettings_classId_fkey" FOREIGN KEY ("classId") REFERENCES "ClassGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StudentLessonProgress" ADD CONSTRAINT "StudentLessonProgress_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StudentLessonProgress" ADD CONSTRAINT "StudentLessonProgress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "Enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_classId_fkey" FOREIGN KEY ("classId") REFERENCES "ClassGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
