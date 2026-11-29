import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {
  activateEnrollmentSubscription,
  createAsaasCheckout,
  ensureFaturaPixQr,
  payInvoiceWithCard,
  processAsaasWebhookEvent,
  validateAndMaskCard,
  verifyAsaasWebhookToken,
  type AsaasBillingType
} from './server/asaas.ts';
import {
  createToken,
  createVideoStreamTicket,
  hashPassword,
  isInitialSetupRequired,
  requireAuth,
  requireRole,
  verifyPassword,
  verifyVideoStreamTicket,
  type UserRole
} from './server/auth.ts';
import { generateModuleExamWithAI, generateSubmissionFeedbackWithAI } from './server/aiAgent.ts';
import { db, initDatabase } from './server/db.ts';

initDatabase();

const app = express();
app.use(express.json({ limit: '2mb' }));

// Allow public institutional brand logo while blocking unauthenticated access to protected didactic PDFs/videos under /assets/aistudio
app.use('/assets/aistudio', (req, res, next) => {
  if ((req.method === 'GET' || req.method === 'HEAD') && req.path === '/Logo_IVED_f6e1dde1.jpg') {
    const logoPath = resolveProtectedAssetPath('/assets/aistudio/Logo_IVED_f6e1dde1.jpg');
    if (logoPath) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.sendFile(logoPath);
      return;
    }
    next();
    return;
  }
  res.status(401).json({
    error: 'Acesso restrito. Faça login como administrador, professor, secretaria ou aluno ativo para acessar os materiais didáticos.'
  });
});

function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function getSetting(key: string, fallback: string): string {
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row ? row.value : fallback;
}

function recalculateDisciplineGrade(studentId: number, disciplineId: number) {
  const submissions = db
    .prepare(
      `SELECT s.total_score, a.max_score
       FROM assessment_submissions s
       JOIN assessments a ON a.id = s.assessment_id
       WHERE s.student_id = ? AND a.discipline_id = ?`
    )
    .all(studentId, disciplineId) as Array<{ total_score: number; max_score: number }>;

  let avg = 0;
  if (submissions.length > 0) {
    const normalizedSum = submissions.reduce((acc, s) => {
      const norm = s.max_score > 0 ? (s.total_score / s.max_score) * 10 : 0;
      return acc + norm;
    }, 0);
    avg = Number((normalizedSum / submissions.length).toFixed(2));
  }

  const existing = db
    .prepare('SELECT * FROM discipline_records WHERE student_id = ? AND discipline_id = ?')
    .get(studentId, disciplineId) as any;

  const minGrade = Number(getSetting('min_passing_grade', '7.0'));
  const minAttendance = Number(getSetting('min_attendance_pct', '75'));

  if (!existing) {
    db.prepare(
      `INSERT INTO discipline_records (student_id, discipline_id, attendance_pct, final_grade, status)
       VALUES (?, ?, 100, ?, 'Cursando')`
    ).run(studentId, disciplineId, avg);
    return;
  }

  const finalGrade = existing.manual_grade_override !== null ? existing.manual_grade_override : avg;
  let status = existing.status;
  if (submissions.length > 0 || existing.manual_grade_override !== null) {
    status = finalGrade >= minGrade && existing.attendance_pct >= minAttendance ? 'Aprovado' : existing.status === 'Reprovado' ? 'Reprovado' : 'Cursando';
  }

  db.prepare('UPDATE discipline_records SET final_grade = ?, status = ? WHERE id = ?').run(
    finalGrade,
    status,
    existing.id
  );
}

type MaterialAccessResult =
  | { ok: true }
  | { ok: false; status: number; error: string; financialBlocked?: boolean };

function verifyUserCanAccessCohort(user: { id: number; role: UserRole }, cohortId: number): MaterialAccessResult {
  if (user.role === 'admin' || user.role === 'professor') {
    return { ok: true };
  }
  const enr = db
    .prepare('SELECT * FROM enrollments WHERE student_id = ? AND cohort_id = ?')
    .get(user.id, cohortId) as any;

  if (!enr) {
    return { ok: false, status: 403, error: 'Você não possui matrícula vinculada a esta turma.' };
  }
  if (enr.status !== 'ativa') {
    return {
      ok: false,
      status: 403,
      error: 'Acesso ao material didático permitido apenas para alunos com matrícula ativa.'
    };
  }
  const blockOnOverdue = getSetting('block_on_overdue', 'true') === 'true';
  if (blockOnOverdue && enr.financial_blocked === 1) {
    return {
      ok: false,
      status: 402,
      financialBlocked: true,
      error: 'Acesso temporariamente suspenso por pendência financeira. Regularize a fatura em atraso no módulo Financeiro.'
    };
  }
  return { ok: true };
}

function verifyUserCanAccessLesson(user: { id: number; role: UserRole }, lessonId: number): MaterialAccessResult {
  const row = db
    .prepare(
      `SELECT l.id, d.cohort_id
       FROM lessons l
       JOIN modules m ON m.id = l.module_id
       JOIN disciplines d ON d.id = m.discipline_id
       WHERE l.id = ?`
    )
    .get(lessonId) as { id: number; cohort_id: number } | undefined;

  if (!row) {
    return { ok: false, status: 404, error: 'Aula não encontrada.' };
  }
  return verifyUserCanAccessCohort(user, row.cohort_id);
}

function verifyUserCanAccessModule(
  user: { id: number; role: UserRole },
  moduleId: number
):
  | { ok: true; module: { id: number; title: string; discipline_id: number; discipline_title: string; cohort_id: number; professor_id: number } }
  | { ok: false; status: number; error: string; financialBlocked?: boolean } {
  const row = db
    .prepare(
      `SELECT m.id, m.title, m.discipline_id, d.title as discipline_title, d.cohort_id, d.professor_id
       FROM modules m
       JOIN disciplines d ON d.id = m.discipline_id
       WHERE m.id = ?`
    )
    .get(moduleId) as
    | { id: number; title: string; discipline_id: number; discipline_title: string; cohort_id: number; professor_id: number }
    | undefined;

  if (!row) {
    return { ok: false, status: 404, error: 'Módulo não encontrado.' };
  }

  if (user.role === 'professor' && row.professor_id !== user.id) {
    return { ok: false, status: 403, error: 'Sem permissão para acessar o fórum deste módulo.' };
  }

  const cohortCheck = verifyUserCanAccessCohort(user, row.cohort_id);
  if (!cohortCheck.ok) return cohortCheck;

  return { ok: true, module: row };
}

function queryModuleForumTopics(filter: {
  cohortId?: number;
  moduleId?: number;
  professorId?: number;
}) {
  const conditions: string[] = [];
  const params: Array<number> = [];

  if (filter.cohortId) {
    conditions.push('d.cohort_id = ?');
    params.push(filter.cohortId);
  }
  if (filter.moduleId) {
    conditions.push('t.module_id = ?');
    params.push(filter.moduleId);
  }
  if (filter.professorId) {
    conditions.push('d.professor_id = ?');
    params.push(filter.professorId);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const topics = db
    .prepare(
      `SELECT t.*, m.title as module_title, m.order_index as module_order,
              d.id as discipline_id, d.title as discipline_title, d.cohort_id,
              u.name as author_name, u.role as author_role,
              p.name as professor_name
       FROM module_forum_topics t
       JOIN modules m ON m.id = t.module_id
       JOIN disciplines d ON d.id = m.discipline_id
       JOIN users u ON u.id = t.user_id
       JOIN users p ON p.id = d.professor_id
       ${whereSql}
       ORDER BY CASE WHEN t.status = 'aberto' THEN 0 ELSE 1 END, t.updated_at DESC, t.id DESC
       LIMIT 100`
    )
    .all(...params) as any[];

  const replyStmt = db.prepare(
    `SELECT r.*, u.name as author_name, u.role as author_role
     FROM module_forum_replies r
     JOIN users u ON u.id = r.user_id
     WHERE r.topic_id = ?
     ORDER BY r.created_at ASC, r.id ASC`
  );

  return topics.map((t) => ({
    ...t,
    replies: replyStmt.all(t.id)
  }));
}

type NotificationCategory = 'conteudo' | 'forum' | 'secretaria';
type NotificationLinkTab =
  | 'overview'
  | 'classroom'
  | 'forum'
  | 'requests'
  | 'assessments'
  | 'grades'
  | 'financial'
  | 'documents';

function createStudentNotification(payload: {
  studentId: number;
  category: NotificationCategory;
  title: string;
  message: string;
  linkTab?: NotificationLinkTab;
  cohortId?: number | null;
  referenceId?: number | null;
}) {
  const safeTab: NotificationLinkTab = (
    ['overview', 'classroom', 'forum', 'requests', 'assessments', 'grades', 'financial', 'documents'] as const
  ).includes((payload.linkTab || 'overview') as NotificationLinkTab)
    ? (payload.linkTab as NotificationLinkTab)
    : 'overview';

  db.prepare(
    `INSERT INTO student_notifications (student_id, category, title, message, link_tab, cohort_id, reference_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    payload.studentId,
    payload.category,
    payload.title.slice(0, 160),
    payload.message.slice(0, 1500),
    safeTab,
    payload.cohortId ?? null,
    payload.referenceId ?? null
  );
}

type AuditCategory = 'aluno' | 'certificado' | 'solicitacao' | 'sistema';

function recordAuditLog(payload: {
  actor?: { id?: number | null; name: string; role: string } | null;
  category: AuditCategory;
  action: string;
  entityType: string;
  entityId?: number | null;
  targetStudentId?: number | null;
  summary: string;
  metadata?: Record<string, unknown> | null;
}) {
  try {
    const safeCategory: AuditCategory = (['aluno', 'certificado', 'solicitacao', 'sistema'] as const).includes(
      payload.category
    )
      ? payload.category
      : 'sistema';

    db.prepare(
      `INSERT INTO audit_logs (
        actor_id, actor_name, actor_role, category, action, entity_type, entity_id, target_student_id, summary, metadata_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      payload.actor?.id ?? null,
      String(payload.actor?.name || 'Sistema IVED').slice(0, 140),
      String(payload.actor?.role || 'sistema').slice(0, 40),
      safeCategory,
      String(payload.action).slice(0, 80),
      String(payload.entityType).slice(0, 80),
      payload.entityId ?? null,
      payload.targetStudentId ?? null,
      String(payload.summary).slice(0, 500),
      payload.metadata ? JSON.stringify(payload.metadata).slice(0, 2000) : null
    );
  } catch {
    // Audit logging must not crash primary business flow if metadata fails
  }
}

function notifyCohortActiveStudents(
  cohortId: number,
  payload: {
    category: NotificationCategory;
    title: string;
    message: string;
    linkTab?: NotificationLinkTab;
    referenceId?: number | null;
    excludeUserId?: number;
  }
) {
  const rows = db
    .prepare("SELECT DISTINCT student_id FROM enrollments WHERE cohort_id = ? AND status = 'ativa'")
    .all(cohortId) as Array<{ student_id: number }>;

  for (const r of rows) {
    if (payload.excludeUserId && r.student_id === payload.excludeUserId) continue;
    createStudentNotification({
      studentId: r.student_id,
      category: payload.category,
      title: payload.title,
      message: payload.message,
      linkTab: payload.linkTab,
      cohortId,
      referenceId: payload.referenceId
    });
  }
}

function resolveProtectedAssetPath(rawUrl: string): string | null {
  if (!rawUrl.startsWith('/assets/aistudio/')) return null;
  const rel = rawUrl.replace(/^\/+/, '');
  for (const root of ['public', 'dist']) {
    const baseDir = path.resolve(process.cwd(), root, 'assets', 'aistudio');
    const resolvedPath = path.resolve(process.cwd(), root, rel);
    if (resolvedPath.startsWith(baseDir + path.sep) && fs.existsSync(resolvedPath)) {
      return resolvedPath;
    }
  }
  return null;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'IVED-LMS' });
});

// ==================== AUTH & FIRST-RUN SETUP ====================
app.get('/api/auth/status', (_req, res) => {
  res.json({
    needsInitialSetup: isInitialSetupRequired(),
    hasAsaasKey: Boolean((process.env.ASAAS_API_KEY || '').trim()),
    directorName: getSetting('director_name', 'Dr. Prof. Elias dos Santos Castro'),
    directorTitle: getSetting('director_title', 'Diretor Acadêmico — IVED')
  });
});

app.post('/api/auth/setup', (req, res) => {
  if (!isInitialSetupRequired()) {
    res.status(403).json({ error: 'A configuração inicial já foi concluída.' });
    return;
  }

  const password = String(req.body?.password || '');
  const adminEmail = String(req.body?.adminEmail || 'secretaria@ived.edu.br').trim().toLowerCase();
  const applyToDemoProfiles = req.body?.applyToDemoProfiles !== false;

  if (password.length < 6) {
    res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
    return;
  }

  const adminRow = db.prepare("SELECT * FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1").get() as any;
  if (!adminRow) {
    res.status(500).json({ error: 'Registro administrativo base não encontrado.' });
    return;
  }

  const hashed = hashPassword(password);
  db.prepare('UPDATE users SET email = ?, password_hash = ? WHERE id = ?').run(adminEmail, hashed, adminRow.id);

  if (applyToDemoProfiles) {
    db.prepare('UPDATE users SET password_hash = ? WHERE password_hash IS NULL').run(hashed);
  }

  const updated = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(adminRow.id) as {
    id: number;
    name: string;
    email: string;
    role: UserRole;
  };
  const token = createToken(updated);
  res.json({ token, user: updated });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    res.status(400).json({ error: 'Informe e-mail e senha.' });
    return;
  }

  const userRow = db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(email) as any;
  if (!userRow) {
    res.status(401).json({ error: 'Credenciais inválidas.' });
    return;
  }

  const envAdminPass = (process.env.IVED_ADMIN_PASSCODE || '').trim();
  let valid = false;

  if (userRow.role === 'admin' && envAdminPass.length > 0) {
    const a = Buffer.from(password);
    const b = Buffer.from(envAdminPass);
    valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  if (!valid && userRow.password_hash) {
    valid = verifyPassword(password, userRow.password_hash);
  }

  if (!valid) {
    res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    return;
  }

  const authUser = {
    id: userRow.id as number,
    name: userRow.name as string,
    email: userRow.email as string,
    role: userRow.role as UserRole
  };
  const token = createToken(authUser);
  res.json({ token, user: authUser });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const full = db
    .prepare('SELECT id, name, email, role, cpf, rg, birth_date, address, phone, specialty, created_at FROM users WHERE id = ?')
    .get(req.user!.id);
  res.json({ user: full });
});

// ==================== PUBLIC CATALOG & VERIFY & ENROLL ====================
app.get('/api/public/catalog', (_req, res) => {
  const courses = db.prepare('SELECT * FROM courses WHERE active = 1 ORDER BY id ASC').all() as any[];
  const cohorts = db
    .prepare("SELECT * FROM cohorts WHERE status IN ('aberta', 'em_andamento') ORDER BY start_date ASC")
    .all() as any[];
  const disciplines = db
    .prepare(
      `SELECT d.*, u.name as professor_name
       FROM disciplines d
       JOIN users u ON u.id = d.professor_id
       ORDER BY d.id ASC`
    )
    .all() as any[];
  const modules = db
    .prepare(
      `SELECT m.id, m.title, m.order_index, m.workload_hours, m.summary,
              d.course_id, d.title as discipline_title,
              (SELECT COUNT(*) FROM lessons l WHERE l.module_id = m.id) as lesson_count
       FROM modules m
       JOIN disciplines d ON d.id = m.discipline_id
       ORDER BY d.id ASC, m.order_index ASC, m.id ASC`
    )
    .all() as any[];

  const enriched = courses.map((course) => ({
    ...course,
    modules: modules.filter((m) => m.course_id === course.id),
    cohorts: cohorts
      .filter((c) => c.course_id === course.id)
      .map((c) => ({
        ...c,
        disciplines: disciplines.filter((d) => d.cohort_id === c.id)
      }))
  }));

  res.json({ courses: enriched });
});

app.get('/api/public/verify/:hash', (req, res) => {
  const hash = String(req.params.hash || '').trim().toUpperCase();
  if (!hash) {
    res.status(400).json({ error: 'Código de verificação inválido.' });
    return;
  }
  const doc = db
    .prepare(
      `SELECT d.id, d.doc_type, d.verification_hash, d.snapshot_json, d.issued_by, d.approved, d.issued_at
       FROM issued_documents d
       WHERE UPPER(d.verification_hash) = ?`
    )
    .get(hash) as any;

  if (!doc || !doc.approved) {
    res.status(404).json({ valid: false, error: 'Documento não encontrado ou ainda pendente de homologação.' });
    return;
  }

  const parsedSnap = JSON.parse(doc.snapshot_json);
  if (!parsedSnap.directorName || parsedSnap.directorName === 'Prof. Dr. Henrique Valadares') {
    parsedSnap.directorName = getSetting('director_name', 'Dr. Prof. Elias dos Santos Castro');
  }
  if (!parsedSnap.directorTitle) {
    parsedSnap.directorTitle = getSetting('director_title', 'Diretor Acadêmico — IVED');
  }

  res.json({
    valid: true,
    document: {
      ...doc,
      snapshot: parsedSnap
    }
  });
});

app.post('/api/public/contact', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const phone = String(req.body?.phone || '').trim();
  const subjectCategory = String(req.body?.subjectCategory || '').trim();
  const courseInterest = String(req.body?.courseInterest || '').trim();
  const message = String(req.body?.message || '').trim();

  const allowedSubjects = [
    'Dúvidas sobre Cursos',
    'Matrícula e Pagamento',
    'Secretaria Acadêmica',
    'Parcerias / Igrejas',
    'Outros'
  ];

  if (name.length < 2 || name.length > 120) {
    res.status(400).json({ error: 'Informe seu nome completo (entre 2 e 120 caracteres).' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    res.status(400).json({ error: 'Informe um endereço de e-mail válido para retorno.' });
    return;
  }
  if (phone.length > 40) {
    res.status(400).json({ error: 'Telefone informado excede o limite permitido.' });
    return;
  }
  if (!allowedSubjects.includes(subjectCategory)) {
    res.status(400).json({ error: 'Selecione um assunto válido.' });
    return;
  }
  if (courseInterest.length > 160) {
    res.status(400).json({ error: 'Curso de interesse inválido.' });
    return;
  }
  if (message.length < 10 || message.length > 2000) {
    res.status(400).json({ error: 'Escreva sua mensagem (entre 10 e 2000 caracteres).' });
    return;
  }

  const protocolCode = `IVED-CONT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  db.prepare(
    `INSERT INTO public_contact_messages (
      protocol_code, name, email, phone, subject_category, course_interest, message
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(protocolCode, name, email, phone || null, subjectCategory, courseInterest || null, message);

  res.status(201).json({
    ok: true,
    protocolCode,
    message: `Mensagem registrada sob o protocolo ${protocolCode}. Nossa Secretaria responderá para ${email}.`
  });
});

app.post('/api/public/enroll', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      cpf,
      rg,
      birthDate,
      address,
      phone,
      documentFileName,
      cohortId,
      paymentMode,
      billingType,
      cardInstallments,
      card
    } = req.body || {};

    if (!name || !email || !password || !cpf || !rg || !birthDate || !address || !phone || !cohortId) {
      res.status(400).json({ error: 'Preencha todos os dados pessoais e acadêmicos obrigatórios.' });
      return;
    }

    const cpfDigits = String(cpf).replace(/\D/g, '');
    if (cpfDigits.length !== 11) {
      res.status(400).json({ error: 'CPF inválido. Informe os 11 dígitos do CPF.' });
      return;
    }

    if (String(password).length < 6) {
      res.status(400).json({ error: 'Crie uma senha de acesso com pelo menos 6 caracteres.' });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const existingEmail = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(cleanEmail);
    if (existingEmail) {
      res.status(409).json({ error: 'Já existe uma conta cadastrada com este e-mail. Faça login no Portal Acadêmico.' });
      return;
    }

    const cohort = db.prepare('SELECT * FROM cohorts WHERE id = ?').get(Number(cohortId)) as any;
    if (!cohort || cohort.status === 'encerrada') {
      res.status(404).json({ error: 'Turma selecionada não está disponível para matrícula.' });
      return;
    }

    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(cohort.course_id) as any;
    if (!course) {
      res.status(404).json({ error: 'Curso não encontrado.' });
      return;
    }

    const bType: AsaasBillingType = ['PIX', 'BOLETO', 'DEBIT_CARD', 'CREDIT_CARD'].includes(billingType)
      ? billingType
      : 'PIX';
    // DEBIT_CARD is always single charge; CREDIT_CARD with >1 installments also uses paymentMode 'unico' (parcelado no cartão)
    const parsedCardInstallments =
      bType === 'CREDIT_CARD' ? Math.min(5, Math.max(1, Math.round(Number(cardInstallments || 1)))) : 1;

    const mode: 'unico' | 'recorrente' =
      bType === 'DEBIT_CARD' || parsedCardInstallments > 1 || (paymentMode === 'unico' && course.allows_single_payment)
        ? 'unico'
        : 'recorrente';

    // Validate card payload before creating DB user/enrollment so mistyped cards never leave orphan accounts
    if ((bType === 'CREDIT_CARD' || bType === 'DEBIT_CARD') && card) {
      try {
        validateAndMaskCard({ ...card, remoteIp: req.ip });
      } catch (cardErr: any) {
        res.status(400).json({ error: cardErr?.message || 'Dados do cartão inválidos.' });
        return;
      }
    }

    const hashed = hashPassword(String(password));
    const userRes = db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, cpf, rg, birth_date, address, phone, document_file_name)
         VALUES (?, ?, ?, 'aluno', ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(name).trim(),
        cleanEmail,
        hashed,
        String(cpf).trim(),
        String(rg).trim(),
        String(birthDate).trim(),
        String(address).trim(),
        String(phone).trim(),
        documentFileName ? String(documentFileName).trim() : 'documento_identidade.pdf'
      );

    const studentId = userRes.lastInsertRowid as number;

    const enrRes = db
      .prepare(
        `INSERT INTO enrollments (student_id, cohort_id, payment_mode, status, financial_blocked)
         VALUES (?, ?, ?, 'ativa', 0)`
      )
      .run(studentId, cohort.id, mode);
    const enrollmentId = enrRes.lastInsertRowid as number;

    // Seed discipline_records for all disciplines in this cohort
    const cohortDisciplines = db.prepare('SELECT id FROM disciplines WHERE cohort_id = ?').all(cohort.id) as Array<{ id: number }>;
    const insertRec = db.prepare(
      `INSERT INTO discipline_records (student_id, discipline_id, attendance_pct, final_grade, status)
       VALUES (?, ?, 100, 0, 'Cursando')`
    );
    for (const d of cohortDisciplines) {
      insertRec.run(studentId, d.id);
    }

    const amountCents =
      mode === 'unico'
        ? course.total_price_cents
        : Math.round(course.total_price_cents / Math.max(1, course.installment_count));

    const dueDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const totalInst = mode === 'unico' ? 1 : Math.max(1, Number(course.installment_count || 6));
    const desc =
      mode === 'unico'
        ? bType === 'CREDIT_CARD' && parsedCardInstallments > 1
          ? `Parcelamento Cartão ${parsedCardInstallments}x — Curso Livre em ${course.title}`
          : bType === 'DEBIT_CARD'
            ? `Pagamento Cartão de Débito — Curso Livre em ${course.title}`
            : `Pagamento Único — Curso Livre em ${course.title}`
        : `Mensalidade 01/${String(totalInst).padStart(2, '0')} — Curso Livre em ${course.title}`;

    const fatRes = db
      .prepare(
        `INSERT INTO faturas (
          enrollment_id, student_id, course_id, description, installment_number, total_installments,
          amount_cents, due_date, billing_type, payment_mode, card_installments, status
        ) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, 'PENDING')`
      )
      .run(
        enrollmentId,
        studentId,
        course.id,
        desc,
        totalInst,
        amountCents,
        dueDate,
        bType,
        mode,
        parsedCardInstallments
      );

    const faturaId = fatRes.lastInsertRowid as number;

    const checkout = await createAsaasCheckout({
      faturaId,
      studentName: String(name).trim(),
      studentEmail: cleanEmail,
      studentCpf: String(cpf).trim(),
      studentPhone: String(phone).trim(),
      studentAddress: String(address).trim(),
      amountCents,
      dueDate,
      description: desc,
      billingType: bType,
      paymentMode: mode,
      totalInstallments: totalInst,
      cardInstallments: parsedCardInstallments,
      cardData: card ? { ...card, remoteIp: req.ip } : null
    });

    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE faturas SET
        status = ?,
        paid_at = ?,
        card_installments = ?,
        card_last4 = ?,
        card_brand = ?,
        card_holder_name = ?,
        asaas_customer_id = ?,
        asaas_payment_id = ?,
        asaas_subscription_id = ?,
        asaas_invoice_url = ?,
        pix_qr_code_base64 = ?,
        pix_copy_paste = ?,
        boleto_digitable_line = ?,
        last_webhook_event = ?,
        last_webhook_at = ?
       WHERE id = ?`
    ).run(
      checkout.status,
      checkout.paidAt,
      checkout.cardInstallments,
      checkout.cardLast4,
      checkout.cardBrand,
      checkout.cardHolderName,
      checkout.asaasCustomerId,
      checkout.asaasPaymentId,
      checkout.asaasSubscriptionId,
      checkout.asaasInvoiceUrl,
      checkout.pixQrCodeBase64,
      checkout.pixCopyPaste,
      checkout.boletoDigitableLine,
      checkout.status === 'CONFIRMED' ? 'PAYMENT_CONFIRMED' : 'PAYMENT_CREATED',
      nowIso,
      faturaId
    );

    if (checkout.status === 'CONFIRMED') {
      db.prepare(
        `INSERT INTO webhook_logs (event_type, asaas_payment_id, asaas_subscription_id, payload_summary, processed_ok, received_at)
         VALUES ('PAYMENT_CONFIRMED', ?, ?, ?, 1, ?)`
      ).run(
        checkout.asaasPaymentId,
        checkout.asaasSubscriptionId,
        `Matrícula #${enrollmentId} (${course.title}) confirmada via ${bType}${checkout.cardLast4 ? ` (${checkout.cardBrand} •••• ${checkout.cardLast4})` : ''}`,
        nowIso
      );
    }

    const fatura = db
      .prepare(
        `SELECT f.*, cr.title as course_title, cr.area
         FROM faturas f JOIN courses cr ON cr.id = f.course_id
         WHERE f.id = ?`
      )
      .get(faturaId);
    const authUser = { id: studentId, name: String(name).trim(), email: cleanEmail, role: 'aluno' as UserRole };
    const token = createToken(authUser);

    recordAuditLog({
      actor: authUser,
      category: 'aluno',
      action: 'MATRICULA_REALIZADA',
      entityType: 'enrollment',
      entityId: enrollmentId,
      targetStudentId: studentId,
      summary: `Nova matrícula realizada por ${authUser.name} no curso "${course.title}" (Turma #${cohortId}).`,
      metadata: { cohortId, courseTitle: course.title, billingType: bType, paymentMode: mode }
    });

    res.status(201).json({ token, user: authUser, enrollmentId, fatura });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao processar matrícula.' });
  }
});

