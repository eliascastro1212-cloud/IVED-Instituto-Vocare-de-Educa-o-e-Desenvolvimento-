import "dotenv/config";
import { randomBytes } from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import argon2 from "argon2";
import { PrismaClient, UserRole, UserStatus } from "@prisma/client";

const prisma = new PrismaClient();
const origin = "http://localhost:5173";
const port = 3334;
const baseUrl = `http://127.0.0.1:${port}`;
const password = "Homologacao#2026-IVED!";
const suffix = randomBytes(5).toString("hex");

type ApiResult<T = any> = { status: number; data: T; headers: Headers };
let server: ChildProcess | undefined;

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`HOMOLOGATION_FAILED: ${message}`);
}

async function api<T = any>(path: string, options: {
  method?: string; body?: unknown; cookie?: string; expected?: number;
} = {}): Promise<ApiResult<T>> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    headers.Origin = origin;
  }
  if (options.cookie) headers.Cookie = options.cookie;
  const response = await fetch(baseUrl + path, {
    method: options.method ?? "GET",
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });
  const raw = await response.text();
  let data: any = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (options.expected !== undefined && response.status !== options.expected) {
    throw new Error(`${options.method ?? "GET"} ${path}: esperado HTTP ${options.expected}, recebido ${response.status}; resposta: ${raw.slice(0, 800)}`);
  }
  return { status: response.status, data, headers: response.headers };
}

async function login(institutionSlug: string, email: string) {
  const result = await api("/api/auth/login", {
    method: "POST", expected: 200,
    body: { institutionSlug, email, password },
  });
  const setCookie = result.headers.get("set-cookie") ?? "";
  const token = setCookie.match(/ived_session=([^;]+)/)?.[1];
  assert(token, `cookie de sessão não emitido para ${email}`);
  const cookie = `ived_session=${token}`;
  const me = await api("/api/auth/me", { cookie, expected: 200 });
  assert(me.data.user.email === email, `sessão autenticada não corresponde a ${email}`);
  return cookie;
}

async function activate(cookie: string, name: string, role: "TEACHER" | "STUDENT") {
  const normalizedName = name.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const email = `${role.toLowerCase()}-${normalizedName}-${suffix}@ived.invalid`;
  const invited = await api("/api/admin/users", {
    method: "POST", cookie, expected: 201,
    body: { name, email, role },
  });
  assert(invited.data.user.status === "INVITED", `${role}: conta não iniciou como convite`);
  const token = invited.data.invitation?.token;
  assert(typeof token === "string" && token.length >= 32, `${role}: token de convite ausente`);
  await api("/api/auth/activate", {
    method: "POST", expected: 200,
    body: { token, password },
  });
  const activated = await prisma.user.findUnique({ where: { id: invited.data.user.id } });
  assert(activated?.status === UserStatus.ACTIVE, `${role}: ativação não persistida`);
  return { id: invited.data.user.id as string, email };
}