// ==================== STUDENT PORTAL ====================
function syncLessonAutoCompletion(studentId: number, lessonId: number): boolean {
  const lp = db
    .prepare('SELECT id, completed, video_watched FROM lesson_progress WHERE student_id = ? AND lesson_id = ?')
    .get(studentId, lessonId) as { id: number; completed: number; video_watched: number } | undefined;

  if (!lp) return false;

  const videoWatched = lp.video_watched === 1 || lp.completed === 1;
  if (!videoWatched) return false;

  const attStats = db
    .prepare(
      `SELECT COUNT(la.id) as total,
              COUNT(ap.id) as accessed
       FROM lesson_attachments la
       LEFT JOIN attachment_progress ap ON ap.attachment_id = la.id AND ap.student_id = ?
       WHERE la.lesson_id = ?`
    )
    .get(studentId, lessonId) as { total: number; accessed: number } | undefined;

  const totalAtt = Number(attStats?.total || 0);
  const accessedAtt = Number(attStats?.accessed || 0);
  const allDone = videoWatched && accessedAtt >= totalAtt;

  if (allDone && lp.completed !== 1) {
    db.prepare("UPDATE lesson_progress SET completed = 1, completed_at = datetime('now') WHERE id = ?").run(lp.id);
  }

  return lp.completed === 1 || allDone;
}

function computeCohortModuleProgress(studentId: number, cohortId: number, bypassSequenceLock = false) {
  const minPassingGrade = Number(getSetting('min_passing_grade', '7.0'));
  const moduleRows = db
    .prepare(
      `SELECT m.id, m.title, m.order_index, m.workload_hours, m.summary, m.didactic_content,
              d.id as discipline_id, d.title as discipline_title
       FROM modules m
       JOIN disciplines d ON d.id = m.discipline_id
       WHERE d.cohort_id = ?
       ORDER BY d.id ASC, m.order_index ASC, m.id ASC`
    )
    .all(cohortId) as Array<{
    id: number;
    title: string;
    order_index: number;
    workload_hours: number;
    summary: string;
    didactic_content: string;
    discipline_id: number;
    discipline_title: string;
  }>;

  const modules: any[] = [];

  for (let idx = 0; idx < moduleRows.length; idx++) {
    const mod = moduleRows[idx];

    const videoStats = db
      .prepare(
        `SELECT COUNT(l.id) as total_videos,
                SUM(CASE WHEN lp.video_watched = 1 OR lp.completed = 1 THEN 1 ELSE 0 END) as watched_videos
         FROM lessons l
         LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.student_id = ?
         WHERE l.module_id = ?`
      )
      .get(studentId, mod.id) as { total_videos: number; watched_videos: number | null } | undefined;

    const materialStats = db
      .prepare(
        `SELECT COUNT(la.id) as total_materials,
                COUNT(ap.id) as accessed_materials
         FROM lesson_attachments la
         JOIN lessons l ON l.id = la.lesson_id
         LEFT JOIN attachment_progress ap ON ap.attachment_id = la.id AND ap.student_id = ?
         WHERE l.module_id = ? AND COALESCE(la.is_bonus, 0) = 0`
      )
      .get(studentId, mod.id) as { total_materials: number; accessed_materials: number } | undefined;

    const bonusStats = db
      .prepare(
        `SELECT COUNT(la.id) as total_bonus
         FROM lesson_attachments la
         JOIN lessons l ON l.id = la.lesson_id
         WHERE l.module_id = ? AND COALESCE(la.is_bonus, 0) = 1`
      )
      .get(mod.id) as { total_bonus: number } | undefined;

    const readRow = db
      .prepare('SELECT read_at, downloaded_pdf FROM module_material_reads WHERE student_id = ? AND module_id = ?')
      .get(studentId, mod.id) as { read_at: string; downloaded_pdf: number } | undefined;

    const examRow = db
      .prepare(
        `SELECT a.id as assessment_id, a.title as assessment_title, a.max_score, a.generated_by_ai,
                s.id as submission_id, s.total_score, s.status as submission_status,
                s.attempts_count, s.submitted_at, s.ai_feedback, s.graded_by
         FROM assessments a
         LEFT JOIN assessment_submissions s ON s.assessment_id = a.id AND s.student_id = ?
         WHERE a.module_id = ? AND a.assessment_kind = 'module_exam'
         ORDER BY a.id ASC
         LIMIT 1`
      )
      .get(studentId, mod.id) as
      | {
          assessment_id: number;
          assessment_title: string;
          max_score: number;
          generated_by_ai: number;
          submission_id: number | null;
          total_score: number | null;
          submission_status: string | null;
          attempts_count: number | null;
          submitted_at: string | null;
          ai_feedback: string | null;
          graded_by: string | null;
        }
      | undefined;

    const totalVideos = Number(videoStats?.total_videos || 0);
    const watchedVideos = Number(videoStats?.watched_videos || 0);
    const videosWatched = totalVideos === 0 || watchedVideos >= totalVideos;

    const totalMaterials = Number(materialStats?.total_materials || 0);
    const accessedMaterials = Number(materialStats?.accessed_materials || 0);
    const materialRead = Boolean(readRow) || (totalMaterials > 0 && accessedMaterials >= totalMaterials && !(mod.didactic_content || '').trim());

    const examId = examRow?.assessment_id ?? null;
    const examSubmitted = Boolean(examRow?.submission_id);
    const moduleScore =
      examRow && examRow.total_score !== null && examRow.total_score !== undefined
        ? Number(examRow.total_score)
        : null;
    const examPassed = moduleScore !== null && moduleScore >= minPassingGrade;

    // Strict 3 mandatory steps per module: 1) Read didactic material, 2) Watch module videos, 3) Submit module 10-question exam
    const completed = materialRead && videosWatched && (!examId || examSubmitted);

    let progressPct = 0;
    if (materialRead) progressPct += 33;
    if (videosWatched) progressPct += 34;
    if (examSubmitted) progressPct += 33;

    const prevMod = idx > 0 ? modules[idx - 1] : null;
    const isLocked = Boolean(prevMod && !bypassSequenceLock && !prevMod.completed);
    const lockReasons: string[] = [];
    if (isLocked && prevMod) {
      if (!prevMod.materialRead) {
        lockReasons.push(`Ler/concluir o material didático de "${prevMod.title}"`);
      }
      if (!prevMod.videosWatched) {
        lockReasons.push(`Assistir às videoaulas de "${prevMod.title}" (${prevMod.watchedVideos}/${prevMod.totalVideos})`);
      }
      if (prevMod.examId && !prevMod.examSubmitted) {
        lockReasons.push(`Submeter a avaliação objetiva de "${prevMod.title}" (10 questões)`);
      }
    }

    modules.push({
      id: mod.id,
      globalOrder: idx + 1,
      title: mod.title,
      workloadHours: Number(mod.workload_hours || 4),
      summary: mod.summary || '',
      disciplineId: mod.discipline_id,
      disciplineTitle: mod.discipline_title,
      totalVideos,
      watchedVideos,
      videosWatched,
      totalMaterials,
      accessedMaterials,
      materialRead,
      downloadedPdf: Boolean(readRow?.downloaded_pdf),
      materialReadAt: readRow?.read_at || null,
      hasBonusMaterials: Number(bonusStats?.total_bonus || 0) > 0,
      examId,
      examTitle: examRow?.assessment_title || null,
      examSubmitted,
      moduleScore,
      examPassed,
      examAttempts: examRow?.attempts_count ?? 0,
      examSubmittedAt: examRow?.submitted_at || null,
      totalUnits: 3,
      completedUnits: (materialRead ? 1 : 0) + (videosWatched ? 1 : 0) + (examSubmitted ? 1 : 0),
      progressPct,
      completed,
      isLocked,
      lockReasons
    });
  }

  const totalModules = modules.length;
  const completedModules = modules.filter((m) => m.completed).length;
  const modulesCompletionPct = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;

  const totalVideos = modules.reduce((acc, m) => acc + m.totalVideos, 0);
  const watchedVideos = modules.reduce((acc, m) => acc + m.watchedVideos, 0);
  const totalMaterials = modules.reduce((acc, m) => acc + m.totalMaterials, 0);
  const accessedMaterials = modules.reduce((acc, m) => acc + m.accessedMaterials, 0);
  const totalReads = modules.filter((m) => m.materialRead).length;
  const completedExamsCount = modules.filter((m) => m.examSubmitted).length;

  const sumScores = modules.reduce((acc, m) => acc + (m.moduleScore !== null ? Number(m.moduleScore) : 0), 0);
  const finalAverage = totalModules > 0 ? Number((sumScores / totalModules).toFixed(2)) : 0;
  const submittedModules = modules.filter((m) => m.moduleScore !== null);
  const partialAverage =
    submittedModules.length > 0
      ? Number(
          (
            submittedModules.reduce((acc, m) => acc + Number(m.moduleScore || 0), 0) / submittedModules.length
          ).toFixed(2)
        )
      : null;

  const totalUnits = totalModules * 3;
  const completedUnits = modules.reduce((acc, m) => acc + m.completedUnits, 0);
  const overallActivityPct = totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;

  const all8ModulesCompleted =
    totalModules > 0 && completedModules === totalModules && completedExamsCount === totalModules;
  const activeModule = modules.find((m) => !m.completed && !m.isLocked) || modules[modules.length - 1] || null;

  return {
    totalModules,
    completedModules,
    modulesCompletionPct,
    watchedVideos,
    totalVideos,
    accessedMaterials,
    totalMaterials,
    totalReads,
    completedExamsCount,
    partialAverage,
    finalAverage,
    minPassingGrade,
    all8ModulesCompleted,
    certificateEligibleByGrades: all8ModulesCompleted && finalAverage >= minPassingGrade,
    activeModuleTitle: activeModule?.title || null,
    overallActivityPct,
    modules
  };
}

function verifyModuleUnlockedForUser(
  user: { id: number; role: UserRole },
  cohortId: number,
  moduleId: number
): MaterialAccessResult & { lockReasons?: string[]; lockedBySequence?: boolean } {
  if (user.role === 'admin' || user.role === 'professor') {
    return { ok: true };
  }
  const modProgress = computeCohortModuleProgress(user.id, cohortId, false);
  const target = modProgress.modules.find((m) => m.id === moduleId);
  if (target && target.isLocked) {
    return {
      ok: false,
      status: 403,
      lockedBySequence: true,
      lockReasons: target.lockReasons,
      error: `Módulo bloqueado pela progressão sequencial. Conclua primeiro o módulo anterior: ${target.lockReasons.join(' · ')}.`
    };
  }
  return { ok: true };
}

function verifyLessonModuleUnlocked(
  user: { id: number; role: UserRole },
  lessonId: number
): MaterialAccessResult & { lockReasons?: string[]; lockedBySequence?: boolean } {
  const row = db
    .prepare(
      `SELECT l.module_id, d.cohort_id
       FROM lessons l
       JOIN modules m ON m.id = l.module_id
       JOIN disciplines d ON d.id = m.discipline_id
       WHERE l.id = ?`
    )
    .get(lessonId) as { module_id: number; cohort_id: number } | undefined;

  if (!row) return { ok: false, status: 404, error: 'Aula não encontrada.' };
  return verifyModuleUnlockedForUser(user, row.cohort_id, row.module_id);
}

app.get('/api/student/dashboard', requireAuth, requireRole('aluno', 'admin'), async (req, res) => {
  const studentId = req.user!.id;
  const bypassLock = req.user!.role === 'admin';
  const enrollments = db
    .prepare(
      `SELECT e.*, c.name as cohort_name, c.start_date, c.end_date, c.status as cohort_status,
              cr.id as course_id, cr.title as course_title, cr.area, cr.modality, cr.workload_hours,
              cr.cover_image, cr.total_price_cents, cr.installment_count, cr.allows_recurring
       FROM enrollments e
       JOIN cohorts c ON c.id = e.cohort_id
       JOIN courses cr ON cr.id = c.course_id
       WHERE e.student_id = ?
       ORDER BY e.enrolled_at DESC`
    )
    .all(studentId) as any[];

  const blockOnOverdue = getSetting('block_on_overdue', 'true') === 'true';

  const enrichedEnrollments = enrollments.map((enr) => {
    const lessons = db
      .prepare(
        `SELECT l.id, l.title, l.duration_minutes, d.title as discipline_title, m.id as module_id, m.title as module_title,
                CASE WHEN lp.completed = 1 THEN 1 ELSE 0 END as completed
         FROM lessons l
         JOIN modules m ON m.id = l.module_id
         JOIN disciplines d ON d.id = m.discipline_id
         LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.student_id = ?
         WHERE d.cohort_id = ?
         ORDER BY d.id ASC, m.order_index ASC, l.order_index ASC`
      )
      .all(studentId, enr.cohort_id) as any[];

    const completedCount = lessons.filter((l) => l.completed === 1).length;
    const moduleProgress = computeCohortModuleProgress(studentId, enr.cohort_id, bypassLock);
    const progressPct = moduleProgress.modulesCompletionPct;
    const isBlocked = blockOnOverdue && enr.financial_blocked === 1;
    const isActiveAccess = enr.status === 'ativa' && !isBlocked;
    const unlockedModuleIds = new Set(moduleProgress.modules.filter((m) => !m.isLocked).map((m) => m.id));
    const nextLesson = isActiveAccess
      ? lessons.find((l) => unlockedModuleIds.has(l.module_id) && l.completed === 0) ||
        lessons.find((l) => unlockedModuleIds.has(l.module_id)) ||
        lessons[0] ||
        null
      : null;

    return {
      ...enr,
      totalLessons: lessons.length,
      completedLessons: completedCount,
      progressPct,
      totalModules: moduleProgress.totalModules,
      completedModules: moduleProgress.completedModules,
      modulesCompletionPct: moduleProgress.modulesCompletionPct,
      watchedVideos: moduleProgress.watchedVideos,
      totalVideos: moduleProgress.totalVideos,
      accessedMaterials: moduleProgress.accessedMaterials,
      totalMaterials: moduleProgress.totalMaterials,
      totalReads: moduleProgress.totalReads,
      completedExamsCount: moduleProgress.completedExamsCount,
      partialAverage: moduleProgress.partialAverage,
      finalAverage: moduleProgress.finalAverage,
      all8ModulesCompleted: moduleProgress.all8ModulesCompleted,
      certificateEligibleByGrades: moduleProgress.certificateEligibleByGrades,
      activeModuleTitle: moduleProgress.activeModuleTitle,
      overallActivityPct: moduleProgress.overallActivityPct,
      modules: moduleProgress.modules,
      nextLesson,
      isBlocked
    };
  });

  const minPassingGrade = Number(getSetting('min_passing_grade', '7.0'));
  const rawUpcomingAssessments = db
    .prepare(
      `SELECT a.*, m.title as module_title, m.order_index as module_order,
              d.title as discipline_title, d.cohort_id, cr.title as course_title,
              (SELECT COUNT(*) FROM assessment_questions aq WHERE aq.assessment_id = a.id) as question_count,
              s.id as submission_id, s.status as submission_status, s.total_score, s.attempts_count,
              s.ai_feedback, s.graded_by
       FROM assessments a
       JOIN disciplines d ON d.id = a.discipline_id
       JOIN courses cr ON cr.id = d.course_id
       LEFT JOIN modules m ON m.id = a.module_id
       JOIN enrollments e ON e.cohort_id = d.cohort_id AND e.student_id = ?
       LEFT JOIN assessment_submissions s ON s.assessment_id = a.id AND s.student_id = ?
       ORDER BY d.cohort_id ASC, d.id ASC, COALESCE(m.order_index, 99) ASC, a.id ASC`
    )
    .all(studentId, studentId) as any[];

  const enrollmentByCohort = new Map<number, any>(enrichedEnrollments.map((enr) => [enr.cohort_id, enr]));
  const upcomingAssessments = rawUpcomingAssessments.map((ass) => {
    const enr = enrollmentByCohort.get(ass.cohort_id);
    const totalModules = Number(enr?.totalModules || 0);
    const completedModules = Number(enr?.completedModules || 0);
    const modulesCompletionPct = Number(enr?.modulesCompletionPct || 0);
    const modStat = ass.module_id
      ? (enr?.modules || []).find((m: any) => m.id === ass.module_id)
      : null;

    let isUnlocked = Boolean(enr && !enr.isBlocked && enr.status === 'ativa');
    let lockReasons: string[] = [];
    if (ass.assessment_kind === 'course_final') {
      isUnlocked = isUnlocked && totalModules > 0 && modulesCompletionPct === 100;
      if (!isUnlocked && enr && !enr.isBlocked) {
        lockReasons = [`Conclua todos os ${totalModules} módulos do curso (${completedModules}/${totalModules}).`];
      }
    } else if (ass.assessment_kind === 'module_exam' && modStat) {
      isUnlocked = isUnlocked && !modStat.isLocked;
      lockReasons = modStat.lockReasons || [];
    }

    return {
      ...ass,
      module_global_order: modStat?.globalOrder ?? null,
      totalModules,
      completedModules,
      modulesCompletionPct,
      minPassingGrade,
      isUnlocked,
      lockReasons
    };
  });

  const grades = db
    .prepare(
      `SELECT dr.*, d.title as discipline_title, d.workload_hours, d.cohort_id, u.name as professor_name
       FROM discipline_records dr
       JOIN disciplines d ON d.id = dr.discipline_id
       JOIN users u ON u.id = d.professor_id
       WHERE dr.student_id = ?`
    )
    .all(studentId);

  const rawInvoices = db
    .prepare(
      `SELECT f.*, cr.title as course_title, cr.area
       FROM faturas f
       JOIN courses cr ON cr.id = f.course_id
       WHERE f.student_id = ?
       ORDER BY f.due_date ASC, f.installment_number ASC`
    )
    .all(studentId) as any[];

  const invoices = await Promise.all(rawInvoices.map((inv) => ensureFaturaPixQr(inv)));

  const documents = db
    .prepare('SELECT * FROM issued_documents WHERE student_id = ? ORDER BY issued_at DESC')
    .all(studentId);

  const unreadNotificationsCount = (
    db
      .prepare('SELECT COUNT(*) as cnt FROM student_notifications WHERE student_id = ? AND is_read = 0')
      .get(studentId) as { cnt: number }
  ).cnt;

  res.json({
    enrollments: enrichedEnrollments,
    upcomingAssessments,
    grades,
    invoices,
    documents,
    unreadNotificationsCount
  });
});

// ==================== STUDENT NOTIFICATIONS ====================
app.get('/api/student/notifications', requireAuth, requireRole('aluno', 'admin'), (req, res) => {
  const studentId = req.user!.id;
  const notifications = db
    .prepare(
      `SELECT n.*, c.name as cohort_name
       FROM student_notifications n
       LEFT JOIN cohorts c ON c.id = n.cohort_id
       WHERE n.student_id = ?
       ORDER BY n.is_read ASC, n.created_at DESC, n.id DESC
       LIMIT 60`
    )
    .all(studentId) as any[];

  const unreadCount = notifications.filter((n) => n.is_read === 0).length;
  res.json({ notifications, unreadCount });
});

app.post('/api/student/notifications/read-all', requireAuth, requireRole('aluno', 'admin'), (req, res) => {
  db.prepare('UPDATE student_notifications SET is_read = 1 WHERE student_id = ? AND is_read = 0').run(req.user!.id);
  res.json({ ok: true, unreadCount: 0 });
});

app.post('/api/student/notifications/:id/read', requireAuth, requireRole('aluno', 'admin'), (req, res) => {
  const notifId = Number(req.params.id);
  if (!Number.isInteger(notifId) || notifId <= 0) {
    res.status(400).json({ error: 'Notificação inválida.' });
    return;
  }

  const result = db
    .prepare('UPDATE student_notifications SET is_read = 1 WHERE id = ? AND student_id = ?')
    .run(notifId, req.user!.id);

  if (result.changes === 0) {
    res.status(404).json({ error: 'Notificação não encontrada.' });
    return;
  }

  const unreadCount = (
    db
      .prepare('SELECT COUNT(*) as cnt FROM student_notifications WHERE student_id = ? AND is_read = 0')
      .get(req.user!.id) as { cnt: number }
  ).cnt;

  res.json({ ok: true, unreadCount });
});

app.get('/api/student/classroom/:cohortId', requireAuth, requireRole('aluno', 'professor', 'admin'), (req, res) => {
  const cohortId = Number(req.params.cohortId);
  const userId = req.user!.id;

  const access = verifyUserCanAccessCohort(req.user!, cohortId);
  if (!access.ok) {
    res.status(access.status).json({
      error: access.error,
      ...(access.financialBlocked ? { financialBlocked: true } : {})
    });
    return;
  }

  const cohort = db
    .prepare(
      `SELECT c.*, cr.title as course_title, cr.area, cr.modality, cr.workload_hours
       FROM cohorts c JOIN courses cr ON cr.id = c.course_id WHERE c.id = ?`
    )
    .get(cohortId) as any;

  if (!cohort) {
    res.status(404).json({ error: 'Turma não encontrada.' });
    return;
  }

  const disciplines = db
    .prepare(
      `SELECT d.*, u.name as professor_name, u.specialty as professor_specialty
       FROM disciplines d JOIN users u ON u.id = d.professor_id
       WHERE d.cohort_id = ? ORDER BY d.id ASC`
    )
    .all(cohortId) as any[];

  const bypassLock = req.user!.role !== 'aluno';
  const moduleProgress = computeCohortModuleProgress(userId, cohortId, bypassLock);
  const moduleStatsById = new Map(moduleProgress.modules.map((m) => [m.id, m]));
  const minPassingGrade = Number(getSetting('min_passing_grade', '7.0'));

  const enrichedDisciplines = disciplines.map((disc) => {
    const modules = db
      .prepare('SELECT * FROM modules WHERE discipline_id = ? ORDER BY order_index ASC, id ASC')
      .all(disc.id) as any[];

    const enrichedModules = modules.map((mod) => {
      const modStats = moduleStatsById.get(mod.id) || null;
      const lessons = db
        .prepare(
          `SELECT l.*,
                  CASE WHEN lp.completed = 1 THEN 1 ELSE 0 END as completed,
                  CASE WHEN lp.video_watched = 1 OR lp.completed = 1 THEN 1 ELSE 0 END as video_watched
           FROM lessons l
           LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.student_id = ?
           WHERE l.module_id = ?
           ORDER BY l.order_index ASC, l.id ASC`
        )
        .all(userId, mod.id) as any[];

      const bonusMaterials: any[] = [];
      const lessonsWithAtt = lessons.map((les) => {
        const allAtts = db
          .prepare(
            `SELECT la.*,
                    CASE WHEN ap.id IS NOT NULL THEN 1 ELSE 0 END as accessed
             FROM lesson_attachments la
             LEFT JOIN attachment_progress ap ON ap.attachment_id = la.id AND ap.student_id = ?
             WHERE la.lesson_id = ?`
          )
          .all(userId, les.id) as any[];

        const regularAtts = allAtts.filter((a) => Number(a.is_bonus || 0) === 0);
        for (const b of allAtts.filter((a) => Number(a.is_bonus || 0) === 1)) {
          bonusMaterials.push({ ...b, lesson_title: les.title });
        }
        return { ...les, attachments: regularAtts };
      });

      const moduleExam = db
        .prepare(
          `SELECT a.*,
                  (SELECT COUNT(*) FROM assessment_questions aq WHERE aq.assessment_id = a.id) as question_count,
                  s.id as submission_id, s.status as submission_status, s.total_score,
                  s.auto_score, s.manual_score, s.professor_feedback, s.attempts_count,
                  s.ai_feedback, s.ai_review_json, s.graded_by, s.submitted_at
           FROM assessments a
           LEFT JOIN assessment_submissions s ON s.assessment_id = a.id AND s.student_id = ?
           WHERE a.module_id = ? AND a.assessment_kind = 'module_exam'
           ORDER BY a.id ASC
           LIMIT 1`
        )
        .get(userId, mod.id) as any;

      const forumTopics = queryModuleForumTopics({ moduleId: mod.id });

      return {
        ...mod,
        moduleStats: modStats,
        lessons: lessonsWithAtt,
        bonusMaterials,
        moduleExam: moduleExam
          ? {
              ...moduleExam,
              minPassingGrade,
              isUnlocked: Boolean(!modStats?.isLocked),
              aiReview: moduleExam.ai_review_json ? JSON.parse(moduleExam.ai_review_json) : null
            }
          : null,
        forumTopics
      };
    });

    const assessments = (
      db
        .prepare(
          `SELECT a.*, m.title as module_title, m.order_index as module_order,
                  (SELECT COUNT(*) FROM assessment_questions aq WHERE aq.assessment_id = a.id) as question_count,
                  s.id as submission_id, s.status as submission_status, s.total_score, s.auto_score, s.manual_score, s.professor_feedback, s.attempts_count, s.ai_feedback, s.graded_by
           FROM assessments a
           LEFT JOIN modules m ON m.id = a.module_id
           LEFT JOIN assessment_submissions s ON s.assessment_id = a.id AND s.student_id = ?
           WHERE a.discipline_id = ?
           ORDER BY COALESCE(m.order_index, 99) ASC, a.id ASC`
        )
        .all(userId, disc.id) as any[]
    ).map((ass) => {
      const mStat = ass.module_id ? moduleStatsById.get(ass.module_id) : null;
      return {
        ...ass,
        minPassingGrade,
        isUnlocked:
          ass.assessment_kind === 'course_final'
            ? moduleProgress.totalModules > 0 && moduleProgress.modulesCompletionPct === 100
            : mStat
              ? !mStat.isLocked
              : true
      };
    });

    const record = db
      .prepare('SELECT * FROM discipline_records WHERE student_id = ? AND discipline_id = ?')
      .get(userId, disc.id);

    return {
      ...disc,
      modules: enrichedModules,
      assessments,
      record
    };
  });

  res.json({ cohort, disciplines: enrichedDisciplines, progressSummary: moduleProgress });
});