async function waitForApi(child: ChildProcess) {
  const deadline = Date.now() + 25_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Servidor de homologação encerrou antes de ficar pronto (exit ${child.exitCode}).`);
    try {
      const response = await fetch(baseUrl + "/api/health");
      if (response.ok) return;
    } catch { /* aguardando inicialização */ }
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
  throw new Error("Tempo esgotado aguardando a API de homologação.");
}

async function main() {
  assert(process.env.IVED_HOMOLOGATION === "YES", "execução bloqueada: IVED_HOMOLOGATION=YES é obrigatório");
  assert(process.env.NODE_ENV !== "production", "homologação não pode executar em NODE_ENV=production");
  assert(Boolean(process.env.DATABASE_URL), "DATABASE_URL não configurada");

  const slug = `homologacao-${suffix}`;
  const adminEmail = `admin+${suffix}@ived.invalid`;
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const institution = await prisma.institution.create({
    data: {
      name: `IVED — Ambiente de Homologação ${suffix}`,
      slug,
      users: {
        create: {
          name: "Administrador de Homologação",
          email: adminEmail,
          passwordHash,
          role: UserRole.ADMIN,
          status: UserStatus.ACTIVE,
        },
      },
    },
    include: { users: true },
  });

  server = spawn(process.execPath, ["--import", "tsx", "src/server.ts"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: "test",
      PORT: String(port),
      WEB_ORIGIN: origin,
    },
    stdio: ["ignore", "ignore", "pipe"],
  });
  let serverErrors = "";
  server.stderr?.on("data", (chunk) => { serverErrors += String(chunk).slice(-4000); });
  await waitForApi(server);

  try {
    const adminCookie = await login(slug, adminEmail);

    // Convite, ativação e primeiro acesso de professor e estudante.
    const teacher = await activate(adminCookie, "Professor de Teste", "TEACHER");
    const student = await activate(adminCookie, "Estudante de Teste", "STUDENT");

    // Matrícula criada pelo fluxo administrativo da API.
    const courseResponse = await api("/api/academic/courses", {
      method: "POST", cookie: adminCookie, expected: 201,
      body: { title: `Curso de Homologação ${suffix}`, description: "Curso fictício para validação integrada.", status: "PUBLISHED" },
    });
    const courseId = courseResponse.data.course.id as string;
    const subjectResponse = await api(`/api/academic/courses/${courseId}/subjects`, {
      method: "POST", cookie: adminCookie, expected: 201,
      body: { title: "Fundamentos de Teste", description: "Disciplina fictícia." },
    });
    const classResponse = await api("/api/academic/classes", {
      method: "POST", cookie: adminCookie, expected: 201,
      body: { name: `Turma de Homologação ${suffix}`, courseId, subjectId: subjectResponse.data.subject.id, teacherId: teacher.id },
    });
    const classId = classResponse.data.class.id as string;

    const enrollmentResponse = await api("/api/academic/enrollments", {
      method: "POST", cookie: adminCookie, expected: 201,
      body: { studentId: student.id, classId, status: "ACTIVE" },
    });
    const enrollmentId = enrollmentResponse.data.enrollment.id as string;
    await api(`/api/academic/classes/${classId}/settings`, {
      method: "PATCH", cookie: adminCookie, expected: 200,
      body: { passingAverage: 7, recoveryMinimum: 4, completionRequiredPercent: 100 },
    });

    // Professor publica unidade, aula e avaliação.
    const teacherCookie = await login(slug, teacher.email);
    const unitResponse = await api(`/api/learning/classes/${classId}/units`, {
      method: "POST", cookie: teacherCookie, expected: 201,
      body: { title: "Unidade 1 — Conteúdo de Teste", description: "Unidade fictícia para homologação." },
    });
    const unitId = unitResponse.data.unit.id as string;
    await api(`/api/learning/units/${unitId}/publish`, {
      method: "PATCH", cookie: teacherCookie, expected: 200, body: { isPublished: true },
    });
    const lessonResponse = await api(`/api/learning/units/${unitId}/lessons`, {
      method: "POST", cookie: teacherCookie, expected: 201,
      body: { title: "Aula 1 — Conceitos fundamentais", summary: "Aula fictícia.", type: "TEXT", content: "Conteúdo didático de homologação.", durationMinutes: 20 },
    });
    const lessonId = lessonResponse.data.lesson.id as string;
    await api(`/api/learning/lessons/${lessonId}/publish`, {
      method: "PATCH", cookie: teacherCookie, expected: 200, body: { isPublished: true },
    });

    const assessmentResponse = await api(`/api/learning/classes/${classId}/assessments`, {
      method: "POST", cookie: teacherCookie, expected: 201,
      body: {
        title: "Avaliação integrada de homologação",
        instructions: "Responda com base na aula fictícia.",
        totalPoints: 10, passingPoints: 7, maxAttempts: 1, weight: 1,
        lessonId,
        questions: [
          { prompt: "Explique, com suas palavras, o conceito apresentado na aula.", type: "ESSAY", points: 5, options: [] },
          { prompt: "Qual alternativa corresponde ao conceito apresentado?", type: "SINGLE_CHOICE", points: 5, options: [
            { label: "Alternativa incorreta", isCorrect: false },
            { label: "Alternativa correta", isCorrect: true },
          ] },
        ],
      },
    });
    const assessmentId = assessmentResponse.data.assessment.id as string;
    await api(`/api/learning/assessments/${assessmentId}/publish`, {
      method: "PATCH", cookie: teacherCookie, expected: 200, body: { isPublished: true },
    });

    // O professor não designado não pode acessar a turma; estudante não pode administrar conteúdo.
    const unassigned = await activate(adminCookie, "Professor sem vínculo", "TEACHER");
    const unassignedCookie = await login(slug, unassigned.email);
    await api(`/api/learning/classes/${classId}/content`, { cookie: unassignedCookie, expected: 404 });

    const studentCookie = await login(slug, student.email);
    const contentResponse = await api(`/api/learning/classes/${classId}/content`, { cookie: studentCookie, expected: 200 });
    assert(contentResponse.data.units.length === 1, "estudante não recebeu a unidade publicada");
    assert(contentResponse.data.units[0].lessons.some((lesson: any) => lesson.id === lessonId), "estudante não recebeu a aula publicada");
    await api(`/api/learning/classes/${classId}/units`, {
      method: "POST", cookie: studentCookie, expected: 403, body: { title: "Acesso indevido" },
    });

    // Conclusão de aula, acesso à avaliação e envio de respostas.
    await api(`/api/learning/lessons/${lessonId}/progress`, {
      method: "POST", cookie: studentCookie, expected: 201, body: {},
    });
    const studentAssessment = await api(`/api/learning/assessments/${assessmentId}`, { cookie: studentCookie, expected: 200 });
    const questions = studentAssessment.data.assessment.questions as any[];
    assert(questions.length === 2, "avaliação não foi disponibilizada ao estudante");
    assert(questions.every((question) => question.options.every((option: any) => !("isCorrect" in option))), "gabarito foi exposto ao estudante");
    const essay = questions.find((question) => question.type === "ESSAY");
    const choice = questions.find((question) => question.type === "SINGLE_CHOICE");
    const correctOption = choice.options.find((option: any) => option.label === "Alternativa correta");
    assert(essay && choice && correctOption, "estrutura de questões ou alternativa correta ausente");
    const submissionResponse = await api(`/api/learning/assessments/${assessmentId}/submit`, {
      method: "POST", cookie: studentCookie, expected: 201,
      body: { answers: [
        { questionId: essay.id, responseText: "Resposta discursiva fictícia para correção docente." },
        { questionId: choice.id, selectedOptionId: correctOption.id },
      ] },
    });
    const submissionId = submissionResponse.data.submission.id as string;
    assert(submissionResponse.data.submission.status === "PENDING_REVIEW", "resposta discursiva não aguardou correção docente");

    // Correção humana simulada pelo professor por meio da API.
    const submissionsResponse = await api(`/api/learning/assessments/${assessmentId}/submissions`, { cookie: teacherCookie, expected: 200 });
    const submission = submissionsResponse.data.submissions.find((item: any) => item.id === submissionId);
    assert(submission && submission.answers.length === 2, "entrega não foi localizada pelo professor");
    const grading = await api(`/api/learning/submissions/${submissionId}/grade`, {
      method: "PATCH", cookie: teacherCookie, expected: 200,
      body: {
        feedback: "Correção fictícia: resposta adequada aos critérios desta homologação.",
        answers: submission.answers.map((answer: any) => ({ answerId: answer.id, awardedPoints: answer.question.points })),
      },
    });
    assert(grading.data.score === 10, "nota corrigida não corresponde aos 10 pontos esperados");

    // Boletim, média, aprovação, elegibilidade e emissão/verificação do certificado.
    const performance = await api(`/api/academic/performance?classId=${classId}`, { cookie: studentCookie, expected: 200 });
    const group = performance.data.classes.find((item: any) => item.classId === classId);
    const studentRecord = group?.students.find((item: any) => item.enrollmentId === enrollmentId);
    assert(studentRecord, "boletim individual não retornou a matrícula de teste");
    assert(studentRecord.average === 10, `média esperada 10, recebida ${studentRecord.average}`);
    assert(studentRecord.status === "APPROVED", `situação esperada APPROVED, recebida ${studentRecord.status}`);
    assert(studentRecord.progressPercent === 100, "progresso acadêmico não chegou a 100%");
    assert(studentRecord.eligibleForCertificate === true, "estudante elegível não foi reconhecido para certificação");

    const issued = await api(`/api/academic/enrollments/${enrollmentId}/certificate`, {
      method: "POST", cookie: studentCookie, expected: 201, body: {},
    });
    const code = issued.data.certificate.verificationCode as string;
    assert(code, "certificado emitido sem código de verificação");
    const verified = await api(`/api/academic/certificates/${code}`, { expected: 200 });
    assert(verified.data.valid === true, "certificado não foi validado publicamente");
    const completedEnrollment = await prisma.enrollment.findUnique({ where: { id: enrollmentId } });
    assert(completedEnrollment?.status === "COMPLETED", "matrícula não foi concluída após emissão do certificado");

    console.info(JSON.stringify({
      result: "PASS",
      environment: "isolated-postgresql-ci",
      institution: slug,
      scenarios: [
        "convite, ativação e login de professor/estudante",
        "criação de curso, disciplina, turma e matrícula",
        "permissões por perfil e isolamento de turma",
        "publicação e acesso a unidade/aula",
        "conclusão de aula e progresso",
        "avaliação publicada sem exposição do gabarito",
        "envio de respostas e correção docente",
        "boletim, média ponderada e aprovação",
        "emissão e validação de certificado",
      ],
      expectedAverage: 10,
      expectedStatus: "APPROVED",
      certificateVerification: "valid",
    }, null, 2));
  } finally {
    if (server && server.exitCode === null) server.kill("SIGTERM");
    await prisma.$disconnect();
  }
}

main().catch(async (error) => {
  console.error("Falha na homologação integrada:", error instanceof Error ? error.message : error);
  if (server && server.exitCode === null) server.kill("SIGTERM");
  await prisma.$disconnect();
  process.exitCode = 1;
});