function normalizeSearchText(input: string): string {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

app.get('/api/student/classroom-search', requireAuth, requireRole('aluno', 'admin'), (req, res) => {
  const rawQuery = String(req.query.q || '').trim();
  const typeFilter = ['all', 'videos', 'materials'].includes(String(req.query.type || 'all'))
    ? (String(req.query.type || 'all') as 'all' | 'videos' | 'materials')
    : 'all';
  const requestedCohortId = req.query.cohortId ? Number(req.query.cohortId) : 0;

  if (rawQuery.length < 2 || rawQuery.length > 120) {
    res.status(400).json({ error: 'Digite ao menos 2 caracteres para pesquisar nos conteúdos.' });
    return;
  }

  const normalizedQuery = normalizeSearchText(rawQuery);
  const terms = normalizedQuery.split(/\s+/).filter(Boolean);
  const matchesAllTerms = (haystack: string): boolean => {
    const norm = normalizeSearchText(haystack);
    return terms.every((t) => norm.includes(t));
  };

  const userId = req.user!.id;
  let candidateCohortIds: number[] = [];
  if (req.user!.role === 'admin') {
    candidateCohortIds = (
      requestedCohortId > 0
        ? db.prepare('SELECT id FROM cohorts WHERE id = ?').all(requestedCohortId)
        : db.prepare('SELECT id FROM cohorts ORDER BY id ASC').all()
    ).map((r: any) => r.id);
  } else {
    candidateCohortIds = (
      requestedCohortId > 0
        ? db.prepare('SELECT cohort_id as id FROM enrollments WHERE student_id = ? AND cohort_id = ?').all(userId, requestedCohortId)
        : db.prepare('SELECT cohort_id as id FROM enrollments WHERE student_id = ?').all(userId)
    ).map((r: any) => r.id);
  }

  const accessibleCohortIds: number[] = [];
  let blockedCohortsCount = 0;
  for (const cid of candidateCohortIds) {
    const access = verifyUserCanAccessCohort(req.user!, cid);
    if (access.ok) {
      accessibleCohortIds.push(cid);
    } else {
      blockedCohortsCount++;
    }
  }

  if (accessibleCohortIds.length === 0) {
    res.json({ query: rawQuery, results: [], blockedCohortsCount });
    return;
  }

  const placeholders = accessibleCohortIds.map(() => '?').join(', ');
  const results: Array<{
    kind: 'video' | 'material';
    score: number;
    cohortId: number;
    cohortName: string;
    courseTitle: string;
    disciplineTitle: string;
    moduleId: number;
    moduleTitle: string;
    lessonId: number;
    lessonTitle: string;
    attachmentId?: number;
    attachmentType?: string;
    attachmentUrl?: string;
    title: string;
    snippet: string;
    durationMinutes?: number;
    videoWatched?: boolean;
    completed?: boolean;
    accessed?: boolean;
  }> = [];

  if (typeFilter === 'all' || typeFilter === 'videos') {
    const lessonRows = db
      .prepare(
        `SELECT l.id as lesson_id, l.title as lesson_title, l.description as lesson_description,
                l.duration_minutes,
                m.id as module_id, m.title as module_title,
                d.title as discipline_title,
                c.id as cohort_id, c.name as cohort_name,
                cr.title as course_title,
                CASE WHEN lp.completed = 1 THEN 1 ELSE 0 END as completed,
                CASE WHEN lp.video_watched = 1 OR lp.completed = 1 THEN 1 ELSE 0 END as video_watched
         FROM lessons l
         JOIN modules m ON m.id = l.module_id
         JOIN disciplines d ON d.id = m.discipline_id
         JOIN cohorts c ON c.id = d.cohort_id
         JOIN courses cr ON cr.id = c.course_id
         LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.student_id = ?
         WHERE c.id IN (${placeholders})
         ORDER BY c.id ASC, d.id ASC, m.order_index ASC, l.order_index ASC`
      )
      .all(userId, ...accessibleCohortIds) as any[];

    for (const row of lessonRows) {
      const combined = `${row.lesson_title} ${row.lesson_description} ${row.module_title} ${row.discipline_title} ${row.course_title}`;
      if (!matchesAllTerms(combined)) continue;

      let score = 1;
      if (matchesAllTerms(row.lesson_title)) score += 4;
      if (matchesAllTerms(row.module_title)) score += 2;
      if (matchesAllTerms(row.lesson_description)) score += 2;

      results.push({
        kind: 'video',
        score,
        cohortId: row.cohort_id,
        cohortName: row.cohort_name,
        courseTitle: row.course_title,
        disciplineTitle: row.discipline_title,
        moduleId: row.module_id,
        moduleTitle: row.module_title,
        lessonId: row.lesson_id,
        lessonTitle: row.lesson_title,
        title: row.lesson_title,
        snippet: row.lesson_description || `${row.module_title} · ${row.discipline_title}`,
        durationMinutes: row.duration_minutes,
        videoWatched: row.video_watched === 1,
        completed: row.completed === 1
      });
    }
  }

  if (typeFilter === 'all' || typeFilter === 'materials') {
    const attachmentRows = db
      .prepare(
        `SELECT la.id as attachment_id, la.title as attachment_title, la.type as attachment_type, la.url as attachment_url,
                l.id as lesson_id, l.title as lesson_title, l.description as lesson_description,
                m.id as module_id, m.title as module_title,
                d.title as discipline_title,
                c.id as cohort_id, c.name as cohort_name,
                cr.title as course_title,
                CASE WHEN ap.id IS NOT NULL THEN 1 ELSE 0 END as accessed
         FROM lesson_attachments la
         JOIN lessons l ON l.id = la.lesson_id
         JOIN modules m ON m.id = l.module_id
         JOIN disciplines d ON d.id = m.discipline_id
         JOIN cohorts c ON c.id = d.cohort_id
         JOIN courses cr ON cr.id = c.course_id
         LEFT JOIN attachment_progress ap ON ap.attachment_id = la.id AND ap.student_id = ?
         WHERE c.id IN (${placeholders})
         ORDER BY c.id ASC, d.id ASC, m.order_index ASC, l.order_index ASC, la.id ASC`
      )
      .all(userId, ...accessibleCohortIds) as any[];

    for (const row of attachmentRows) {
      const combined = `${row.attachment_title} ${row.attachment_type} ${row.lesson_title} ${row.lesson_description} ${row.module_title} ${row.discipline_title} ${row.course_title}`;
      if (!matchesAllTerms(combined)) continue;

      let score = 1;
      if (matchesAllTerms(row.attachment_title)) score += 4;
      if (matchesAllTerms(row.module_title)) score += 2;
      if (matchesAllTerms(row.lesson_title) || matchesAllTerms(row.lesson_description)) score += 2;

      results.push({
        kind: 'material',
        score,
        cohortId: row.cohort_id,
        cohortName: row.cohort_name,
        courseTitle: row.course_title,
        disciplineTitle: row.discipline_title,
        moduleId: row.module_id,
        moduleTitle: row.module_title,
        lessonId: row.lesson_id,
        lessonTitle: row.lesson_title,
        attachmentId: row.attachment_id,
        attachmentType: row.attachment_type,
        attachmentUrl: row.attachment_url,
        title: row.attachment_title,
        snippet: `Vinculado à aula "${row.lesson_title}" — ${row.lesson_description || row.module_title}`,
        accessed: row.accessed === 1
      });
    }
  }

  results.sort((a, b) => b.score - a.score || a.cohortId - b.cohortId || a.moduleId - b.moduleId || a.lessonId - b.lessonId);

  res.json({
    query: rawQuery,
    results: results.slice(0, 40),
    blockedCohortsCount
  });
});

app.get(
  '/api/materials/attachment/:attachmentId',
  requireAuth,
  requireRole('admin', 'professor', 'aluno'),
  (req, res) => {
    const attachmentId = Number(req.params.attachmentId);
    const attachment = db
      .prepare('SELECT * FROM lesson_attachments WHERE id = ?')
      .get(attachmentId) as { id: number; lesson_id: number; title: string; type: string; url: string } | undefined;

    if (!attachment) {
      res.status(404).json({ error: 'Material didático não encontrado.' });
      return;
    }

    const access = verifyUserCanAccessLesson(req.user!, attachment.lesson_id);
    if (!access.ok) {
      res.status(access.status).json({
        error: access.error,
        ...(access.financialBlocked ? { financialBlocked: true } : {})
      });
      return;
    }

    const seqCheck = verifyLessonModuleUnlocked(req.user!, attachment.lesson_id);
    if (!seqCheck.ok) {
      res.status(seqCheck.status).json({
        error: seqCheck.error,
        lockedBySequence: seqCheck.lockedBySequence,
        lockReasons: seqCheck.lockReasons
      });
      return;
    }

    const recordAttachmentAccess = () => {
      if (req.user!.role === 'aluno' || req.user!.role === 'admin') {
        db.prepare(
          `INSERT INTO attachment_progress (student_id, attachment_id, accessed_at)
           VALUES (?, ?, datetime('now'))
           ON CONFLICT(student_id, attachment_id) DO UPDATE SET accessed_at = datetime('now')`
        ).run(req.user!.id, attachment.id);
        syncLessonAutoCompletion(req.user!.id, attachment.lesson_id);

        const modRow = db
          .prepare('SELECT module_id FROM lessons WHERE id = ?')
          .get(attachment.lesson_id) as { module_id: number } | undefined;
        if (modRow && Number((attachment as any).is_bonus || 0) === 0) {
          db.prepare(
            `INSERT INTO module_material_reads (student_id, module_id, read_at, downloaded_pdf)
             VALUES (?, ?, datetime('now'), 1)
             ON CONFLICT(student_id, module_id) DO UPDATE SET downloaded_pdf = 1`
          ).run(req.user!.id, modRow.module_id);
        }
      }
    };

    const rawUrl = String(attachment.url || '').trim();
    if (rawUrl.startsWith('/assets/aistudio/')) {
      const resolvedPath = resolveProtectedAssetPath(rawUrl);
      if (!resolvedPath) {
        res.status(404).json({ error: 'Arquivo da apostila não encontrado no servidor.' });
        return;
      }

      recordAttachmentAccess();
      const safeFilename = `${attachment.title.replace(/[^a-zA-Z0-9À-ÿ _-]/g, '').trim() || 'material-ived'}.pdf`;
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${safeFilename.replace(/"/g, '')}"`);
      res.sendFile(resolvedPath);
      return;
    }

    if (isSafeHttpUrl(rawUrl)) {
      recordAttachmentAccess();
      res.setHeader('Cache-Control', 'private, no-store');
      res.json({ externalUrl: rawUrl, title: attachment.title });
      return;
    }

    res.status(400).json({ error: 'Endereço do material inválido.' });
  }
);

app.post(
  '/api/materials/lesson-video/:lessonId/ticket',
  requireAuth,
  requireRole('admin', 'professor', 'aluno'),
  (req, res) => {
    const lessonId = Number(req.params.lessonId);
    if (!Number.isInteger(lessonId) || lessonId <= 0) {
      res.status(400).json({ error: 'Identificador de aula inválido.' });
      return;
    }

    const access = verifyUserCanAccessLesson(req.user!, lessonId);
    if (!access.ok) {
      res.status(access.status).json({
        error: access.error,
        ...(access.financialBlocked ? { financialBlocked: true } : {})
      });
      return;
    }
    const seqCheck = verifyLessonModuleUnlocked(req.user!, lessonId);
    if (!seqCheck.ok) {
      res.status(seqCheck.status).json({
        error: seqCheck.error,
        lockedBySequence: seqCheck.lockedBySequence,
        lockReasons: seqCheck.lockReasons
      });
      return;
    }

    const lesson = db
      .prepare('SELECT id, title, video_url FROM lessons WHERE id = ?')
      .get(lessonId) as { id: number; title: string; video_url: string } | undefined;

    if (!lesson) {
      res.status(404).json({ error: 'Videoaula não encontrada.' });
      return;
    }

    const rawUrl = String(lesson.video_url || '').trim();
    if (!rawUrl.startsWith('/assets/aistudio/') || !resolveProtectedAssetPath(rawUrl)) {
      res.status(404).json({ error: 'Arquivo de vídeo não encontrado no servidor.' });
      return;
    }

    const ticket = createVideoStreamTicket(req.user!.id, lessonId);
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({
      streamUrl: `/api/materials/lesson-video/${lessonId}/stream?ticket=${encodeURIComponent(ticket)}`
    });
  }
);

app.get('/api/materials/lesson-video/:lessonId/stream', (req, res) => {
  const lessonId = Number(req.params.lessonId);
  const ticket = typeof req.query.ticket === 'string' ? req.query.ticket.trim() : '';

  if (!Number.isInteger(lessonId) || lessonId <= 0 || !ticket) {
    res.status(401).json({ error: 'Autenticação necessária para reproduzir a videoaula.' });
    return;
  }

  const user = verifyVideoStreamTicket(ticket, lessonId);
  if (!user) {
    res.status(401).json({ error: 'Sessão de vídeo expirada ou inválida. Recarregue a aula.' });
    return;
  }

  if (!['admin', 'professor', 'aluno'].includes(user.role)) {
    res.status(403).json({ error: 'Permissão insuficiente para este recurso.' });
    return;
  }

  const access = verifyUserCanAccessLesson(user, lessonId);
  if (!access.ok) {
    res.status(access.status).json({
      error: access.error,
      ...(access.financialBlocked ? { financialBlocked: true } : {})
    });
    return;
  }

  const lesson = db
    .prepare('SELECT id, title, video_url FROM lessons WHERE id = ?')
    .get(lessonId) as { id: number; title: string; video_url: string } | undefined;

  if (!lesson) {
    res.status(404).json({ error: 'Videoaula não encontrada.' });
    return;
  }

  const rawUrl = String(lesson.video_url || '').trim();
  const resolvedPath = resolveProtectedAssetPath(rawUrl);
  if (!resolvedPath) {
    res.status(404).json({ error: 'Arquivo de vídeo não encontrado no servidor.' });
    return;
  }

  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Type', 'video/mp4');
  res.sendFile(resolvedPath);
});

app.get(
  '/api/materials/lesson-video/:lessonId',
  requireAuth,
  requireRole('admin', 'professor', 'aluno'),
  (req, res) => {
    const lessonId = Number(req.params.lessonId);
    const access = verifyUserCanAccessLesson(req.user!, lessonId);
    if (!access.ok) {
      res.status(access.status).json({
        error: access.error,
        ...(access.financialBlocked ? { financialBlocked: true } : {})
      });
      return;
    }

    const lesson = db
      .prepare('SELECT id, title, video_url FROM lessons WHERE id = ?')
      .get(lessonId) as { id: number; title: string; video_url: string } | undefined;

    if (!lesson) {
      res.status(404).json({ error: 'Videoaula não encontrada.' });
      return;
    }

    const rawUrl = String(lesson.video_url || '').trim();
    if (rawUrl.startsWith('/assets/aistudio/')) {
      const resolvedPath = resolveProtectedAssetPath(rawUrl);
      if (!resolvedPath) {
        res.status(404).json({ error: 'Arquivo de vídeo não encontrado no servidor.' });
        return;
      }

      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Content-Type', 'video/mp4');
      res.sendFile(resolvedPath);
      return;
    }

    res.status(400).json({ error: 'Esta aula utiliza reprodução externa.' });
  }
);

app.post('/api/student/modules/:moduleId/material-read', requireAuth, requireRole('aluno', 'admin'), (req, res) => {
  const moduleId = Number(req.params.moduleId);
  const downloadedPdf = Boolean(req.body?.downloadedPdf);
  if (!Number.isInteger(moduleId) || moduleId <= 0) {
    res.status(400).json({ error: 'Módulo inválido.' });
    return;
  }

  const access = verifyUserCanAccessModule(req.user!, moduleId);
  if (!access.ok) {
    res.status(access.status).json({
      error: access.error,
      ...(access.financialBlocked ? { financialBlocked: true } : {})
    });
    return;
  }

  const seqCheck = verifyModuleUnlockedForUser(req.user!, access.module.cohort_id, moduleId);
  if (!seqCheck.ok) {
    res.status(seqCheck.status).json({
      error: seqCheck.error,
      lockedBySequence: seqCheck.lockedBySequence,
      lockReasons: seqCheck.lockReasons
    });
    return;
  }

  db.prepare(
    `INSERT INTO module_material_reads (student_id, module_id, read_at, downloaded_pdf)
     VALUES (?, ?, datetime('now'), ?)
     ON CONFLICT(student_id, module_id) DO UPDATE SET
       read_at = datetime('now'),
       downloaded_pdf = CASE WHEN excluded.downloaded_pdf = 1 THEN 1 ELSE module_material_reads.downloaded_pdf END`
  ).run(req.user!.id, moduleId, downloadedPdf ? 1 : 0);

  const progressSummary = computeCohortModuleProgress(
    req.user!.id,
    access.module.cohort_id,
    req.user!.role !== 'aluno'
  );

  res.json({
    ok: true,
    moduleId,
    materialRead: true,
    downloadedPdf,
    progressSummary
  });
});

app.post('/api/student/lessons/:lessonId/track-video', requireAuth, requireRole('aluno', 'admin'), (req, res) => {
  const lessonId = Number(req.params.lessonId);
  const studentId = req.user!.id;

  const access = verifyUserCanAccessLesson(req.user!, lessonId);
  if (!access.ok) {
    res.status(access.status).json({
      error: access.error,
      ...(access.financialBlocked ? { financialBlocked: true } : {})
    });
    return;
  }

  const seqCheck = verifyLessonModuleUnlocked(req.user!, lessonId);
  if (!seqCheck.ok) {
    res.status(seqCheck.status).json({
      error: seqCheck.error,
      lockedBySequence: seqCheck.lockedBySequence,
      lockReasons: seqCheck.lockReasons
    });
    return;
  }

  db.prepare(
    `INSERT INTO lesson_progress (student_id, lesson_id, completed, video_watched, video_watched_at)
     VALUES (?, ?, 0, 1, datetime('now'))
     ON CONFLICT(student_id, lesson_id) DO UPDATE SET video_watched = 1, video_watched_at = datetime('now')`
  ).run(studentId, lessonId);

  const lessonCompleted = syncLessonAutoCompletion(studentId, lessonId);
  const cohortRow = db
    .prepare(
      `SELECT d.cohort_id
       FROM lessons l
       JOIN modules m ON m.id = l.module_id
       JOIN disciplines d ON d.id = m.discipline_id
       WHERE l.id = ?`
    )
    .get(lessonId) as { cohort_id: number } | undefined;

  res.json({
    videoWatched: true,
    lessonCompleted,
    progressSummary: cohortRow
      ? computeCohortModuleProgress(studentId, cohortRow.cohort_id, req.user!.role !== 'aluno')
      : null
  });
});

app.post('/api/student/lessons/:lessonId/toggle', requireAuth, requireRole('aluno', 'admin'), (req, res) => {
  const lessonId = Number(req.params.lessonId);
  const studentId = req.user!.id;

  const access = verifyUserCanAccessLesson(req.user!, lessonId);
  if (!access.ok) {
    res.status(access.status).json({
      error: access.error,
      ...(access.financialBlocked ? { financialBlocked: true } : {})
    });
    return;
  }

  const seqCheck = verifyLessonModuleUnlocked(req.user!, lessonId);
  if (!seqCheck.ok) {
    res.status(seqCheck.status).json({
      error: seqCheck.error,
      lockedBySequence: seqCheck.lockedBySequence,
      lockReasons: seqCheck.lockReasons
    });
    return;
  }

  const existing = db
    .prepare('SELECT * FROM lesson_progress WHERE student_id = ? AND lesson_id = ?')
    .get(studentId, lessonId) as any;

  let completed = false;
  if (existing) {
    const nextVal = existing.completed === 1 ? 0 : 1;
    completed = nextVal === 1;
    db.prepare(
      `UPDATE lesson_progress
       SET completed = ?,
           video_watched = ?,
           video_watched_at = CASE WHEN ? = 1 AND video_watched_at IS NULL THEN datetime('now') ELSE video_watched_at END,
           completed_at = datetime('now')
       WHERE id = ?`
    ).run(nextVal, nextVal, nextVal, existing.id);
  } else {
    completed = true;
    db.prepare(
      'INSERT INTO lesson_progress (student_id, lesson_id, completed, video_watched, video_watched_at) VALUES (?, ?, 1, 1, datetime("now"))'
    ).run(studentId, lessonId);
  }

  const cohortRow = db
    .prepare(
      `SELECT d.cohort_id
       FROM lessons l
       JOIN modules m ON m.id = l.module_id
       JOIN disciplines d ON d.id = m.discipline_id
       WHERE l.id = ?`
    )
    .get(lessonId) as { cohort_id: number } | undefined;

  res.json({
    completed,
    videoWatched: completed,
    progressSummary: cohortRow
      ? computeCohortModuleProgress(studentId, cohortRow.cohort_id, req.user!.role !== 'aluno')
      : null
  });
});

app.get('/api/lessons/:lessonId/comments', requireAuth, requireRole('admin', 'professor', 'aluno'), (req, res) => {
  const lessonId = Number(req.params.lessonId);
  const access = verifyUserCanAccessLesson(req.user!, lessonId);
  if (!access.ok) {
    res.status(access.status).json({ error: access.error });
    return;
  }

  const comments = db
    .prepare(
      `SELECT c.*, u.name as author_name, u.role as author_role
       FROM lesson_comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.lesson_id = ?
       ORDER BY c.created_at ASC`
    )
    .all(lessonId);
  res.json({ comments });
});

app.post('/api/lessons/:lessonId/comments', requireAuth, requireRole('admin', 'professor', 'aluno'), (req, res) => {
  const lessonId = Number(req.params.lessonId);
  const access = verifyUserCanAccessLesson(req.user!, lessonId);
  if (!access.ok) {
    res.status(access.status).json({ error: access.error });
    return;
  }

  const content = String(req.body?.content || '').trim();
  if (!content) {
    res.status(400).json({ error: 'Escreva sua dúvida ou comentário.' });
    return;
  }

  const info = db
    .prepare('INSERT INTO lesson_comments (lesson_id, user_id, content) VALUES (?, ?, ?)')
    .run(lessonId, req.user!.id, content);

  const comment = db
    .prepare(
      `SELECT c.*, u.name as author_name, u.role as author_role
       FROM lesson_comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?`
    )
    .get(info.lastInsertRowid);

  if (req.user!.role === 'professor' || req.user!.role === 'admin') {
    const lessonMeta = db
      .prepare(
        `SELECT l.title as lesson_title, d.cohort_id
         FROM lessons l
         JOIN modules m ON m.id = l.module_id
         JOIN disciplines d ON d.id = m.discipline_id
         WHERE l.id = ?`
      )
      .get(lessonId) as { lesson_title: string; cohort_id: number } | undefined;

    if (lessonMeta) {
      const participants = db
        .prepare(
          `SELECT DISTINCT lc.user_id
           FROM lesson_comments lc
           JOIN users u ON u.id = lc.user_id
           WHERE lc.lesson_id = ? AND u.role = 'aluno' AND lc.user_id != ?`
        )
        .all(lessonId, req.user!.id) as Array<{ user_id: number }>;

      for (const p of participants) {
        createStudentNotification({
          studentId: p.user_id,
          category: 'forum',
          title: 'Resposta docente na videoaula',
          message: `${req.user!.name} respondeu ao seu comentário na aula "${lessonMeta.lesson_title}".`,
          linkTab: 'classroom',
          cohortId: lessonMeta.cohort_id,
          referenceId: lessonId
        });
      }
    }
  }

  res.status(201).json({ comment });
});

// ==================== MODULE FORUM (Q&A PER MODULE) ====================
app.get('/api/student/cohorts/:cohortId/forum', requireAuth, requireRole('aluno', 'admin'), (req, res) => {
  const cohortId = Number(req.params.cohortId);
  if (!Number.isInteger(cohortId) || cohortId <= 0) {
    res.status(400).json({ error: 'Turma inválida.' });
    return;
  }

  const access = verifyUserCanAccessCohort(req.user!, cohortId);
  if (!access.ok) {
    res.status(access.status).json({
      error: access.error,
      ...(access.financialBlocked ? { financialBlocked: true } : {})
    });
    return;
  }

  const rawModuleId = req.query.moduleId ? Number(req.query.moduleId) : undefined;
  const moduleId = rawModuleId && Number.isInteger(rawModuleId) && rawModuleId > 0 ? rawModuleId : undefined;

  const modules = db
    .prepare(
      `SELECT m.id, m.title, m.order_index, d.id as discipline_id, d.title as discipline_title, u.name as professor_name
       FROM modules m
       JOIN disciplines d ON d.id = m.discipline_id
       JOIN users u ON u.id = d.professor_id
       WHERE d.cohort_id = ?
       ORDER BY d.id ASC, m.order_index ASC, m.id ASC`
    )
    .all(cohortId);

  const topics = queryModuleForumTopics({ cohortId, moduleId });
  res.json({ modules, topics });
});

app.get('/api/modules/:moduleId/forum', requireAuth, requireRole('admin', 'professor', 'aluno'), (req, res) => {
  const moduleId = Number(req.params.moduleId);
  if (!Number.isInteger(moduleId) || moduleId <= 0) {
    res.status(400).json({ error: 'Módulo inválido.' });
    return;
  }

  const access = verifyUserCanAccessModule(req.user!, moduleId);
  if (!access.ok) {
    res.status(access.status).json({
      error: access.error,
      ...(access.financialBlocked ? { financialBlocked: true } : {})
    });
    return;
  }

  const topics = queryModuleForumTopics({ moduleId });
  res.json({ module: access.module, topics });
});

app.post('/api/modules/:moduleId/forum/topics', requireAuth, requireRole('admin', 'professor', 'aluno'), (req, res) => {
  const moduleId = Number(req.params.moduleId);
  if (!Number.isInteger(moduleId) || moduleId <= 0) {
    res.status(400).json({ error: 'Módulo inválido.' });
    return;
  }

  const access = verifyUserCanAccessModule(req.user!, moduleId);
  if (!access.ok) {
    res.status(access.status).json({
      error: access.error,
      ...(access.financialBlocked ? { financialBlocked: true } : {})
    });
    return;
  }

  const title = String(req.body?.title || '').trim();
  const content = String(req.body?.content || '').trim();

  if (title.length < 3 || title.length > 160) {
    res.status(400).json({ error: 'Informe um título objetivo para sua dúvida (entre 3 e 160 caracteres).' });
    return;
  }
  if (content.length < 5 || content.length > 4000) {
    res.status(400).json({ error: 'Descreva sua dúvida sobre o módulo (entre 5 e 4000 caracteres).' });
    return;
  }

  const initialStatus = req.user!.role === 'professor' || req.user!.role === 'admin' ? 'respondido' : 'aberto';
  const info = db
    .prepare(
      `INSERT INTO module_forum_topics (module_id, user_id, title, content, status)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(moduleId, req.user!.id, title, content, initialStatus);

  const created = queryModuleForumTopics({ moduleId }).find((t) => t.id === Number(info.lastInsertRowid));
  res.status(201).json({ topic: created });
});

app.post('/api/forum/topics/:topicId/replies', requireAuth, requireRole('admin', 'professor', 'aluno'), (req, res) => {
  const topicId = Number(req.params.topicId);
  if (!Number.isInteger(topicId) || topicId <= 0) {
    res.status(400).json({ error: 'Tópico inválido.' });
    return;
  }

  const topic = db
    .prepare(
      `SELECT t.id, t.module_id, t.status, d.cohort_id, d.professor_id
       FROM module_forum_topics t
       JOIN modules m ON m.id = t.module_id
       JOIN disciplines d ON d.id = m.discipline_id
       WHERE t.id = ?`
    )
    .get(topicId) as
    | { id: number; module_id: number; status: string; cohort_id: number; professor_id: number }
    | undefined;

  if (!topic) {
    res.status(404).json({ error: 'Tópico do fórum não encontrado.' });
    return;
  }

  if (req.user!.role === 'professor' && topic.professor_id !== req.user!.id) {
    res.status(403).json({ error: 'Somente o docente responsável pela disciplina ou a Secretaria pode responder neste tópico.' });
    return;
  }

  const cohortAccess = verifyUserCanAccessCohort(req.user!, topic.cohort_id);
  if (!cohortAccess.ok) {
    res.status(cohortAccess.status).json({
      error: cohortAccess.error,
      ...(cohortAccess.financialBlocked ? { financialBlocked: true } : {})
    });
    return;
  }

  const content = String(req.body?.content || '').trim();
  if (content.length < 2 || content.length > 4000) {
    res.status(400).json({ error: 'Escreva uma resposta válida (entre 2 e 4000 caracteres).' });
    return;
  }

  const replyInfo = db
    .prepare('INSERT INTO module_forum_replies (topic_id, user_id, content) VALUES (?, ?, ?)')
    .run(topicId, req.user!.id, content);

  const nextStatus =
    req.user!.role === 'professor' || req.user!.role === 'admin' ? 'respondido' : topic.status;

  db.prepare("UPDATE module_forum_topics SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
    nextStatus,
    topicId
  );

  const topicMeta = db
    .prepare(
      `SELECT t.title as topic_title, t.user_id as topic_author_id, m.title as module_title
       FROM module_forum_topics t
       JOIN modules m ON m.id = t.module_id
       WHERE t.id = ?`
    )
    .get(topicId) as { topic_title: string; topic_author_id: number; module_title: string } | undefined;

  if (topicMeta && (req.user!.role === 'professor' || req.user!.role === 'admin')) {
    const participantIds = new Set<number>([topicMeta.topic_author_id]);
    const repliers = db
      .prepare(
        `SELECT DISTINCT r.user_id
         FROM module_forum_replies r
         JOIN users u ON u.id = r.user_id
         WHERE r.topic_id = ? AND u.role = 'aluno'`
      )
      .all(topicId) as Array<{ user_id: number }>;
    for (const r of repliers) participantIds.add(r.user_id);

    for (const recipientId of participantIds) {
      if (recipientId === req.user!.id) continue;
      createStudentNotification({
        studentId: recipientId,
        category: 'forum',
        title: 'Nova resposta no Fórum dos Módulos',
        message: `${req.user!.name} respondeu à dúvida "${topicMeta.topic_title}" (${topicMeta.module_title}).`,
        linkTab: 'forum',
        cohortId: topic.cohort_id,
        referenceId: topicId
      });
    }
  }

  const reply = db
    .prepare(
      `SELECT r.*, u.name as author_name, u.role as author_role
       FROM module_forum_replies r
       JOIN users u ON u.id = r.user_id
       WHERE r.id = ?`
    )
    .get(replyInfo.lastInsertRowid);

  res.status(201).json({ reply, topicStatus: nextStatus });
});

app.get('/api/student/assessments/:id', requireAuth, requireRole('aluno', 'professor', 'admin'), (req, res) => {
  const assessmentId = Number(req.params.id);
  const wantRetake = req.query.retake === '1';
  const assessment = db
    .prepare(
      `SELECT a.*, m.title as module_title, m.order_index as module_order,
              d.title as discipline_title, d.cohort_id, cr.title as course_title
       FROM assessments a
       JOIN disciplines d ON d.id = a.discipline_id
       JOIN courses cr ON cr.id = d.course_id
       LEFT JOIN modules m ON m.id = a.module_id
       WHERE a.id = ?`
    )
    .get(assessmentId) as any;

  if (!assessment) {
    res.status(404).json({ error: 'Avaliação não encontrada.' });
    return;
  }

  const access = verifyUserCanAccessCohort(req.user!, assessment.cohort_id);
  if (!access.ok) {
    res.status(access.status).json({ error: access.error });
    return;
  }

  const minPassingGrade = Number(getSetting('min_passing_grade', '7.0'));
  if (req.user!.role === 'aluno') {
    const modProgress = computeCohortModuleProgress(req.user!.id, assessment.cohort_id, false);
    if (assessment.assessment_kind === 'course_final') {
      if (modProgress.totalModules === 0 || modProgress.modulesCompletionPct < 100) {
        res.status(403).json({
          lockedByProgress: true,
          completedModules: modProgress.completedModules,
          totalModules: modProgress.totalModules,
          modulesCompletionPct: modProgress.modulesCompletionPct,
          error: `A Avaliação Final é liberada somente após a conclusão dos ${modProgress.totalModules} módulos.`
        });
        return;
      }
    } else if (assessment.assessment_kind === 'module_exam' && assessment.module_id) {
      const mStat = modProgress.modules.find((m) => m.id === assessment.module_id);
      if (mStat && mStat.isLocked) {
        res.status(403).json({
          lockedBySequence: true,
          lockReasons: mStat.lockReasons,
          error: `Esta avaliação está bloqueada pela trilha sequencial. ${mStat.lockReasons.join(' · ')}`
        });
        return;
      }
    }
  }

  const existingSubmission = db
    .prepare('SELECT * FROM assessment_submissions WHERE assessment_id = ? AND student_id = ?')
    .get(assessmentId, req.user!.id) as any;

  const isRetakeableKind = assessment.assessment_kind === 'module_exam' || assessment.assessment_kind === 'course_final';
  const canRetake = Boolean(
    isRetakeableKind &&
      existingSubmission &&
      Number(existingSubmission.total_score || 0) < minPassingGrade
  );

  const hideSubmissionForRetake = wantRetake && canRetake;
  const effectiveSubmission = hideSubmissionForRetake ? null : existingSubmission || null;

  const questions = db
    .prepare('SELECT * FROM assessment_questions WHERE assessment_id = ? ORDER BY order_index ASC, id ASC')
    .all(assessmentId) as any[];

  const sanitizedQuestions = questions.map((q) => ({
    id: q.id,
    type: q.type,
    prompt: q.prompt,
    options: q.options_json ? JSON.parse(q.options_json) : null,
    points: q.points,
    order_index: q.order_index,
    correct_option_index: effectiveSubmission ? q.correct_option_index : undefined,
    rationale: effectiveSubmission ? q.rationale : undefined
  }));

  res.json({
    assessment,
    questions: sanitizedQuestions,
    submission: effectiveSubmission
      ? {
          ...effectiveSubmission,
          answers: effectiveSubmission.answers_json ? JSON.parse(effectiveSubmission.answers_json) : {},
          aiReview: effectiveSubmission.ai_review_json ? JSON.parse(effectiveSubmission.ai_review_json) : null
        }
      : null,
    minPassingGrade,
    canRetake
  });
});

app.post('/api/student/assessments/:id/submit', requireAuth, requireRole('aluno', 'admin'), async (req, res) => {
  const assessmentId = Number(req.params.id);
  const studentId = req.user!.id;
  const answers = req.body?.answers as Record<string, number | string> | undefined;

  if (!answers || typeof answers !== 'object') {
    res.status(400).json({ error: 'Respostas inválidas.' });
    return;
  }

  const assessment = db
    .prepare(
      `SELECT a.*, d.cohort_id, cr.title as course_title, m.title as module_title
       FROM assessments a
       JOIN disciplines d ON d.id = a.discipline_id
       JOIN courses cr ON cr.id = d.course_id
       LEFT JOIN modules m ON m.id = a.module_id
       WHERE a.id = ?`
    )
    .get(assessmentId) as any;
  if (!assessment) {
    res.status(404).json({ error: 'Avaliação não encontrada.' });
    return;
  }

  const access = verifyUserCanAccessCohort(req.user!, assessment.cohort_id);
  if (!access.ok) {
    res.status(access.status).json({ error: access.error });
    return;
  }

  const minPassingGrade = Number(getSetting('min_passing_grade', '7.0'));
  if (req.user!.role === 'aluno') {
    const modProgress = computeCohortModuleProgress(studentId, assessment.cohort_id, false);
    if (assessment.assessment_kind === 'course_final') {
      if (modProgress.totalModules === 0 || modProgress.modulesCompletionPct < 100) {
        res.status(403).json({
          lockedByProgress: true,
          error: `Conclua os ${modProgress.totalModules} módulos do curso antes de enviar a Avaliação Final.`
        });
        return;
      }
    } else if (assessment.assessment_kind === 'module_exam' && assessment.module_id) {
      const mStat = modProgress.modules.find((m) => m.id === assessment.module_id);
      if (mStat && mStat.isLocked) {
        res.status(403).json({
          lockedBySequence: true,
          lockReasons: mStat.lockReasons,
          error: `Módulo bloqueado pela trilha sequencial. ${mStat.lockReasons.join(' · ')}`
        });
        return;
      }
    }
  }

  const existing = db
    .prepare('SELECT * FROM assessment_submissions WHERE assessment_id = ? AND student_id = ?')
    .get(assessmentId, studentId) as any;

  const isModuleOrFinal = assessment.assessment_kind === 'module_exam' || assessment.assessment_kind === 'course_final';
  if (existing) {
    if (!isModuleOrFinal) {
      res.status(409).json({ error: 'Esta avaliação já foi enviada anteriormente.' });
      return;
    }
    if (Number(existing.total_score || 0) >= minPassingGrade) {
      res.status(409).json({
        error: `Você já obteve nota ${Number(existing.total_score).toFixed(2)} (mínimo ${minPassingGrade.toFixed(2)}) nesta avaliação.`
      });
      return;
    }
  }

  const questions = db
    .prepare('SELECT * FROM assessment_questions WHERE assessment_id = ? ORDER BY order_index ASC, id ASC')
    .all(assessmentId) as any[];

  if (isModuleOrFinal) {
    for (const q of questions) {
      const opts = q.options_json ? JSON.parse(q.options_json) : [];
      const chosen = answers[String(q.id)];
      if (typeof chosen !== 'number' || !Number.isInteger(chosen) || chosen < 0 || chosen >= opts.length) {
        res.status(400).json({ error: `Responda todas as ${questions.length} questões objetivas antes de finalizar a avaliação.` });
        return;
      }
    }
  }

  let autoScore = 0;
  let correctCount = 0;
  let hasEssay = false;
  const feedbackItems: Array<{
    orderIndex: number;
    questionPrompt: string;
    selectedOptionText: string;
    correctOptionText: string;
    isCorrect: boolean;
    rationale: string;
  }> = [];

  for (const q of questions) {
    if (q.type === 'multipla_escolha') {
      const opts: string[] = q.options_json ? JSON.parse(q.options_json) : [];
      const chosen = answers[String(q.id)];
      const isCorrect = typeof chosen === 'number' && chosen === q.correct_option_index;
      if (isCorrect) {
        autoScore += q.points;
        correctCount += 1;
      }
      feedbackItems.push({
        orderIndex: q.order_index,
        questionPrompt: q.prompt,
        selectedOptionText: typeof chosen === 'number' && opts[chosen] ? opts[chosen] : 'Não respondida',
        correctOptionText: opts[q.correct_option_index] || '',
        isCorrect,
        rationale: q.rationale || 'Fundamentado no material didático oficial do módulo.'
      });
    } else {
      hasEssay = true;
    }
  }

  autoScore = Number(autoScore.toFixed(2));
  const status = hasEssay ? 'pendente_correcao' : 'corrigida';
  const totalScore = autoScore;
  const nowIso = new Date().toISOString();

  let aiFeedbackObj: any = null;
  if (!hasEssay && feedbackItems.length > 0) {
    aiFeedbackObj = await generateSubmissionFeedbackWithAI({
      studentName: req.user!.name,
      courseTitle: assessment.course_title,
      moduleTitle: assessment.module_title || assessment.title,
      score: totalScore,
      maxScore: Number(assessment.max_score || 10.0),
      items: feedbackItems
    });
  }

  const aiFeedbackText = aiFeedbackObj?.overallFeedback || null;
  const aiReviewJson = aiFeedbackObj ? JSON.stringify(aiFeedbackObj) : null;
  const gradedBy =
    aiFeedbackObj?.source === 'gemini_ai'
      ? 'Agente de IA Avaliador IVED (Gemini)'
      : hasEssay
        ? 'Aguardando Docente'
        : 'Corretor Automático IVED';

  let submissionId: number;
  if (existing) {
    db.prepare(
      `UPDATE assessment_submissions
       SET answers_json = ?, auto_score = ?, manual_score = 0, total_score = ?, status = ?, graded_at = ?, submitted_at = datetime('now'),
           attempts_count = COALESCE(attempts_count, 1) + 1, ai_feedback = ?, ai_review_json = ?, graded_by = ?
       WHERE id = ?`
    ).run(
      JSON.stringify(answers),
      autoScore,
      totalScore,
      status,
      hasEssay ? null : nowIso,
      aiFeedbackText,
      aiReviewJson,
      gradedBy,
      existing.id
    );
    submissionId = existing.id;
  } else {
    const info = db
      .prepare(
        `INSERT INTO assessment_submissions (assessment_id, student_id, answers_json, auto_score, manual_score, total_score, status, graded_at, attempts_count, ai_feedback, ai_review_json, graded_by)
         VALUES (?, ?, ?, ?, 0, ?, ?, ?, 1, ?, ?, ?)`
      )
      .run(
        assessmentId,
        studentId,
        JSON.stringify(answers),
        autoScore,
        totalScore,
        status,
        hasEssay ? null : nowIso,
        aiFeedbackText,
        aiReviewJson,
        gradedBy
      );
    submissionId = Number(info.lastInsertRowid);
  }

  recalculateDisciplineGrade(studentId, assessment.discipline_id);
  const updatedProgress = computeCohortModuleProgress(studentId, assessment.cohort_id, req.user!.role !== 'aluno');

  if (updatedProgress.all8ModulesCompleted && updatedProgress.finalAverage >= minPassingGrade) {
    createStudentNotification({
      studentId,
      cohortId: assessment.cohort_id,
      category: 'secretaria',
      title: `Conclusão e Aprovação Final — ${assessment.course_title}`,
      message: `Parabéns! Você concluiu todos os 8 módulos com Média Final ${updatedProgress.finalAverage.toFixed(2)}/10,00. Seu Certificado (Frente e Verso) já pode ser emitido.`,
      linkTab: 'documents',
      referenceId: assessmentId
    });
  }

  const submission = db.prepare('SELECT * FROM assessment_submissions WHERE id = ?').get(submissionId) as any;
  res.status(existing ? 200 : 201).json({
    submission: { ...submission, answers, aiReview: aiFeedbackObj },
    correctCount,
    totalQuestions: questions.length,
    passed: totalScore >= minPassingGrade,
    minPassingGrade,
    aiFeedback: aiFeedbackObj,
    progressSummary: updatedProgress
  });
});

app.get('/api/student/invoices', requireAuth, requireRole('aluno', 'admin'), async (req, res) => {
  const rawInvoices = db
    .prepare(
      `SELECT f.*, cr.title as course_title, cr.area
       FROM faturas f JOIN courses cr ON cr.id = f.course_id
       WHERE f.student_id = ?
       ORDER BY f.due_date ASC, f.installment_number ASC`
    )
    .all(req.user!.id) as any[];

  const invoices = await Promise.all(rawInvoices.map((inv) => ensureFaturaPixQr(inv)));
  res.json({ invoices });
});

app.get('/api/invoices/:id', requireAuth, async (req, res) => {
  try {
    const faturaId = Number(req.params.id);
    const fatura = db
      .prepare(
        `SELECT f.*, cr.title as course_title, cr.area
         FROM faturas f
         JOIN courses cr ON cr.id = f.course_id
         WHERE f.id = ?`
      )
      .get(faturaId) as any;

    if (!fatura) {
      res.status(404).json({ error: 'Fatura não encontrada.' });
      return;
    }

    if (req.user!.role !== 'admin' && fatura.student_id !== req.user!.id) {
      res.status(403).json({ error: 'Sem permissão para consultar esta fatura.' });
      return;
    }

    const enriched = await ensureFaturaPixQr(fatura);
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({ fatura: enriched });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao consultar status da fatura.' });
  }
});

app.post('/api/invoices/:id/checkout', requireAuth, async (req, res) => {
  try {
    const faturaId = Number(req.params.id);
    const billingType: AsaasBillingType = ['PIX', 'BOLETO', 'DEBIT_CARD', 'CREDIT_CARD'].includes(
      req.body?.billingType
    )
      ? req.body.billingType
      : 'PIX';

    const fatura = db.prepare('SELECT * FROM faturas WHERE id = ?').get(faturaId) as any;
    if (!fatura) {
      res.status(404).json({ error: 'Fatura não encontrada.' });
      return;
    }

    if (req.user!.role !== 'admin' && fatura.student_id !== req.user!.id) {
      res.status(403).json({ error: 'Sem permissão para gerar cobrança desta fatura.' });
      return;
    }

    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(fatura.course_id) as any;
    let nextPaymentMode: 'unico' | 'recorrente' = fatura.payment_mode;
    let nextTotalInstallments = fatura.total_installments;
    let nextAmountCents = fatura.amount_cents;
    let nextDescription = fatura.description;

    const requestedMode = req.body?.paymentMode;
    if ((requestedMode === 'unico' || requestedMode === 'recorrente') && course) {
      const canSwitch =
        fatura.status !== 'RECEIVED' &&
        fatura.status !== 'CONFIRMED' &&
        fatura.installment_number === 1;
      if (canSwitch && requestedMode !== fatura.payment_mode) {
        if (requestedMode === 'recorrente' && course.allows_recurring) {
          nextPaymentMode = 'recorrente';
          nextTotalInstallments = Math.max(1, Number(course.installment_count || 6));
          nextAmountCents = Math.round(Number(course.total_price_cents) / nextTotalInstallments);
          nextDescription = `Mensalidade 01/${String(nextTotalInstallments).padStart(2, '0')} — Curso Livre em ${course.title}`;
          db.prepare("UPDATE enrollments SET payment_mode = 'recorrente' WHERE id = ?").run(fatura.enrollment_id);
        } else if (requestedMode === 'unico' && course.allows_single_payment) {
          nextPaymentMode = 'unico';
          nextTotalInstallments = 1;
          nextAmountCents = Number(course.total_price_cents);
          nextDescription = `Pagamento Único — Curso Livre em ${course.title}`;
          db.prepare("UPDATE enrollments SET payment_mode = 'unico' WHERE id = ?").run(fatura.enrollment_id);
        }
      }
    }

    const requestedCardInstallments =
      billingType === 'CREDIT_CARD' && nextPaymentMode === 'unico'
        ? Math.min(5, Math.max(1, Math.round(Number(req.body?.cardInstallments || 1))))
        : 1;

    const student = db.prepare('SELECT * FROM users WHERE id = ?').get(fatura.student_id) as any;
    const checkout = await createAsaasCheckout({
      faturaId: fatura.id,
      studentName: student.name,
      studentEmail: student.email,
      studentCpf: student.cpf || '000.000.000-00',
      studentPhone: student.phone,
      studentAddress: student.address,
      amountCents: nextAmountCents,
      dueDate: fatura.due_date,
      description: nextDescription,
      billingType,
      paymentMode: nextPaymentMode,
      totalInstallments: nextTotalInstallments,
      cardInstallments: requestedCardInstallments,
      existingCustomerId: fatura.asaas_customer_id
    });

    db.prepare(
      `UPDATE faturas SET
        description = ?,
        total_installments = ?,
        amount_cents = ?,
        billing_type = ?,
        payment_mode = ?,
        card_installments = ?,
        asaas_customer_id = ?,
        asaas_payment_id = ?,
        asaas_subscription_id = ?,
        asaas_invoice_url = ?,
        pix_qr_code_base64 = ?,
        pix_copy_paste = ?,
        boleto_digitable_line = ?
       WHERE id = ?`
    ).run(
      nextDescription,
      nextTotalInstallments,
      nextAmountCents,
      billingType,
      nextPaymentMode,
      checkout.cardInstallments,
      checkout.asaasCustomerId,
      checkout.asaasPaymentId,
      nextPaymentMode === 'recorrente' ? checkout.asaasSubscriptionId || fatura.asaas_subscription_id : null,
      checkout.asaasInvoiceUrl,
      checkout.pixQrCodeBase64,
      checkout.pixCopyPaste,
      checkout.boletoDigitableLine,
      fatura.id
    );

    const updated = db
      .prepare(
        `SELECT f.*, cr.title as course_title, cr.area
         FROM faturas f JOIN courses cr ON cr.id = f.course_id
         WHERE f.id = ?`
      )
      .get(fatura.id);
    res.json({ fatura: updated, checkoutMode: checkout.mode });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao gerar checkout Asaas.' });
  }
});

app.post('/api/invoices/:id/pay-card', requireAuth, async (req, res) => {
  try {
    const faturaId = Number(req.params.id);
    const fatura = db.prepare('SELECT * FROM faturas WHERE id = ?').get(faturaId) as any;
    if (!fatura) {
      res.status(404).json({ error: 'Fatura não encontrada.' });
      return;
    }

    if (req.user!.role !== 'admin' && fatura.student_id !== req.user!.id) {
      res.status(403).json({ error: 'Sem permissão para pagar esta fatura.' });
      return;
    }

    const billingType = req.body?.billingType === 'DEBIT_CARD' ? 'DEBIT_CARD' : 'CREDIT_CARD';
    const cardInstallments = Number(req.body?.cardInstallments || 1);
    const cardData = req.body?.card;
    if (!cardData || typeof cardData !== 'object') {
      res.status(400).json({ error: 'Informe os dados do cartão para processamento.' });
      return;
    }

    const result = await payInvoiceWithCard(faturaId, billingType, cardInstallments, {
      ...cardData,
      remoteIp: req.ip
    });

    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Erro ao processar pagamento com cartão.' });
  }
});

app.post('/api/enrollments/:id/activate-recurring', requireAuth, async (req, res) => {
  try {
    const enrollmentId = Number(req.params.id);
    const enr = db.prepare('SELECT * FROM enrollments WHERE id = ?').get(enrollmentId) as any;
    if (!enr) {
      res.status(404).json({ error: 'Matrícula não encontrada.' });
      return;
    }
    if (req.user!.role !== 'admin' && enr.student_id !== req.user!.id) {
      res.status(403).json({ error: 'Sem permissão para alterar a recorrência desta matrícula.' });
      return;
    }

    const billingType: AsaasBillingType = ['PIX', 'BOLETO', 'DEBIT_CARD', 'CREDIT_CARD'].includes(req.body?.billingType)
      ? req.body.billingType
      : 'PIX';

    const result = await activateEnrollmentSubscription(enrollmentId, billingType);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Erro ao ativar recorrência mensal no Asaas.' });
  }
});

function getCohortDocumentStats(studentId: number, cohortId: number, enrollment: any) {
  const modProgress = computeCohortModuleProgress(studentId, cohortId);
  const progressPct =
    modProgress.totalModules > 0 ? modProgress.modulesCompletionPct : modProgress.overallActivityPct;
  const isCompleted100 = progressPct === 100 && (modProgress.totalModules > 0 || modProgress.totalVideos > 0);

  const disciplineRows = db
    .prepare(
      `SELECT d.id, d.title, d.workload_hours, u.name as professor_name,
              dr.attendance_pct, dr.manual_grade_override, dr.final_grade, dr.status as record_status
       FROM disciplines d
       JOIN users u ON u.id = d.professor_id
       LEFT JOIN discipline_records dr ON dr.discipline_id = d.id AND dr.student_id = ?
       WHERE d.cohort_id = ?
       ORDER BY d.id ASC`
    )
    .all(studentId, cohortId) as Array<{
    id: number;
    title: string;
    workload_hours: number;
    professor_name: string;
    attendance_pct: number | null;
    manual_grade_override: number | null;
    final_grade: number | null;
    record_status: string | null;
  }>;

  const disciplines = disciplineRows.map((d) => {
    const lessonStats = db
      .prepare(
        `SELECT COUNT(l.id) as total_lessons,
                SUM(CASE WHEN lp.video_watched = 1 OR lp.completed = 1 THEN 1 ELSE 0 END) as completed_lessons
         FROM lessons l
         JOIN modules m ON m.id = l.module_id
         LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.student_id = ?
         WHERE m.discipline_id = ?`
      )
      .get(studentId, d.id) as { total_lessons: number; completed_lessons: number | null } | undefined;

    const matStats = db
      .prepare(
        `SELECT COUNT(la.id) as total_materials,
                COUNT(ap.id) as accessed_materials
         FROM lesson_attachments la
         JOIN lessons l ON l.id = la.lesson_id
         JOIN modules m ON m.id = l.module_id
         LEFT JOIN attachment_progress ap ON ap.attachment_id = la.id AND ap.student_id = ?
         WHERE m.discipline_id = ?`
      )
      .get(studentId, d.id) as { total_materials: number; accessed_materials: number } | undefined;

    const totalLessons = Number(lessonStats?.total_lessons || 0);
    const completedLessons = Number(lessonStats?.completed_lessons || 0);
    const totalMaterials = Number(matStats?.total_materials || 0);
    const accessedMaterials = Number(matStats?.accessed_materials || 0);
    const totalUnits = totalLessons + totalMaterials;
    const completedUnits = completedLessons + accessedMaterials;
    const disciplineProgressPct = totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;

    const hasGrade = Boolean(
      d.record_status !== null &&
        (d.manual_grade_override !== null ||
          Number(d.final_grade || 0) > 0 ||
          d.record_status === 'Aprovado' ||
          d.record_status === 'Reprovado')
    );
    const finalGrade = hasGrade ? Number(d.final_grade || 0) : null;
    const attendancePct = d.attendance_pct !== null ? Number(d.attendance_pct) : disciplineProgressPct;

    let status = 'Cursando';
    if (d.record_status === 'Reprovado') {
      status = 'Reprovado';
    } else if (d.record_status === 'Aprovado') {
      status = 'Aprovado';
    } else if (disciplineProgressPct === 100) {
      status = 'Concluído';
    } else if (d.record_status) {
      status = d.record_status;
    }

    return {
      disciplineId: d.id,
      title: d.title,
      workloadHours: Number(d.workload_hours || 0),
      professorName: d.professor_name,
      attendancePct,
      disciplineProgressPct,
      finalGrade,
      hasGrade,
      status
    };
  });

  const gradedDisciplines = disciplines.filter((d) => d.hasGrade && d.finalGrade !== null);
  const avgGrade =
    gradedDisciplines.length > 0
      ? Number(
          (
            gradedDisciplines.reduce((acc, r) => acc + Number(r.finalGrade || 0), 0) / gradedDisciplines.length
          ).toFixed(2)
        )
      : 0;
  const hasGrades = gradedDisciplines.length > 0;
  const hasFailedDiscipline = disciplines.some((d) => d.status === 'Reprovado');

  let completionDate: string | null = null;
  if (isCompleted100) {
    const latestActivity = db
      .prepare(
        `SELECT MAX(ts) as latest_ts FROM (
           SELECT COALESCE(lp.completed_at, lp.video_watched_at) as ts
           FROM lesson_progress lp
           JOIN lessons l ON l.id = lp.lesson_id
           JOIN modules m ON m.id = l.module_id
           JOIN disciplines d ON d.id = m.discipline_id
           WHERE lp.student_id = ? AND d.cohort_id = ? AND (lp.completed = 1 OR lp.video_watched = 1)
           UNION ALL
           SELECT ap.accessed_at as ts
           FROM attachment_progress ap
           JOIN lesson_attachments la ON la.id = ap.attachment_id
           JOIN lessons l ON l.id = la.lesson_id
           JOIN modules m ON m.id = l.module_id
           JOIN disciplines d ON d.id = m.discipline_id
           WHERE ap.student_id = ? AND d.cohort_id = ?
         )`
      )
      .get(studentId, cohortId, studentId, cohortId) as { latest_ts: string | null } | undefined;

    completionDate = latestActivity?.latest_ts || new Date().toISOString();
  }

  const blockOnOverdue = getSetting('block_on_overdue', 'true') === 'true';
  const overdueInvoices = (
    db
      .prepare("SELECT COUNT(*) as cnt FROM faturas WHERE enrollment_id = ? AND status = 'OVERDUE'")
      .get(enrollment.id) as { cnt: number }
  ).cnt;
  const pendingInvoices = (
    db
      .prepare("SELECT COUNT(*) as cnt FROM faturas WHERE enrollment_id = ? AND status NOT IN ('RECEIVED', 'CONFIRMED')")
      .get(enrollment.id) as { cnt: number }
  ).cnt;

  const isAccessBlocked = enrollment.status !== 'ativa' || (blockOnOverdue && enrollment.financial_blocked === 1);
  const financialRegular = !isAccessBlocked && overdueInvoices === 0;
  const minGrade = Number(getSetting('min_passing_grade', '7.0'));

  // 8-Module Assessment Formula: Média Final = (Nota_M1 + ... + Nota_M8) / 8 (>= 7.00)
  const moduleSnapshots = modProgress.modules.map((m) => ({
    orderIndex: m.globalOrder,
    title: m.title,
    workloadHours: m.workloadHours,
    materialRead: m.materialRead,
    videosWatched: m.videosWatched,
    examSubmitted: m.examSubmitted,
    score: m.moduleScore,
    status: m.completed
      ? m.moduleScore !== null && m.moduleScore >= minGrade
        ? 'Concluído · Aprovado'
        : 'Concluído'
      : m.isLocked
        ? 'Bloqueado'
        : 'Em Curso'
  }));

  const finalAverage = modProgress.finalAverage;
  const partialAverage = modProgress.partialAverage;
  const all8Completed = modProgress.all8ModulesCompleted;
  const finalExamPassed = all8Completed && finalAverage >= minGrade;

  const canTranscript = !isAccessBlocked;
  const canCertificate = isCompleted100 && finalExamPassed && financialRegular && !hasFailedDiscipline;

  const academicStatusLabel = canCertificate
    ? `Concluído e Aprovado (Média Final ${finalAverage.toFixed(2)})`
    : all8Completed && finalAverage < minGrade
      ? `Módulos Concluídos · Média Final ${finalAverage.toFixed(2)} (Abaixo de ${minGrade.toFixed(2)})`
      : enrollment.status === 'ativa'
        ? `Em Curso — ${modProgress.completedModules}/${modProgress.totalModules} módulos (${progressPct}%)`
        : 'Matrícula Trancada';

  return {
    progressPct,
    isCompleted100,
    completionDate,
    totalModules: modProgress.totalModules,
    completedModules: modProgress.completedModules,
    modulesCompletionPct: modProgress.modulesCompletionPct,
    watchedVideos: modProgress.watchedVideos,
    totalVideos: modProgress.totalVideos,
    accessedMaterials: modProgress.accessedMaterials,
    totalMaterials: modProgress.totalMaterials,
    totalReads: modProgress.totalReads,
    completedExamsCount: modProgress.completedExamsCount,
    overallActivityPct: modProgress.overallActivityPct,
    modules: moduleSnapshots,
    disciplines,
    avgGrade: modProgress.completedExamsCount > 0 ? finalAverage : avgGrade,
    partialAverage,
    finalAverage,
    hasGrades: modProgress.completedExamsCount > 0 || hasGrades,
    hasFailedDiscipline,
    finalExamId: null,
    finalExamTitle: 'Média das 8 Avaliações Modulares',
    finalExamScore: modProgress.completedExamsCount > 0 ? finalAverage : null,
    finalExamAttempts: modProgress.completedExamsCount,
    finalExamRequired: true,
    finalExamPassed,
    all8Completed,
    currentModuleTitle: modProgress.activeModuleTitle,
    academicStatusLabel,
    minGrade,
    financialSettled: pendingInvoices === 0,
    financialRegular,
    isAccessBlocked,
    canTranscript,
    canCertificate
  };
}

app.get('/api/student/documents', requireAuth, requireRole('aluno', 'admin'), (req, res) => {
  const studentId = req.user!.id;
  const enrollments = db
    .prepare(
      `SELECT e.*, c.name as cohort_name, c.start_date, c.end_date,
              cr.id as course_id, cr.title as course_title, cr.area, cr.modality, cr.workload_hours, cr.syllabus
       FROM enrollments e
       JOIN cohorts c ON c.id = e.cohort_id
       JOIN courses cr ON cr.id = c.course_id
       WHERE e.student_id = ?
       ORDER BY e.enrolled_at DESC`
    )
    .all(studentId) as any[];

  const eligibility = enrollments.map((enr) => {
    const stats = getCohortDocumentStats(studentId, enr.cohort_id, enr);
    return {
      enrollmentId: enr.id,
      cohortId: enr.cohort_id,
      cohortName: enr.cohort_name,
      courseTitle: enr.course_title,
      area: enr.area,
      modality: enr.modality,
      workloadHours: enr.workload_hours,
      startDate: enr.start_date,
      endDate: enr.end_date,
      ...stats
    };
  });

  const issued = db
    .prepare('SELECT * FROM issued_documents WHERE student_id = ? ORDER BY issued_at DESC')
    .all(studentId)
    .map((d: any) => ({ ...d, snapshot: JSON.parse(d.snapshot_json) }));

  res.json({
    eligibility,
    issued,
    directorName: getSetting('director_name', 'Dr. Prof. Elias dos Santos Castro'),
    directorTitle: getSetting('director_title', 'Diretor Acadêmico — IVED')
  });
});

app.post('/api/student/documents/issue', requireAuth, requireRole('aluno', 'admin'), (req, res) => {
  const studentId = req.user!.role === 'admin' && req.body?.studentId ? Number(req.body.studentId) : req.user!.id;
  const cohortId = Number(req.body?.cohortId);
  const docType = String(req.body?.docType || '');

  if (!['declaracao_matricula', 'historico_escolar', 'certificado_conclusao'].includes(docType)) {
    res.status(400).json({ error: 'Tipo de documento inválido.' });
    return;
  }
  if (!Number.isFinite(cohortId) || cohortId <= 0) {
    res.status(400).json({ error: 'Turma inválida para emissão do documento.' });
    return;
  }

  const student = db.prepare('SELECT * FROM users WHERE id = ?').get(studentId) as any;
  if (!student) {
    res.status(404).json({ error: 'Discente não encontrado.' });
    return;
  }

  const enrollment = db
    .prepare(
      `SELECT e.*, c.name as cohort_name, c.start_date, c.end_date,
              cr.title as course_title, cr.area, cr.modality, cr.workload_hours, cr.syllabus
       FROM enrollments e
       JOIN cohorts c ON c.id = e.cohort_id
       JOIN courses cr ON cr.id = c.course_id
       WHERE e.student_id = ? AND e.cohort_id = ?`
    )
    .get(studentId, cohortId) as any;

  if (!enrollment) {
    res.status(404).json({ error: 'Matrícula não encontrada para esta turma.' });
    return;
  }

  if (req.user!.role !== 'admin') {
    const access = verifyUserCanAccessCohort(req.user!, cohortId);
    if (!access.ok) {
      res.status(access.status).json({ error: access.error, financialBlocked: access.financialBlocked });
      return;
    }
  }

  const stats = getCohortDocumentStats(studentId, cohortId, enrollment);

  if (docType === 'certificado_conclusao' && req.user!.role !== 'admin') {
    if (!stats.isCompleted100 || !stats.all8Completed) {
      res.status(400).json({
        error: `Para emitir o Certificado Digital é necessário concluir os ${stats.totalModules} módulos e realizar todas as 8 avaliações modulares (concluídos: ${stats.completedModules}/${stats.totalModules} módulos · avaliações: ${stats.completedExamsCount}/${stats.totalModules}).`
      });
      return;
    }
    if (!stats.finalExamPassed) {
      res.status(400).json({
        error: `Para liberar o Certificado Digital é necessário alcançar Média Final igual ou superior a ${stats.minGrade.toFixed(2)} nas 8 avaliações modulares. Sua Média Final atual é ${stats.finalAverage.toFixed(2)}.`
      });
      return;
    }
    if (!stats.financialRegular) {
      res.status(400).json({
        error: 'Regularize pendências financeiras em atraso antes de emitir o Certificado Digital.'
      });
      return;
    }
    if (stats.hasFailedDiscipline) {
      res.status(400).json({
        error: 'Existem disciplinas com reprovação registrada neste curso.'
      });
      return;
    }
  }

  const autoRelease = getSetting('certificate_auto_release', 'true') === 'true';
  const approved = docType === 'certificado_conclusao' && !autoRelease && req.user!.role !== 'admin' ? 0 : 1;

  const hashSuffix = crypto
    .createHash('sha256')
    .update(`IVED-${studentId}-${cohortId}-${docType}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
  const verificationHash = `IVED-${hashSuffix}`;

  const snapshot = {
    studentName: student.name,
    studentEmail: student.email,
    cpf: student.cpf || 'Não informado',
    rg: student.rg || 'Não informado',
    courseTitle: enrollment.course_title,
    area: enrollment.area,
    modality: enrollment.modality,
    cohortName: enrollment.cohort_name,
    workloadHours: enrollment.workload_hours,
    syllabus: enrollment.syllabus,
    enrolledAt: enrollment.enrolled_at,
    startDate: enrollment.start_date,
    endDate: enrollment.end_date,
    completionDate: stats.completionDate,
    status: stats.academicStatusLabel,
    academicStatusLabel: stats.academicStatusLabel,
    currentModuleTitle: stats.currentModuleTitle,
    brandEditorial: 'IVED · Marca Editorial Escriba',
    progressPct: stats.progressPct,
    overallActivityPct: stats.overallActivityPct,
    completedModules: stats.completedModules,
    totalModules: stats.totalModules,
    completedExamsCount: stats.completedExamsCount,
    watchedVideos: stats.watchedVideos,
    totalVideos: stats.totalVideos,
    accessedMaterials: stats.accessedMaterials,
    totalMaterials: stats.totalMaterials,
    finalExamScore: stats.finalExamScore,
    partialAverage: stats.partialAverage,
    finalAverage: stats.finalAverage,
    avgGrade: stats.avgGrade,
    hasGrades: stats.hasGrades,
    modules: stats.modules,
    disciplines: stats.disciplines.map((d) => ({
      title: d.title,
      workloadHours: d.workloadHours,
      professorName: d.professorName,
      attendancePct: d.attendancePct,
      disciplineProgressPct: d.disciplineProgressPct,
      finalGrade: d.finalGrade,
      hasGrade: d.hasGrade,
      status: d.status
    })),
    directorName: getSetting('director_name', 'Dr. Prof. Elias dos Santos Castro'),
    directorTitle: getSetting('director_title', 'Diretor Acadêmico — IVED')
  };

  const info = db
    .prepare(
      `INSERT INTO issued_documents (student_id, cohort_id, doc_type, verification_hash, snapshot_json, issued_by, approved)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      studentId,
      cohortId,
      docType,
      verificationHash,
      JSON.stringify(snapshot),
      'Secretaria Acadêmica Digital — IVED',
      approved
    );

  const docId = Number(info.lastInsertRowid);

  recordAuditLog({
    actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
    category: 'certificado',
    action: docType === 'certificado_conclusao' ? 'CERTIFICADO_EMITIDO' : 'DOCUMENTO_ACADEMICO_EMITIDO',
    entityType: 'issued_document',
    entityId: docId,
    targetStudentId: studentId,
    summary: `${
      docType === 'certificado_conclusao'
        ? 'Certificado Digital de Conclusão'
        : docType === 'historico_escolar'
          ? 'Histórico Acadêmico'
          : 'Declaração de Matrícula'
    } emitido para ${student.name} (${enrollment.course_title}) — Código ${verificationHash}.`,
    metadata: {
      docType,
      cohortId,
      verificationHash,
      approved,
      progressPct: stats.progressPct,
      finalExamScore: stats.finalExamScore
    }
  });

  if (approved === 1 && docType === 'certificado_conclusao') {
    createStudentNotification({
      studentId,
      cohortId,
      category: 'secretaria',
      title: `Certificado Digital emitido — ${enrollment.course_title}`,
      message: `Seu Certificado de Conclusão (${verificationHash}) foi emitido e está disponível para download em PDF.`,
      linkTab: 'documents'
    });
  }

  const created = db.prepare('SELECT * FROM issued_documents WHERE id = ?').get(docId) as any;
  res.status(201).json({
    document: { ...created, snapshot }
  });
});

// ==================== PROFESSOR / TUTOR ====================
app.get('/api/professor/dashboard', requireAuth, requireRole('professor', 'admin'), (req, res) => {
  const whereClause = req.user!.role === 'admin' ? '' : 'WHERE d.professor_id = ?';
  const params = req.user!.role === 'admin' ? [] : [req.user!.id];

  const disciplines = db
    .prepare(
      `SELECT d.*, c.name as cohort_name, cr.title as course_title, cr.area, u.name as professor_name
       FROM disciplines d
       JOIN cohorts c ON c.id = d.cohort_id
       JOIN courses cr ON cr.id = d.course_id
       JOIN users u ON u.id = d.professor_id
       ${whereClause}
       ORDER BY d.id ASC`
    )
    .all(...params) as any[];

  const enrichedDisciplines = disciplines.map((d) => {
    const modules = db.prepare('SELECT * FROM modules WHERE discipline_id = ? ORDER BY order_index ASC').all(d.id) as any[];
    const enrichedMods = modules.map((m) => {
      const lessons = db.prepare('SELECT * FROM lessons WHERE module_id = ? ORDER BY order_index ASC').all(m.id) as any[];
      return {
        ...m,
        lessons: lessons.map((l) => ({
          ...l,
          attachments: db.prepare('SELECT * FROM lesson_attachments WHERE lesson_id = ?').all(l.id)
        }))
      };
    });

    const assessments = db.prepare('SELECT * FROM assessments WHERE discipline_id = ? ORDER BY id DESC').all(d.id);

    const roster = db
      .prepare(
        `SELECT dr.*, u.name as student_name, u.email as student_email, u.cpf
         FROM discipline_records dr
         JOIN users u ON u.id = dr.student_id
         WHERE dr.discipline_id = ?
         ORDER BY u.name ASC`
      )
      .all(d.id);

    return { ...d, modules: enrichedMods, assessments, roster };
  });

  const submissions = db
    .prepare(
      `SELECT s.*, a.title as assessment_title, a.discipline_id, a.max_score, d.title as discipline_title, u.name as student_name
       FROM assessment_submissions s
       JOIN assessments a ON a.id = s.assessment_id
       JOIN disciplines d ON d.id = a.discipline_id
       JOIN users u ON u.id = s.student_id
       ${req.user!.role === 'admin' ? '' : 'WHERE d.professor_id = ?'}
       ORDER BY CASE WHEN s.status = 'pendente_correcao' THEN 0 ELSE 1 END, s.submitted_at DESC`
    )
    .all(...params)
    .map((sub: any) => {
      const questions = db
        .prepare('SELECT * FROM assessment_questions WHERE assessment_id = ? ORDER BY order_index ASC')
        .all(sub.assessment_id) as any[];
      return {
        ...sub,
        answers: JSON.parse(sub.answers_json),
        questions: questions.map((q) => ({ ...q, options: q.options_json ? JSON.parse(q.options_json) : null }))
      };
    });

  const recentQuestions = db
    .prepare(
      `SELECT lc.*, l.title as lesson_title, d.title as discipline_title, u.name as author_name, u.role as author_role
       FROM lesson_comments lc
       JOIN lessons l ON l.id = lc.lesson_id
       JOIN modules m ON m.id = l.module_id
       JOIN disciplines d ON d.id = m.discipline_id
       JOIN users u ON u.id = lc.user_id
       ${req.user!.role === 'admin' ? '' : 'WHERE d.professor_id = ?'}
       ORDER BY lc.created_at DESC LIMIT 20`
    )
    .all(...params);

  const moduleForumTopics = queryModuleForumTopics(
    req.user!.role === 'admin' ? {} : { professorId: req.user!.id }
  );

  // Professor Analytics: Course & Individual Student Performance across taught cohorts
  const minPassingGrade = Number(getSetting('min_passing_grade', '7.0'));
  const cohortMap = new Map<number, { cohortId: number; cohortName: string; courseTitle: string; area: string }>();
  for (const d of enrichedDisciplines) {
    if (!cohortMap.has(d.cohort_id)) {
      cohortMap.set(d.cohort_id, {
        cohortId: d.cohort_id,
        cohortName: d.cohort_name,
        courseTitle: d.course_title,
        area: d.area
      });
    }
  }

  const studentPerformance: any[] = [];
  const courseStats: any[] = [];

  for (const cohortInfo of cohortMap.values()) {
    const enrolledRows = db
      .prepare(
        `SELECT e.id as enrollment_id, e.student_id, e.status as enrollment_status, e.financial_blocked, e.enrolled_at,
                u.name as student_name, u.email as student_email
         FROM enrollments e
         JOIN users u ON u.id = e.student_id
         WHERE e.cohort_id = ?
         ORDER BY u.name ASC`
      )
      .all(cohortInfo.cohortId) as Array<{
      enrollment_id: number;
      student_id: number;
      enrollment_status: string;
      financial_blocked: number;
      enrolled_at: string;
      student_name: string;
      student_email: string;
    }>;

    const cohortStudents: any[] = [];

    for (const st of enrolledRows) {
      const modProgress = computeCohortModuleProgress(st.student_id, cohortInfo.cohortId, false);

      const discGradeRow = db
        .prepare(
          `SELECT AVG(CASE WHEN dr.final_grade > 0 OR dr.manual_grade_override IS NOT NULL OR dr.status IN ('Aprovado', 'Reprovado') THEN dr.final_grade ELSE NULL END) as avg_grade,
                  MAX(CASE WHEN dr.status = 'Reprovado' THEN 1 ELSE 0 END) as has_failed
           FROM discipline_records dr
           JOIN disciplines d ON d.id = dr.discipline_id
           WHERE dr.student_id = ? AND d.cohort_id = ?`
        )
        .get(st.student_id, cohortInfo.cohortId) as { avg_grade: number | null; has_failed: number | null } | undefined;

      const latestActivityRow = db
        .prepare(
          `SELECT MAX(ts) as last_ts FROM (
             SELECT COALESCE(lp.completed_at, lp.video_watched_at) as ts
             FROM lesson_progress lp
             JOIN lessons l ON l.id = lp.lesson_id
             JOIN modules m ON m.id = l.module_id
             JOIN disciplines d ON d.id = m.discipline_id
             WHERE lp.student_id = ? AND d.cohort_id = ?
             UNION ALL
             SELECT ap.accessed_at as ts
             FROM attachment_progress ap
             JOIN lesson_attachments la ON la.id = ap.attachment_id
             JOIN lessons l ON l.id = la.lesson_id
             JOIN modules m ON m.id = l.module_id
             JOIN disciplines d ON d.id = m.discipline_id
             WHERE ap.student_id = ? AND d.cohort_id = ?
             UNION ALL
             SELECT mmr.read_at as ts
             FROM module_material_reads mmr
             JOIN modules m ON m.id = mmr.module_id
             JOIN disciplines d ON d.id = m.discipline_id
             WHERE mmr.student_id = ? AND d.cohort_id = ?
             UNION ALL
             SELECT s.submitted_at as ts
             FROM assessment_submissions s
             JOIN assessments a ON a.id = s.assessment_id
             JOIN disciplines d ON d.id = a.discipline_id
             WHERE s.student_id = ? AND d.cohort_id = ?
           )`
        )
        .get(
          st.student_id,
          cohortInfo.cohortId,
          st.student_id,
          cohortInfo.cohortId,
          st.student_id,
          cohortInfo.cohortId,
          st.student_id,
          cohortInfo.cohortId
        ) as { last_ts: string | null } | undefined;

      const finalExamScore =
        modProgress.completedExamsCount > 0 ? modProgress.finalAverage : null;
      const partialAverage = modProgress.partialAverage;
      const finalExamPassed =
        modProgress.all8ModulesCompleted && modProgress.finalAverage >= minPassingGrade;
      const disciplineAvgGrade =
        discGradeRow?.avg_grade !== null && discGradeRow?.avg_grade !== undefined
          ? Number(Number(discGradeRow.avg_grade).toFixed(2))
          : null;

      const supportReasons: string[] = [];
      if (st.financial_blocked === 1) {
        supportReasons.push('Acesso bloqueado por pendência financeira');
      }
      if (st.enrollment_status !== 'ativa') {
        supportReasons.push('Matrícula não está ativa');
      }
      if (modProgress.overallActivityPct === 0) {
        supportReasons.push('Nenhuma atividade modular iniciada ainda');
      } else if (modProgress.modulesCompletionPct < 50) {
        supportReasons.push(
          `Progresso abaixo de 50% (${modProgress.completedModules}/${modProgress.totalModules} módulos)`
        );
      }
      if (partialAverage !== null && partialAverage < minPassingGrade) {
        supportReasons.push(
          `Média modular parcial abaixo de ${minPassingGrade.toFixed(2)} (${partialAverage.toFixed(2)})`
        );
      }
      if (modProgress.all8ModulesCompleted && modProgress.finalAverage < minPassingGrade) {
        supportReasons.push(
          `Média Final dos 8 módulos abaixo de ${minPassingGrade.toFixed(2)} (${modProgress.finalAverage.toFixed(2)})`
        );
      }

      const row = {
        enrollmentId: st.enrollment_id,
        studentId: st.student_id,
        studentName: st.student_name,
        studentEmail: st.student_email,
        cohortId: cohortInfo.cohortId,
        cohortName: cohortInfo.cohortName,
        courseTitle: cohortInfo.courseTitle,
        enrollmentStatus: st.enrollment_status,
        financialBlocked: st.financial_blocked === 1,
        completedModules: modProgress.completedModules,
        totalModules: modProgress.totalModules,
        modulesCompletionPct: modProgress.modulesCompletionPct,
        watchedVideos: modProgress.watchedVideos,
        totalVideos: modProgress.totalVideos,
        accessedMaterials: modProgress.accessedMaterials,
        totalMaterials: modProgress.totalMaterials,
        completedExamsCount: modProgress.completedExamsCount,
        partialAverage,
        finalAverage: modProgress.finalAverage,
        overallActivityPct: modProgress.overallActivityPct,
        moduleBreakdown: modProgress.modules,
        finalExamScore: partialAverage !== null ? (modProgress.all8ModulesCompleted ? modProgress.finalAverage : partialAverage) : null,
        finalExamAttempts: modProgress.completedExamsCount,
        finalExamPassed,
        disciplineAvgGrade,
        lastActivityAt: latestActivityRow?.last_ts || st.enrolled_at,
        needsSupport: supportReasons.length > 0,
        supportReasons
      };

      cohortStudents.push(row);
      studentPerformance.push(row);
    }

    const totalStudents = cohortStudents.length;
    const avgProgressPct =
      totalStudents > 0
        ? Math.round(cohortStudents.reduce((acc, s) => acc + s.modulesCompletionPct, 0) / totalStudents)
        : 0;
    const avgCompletedModules =
      totalStudents > 0
        ? Number((cohortStudents.reduce((acc, s) => acc + s.completedModules, 0) / totalStudents).toFixed(1))
        : 0;
    const scoredStudents = cohortStudents.filter((s) => s.partialAverage !== null);
    const avgFinalExamScore =
      scoredStudents.length > 0
        ? Number(
            (scoredStudents.reduce((acc, s) => acc + Number(s.partialAverage || 0), 0) / scoredStudents.length).toFixed(
              2
            )
          )
        : null;

    courseStats.push({
      cohortId: cohortInfo.cohortId,
      cohortName: cohortInfo.cohortName,
      courseTitle: cohortInfo.courseTitle,
      area: cohortInfo.area,
      totalStudents,
      avgProgressPct,
      avgCompletedModules,
      totalModules: cohortStudents[0]?.totalModules ?? 8,
      avgFinalExamScore,
      submittedFinalCount: cohortStudents.filter((s) => s.completedExamsCount === s.totalModules && s.totalModules > 0).length,
      passedFinalCount: cohortStudents.filter((s) => s.finalExamPassed).length,
      studentsNeedingSupportCount: cohortStudents.filter((s) => s.needsSupport).length
    });
  }

  const allScores = studentPerformance
    .map((s) => (s.partialAverage !== null ? s.partialAverage : s.disciplineAvgGrade))
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const analyticsSummary = {
    totalStudents: studentPerformance.length,
    avgProgressPct:
      studentPerformance.length > 0
        ? Math.round(studentPerformance.reduce((acc, s) => acc + s.modulesCompletionPct, 0) / studentPerformance.length)
        : 0,
    avgAssessmentScore:
      allScores.length > 0
        ? Number((allScores.reduce((acc, v) => acc + v, 0) / allScores.length).toFixed(2))
        : null,
    studentsNeedingSupport: studentPerformance.filter((s) => s.needsSupport).length,
    minPassingGrade
  };

  res.json({
    disciplines: enrichedDisciplines,
    submissions,
    recentQuestions,
    moduleForumTopics,
    analyticsSummary,
    courseStats,
    studentPerformance
  });
});

// ==================== AGENTE DE IA AVALIADOR (GERAÇÃO & PUBLICAÇÃO) ====================
app.get('/api/ai/assessments/workspace', requireAuth, requireRole('professor', 'admin'), (req, res) => {
  const whereClause = req.user!.role === 'admin' ? '' : 'WHERE d.professor_id = ?';
  const params = req.user!.role === 'admin' ? [] : [req.user!.id];

  const rows = db
    .prepare(
      `SELECT m.id as module_id, m.title as module_title, m.order_index, m.workload_hours,
              m.summary, m.didactic_content,
              d.id as discipline_id, d.title as discipline_title, d.cohort_id,
              c.name as cohort_name, cr.id as course_id, cr.title as course_title, cr.area
       FROM modules m
       JOIN disciplines d ON d.id = m.discipline_id
       JOIN cohorts c ON c.id = d.cohort_id
       JOIN courses cr ON cr.id = d.course_id
       ${whereClause}
       ORDER BY cr.id ASC, c.id ASC, d.id ASC, m.order_index ASC, m.id ASC`
    )
    .all(...params) as any[];

  const examStmt = db.prepare(
    `SELECT a.*,
            (SELECT COUNT(*) FROM assessment_submissions s WHERE s.assessment_id = a.id) as submission_count
     FROM assessments a
     WHERE a.module_id = ? AND a.assessment_kind = 'module_exam'
     ORDER BY a.id ASC LIMIT 1`
  );
  const qStmt = db.prepare(
    'SELECT id, prompt, options_json, correct_option_index, rationale, points, order_index FROM assessment_questions WHERE assessment_id = ? ORDER BY order_index ASC, id ASC'
  );

  // Track global module index per cohort (1..8)
  const cohortCounters = new Map<number, number>();
  const modules = rows.map((r) => {
    const seq = (cohortCounters.get(r.cohort_id) || 0) + 1;
    cohortCounters.set(r.cohort_id, seq);

    const exam = examStmt.get(r.module_id) as any;
    const questions = exam
      ? (qStmt.all(exam.id) as any[]).map((q) => ({
          id: q.id,
          prompt: q.prompt,
          options: q.options_json ? JSON.parse(q.options_json) : ['', '', '', ''],
          correctOptionIndex: Number(q.correct_option_index ?? 0),
          rationale: q.rationale || '',
          points: Number(q.points || 1),
          orderIndex: q.order_index
        }))
      : [];

    return {
      moduleId: r.module_id,
      globalOrder: seq,
      moduleTitle: r.module_title,
      workloadHours: Number(r.workload_hours || 4),
      summary: r.summary || '',
      didacticContent: r.didactic_content || '',
      disciplineId: r.discipline_id,
      disciplineTitle: r.discipline_title,
      cohortId: r.cohort_id,
      cohortName: r.cohort_name,
      courseId: r.course_id,
      courseTitle: r.course_title,
      area: r.area,
      existingExam: exam
        ? {
            id: exam.id,
            title: exam.title,
            instructions: exam.instructions,
            dueDate: exam.due_date,
            generatedByAi: Boolean(exam.generated_by_ai),
            submissionCount: Number(exam.submission_count || 0),
            questions
          }
        : null
    };
  });

  res.json({ modules });
});

app.post('/api/ai/assessments/generate', requireAuth, requireRole('professor', 'admin'), async (req, res) => {
  try {
    const moduleId = Number(req.body?.moduleId);
    const instructionsNote = String(req.body?.instructionsNote || '').trim();
    if (!Number.isInteger(moduleId) || moduleId <= 0) {
      res.status(400).json({ error: 'Selecione um módulo válido.' });
      return;
    }

    const mod = db
      .prepare(
        `SELECT m.id, m.title, m.order_index, m.summary, m.didactic_content,
                d.professor_id, d.cohort_id, c.end_date, cr.title as course_title, cr.area
         FROM modules m
         JOIN disciplines d ON d.id = m.discipline_id
         JOIN cohorts c ON c.id = d.cohort_id
         JOIN courses cr ON cr.id = d.course_id
         WHERE m.id = ?`
      )
      .get(moduleId) as any;

    if (!mod) {
      res.status(404).json({ error: 'Módulo não encontrado.' });
      return;
    }
    if (req.user!.role !== 'admin' && mod.professor_id !== req.user!.id) {
      res.status(403).json({ error: 'Sem permissão para gerar avaliação neste módulo.' });
      return;
    }

    const orderedCohortMods = db
      .prepare(
        `SELECT m.id FROM modules m JOIN disciplines d ON d.id = m.discipline_id
         WHERE d.cohort_id = ? ORDER BY d.id ASC, m.order_index ASC, m.id ASC`
      )
      .all(mod.cohort_id) as Array<{ id: number }>;
    const globalOrder = Math.max(1, orderedCohortMods.findIndex((x) => x.id === mod.id) + 1);

    const materialText =
      (mod.didactic_content || '').trim() ||
      `${mod.title}\n${mod.summary || ''}`;

    const generated = await generateModuleExamWithAI({
      courseTitle: mod.course_title,
      courseArea: mod.area,
      moduleTitle: mod.title,
      moduleOrderIndex: globalOrder,
      moduleSummary: mod.summary || '',
      didacticContent: materialText,
      instructionsNote
    });

    res.json({
      draft: {
        moduleId: mod.id,
        title: `Avaliação do ${mod.title}`,
        instructions:
          'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), elaborada com apoio do Agente de IA Avaliador IVED.',
        dueDate: mod.end_date || '2026-12-30',
        agentSummary: generated.agentSummary,
        modelUsed: generated.modelUsed,
        questions: generated.questions
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao gerar avaliação com o Agente de IA.' });
  }
});

app.post('/api/ai/assessments/publish', requireAuth, requireRole('professor', 'admin'), (req, res) => {
  const { moduleId, title, instructions, dueDate, questions, generatedByAi } = req.body || {};
  const modId = Number(moduleId);

  if (!Number.isInteger(modId) || modId <= 0 || !title || !Array.isArray(questions) || questions.length !== 10) {
    res.status(400).json({ error: 'Informe módulo, título e exatamente 10 questões objetivas válidas.' });
    return;
  }

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!q?.prompt || !Array.isArray(q.options) || q.options.length !== 4 || q.options.some((o: any) => !String(o || '').trim())) {
      res.status(400).json({ error: `Questão ${i + 1} deve conter enunciado e exatamente 4 alternativas preenchidas.` });
      return;
    }
  }

  const mod = db
    .prepare(
      `SELECT m.id, m.title, d.id as discipline_id, d.course_id, d.cohort_id, d.professor_id, c.end_date
       FROM modules m
       JOIN disciplines d ON d.id = m.discipline_id
       JOIN cohorts c ON c.id = d.cohort_id
       WHERE m.id = ?`
    )
    .get(modId) as any;

  if (!mod) {
    res.status(404).json({ error: 'Módulo não encontrado.' });
    return;
  }
  if (req.user!.role !== 'admin' && mod.professor_id !== req.user!.id) {
    res.status(403).json({ error: 'Sem permissão para publicar avaliação neste módulo.' });
    return;
  }

  const tx = db.transaction(() => {
    const existingExam = db
      .prepare("SELECT id FROM assessments WHERE module_id = ? AND assessment_kind = 'module_exam' ORDER BY id ASC LIMIT 1")
      .get(modId) as { id: number } | undefined;

    let examId: number;
    if (existingExam) {
      db.prepare(
        `UPDATE assessments
         SET title = ?, instructions = ?, due_date = ?, max_score = 10.0, generated_by_ai = ?
         WHERE id = ?`
      ).run(
        String(title).trim(),
        String(instructions || '').trim(),
        String(dueDate || mod.end_date || '2026-12-30').trim(),
        generatedByAi ? 1 : 0,
        existingExam.id
      );
      db.prepare('DELETE FROM assessment_questions WHERE assessment_id = ?').run(existingExam.id);
      examId = existingExam.id;
    } else {
      const ins = db
        .prepare(
          `INSERT INTO assessments (discipline_id, course_id, module_id, assessment_kind, title, instructions, time_limit_minutes, due_date, max_score, generated_by_ai)
           VALUES (?, ?, ?, 'module_exam', ?, ?, 35, ?, 10.0, ?)`
        )
        .run(
          mod.discipline_id,
          mod.course_id,
          modId,
          String(title).trim(),
          String(instructions || '').trim(),
          String(dueDate || mod.end_date || '2026-12-30').trim(),
          generatedByAi ? 1 : 0
        );
      examId = Number(ins.lastInsertRowid);
    }

    const insertQ = db.prepare(
      `INSERT INTO assessment_questions (assessment_id, type, prompt, options_json, correct_option_index, rationale, points, order_index)
       VALUES (?, 'multipla_escolha', ?, ?, ?, ?, 1.0, ?)`
    );

    questions.forEach((q: any, idx: number) => {
      const corrIdx = Math.max(0, Math.min(3, Number(q.correctOptionIndex ?? 0)));
      insertQ.run(
        examId,
        String(q.prompt).trim(),
        JSON.stringify(q.options.map((o: any) => String(o).trim())),
        corrIdx,
        String(q.rationale || '').trim() || null,
        idx + 1
      );
    });

    return examId;
  });

  const examId = tx();

  recordAuditLog({
    actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
    category: 'sistema',
    action: generatedByAi ? 'AVALIACAO_GERADA_IA_PUBLICADA' : 'AVALIACAO_MODULAR_PUBLICADA',
    entityType: 'assessment',
    entityId: examId,
    summary: `Avaliação de 10 questões publicada para "${mod.title}" por ${req.user!.name}${generatedByAi ? ' (com Agente de IA)' : ''}.`,
    metadata: { moduleId: modId, examId, generatedByAi: Boolean(generatedByAi) }
  });

  notifyCohortActiveStudents(mod.cohort_id, {
    category: 'conteudo',
    title: `Avaliação atualizada — ${mod.title}`,
    message: `A avaliação objetiva de 10 questões de "${mod.title}" foi publicada/atualizada no AVA.`,
    linkTab: 'assessments',
    referenceId: examId
  });

  res.json({
    ok: true,
    assessmentId: examId,
    assessment: db.prepare('SELECT * FROM assessments WHERE id = ?').get(examId)
  });
});

app.post('/api/professor/modules', requireAuth, requireRole('professor', 'admin'), (req, res) => {
  const { disciplineId, title } = req.body || {};
  if (!disciplineId || !title) {
    res.status(400).json({ error: 'Informe disciplina e título do módulo.' });
    return;
  }
  const disc = db.prepare('SELECT * FROM disciplines WHERE id = ?').get(Number(disciplineId)) as any;
  if (!disc || (req.user!.role !== 'admin' && disc.professor_id !== req.user!.id)) {
    res.status(403).json({ error: 'Sem permissão nesta disciplina.' });
    return;
  }
  const nextIdx =
    ((db.prepare('SELECT MAX(order_index) as m FROM modules WHERE discipline_id = ?').get(disc.id) as any)?.m || 0) + 1;
  const info = db
    .prepare('INSERT INTO modules (discipline_id, title, order_index) VALUES (?, ?, ?)')
    .run(disc.id, String(title).trim(), nextIdx);
  res.status(201).json({ module: db.prepare('SELECT * FROM modules WHERE id = ?').get(info.lastInsertRowid) });
});

app.post('/api/professor/lessons', requireAuth, requireRole('professor', 'admin'), (req, res) => {
  const { moduleId, title, description, videoUrl, durationMinutes } = req.body || {};
  const rawVideoUrl = String(videoUrl || '').trim();
  const isLocalVideoAsset =
    rawVideoUrl.startsWith('/assets/aistudio/') &&
    (() => {
      const baseDir = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
      const resolvedPath = path.resolve(process.cwd(), 'public', rawVideoUrl.replace(/^\/+/, ''));
      return resolvedPath.startsWith(baseDir + path.sep) && fs.existsSync(resolvedPath);
    })();

  if (!moduleId || !title || !rawVideoUrl || (!isSafeHttpUrl(rawVideoUrl) && !isLocalVideoAsset)) {
    res.status(400).json({ error: 'Informe módulo, título e URL válida (http/https ou vídeo institucional).' });
    return;
  }
  const mod = db
    .prepare(
      'SELECT m.*, d.professor_id, d.cohort_id FROM modules m JOIN disciplines d ON d.id = m.discipline_id WHERE m.id = ?'
    )
    .get(Number(moduleId)) as any;
  if (!mod || (req.user!.role !== 'admin' && mod.professor_id !== req.user!.id)) {
    res.status(403).json({ error: 'Sem permissão neste módulo.' });
    return;
  }
  const nextIdx =
    ((db.prepare('SELECT MAX(order_index) as m FROM lessons WHERE module_id = ?').get(mod.id) as any)?.m || 0) + 1;
  const info = db
    .prepare(
      'INSERT INTO lessons (module_id, title, description, video_url, duration_minutes, order_index) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      mod.id,
      String(title).trim(),
      String(description || '').trim(),
      String(videoUrl).trim(),
      Number(durationMinutes || 40),
      nextIdx
    );

  notifyCohortActiveStudents(mod.cohort_id, {
    category: 'conteudo',
    title: 'Nova videoaula publicada',
    message: `A aula "${String(title).trim()}" foi adicionada em ${mod.title}.`,
    linkTab: 'classroom',
    referenceId: Number(info.lastInsertRowid)
  });

  res.status(201).json({ lesson: db.prepare('SELECT * FROM lessons WHERE id = ?').get(info.lastInsertRowid) });
});

app.post('/api/professor/attachments', requireAuth, requireRole('professor', 'admin'), (req, res) => {
  const { lessonId, title, type, url } = req.body || {};
  const validTypes = ['PDF', 'Slides', 'Jurisprudência', 'Texto Teológico', 'Link Externo'];
  const rawUrl = String(url || '').trim();
  const isLocalAsset = rawUrl.startsWith('/assets/aistudio/') && (() => {
    const baseDir = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
    const resolvedPath = path.resolve(process.cwd(), 'public', rawUrl.replace(/^\/+/, ''));
    return resolvedPath.startsWith(baseDir + path.sep) && fs.existsSync(resolvedPath);
  })();

  if (!lessonId || !title || !validTypes.includes(type) || (!isSafeHttpUrl(rawUrl) && !isLocalAsset)) {
    res.status(400).json({ error: 'Informe aula, título, tipo válido e URL http/https ou apostila institucional.' });
    return;
  }

  const lessonRow = db
    .prepare(
      `SELECT l.id, l.title as lesson_title, d.professor_id, d.cohort_id
       FROM lessons l
       JOIN modules m ON m.id = l.module_id
       JOIN disciplines d ON d.id = m.discipline_id
       WHERE l.id = ?`
    )
    .get(Number(lessonId)) as any;

  if (!lessonRow || (req.user!.role !== 'admin' && lessonRow.professor_id !== req.user!.id)) {
    res.status(403).json({ error: 'Sem permissão para anexar material nesta aula.' });
    return;
  }

  const info = db
    .prepare('INSERT INTO lesson_attachments (lesson_id, title, type, url) VALUES (?, ?, ?, ?)')
    .run(Number(lessonId), String(title).trim(), type, rawUrl);

  notifyCohortActiveStudents(lessonRow.cohort_id, {
    category: 'conteudo',
    title: 'Novo material didático disponível',
    message: `O material "${String(title).trim()}" (${type}) foi anexado à aula "${lessonRow.lesson_title}".`,
    linkTab: 'classroom',
    referenceId: Number(info.lastInsertRowid)
  });

  res.status(201).json({ attachment: db.prepare('SELECT * FROM lesson_attachments WHERE id = ?').get(info.lastInsertRowid) });
});

app.post('/api/professor/assessments', requireAuth, requireRole('professor', 'admin'), (req, res) => {
  const { disciplineId, moduleId, title, instructions, timeLimitMinutes, dueDate, questions } = req.body || {};
  if (!disciplineId || !title || !dueDate || !Array.isArray(questions) || questions.length === 0) {
    res.status(400).json({ error: 'Informe disciplina, título, prazo e ao menos uma questão.' });
    return;
  }

  const disc = db.prepare('SELECT id, cohort_id, professor_id, title FROM disciplines WHERE id = ?').get(Number(disciplineId)) as any;
  if (!disc || (req.user!.role !== 'admin' && disc.professor_id !== req.user!.id)) {
    res.status(403).json({ error: 'Sem permissão para publicar avaliação nesta disciplina.' });
    return;
  }

  const maxScore = questions.reduce((sum: number, q: any) => sum + Number(q.points || 0), 0);
  const info = db
    .prepare(
      `INSERT INTO assessments (discipline_id, module_id, title, instructions, time_limit_minutes, due_date, max_score)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      Number(disciplineId),
      moduleId ? Number(moduleId) : null,
      String(title).trim(),
      String(instructions || '').trim(),
      timeLimitMinutes ? Number(timeLimitMinutes) : null,
      String(dueDate).trim(),
      maxScore
    );

  const assessmentId = info.lastInsertRowid as number;
  const insertQ = db.prepare(
    `INSERT INTO assessment_questions (assessment_id, type, prompt, options_json, correct_option_index, points, order_index)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  questions.forEach((q: any, idx: number) => {
    insertQ.run(
      assessmentId,
      q.type === 'discursiva' ? 'discursiva' : 'multipla_escolha',
      String(q.prompt).trim(),
      q.type === 'discursiva' ? null : JSON.stringify(q.options || []),
      q.type === 'discursiva' ? null : Number(q.correctOptionIndex || 0),
      Number(q.points || 2.5),
      idx + 1
    );
  });

  notifyCohortActiveStudents(disc.cohort_id, {
    category: 'conteudo',
    title: 'Nova avaliação online publicada',
    message: `A atividade "${String(title).trim()}" está disponível em Avaliações Online com prazo até ${String(dueDate).trim()}.`,
    linkTab: 'assessments',
    referenceId: assessmentId
  });

  res.status(201).json({ assessment: db.prepare('SELECT * FROM assessments WHERE id = ?').get(assessmentId) });
});

app.post('/api/professor/submissions/:id/grade', requireAuth, requireRole('professor', 'admin'), (req, res) => {
  const submissionId = Number(req.params.id);
  const manualScore = Number(req.body?.manualScore ?? 0);
  const feedback = String(req.body?.feedback || '').trim();

  const sub = db
    .prepare(
      `SELECT s.*, a.discipline_id, a.max_score
       FROM assessment_submissions s JOIN assessments a ON a.id = s.assessment_id WHERE s.id = ?`
    )
    .get(submissionId) as any;

  if (!sub) {
    res.status(404).json({ error: 'Submissão não encontrada.' });
    return;
  }

  const totalScore = Math.min(sub.max_score, Number((sub.auto_score + manualScore).toFixed(2)));
  db.prepare(
    `UPDATE assessment_submissions
     SET manual_score = ?, total_score = ?, professor_feedback = ?, status = 'corrigida', graded_at = ?
     WHERE id = ?`
  ).run(manualScore, totalScore, feedback, new Date().toISOString(), submissionId);

  recalculateDisciplineGrade(sub.student_id, sub.discipline_id);

  const studentUser = db.prepare('SELECT name FROM users WHERE id = ?').get(sub.student_id) as { name: string } | undefined;
  recordAuditLog({
    actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
    category: 'aluno',
    action: 'AVALIACAO_CORRIGIDA',
    entityType: 'assessment_submission',
    entityId: submissionId,
    targetStudentId: sub.student_id,
    summary: `Nota da avaliação corrigida para ${studentUser?.name || `Discente #${sub.student_id}`}: ${totalScore.toFixed(2)}/${sub.max_score}.`,
    metadata: { assessmentId: sub.assessment_id, disciplineId: sub.discipline_id, totalScore, manualScore }
  });

  res.json({ submission: db.prepare('SELECT * FROM assessment_submissions WHERE id = ?').get(submissionId) });
});

app.post('/api/professor/gradebook', requireAuth, requireRole('professor', 'admin'), (req, res) => {
  const { recordId, attendancePct, manualGradeOverride, status } = req.body || {};
  const rec = db.prepare('SELECT * FROM discipline_records WHERE id = ?').get(Number(recordId)) as any;
  if (!rec) {
    res.status(404).json({ error: 'Registro no diário não encontrado.' });
    return;
  }

  const validStatus = ['Cursando', 'Aprovado', 'Reprovado'].includes(status) ? status : rec.status;
  const att = Math.max(0, Math.min(100, Number(attendancePct ?? rec.attendance_pct)));
  const override = manualGradeOverride === '' || manualGradeOverride === null || manualGradeOverride === undefined ? null : Number(manualGradeOverride);
  const finalGrade = override !== null ? override : rec.final_grade;

  db.prepare(
    'UPDATE discipline_records SET attendance_pct = ?, manual_grade_override = ?, final_grade = ?, status = ? WHERE id = ?'
  ).run(att, override, finalGrade, validStatus, rec.id);

  const studentUser = db.prepare('SELECT name FROM users WHERE id = ?').get(rec.student_id) as { name: string } | undefined;
  recordAuditLog({
    actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
    category: 'aluno',
    action: 'DIARIO_ALUNO_ATUALIZADO',
    entityType: 'discipline_record',
    entityId: rec.id,
    targetStudentId: rec.student_id,
    summary: `Registro acadêmico de ${studentUser?.name || `Discente #${rec.student_id}`} atualizado (Freq.: ${att}%, Nota: ${Number(finalGrade).toFixed(1)}, Situação: ${validStatus}).`,
    metadata: { disciplineId: rec.discipline_id, attendancePct: att, finalGrade, status: validStatus }
  });

  res.json({ record: db.prepare('SELECT * FROM discipline_records WHERE id = ?').get(rec.id) });
});

// ==================== ADMIN / SECRETARIA ACADÊMICA ====================
app.get('/api/admin/dashboard', requireAuth, requireRole('admin'), (_req, res) => {
  const activeStudents = (
    db.prepare("SELECT COUNT(DISTINCT student_id) as cnt FROM enrollments WHERE status = 'ativa'").get() as { cnt: number }
  ).cnt;

  const receivedTotalCents = (
    db
      .prepare("SELECT COALESCE(SUM(amount_cents), 0) as total FROM faturas WHERE status IN ('RECEIVED', 'CONFIRMED')")
      .get() as { total: number }
  ).total;

  const overdueTotalCents = (
    db.prepare("SELECT COALESCE(SUM(amount_cents), 0) as total FROM faturas WHERE status = 'OVERDUE'").get() as {
      total: number;
    }
  ).total;

  const pendingTotalCents = (
    db.prepare("SELECT COALESCE(SUM(amount_cents), 0) as total FROM faturas WHERE status = 'PENDING'").get() as {
      total: number;
    }
  ).total;

  const recentEnrollments = db
    .prepare(
      `SELECT e.*, u.name as student_name, u.email as student_email, u.cpf,
              c.name as cohort_name, cr.title as course_title, cr.area
       FROM enrollments e
       JOIN users u ON u.id = e.student_id
       JOIN cohorts c ON c.id = e.cohort_id
       JOIN courses cr ON cr.id = c.course_id
       ORDER BY e.enrolled_at DESC LIMIT 20`
    )
    .all();

  const courses = db.prepare('SELECT * FROM courses ORDER BY id ASC').all();
  const cohorts = db
    .prepare(
      `SELECT c.*, cr.title as course_title, cr.area,
              (SELECT COUNT(*) FROM enrollments e WHERE e.cohort_id = c.id) as student_count
       FROM cohorts c JOIN courses cr ON cr.id = c.course_id
       ORDER BY c.start_date DESC`
    )
    .all();

  const disciplines = db
    .prepare(
      `SELECT d.*, c.name as cohort_name, cr.title as course_title, u.name as professor_name
       FROM disciplines d
       JOIN cohorts c ON c.id = d.cohort_id
       JOIN courses cr ON cr.id = d.course_id
       JOIN users u ON u.id = d.professor_id
       ORDER BY d.id ASC`
    )
    .all();

  const users = db
    .prepare('SELECT id, name, email, role, cpf, phone, specialty, created_at FROM users ORDER BY role ASC, name ASC')
    .all();

  const settingsRows = db.prepare('SELECT key, value FROM app_settings').all() as Array<{ key: string; value: string }>;
  const settings: Record<string, string> = {};
  for (const r of settingsRows) settings[r.key] = r.value;

  const documents = db
    .prepare(
      `SELECT d.*, u.name as student_name, c.name as cohort_name
       FROM issued_documents d
       JOIN users u ON u.id = d.student_id
       JOIN cohorts c ON c.id = d.cohort_id
       ORDER BY d.issued_at DESC`
    )
    .all();

  res.json({
    kpis: {
      activeStudents,
      receivedTotalCents,
      overdueTotalCents,
      pendingTotalCents
    },
    recentEnrollments,
    courses,
    cohorts,
    disciplines,
    users,
    settings,
    documents
  });
});

app.post('/api/admin/courses', requireAuth, requireRole('admin'), (req, res) => {
  const { title, area, modality, workloadHours, syllabus, totalPriceReais, installmentCount, allowsSingle, allowsRecurring } =
    req.body || {};
  if (!title || !['Teológica', 'Jurídica'].includes(area) || !workloadHours || !totalPriceReais) {
    res.status(400).json({ error: 'Preencha os dados obrigatórios do curso.' });
    return;
  }

  const cover =
    area === 'Teológica'
      ? '/src/assets/images/course_teologia_1795718544173.jpg'
      : '/src/assets/images/course_direito_1795718544445.jpg';

  const info = db
    .prepare(
      `INSERT INTO courses (title, area, modality, workload_hours, syllabus, total_price_cents, installment_count, allows_single_payment, allows_recurring, cover_image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(title).trim(),
      area,
      'Curso Livre',
      Number(workloadHours),
      String(syllabus || '').trim(),
      Math.round(Number(totalPriceReais) * 100),
      Number(installmentCount || 12),
      allowsSingle ? 1 : 0,
      allowsRecurring ? 1 : 0,
      cover
    );
  res.status(201).json({ course: db.prepare('SELECT * FROM courses WHERE id = ?').get(info.lastInsertRowid) });
});

app.post('/api/admin/cohorts', requireAuth, requireRole('admin'), (req, res) => {
  const { courseId, name, startDate, endDate, status } = req.body || {};
  if (!courseId || !name || !startDate || !endDate) {
    res.status(400).json({ error: 'Preencha todos os campos da turma.' });
    return;
  }
  const info = db
    .prepare('INSERT INTO cohorts (course_id, name, start_date, end_date, status) VALUES (?, ?, ?, ?, ?)')
    .run(
      Number(courseId),
      String(name).trim(),
      String(startDate),
      String(endDate),
      ['aberta', 'em_andamento', 'encerrada'].includes(status) ? status : 'aberta'
    );
  res.status(201).json({ cohort: db.prepare('SELECT * FROM cohorts WHERE id = ?').get(info.lastInsertRowid) });
});

app.post('/api/admin/disciplines', requireAuth, requireRole('admin'), (req, res) => {
  const { cohortId, professorId, title, workloadHours, syllabus } = req.body || {};
  const cohort = db.prepare('SELECT * FROM cohorts WHERE id = ?').get(Number(cohortId)) as any;
  if (!cohort || !professorId || !title || !workloadHours) {
    res.status(400).json({ error: 'Informe turma, professor, título e carga horária.' });
    return;
  }
  const info = db
    .prepare(
      'INSERT INTO disciplines (course_id, cohort_id, professor_id, title, workload_hours, syllabus) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      cohort.course_id,
      cohort.id,
      Number(professorId),
      String(title).trim(),
      Number(workloadHours),
      String(syllabus || '').trim()
    );
  res.status(201).json({ discipline: db.prepare('SELECT * FROM disciplines WHERE id = ?').get(info.lastInsertRowid) });
});

app.post('/api/admin/users', requireAuth, requireRole('admin'), (req, res) => {
  const { name, email, password, role, specialty, cpf, phone } = req.body || {};
  if (!name || !email || !password || !['admin', 'professor', 'aluno'].includes(role)) {
    res.status(400).json({ error: 'Dados inválidos para criação de usuário.' });
    return;
  }
  const cleanEmail = String(email).trim().toLowerCase();
  if (db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(cleanEmail)) {
    res.status(409).json({ error: 'E-mail já cadastrado.' });
    return;
  }
  const info = db
    .prepare('INSERT INTO users (name, email, password_hash, role, specialty, cpf, phone) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(
      String(name).trim(),
      cleanEmail,
      hashPassword(String(password)),
      role,
      specialty ? String(specialty).trim() : null,
      cpf ? String(cpf).trim() : null,
      phone ? String(phone).trim() : null
    );
  const createdUserId = Number(info.lastInsertRowid);
  recordAuditLog({
    actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
    category: role === 'aluno' ? 'aluno' : 'sistema',
    action: role === 'aluno' ? 'ALUNO_CADASTRADO' : 'USUARIO_CADASTRADO',
    entityType: 'user',
    entityId: createdUserId,
    targetStudentId: role === 'aluno' ? createdUserId : null,
    summary: `Novo usuário (${role}) cadastrado pela Secretaria: ${String(name).trim()} (${cleanEmail}).`,
    metadata: { role, email: cleanEmail }
  });

  res.status(201).json({
    user: db.prepare('SELECT id, name, email, role, specialty, cpf, phone FROM users WHERE id = ?').get(createdUserId)
  });
});

app.post('/api/admin/users/:id/reset-password', requireAuth, requireRole('admin'), (req, res) => {
  const userId = Number(req.params.id);
  const password = String(req.body?.password || '');

  if (!Number.isInteger(userId) || userId <= 0) {
    res.status(400).json({ error: 'Identificador de usuário inválido.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' });
    return;
  }

  const targetUser = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(userId) as
    | { id: number; name: string; email: string; role: string }
    | undefined;
  if (!targetUser) {
    res.status(404).json({ error: 'Usuário não encontrado.' });
    return;
  }

  const hashed = hashPassword(password);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashed, userId);

  recordAuditLog({
    actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
    category: targetUser.role === 'aluno' ? 'aluno' : 'sistema',
    action: 'SENHA_REDEFINIDA',
    entityType: 'user',
    entityId: targetUser.id,
    targetStudentId: targetUser.role === 'aluno' ? targetUser.id : null,
    summary: `Senha de acesso redefinida administrativamente para ${targetUser.name} (${targetUser.email}).`,
    metadata: { targetRole: targetUser.role }
  });

  res.json({
    ok: true,
    user: targetUser,
    message: `Senha de ${targetUser.name} (${targetUser.email}) redefinida com sucesso.`
  });
});

app.post('/api/admin/auth/reopen-setup', requireAuth, requireRole('admin'), (_req, res) => {
  const primaryAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1").get() as
    | { id: number }
    | undefined;

  const tx = db.transaction(() => {
    if (primaryAdmin) {
      db.prepare('UPDATE users SET password_hash = NULL WHERE id = ?').run(primaryAdmin.id);
    }
    db.prepare(
      `UPDATE users SET password_hash = NULL
       WHERE LOWER(email) IN (
         'secretaria@ived.edu.br',
         'prof.teologia@ived.edu.br',
         'prof.direito@ived.edu.br',
         'aluno@ived.edu.br',
         'mariana.costa@ived.edu.br'
       )`
    ).run();
  });
  tx();

  res.json({
    ok: true,
    needsInitialSetup: isInitialSetupRequired(),
    message: 'Configuração inicial reaberta. Defina a nova senha institucional no modal de acesso.'
  });
});

app.patch('/api/admin/settings', requireAuth, requireRole('admin'), (req, res) => {
  const allowedKeys = [
    'block_on_overdue',
    'min_passing_grade',
    'min_attendance_pct',
    'certificate_auto_release',
    'director_name',
    'director_title'
  ];
  const upsert = db.prepare('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)');
  for (const key of allowedKeys) {
    if (req.body && req.body[key] !== undefined) {
      upsert.run(key, String(req.body[key]));
    }
  }
  res.json({ ok: true });
});

app.post('/api/admin/enrollments/:id/toggle-block', requireAuth, requireRole('admin'), (req, res) => {
  const enr = db.prepare('SELECT * FROM enrollments WHERE id = ?').get(Number(req.params.id)) as any;
  if (!enr) {
    res.status(404).json({ error: 'Matrícula não encontrada.' });
    return;
  }
  const nextVal = enr.financial_blocked === 1 ? 0 : 1;
  db.prepare('UPDATE enrollments SET financial_blocked = ? WHERE id = ?').run(nextVal, enr.id);

  createStudentNotification({
    studentId: enr.student_id,
    category: 'secretaria',
    title: nextVal === 1 ? 'Acesso suspenso por pendência financeira' : 'Acesso ao AVA restabelecido',
    message:
      nextVal === 1
        ? 'A Secretaria registrou restrição financeira nesta matrícula. Regularize no módulo Financeiro para liberar as aulas.'
        : 'Sua matrícula foi regularizada pela Secretaria e o acesso completo ao AVA está liberado.',
    linkTab: nextVal === 1 ? 'financial' : 'classroom',
    cohortId: enr.cohort_id
  });

  const studentInfo = db.prepare('SELECT name FROM users WHERE id = ?').get(enr.student_id) as { name: string } | undefined;
  recordAuditLog({
    actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
    category: 'aluno',
    action: nextVal === 1 ? 'MATRICULA_BLOQUEADA_FINANCEIRO' : 'MATRICULA_DESBLOQUEADA_FINANCEIRO',
    entityType: 'enrollment',
    entityId: enr.id,
    targetStudentId: enr.student_id,
    summary: `${nextVal === 1 ? 'Bloqueio' : 'Desbloqueio'} financeiro aplicado à matrícula #${enr.id} de ${studentInfo?.name || `Discente #${enr.student_id}`}.`,
    metadata: { cohortId: enr.cohort_id, financialBlocked: nextVal === 1 }
  });

  res.json({ financial_blocked: nextVal });
});

app.post('/api/admin/enrollments/:id/toggle-status', requireAuth, requireRole('admin'), (req, res) => {
  const enr = db.prepare('SELECT * FROM enrollments WHERE id = ?').get(Number(req.params.id)) as any;
  if (!enr) {
    res.status(404).json({ error: 'Matrícula não encontrada.' });
    return;
  }
  const nextStatus = enr.status === 'ativa' ? 'trancada' : 'ativa';
  db.prepare('UPDATE enrollments SET status = ? WHERE id = ?').run(nextStatus, enr.id);

  createStudentNotification({
    studentId: enr.student_id,
    category: 'secretaria',
    title: nextStatus === 'ativa' ? 'Matrícula reativada pela Secretaria' : 'Matrícula trancada pela Secretaria',
    message:
      nextStatus === 'ativa'
        ? 'Sua matrícula voltou ao status ativo e você já pode acessar as videoaulas, apostilas e o fórum.'
        : 'Sua matrícula foi alterada para trancada pela Secretaria Acadêmica.',
    linkTab: nextStatus === 'ativa' ? 'classroom' : 'overview',
    cohortId: enr.cohort_id
  });

  const studentInfo = db.prepare('SELECT name FROM users WHERE id = ?').get(enr.student_id) as { name: string } | undefined;
  recordAuditLog({
    actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
    category: 'aluno',
    action: 'STATUS_MATRICULA_ALTERADO',
    entityType: 'enrollment',
    entityId: enr.id,
    targetStudentId: enr.student_id,
    summary: `Status da matrícula #${enr.id} de ${studentInfo?.name || `Discente #${enr.student_id}`} alterado para "${nextStatus}".`,
    metadata: { cohortId: enr.cohort_id, previousStatus: enr.status, nextStatus }
  });

  res.json({ status: nextStatus });
});

app.post('/api/admin/documents/:id/approve', requireAuth, requireRole('admin'), (req, res) => {
  const docId = Number(req.params.id);
  const doc = db.prepare('SELECT * FROM issued_documents WHERE id = ?').get(docId) as any;
  if (!doc) {
    res.status(404).json({ error: 'Documento não encontrado.' });
    return;
  }
  db.prepare('UPDATE issued_documents SET approved = 1 WHERE id = ?').run(docId);

  createStudentNotification({
    studentId: doc.student_id,
    category: 'secretaria',
    title: 'Documento homologado na Secretaria Digital',
    message: `Seu documento oficial (${doc.verification_hash}) foi homologado pela Secretaria e está pronto para download em PDF.`,
    linkTab: 'documents',
    cohortId: doc.cohort_id,
    referenceId: docId
  });

  const studentInfo = db.prepare('SELECT name FROM users WHERE id = ?').get(doc.student_id) as { name: string } | undefined;
  recordAuditLog({
    actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
    category: 'certificado',
    action: 'DOCUMENTO_HOMOLOGADO',
    entityType: 'issued_document',
    entityId: docId,
    targetStudentId: doc.student_id,
    summary: `Documento (${doc.doc_type}) código ${doc.verification_hash} de ${studentInfo?.name || `Discente #${doc.student_id}`} homologado pela Secretaria.`,
    metadata: { docType: doc.doc_type, verificationHash: doc.verification_hash, cohortId: doc.cohort_id }
  });

  res.json({ ok: true });
});

app.post('/api/admin/notifications/broadcast', requireAuth, requireRole('admin'), (req, res) => {
  const targetType = req.body?.targetType;
  const cohortId = req.body?.cohortId ? Number(req.body.cohortId) : undefined;
  const studentId = req.body?.studentId ? Number(req.body.studentId) : undefined;
  const title = String(req.body?.title || '').trim();
  const message = String(req.body?.message || '').trim();
  const linkTab = req.body?.linkTab as NotificationLinkTab | undefined;

  if (!['all', 'cohort', 'student'].includes(targetType)) {
    res.status(400).json({ error: 'Selecione um público válido para o aviso.' });
    return;
  }
  if (title.length < 3 || title.length > 160) {
    res.status(400).json({ error: 'Informe um título para o aviso (entre 3 e 160 caracteres).' });
    return;
  }
  if (message.length < 5 || message.length > 1500) {
    res.status(400).json({ error: 'Informe a mensagem do aviso (entre 5 e 1500 caracteres).' });
    return;
  }

  let sentCount = 0;
  if (targetType === 'student') {
    if (!studentId || !Number.isInteger(studentId) || studentId <= 0) {
      res.status(400).json({ error: 'Selecione um discente válido.' });
      return;
    }
    const student = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'aluno'").get(studentId) as
      | { id: number }
      | undefined;
    if (!student) {
      res.status(404).json({ error: 'Discente não encontrado.' });
      return;
    }
    createStudentNotification({
      studentId: student.id,
      category: 'secretaria',
      title,
      message,
      linkTab: linkTab || 'overview'
    });
    sentCount = 1;
  } else if (targetType === 'cohort') {
    if (!cohortId || !Number.isInteger(cohortId) || cohortId <= 0) {
      res.status(400).json({ error: 'Selecione uma turma válida.' });
      return;
    }
    const recipients = db
      .prepare("SELECT DISTINCT student_id FROM enrollments WHERE cohort_id = ? AND status = 'ativa'")
      .all(cohortId) as Array<{ student_id: number }>;
    for (const r of recipients) {
      createStudentNotification({
        studentId: r.student_id,
        category: 'secretaria',
        title,
        message,
        linkTab: linkTab || 'overview',
        cohortId
      });
      sentCount++;
    }
  } else {
    const recipients = db
      .prepare("SELECT id FROM users WHERE role = 'aluno'")
      .all() as Array<{ id: number }>;
    for (const r of recipients) {
      createStudentNotification({
        studentId: r.id,
        category: 'secretaria',
        title,
        message,
        linkTab: linkTab || 'overview'
      });
      sentCount++;
    }
  }

  res.status(201).json({
    ok: true,
    sentCount,
    message: `Aviso enviado para ${sentCount} ${sentCount === 1 ? 'discente' : 'discentes'}.`
  });
});

// ==================== SUPPORT TICKETS & PUBLIC CONTACT ADMIN ====================
function queryAccessibleTicketsForUser(user: { id: number; role: UserRole }) {
  let tickets: any[] = [];
  if (user.role === 'admin') {
    tickets = db
      .prepare(
        `SELECT t.*, u.name as requester_name, u.email as requester_email, c.name as cohort_name
         FROM support_tickets t
         JOIN users u ON u.id = t.requester_id
         LEFT JOIN cohorts c ON c.id = t.cohort_id
         ORDER BY CASE t.status WHEN 'aberto' THEN 0 WHEN 'em_analise' THEN 1 WHEN 'respondido' THEN 2 ELSE 3 END,
                  t.updated_at DESC, t.id DESC`
      )
      .all() as any[];
  } else if (user.role === 'professor') {
    tickets = db
      .prepare(
        `SELECT t.*, u.name as requester_name, u.email as requester_email, c.name as cohort_name
         FROM support_tickets t
         JOIN users u ON u.id = t.requester_id
         LEFT JOIN cohorts c ON c.id = t.cohort_id
         WHERE t.requester_id = ?
            OR (t.target_role = 'docente' AND (t.cohort_id IS NULL OR t.cohort_id IN (SELECT DISTINCT cohort_id FROM disciplines WHERE professor_id = ?)))
         ORDER BY CASE t.status WHEN 'aberto' THEN 0 WHEN 'em_analise' THEN 1 WHEN 'respondido' THEN 2 ELSE 3 END,
                  t.updated_at DESC, t.id DESC`
      )
      .all(user.id, user.id) as any[];
  } else {
    tickets = db
      .prepare(
        `SELECT t.*, u.name as requester_name, u.email as requester_email, c.name as cohort_name
         FROM support_tickets t
         JOIN users u ON u.id = t.requester_id
         LEFT JOIN cohorts c ON c.id = t.cohort_id
         WHERE t.requester_id = ?
         ORDER BY CASE t.status WHEN 'aberto' THEN 0 WHEN 'em_analise' THEN 1 WHEN 'respondido' THEN 2 ELSE 3 END,
                  t.updated_at DESC, t.id DESC`
      )
      .all(user.id) as any[];
  }

  const msgStmt = db.prepare(
    `SELECT m.*, u.name as sender_name, u.role as sender_role
     FROM support_ticket_messages m
     JOIN users u ON u.id = m.sender_id
     WHERE m.ticket_id = ?
     ORDER BY m.created_at ASC, m.id ASC`
  );

  return tickets.map((t) => ({
    ...t,
    messages: msgStmt.all(t.id)
  }));
}

function userCanAccessTicket(user: { id: number; role: UserRole }, ticket: any): boolean {
  if (!ticket) return false;
  if (user.role === 'admin') return true;
  if (ticket.requester_id === user.id) return true;
  if (user.role === 'professor' && ticket.target_role === 'docente') {
    if (!ticket.cohort_id) return true;
    const assigned = db
      .prepare('SELECT id FROM disciplines WHERE professor_id = ? AND cohort_id = ? LIMIT 1')
      .get(user.id, ticket.cohort_id);
    return Boolean(assigned);
  }
  return false;
}

app.get('/api/tickets', requireAuth, requireRole('aluno', 'professor', 'admin'), (req, res) => {
  const tickets = queryAccessibleTicketsForUser(req.user!);
  const cohorts = db
    .prepare(
      `SELECT c.id, c.name, cr.title as course_title
       FROM cohorts c
       JOIN courses cr ON cr.id = c.course_id
       ORDER BY c.id ASC`
    )
    .all();

  let publicContacts: any[] = [];
  if (req.user!.role === 'admin') {
    publicContacts = db
      .prepare(
        `SELECT pc.*, u.name as replied_by_name
         FROM public_contact_messages pc
         LEFT JOIN users u ON u.id = pc.replied_by
         ORDER BY CASE pc.status WHEN 'novo' THEN 0 WHEN 'em_atendimento' THEN 1 ELSE 2 END,
                  pc.created_at DESC, pc.id DESC`
      )
      .all();
  }

  res.json({ tickets, cohorts, publicContacts });
});

app.post('/api/tickets', requireAuth, requireRole('aluno', 'professor', 'admin'), (req, res) => {
  const targetRole = String(req.body?.targetRole || 'secretaria').trim();
  const category = String(req.body?.category || '').trim();
  const priority = String(req.body?.priority || 'normal').trim();
  const subject = String(req.body?.subject || '').trim();
  const message = String(req.body?.message || '').trim();
  const rawCohortId = req.body?.cohortId ? Number(req.body.cohortId) : null;

  const allowedTargets = ['secretaria', 'docente', 'suporte_tecnico'];
  const allowedCategories = [
    'Secretaria e Documentos',
    'Financeiro e Mensalidades',
    'Suporte Técnico / AVA',
    'Dúvida Acadêmica',
    'Solicitação Docente',
    'Outros'
  ];
  const allowedPriorities = ['normal', 'alta', 'urgente'];

  if (!allowedTargets.includes(targetRole)) {
    res.status(400).json({ error: 'Destinatário do chamado inválido.' });
    return;
  }
  if (!allowedCategories.includes(category)) {
    res.status(400).json({ error: 'Selecione uma categoria válida para a solicitação.' });
    return;
  }
  if (!allowedPriorities.includes(priority)) {
    res.status(400).json({ error: 'Prioridade inválida.' });
    return;
  }
  if (subject.length < 3 || subject.length > 160) {
    res.status(400).json({ error: 'Informe o assunto da solicitação (entre 3 e 160 caracteres).' });
    return;
  }
  if (message.length < 5 || message.length > 3000) {
    res.status(400).json({ error: 'Descreva a solicitação (entre 5 e 3000 caracteres).' });
    return;
  }

  let validCohortId: number | null = null;
  if (rawCohortId !== null) {
    if (!Number.isInteger(rawCohortId) || rawCohortId <= 0) {
      res.status(400).json({ error: 'Turma informada inválida.' });
      return;
    }
    const cohortExists = db.prepare('SELECT id FROM cohorts WHERE id = ?').get(rawCohortId);
    if (!cohortExists) {
      res.status(404).json({ error: 'Turma selecionada não encontrada.' });
      return;
    }
    validCohortId = rawCohortId;
  }

  const protocolCode = `CHM-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const tx = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO support_tickets (
          protocol_code, requester_id, requester_role, target_role, cohort_id, category, priority, subject, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'aberto')`
      )
      .run(
        protocolCode,
        req.user!.id,
        req.user!.role,
        targetRole,
        validCohortId,
        category,
        priority,
        subject
      );

    db.prepare('INSERT INTO support_ticket_messages (ticket_id, sender_id, message) VALUES (?, ?, ?)').run(
      info.lastInsertRowid,
      req.user!.id,
      message
    );

    return Number(info.lastInsertRowid);
  });

  const ticketId = tx();
  const created = queryAccessibleTicketsForUser(req.user!).find((t) => t.id === ticketId);

  recordAuditLog({
    actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
    category: 'solicitacao',
    action: 'SOLICITACAO_ABERTA',
    entityType: 'support_ticket',
    entityId: ticketId,
    targetStudentId: req.user!.role === 'aluno' ? req.user!.id : null,
    summary: `Solicitação ${protocolCode} aberta por ${req.user!.name} (${category}): "${subject}".`,
    metadata: { protocolCode, category, priority, targetRole }
  });

  res.status(201).json({ ticket: created, protocolCode });
});

app.post('/api/tickets/:id/messages', requireAuth, requireRole('aluno', 'professor', 'admin'), (req, res) => {
  const ticketId = Number(req.params.id);
  if (!Number.isInteger(ticketId) || ticketId <= 0) {
    res.status(400).json({ error: 'Chamado inválido.' });
    return;
  }

  const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId) as any;
  if (!ticket) {
    res.status(404).json({ error: 'Chamado não encontrado.' });
    return;
  }
  if (!userCanAccessTicket(req.user!, ticket)) {
    res.status(403).json({ error: 'Você não tem permissão para interagir neste chamado.' });
    return;
  }

  const message = String(req.body?.message || '').trim();
  if (message.length < 2 || message.length > 3000) {
    res.status(400).json({ error: 'Escreva uma mensagem válida (entre 2 e 3000 caracteres).' });
    return;
  }

  const requestedStatus = req.body?.status ? String(req.body.status).trim() : '';
  const allowedStatuses = ['aberto', 'em_analise', 'respondido', 'concluido'];

  let nextStatus = ticket.status;
  if (req.user!.role === 'admin' || (req.user!.role === 'professor' && ticket.requester_id !== req.user!.id)) {
    nextStatus = allowedStatuses.includes(requestedStatus) ? requestedStatus : 'respondido';
  } else if (ticket.requester_id === req.user!.id) {
    if (ticket.status === 'respondido' || ticket.status === 'concluido') {
      nextStatus = 'aberto';
    }
  }

  const tx = db.transaction(() => {
    const msgInfo = db
      .prepare('INSERT INTO support_ticket_messages (ticket_id, sender_id, message) VALUES (?, ?, ?)')
      .run(ticketId, req.user!.id, message);

    db.prepare("UPDATE support_tickets SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
      nextStatus,
      ticketId
    );
    return Number(msgInfo.lastInsertRowid);
  });

  const msgId = tx();

  if (ticket.requester_role === 'aluno' && ticket.requester_id !== req.user!.id) {
    createStudentNotification({
      studentId: ticket.requester_id,
      category: 'secretaria',
      title: `Resposta no chamado ${ticket.protocol_code}`,
      message: `${req.user!.name} respondeu à sua solicitação "${ticket.subject}".`,
      linkTab: 'requests',
      cohortId: ticket.cohort_id ?? null,
      referenceId: ticketId
    });
  }

  if (req.user!.role === 'admin' || req.user!.role === 'professor') {
    recordAuditLog({
      actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
      category: 'solicitacao',
      action: 'SOLICITACAO_RESPONDIDA',
      entityType: 'support_ticket',
      entityId: ticketId,
      targetStudentId: ticket.requester_role === 'aluno' ? ticket.requester_id : null,
      summary: `Chamado ${ticket.protocol_code} ("${ticket.subject}") respondido por ${req.user!.name} — status "${nextStatus}".`,
      metadata: { protocolCode: ticket.protocol_code, status: nextStatus }
    });
  }

  const savedMsg = db
    .prepare(
      `SELECT m.*, u.name as sender_name, u.role as sender_role
       FROM support_ticket_messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.id = ?`
    )
    .get(msgId);

  res.status(201).json({ message: savedMsg, ticketStatus: nextStatus });
});

app.patch('/api/tickets/:id/status', requireAuth, requireRole('aluno', 'professor', 'admin'), (req, res) => {
  const ticketId = Number(req.params.id);
  const status = String(req.body?.status || '').trim();
  const allowedStatuses = ['aberto', 'em_analise', 'respondido', 'concluido'];

  if (!Number.isInteger(ticketId) || ticketId <= 0 || !allowedStatuses.includes(status)) {
    res.status(400).json({ error: 'Chamado ou status inválido.' });
    return;
  }

  const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId) as any;
  if (!ticket) {
    res.status(404).json({ error: 'Chamado não encontrado.' });
    return;
  }
  if (!userCanAccessTicket(req.user!, ticket)) {
    res.status(403).json({ error: 'Sem permissão para alterar este chamado.' });
    return;
  }

  if (req.user!.role === 'aluno' && !['concluido', 'aberto'].includes(status)) {
    res.status(403).json({ error: 'O discente só pode concluir ou reabrir o próprio chamado.' });
    return;
  }

  db.prepare("UPDATE support_tickets SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, ticketId);

  recordAuditLog({
    actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
    category: 'solicitacao',
    action: status === 'concluido' ? 'SOLICITACAO_CONCLUIDA' : 'SOLICITACAO_STATUS_ALTERADO',
    entityType: 'support_ticket',
    entityId: ticketId,
    targetStudentId: ticket.requester_role === 'aluno' ? ticket.requester_id : null,
    summary: `Status do chamado ${ticket.protocol_code} ("${ticket.subject}") alterado para "${status}".`,
    metadata: { protocolCode: ticket.protocol_code, previousStatus: ticket.status, nextStatus: status }
  });

  res.json({ ok: true, status });
});

app.post('/api/admin/public-contacts/:id/reply', requireAuth, requireRole('admin'), (req, res) => {
  const contactId = Number(req.params.id);
  const adminReply = String(req.body?.adminReply || '').trim();
  const status = String(req.body?.status || 'respondido').trim();

  if (!Number.isInteger(contactId) || contactId <= 0) {
    res.status(400).json({ error: 'Registro de contato inválido.' });
    return;
  }
  if (!['em_atendimento', 'respondido'].includes(status)) {
    res.status(400).json({ error: 'Status de atendimento inválido.' });
    return;
  }
  if (adminReply.length < 3 || adminReply.length > 2000) {
    res.status(400).json({ error: 'Informe o registro da resposta (entre 3 e 2000 caracteres).' });
    return;
  }

  const existing = db.prepare('SELECT id, name, subject_category FROM public_contact_messages WHERE id = ?').get(contactId) as
    | { id: number; name: string; subject_category: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Mensagem de contato não encontrada.' });
    return;
  }

  db.prepare(
    `UPDATE public_contact_messages
     SET status = ?, admin_reply = ?, replied_by = ?, replied_at = datetime('now')
     WHERE id = ?`
  ).run(status, adminReply, req.user!.id, contactId);

  recordAuditLog({
    actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
    category: 'solicitacao',
    action: 'FALE_CONOSCO_ATENDIDO',
    entityType: 'public_contact',
    entityId: contactId,
    summary: `Solicitação Fale Conosco #${contactId} de ${existing.name} (${existing.subject_category}) atendida como "${status}".`,
    metadata: { contactId, status }
  });

  const updated = db
    .prepare(
      `SELECT pc.*, u.name as replied_by_name
       FROM public_contact_messages pc
       LEFT JOIN users u ON u.id = pc.replied_by
       WHERE pc.id = ?`
    )
    .get(contactId);

  res.json({ contact: updated });
});

app.get('/api/admin/financial', requireAuth, requireRole('admin'), async (req, res) => {
  const rawFaturas = db
    .prepare(
      `SELECT f.*, u.name as student_name, u.email as student_email, u.cpf as student_cpf, cr.title as course_title, cr.area
       FROM faturas f
       JOIN users u ON u.id = f.student_id
       JOIN courses cr ON cr.id = f.course_id
       ORDER BY f.due_date DESC, f.id DESC`
    )
    .all() as any[];

  const faturas = await Promise.all(rawFaturas.map((f) => ensureFaturaPixQr(f)));

  const subscriptions = db
    .prepare(
      `SELECT e.id as enrollment_id, e.payment_mode, e.financial_blocked,
              u.id as student_id, u.name as student_name, u.email as student_email,
              cr.id as course_id, cr.title as course_title, cr.area, cr.total_price_cents, cr.installment_count,
              MAX(f.asaas_subscription_id) as asaas_subscription_id,
              COUNT(f.id) as issued_installments,
              SUM(CASE WHEN f.status IN ('RECEIVED', 'CONFIRMED') THEN 1 ELSE 0 END) as paid_installments,
              SUM(CASE WHEN f.status = 'OVERDUE' THEN 1 ELSE 0 END) as overdue_installments
       FROM enrollments e
       JOIN users u ON u.id = e.student_id
       JOIN cohorts c ON c.id = e.cohort_id
       JOIN courses cr ON cr.id = c.course_id
       LEFT JOIN faturas f ON f.enrollment_id = e.id
       GROUP BY e.id
       ORDER BY e.id DESC`
    )
    .all();

  const revenueByCourse = db
    .prepare(
      `SELECT cr.id, cr.title, cr.area,
              COALESCE(SUM(CASE WHEN f.status IN ('RECEIVED', 'CONFIRMED') THEN f.amount_cents ELSE 0 END), 0) as received_cents,
              COALESCE(SUM(CASE WHEN f.status = 'PENDING' THEN f.amount_cents ELSE 0 END), 0) as pending_cents,
              COALESCE(SUM(CASE WHEN f.status = 'OVERDUE' THEN f.amount_cents ELSE 0 END), 0) as overdue_cents
       FROM courses cr
       LEFT JOIN faturas f ON f.course_id = cr.id
       GROUP BY cr.id
       ORDER BY received_cents DESC`
    )
    .all();

  const webhookLogs = db.prepare('SELECT * FROM webhook_logs ORDER BY id DESC LIMIT 30').all();

  const host = req.get('host');
  const proto = req.get('x-forwarded-proto') || req.protocol;
  const appUrl = (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') ? process.env.APP_URL : `${proto}://${host}`;

  res.json({
    faturas,
    subscriptions,
    revenueByCourse,
    webhookLogs,
    asaasConfig: {
      hasLiveApiKey: Boolean((process.env.ASAAS_API_KEY || '').trim()),
      hasWebhookToken: Boolean((process.env.ASAAS_WEBHOOK_TOKEN || '').trim()),
      webhookEndpointUrl: `${appUrl.replace(/\/$/, '')}/api/webhooks/asaas`
    }
  });
});

app.post('/api/admin/invoices/:id/manual-pay', requireAuth, requireRole('admin'), (req, res) => {
  const faturaId = Number(req.params.id);
  const fatura = db.prepare('SELECT * FROM faturas WHERE id = ?').get(faturaId) as any;
  if (!fatura) {
    res.status(404).json({ error: 'Fatura não encontrada.' });
    return;
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE faturas SET status = 'RECEIVED', paid_at = ?, last_webhook_event = 'MANUAL_SETTLEMENT', last_webhook_at = ? WHERE id = ?`
  ).run(nowIso, nowIso, faturaId);

  const overdueRemaining = (
    db
      .prepare("SELECT COUNT(*) as cnt FROM faturas WHERE enrollment_id = ? AND status = 'OVERDUE'")
      .get(fatura.enrollment_id) as { cnt: number }
  ).cnt;

  if (overdueRemaining === 0) {
    db.prepare('UPDATE enrollments SET financial_blocked = 0 WHERE id = ?').run(fatura.enrollment_id);
  }

  const studentInfo = db.prepare('SELECT name FROM users WHERE id = ?').get(fatura.student_id) as { name: string } | undefined;
  recordAuditLog({
    actor: { id: req.user!.id, name: req.user!.name, role: req.user!.role },
    category: 'aluno',
    action: 'FATURA_BAIXA_MANUAL',
    entityType: 'fatura',
    entityId: faturaId,
    targetStudentId: fatura.student_id,
    summary: `Fatura #${faturaId} (${fatura.description}) de ${studentInfo?.name || `Discente #${fatura.student_id}`} quitada manualmente pela Secretaria.`,
    metadata: { faturaId, enrollmentId: fatura.enrollment_id, amountCents: fatura.amount_cents }
  });

  res.json({ fatura: db.prepare('SELECT * FROM faturas WHERE id = ?').get(faturaId) });
});

app.get('/api/admin/audit-logs', requireAuth, requireRole('admin'), (req, res) => {
  const category = String(req.query.category || 'all').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  const rawLimit = Number(req.query.limit || 120);
  const limit = Number.isFinite(rawLimit) ? Math.max(10, Math.min(250, Math.trunc(rawLimit))) : 120;

  const allowedCats = ['all', 'aluno', 'certificado', 'solicitacao', 'sistema'];
  if (!allowedCats.includes(category)) {
    res.status(400).json({ error: 'Categoria de auditoria inválida.' });
    return;
  }

  const conditions: string[] = [];
  const params: any[] = [];
  if (category !== 'all') {
    conditions.push('l.category = ?');
    params.push(category);
  }
  if (q) {
    conditions.push('(LOWER(l.summary) LIKE ? OR LOWER(l.actor_name) LIKE ? OR LOWER(l.action) LIKE ? OR LOWER(COALESCE(u.name, \'\')) LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const logs = db
    .prepare(
      `SELECT l.*, u.name as target_student_name, u.email as target_student_email
       FROM audit_logs l
       LEFT JOIN users u ON u.id = l.target_student_id
       ${whereSql}
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT ?`
    )
    .all(...params, limit)
    .map((row: any) => ({
      ...row,
      metadata: row.metadata_json ? JSON.parse(row.metadata_json) : null
    }));

  const countRows = db
    .prepare('SELECT category, COUNT(*) as cnt FROM audit_logs GROUP BY category')
    .all() as Array<{ category: string; cnt: number }>;

  const countsByCategory: Record<string, number> = {
    all: 0,
    aluno: 0,
    certificado: 0,
    solicitacao: 0,
    sistema: 0
  };
  for (const r of countRows) {
    countsByCategory[r.category] = r.cnt;
    countsByCategory.all += r.cnt;
  }

  res.json({ logs, countsByCategory });
});

// ==================== ASAAS WEBHOOKS & SIMULATOR ====================
app.post('/api/webhooks/asaas', async (req, res) => {
  const tokenHeader = req.header('asaas-access-token');
  if (!verifyAsaasWebhookToken(tokenHeader)) {
    res.status(401).json({ error: 'Token de webhook Asaas inválido.' });
    return;
  }

  try {
    const result = await processAsaasWebhookEvent(req.body || {});
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Erro ao processar webhook Asaas.' });
  }
});

app.post('/api/admin/webhooks/simulate', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { faturaId, event } = req.body || {};
    const fatura = db.prepare('SELECT * FROM faturas WHERE id = ?').get(Number(faturaId)) as any;
    if (!fatura) {
      res.status(404).json({ error: 'Fatura não encontrada.' });
      return;
    }

    const evt = String(event || 'PAYMENT_RECEIVED');
    const isRecurringCreate = evt === 'PAYMENT_CREATED';

    let subId = fatura.asaas_subscription_id;
    if (isRecurringCreate && !subId) {
      subId = `sub_ived_sim_${fatura.enrollment_id}`;
      db.prepare("UPDATE faturas SET asaas_subscription_id = ?, payment_mode = 'recorrente' WHERE id = ?").run(
        subId,
        fatura.id
      );
      db.prepare("UPDATE enrollments SET payment_mode = 'recorrente' WHERE id = ?").run(fatura.enrollment_id);
    }

    const latestOnSub = subId
      ? (db
          .prepare('SELECT * FROM faturas WHERE asaas_subscription_id = ? ORDER BY installment_number DESC, id DESC LIMIT 1')
          .get(subId) as any)
      : fatura;

    const baseDateStr = (latestOnSub?.due_date || fatura.due_date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const nextDate = new Date(`${baseDateStr}T12:00:00Z`);
    nextDate.setUTCMonth(nextDate.getUTCMonth() + 1);
    const nextDue = nextDate.toISOString().slice(0, 10);

    const simulatedPaymentId = isRecurringCreate
      ? `pay_ived_rec_${crypto.randomBytes(3).toString('hex')}`
      : fatura.asaas_payment_id || `pay_ived_${fatura.id}`;

    const result = await processAsaasWebhookEvent({
      event: evt,
      payment: {
        id: simulatedPaymentId,
        subscription: subId || `sub_ived_sim_${fatura.id}`,
        value: fatura.amount_cents / 100,
        billingType: isRecurringCreate ? 'PIX' : fatura.billing_type,
        dueDate: nextDue,
        externalReference: isRecurringCreate ? undefined : `IVED_FATURA_${fatura.id}`
      }
    });

    res.json({ simulated: true, result });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Erro ao simular evento webhook.' });
  }
});

// ==================== VITE / STATIC SERVING ====================
function resolveServerPort(): number {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--port' && args[i + 1]) {
      const parsed = Number(args[i + 1]);
      if (Number.isInteger(parsed) && parsed > 0) return parsed;
    } else if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (Number.isInteger(parsed) && parsed > 0) return parsed;
    }
  }

  const envPort = (process.env.PORT || '').trim();
  const nginxPort = (process.env.NGINX_PORT || '').trim();
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT || 3000);

  if (nginxPort && envPort === nginxPort) {
    return Number.isInteger(defaultAppPort) && defaultAppPort > 0 ? defaultAppPort : 3000;
  }

  const parsedEnv = Number(envPort || defaultAppPort || 3000);
  return Number.isInteger(parsedEnv) && parsedEnv > 0 ? parsedEnv : 3000;
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const idx = path.join(distDir, 'index.html');
      if (fs.existsSync(idx)) {
        res.sendFile(idx);
      } else {
        res.status(404).send('Build não encontrado.');
      }
    });
  }

  const PORT = resolveServerPort();
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`IVED LMS Server running on http://0.0.0.0:${PORT}`);
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    console.error(`Failed to start IVED LMS Server on port ${PORT}:`, err.message);
    process.exit(1);
  });
}

startServer();
