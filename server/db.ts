import Database from 'better-sqlite3';
import crypto from 'crypto';
import path from 'path';
import { ensureCurriculumModulesAndExams } from './curriculumSeed';

const dbPath = path.resolve(process.cwd(), 'ived.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      role TEXT NOT NULL CHECK(role IN ('admin', 'professor', 'aluno')),
      cpf TEXT,
      rg TEXT,
      birth_date TEXT,
      address TEXT,
      phone TEXT,
      document_file_name TEXT,
      specialty TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      area TEXT NOT NULL CHECK(area IN ('Teológica', 'Jurídica')),
      modality TEXT NOT NULL CHECK(modality IN ('Pós-Graduação', 'Extensão', 'Curso Livre')),
      workload_hours INTEGER NOT NULL,
      syllabus TEXT NOT NULL,
      total_price_cents INTEGER NOT NULL,
      installment_count INTEGER NOT NULL DEFAULT 12,
      allows_single_payment INTEGER NOT NULL DEFAULT 1,
      allows_recurring INTEGER NOT NULL DEFAULT 1,
      cover_image TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cohorts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('aberta', 'em_andamento', 'encerrada')) DEFAULT 'aberta',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS disciplines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      cohort_id INTEGER NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
      professor_id INTEGER NOT NULL REFERENCES users(id),
      title TEXT NOT NULL,
      workload_hours INTEGER NOT NULL,
      syllabus TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS modules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      discipline_id INTEGER NOT NULL REFERENCES disciplines(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module_id INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      video_url TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 30,
      order_index INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS lesson_attachments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('PDF', 'Slides', 'Jurisprudência', 'Texto Teológico', 'Link Externo')),
      url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lesson_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      completed INTEGER NOT NULL DEFAULT 1,
      video_watched INTEGER NOT NULL DEFAULT 0,
      video_watched_at TEXT,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, lesson_id)
    );

    CREATE TABLE IF NOT EXISTS attachment_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      attachment_id INTEGER NOT NULL REFERENCES lesson_attachments(id) ON DELETE CASCADE,
      accessed_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, attachment_id)
    );

    CREATE TABLE IF NOT EXISTS lesson_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS module_forum_topics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module_id INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('aberto', 'respondido')) DEFAULT 'aberto',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS module_forum_replies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic_id INTEGER NOT NULL REFERENCES module_forum_topics(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      cohort_id INTEGER NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
      payment_mode TEXT NOT NULL CHECK(payment_mode IN ('unico', 'recorrente')) DEFAULT 'recorrente',
      status TEXT NOT NULL CHECK(status IN ('ativa', 'trancada', 'concluida')) DEFAULT 'ativa',
      financial_blocked INTEGER NOT NULL DEFAULT 0,
      enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, cohort_id)
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      discipline_id INTEGER NOT NULL REFERENCES disciplines(id) ON DELETE CASCADE,
      module_id INTEGER REFERENCES modules(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      instructions TEXT NOT NULL,
      time_limit_minutes INTEGER,
      due_date TEXT NOT NULL,
      max_score REAL NOT NULL DEFAULT 10.0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS assessment_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessment_id INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK(type IN ('multipla_escolha', 'discursiva')),
      prompt TEXT NOT NULL,
      options_json TEXT,
      correct_option_index INTEGER,
      points REAL NOT NULL DEFAULT 2.5,
      order_index INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS assessment_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessment_id INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      answers_json TEXT NOT NULL,
      auto_score REAL NOT NULL DEFAULT 0,
      manual_score REAL NOT NULL DEFAULT 0,
      total_score REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK(status IN ('pendente_correcao', 'corrigida')) DEFAULT 'pendente_correcao',
      professor_feedback TEXT,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      graded_at TEXT,
      UNIQUE(assessment_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS discipline_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      discipline_id INTEGER NOT NULL REFERENCES disciplines(id) ON DELETE CASCADE,
      attendance_pct INTEGER NOT NULL DEFAULT 100,
      manual_grade_override REAL,
      final_grade REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK(status IN ('Cursando', 'Aprovado', 'Reprovado')) DEFAULT 'Cursando',
      UNIQUE(student_id, discipline_id)
    );

    CREATE TABLE IF NOT EXISTS faturas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enrollment_id INTEGER NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      description TEXT NOT NULL,
      installment_number INTEGER NOT NULL DEFAULT 1,
      total_installments INTEGER NOT NULL DEFAULT 1,
      amount_cents INTEGER NOT NULL,
      due_date TEXT NOT NULL,
      paid_at TEXT,
      billing_type TEXT NOT NULL CHECK(billing_type IN ('PIX', 'BOLETO', 'DEBIT_CARD', 'CREDIT_CARD')) DEFAULT 'PIX',
      payment_mode TEXT NOT NULL CHECK(payment_mode IN ('unico', 'recorrente')) DEFAULT 'recorrente',
      card_installments INTEGER NOT NULL DEFAULT 1,
      card_last4 TEXT,
      card_brand TEXT,
      card_holder_name TEXT,
      status TEXT NOT NULL CHECK(status IN ('PENDING', 'RECEIVED', 'CONFIRMED', 'OVERDUE', 'REFUNDED')) DEFAULT 'PENDING',
      asaas_customer_id TEXT,
      asaas_payment_id TEXT,
      asaas_subscription_id TEXT,
      asaas_invoice_url TEXT,
      pix_qr_code_base64 TEXT,
      pix_copy_paste TEXT,
      boleto_digitable_line TEXT,
      last_webhook_event TEXT,
      last_webhook_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS webhook_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      asaas_payment_id TEXT,
      asaas_subscription_id TEXT,
      payload_summary TEXT NOT NULL,
      processed_ok INTEGER NOT NULL DEFAULT 1,
      received_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS issued_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      cohort_id INTEGER NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
      doc_type TEXT NOT NULL CHECK(doc_type IN ('declaracao_matricula', 'historico_escolar', 'certificado_conclusao')),
      verification_hash TEXT NOT NULL UNIQUE,
      snapshot_json TEXT NOT NULL,
      issued_by TEXT NOT NULL,
      approved INTEGER NOT NULL DEFAULT 1,
      issued_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS student_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL CHECK(category IN ('conteudo', 'forum', 'secretaria')),
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      link_tab TEXT NOT NULL CHECK(link_tab IN ('overview', 'classroom', 'forum', 'requests', 'assessments', 'grades', 'financial', 'documents')) DEFAULT 'overview',
      cohort_id INTEGER REFERENCES cohorts(id) ON DELETE CASCADE,
      reference_id INTEGER,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_student_notifications_student
      ON student_notifications(student_id, is_read, created_at DESC);

    CREATE TABLE IF NOT EXISTS public_contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      protocol_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      subject_category TEXT NOT NULL CHECK(subject_category IN ('Dúvidas sobre Cursos', 'Matrícula e Pagamento', 'Secretaria Acadêmica', 'Parcerias / Igrejas', 'Outros')),
      course_interest TEXT,
      message TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('novo', 'em_atendimento', 'respondido')) DEFAULT 'novo',
      admin_reply TEXT,
      replied_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      replied_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_public_contact_status
      ON public_contact_messages(status, created_at DESC);

    CREATE TABLE IF NOT EXISTS support_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      protocol_code TEXT NOT NULL UNIQUE,
      requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      requester_role TEXT NOT NULL CHECK(requester_role IN ('aluno', 'professor', 'admin')),
      target_role TEXT NOT NULL CHECK(target_role IN ('secretaria', 'docente', 'suporte_tecnico')) DEFAULT 'secretaria',
      cohort_id INTEGER REFERENCES cohorts(id) ON DELETE SET NULL,
      category TEXT NOT NULL CHECK(category IN ('Secretaria e Documentos', 'Financeiro e Mensalidades', 'Suporte Técnico / AVA', 'Dúvida Acadêmica', 'Solicitação Docente', 'Outros')),
      priority TEXT NOT NULL CHECK(priority IN ('normal', 'alta', 'urgente')) DEFAULT 'normal',
      subject TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('aberto', 'em_analise', 'respondido', 'concluido')) DEFAULT 'aberto',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_support_tickets_requester
      ON support_tickets(requester_id, status, updated_at DESC);

    CREATE TABLE IF NOT EXISTS support_ticket_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id INTEGER NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
      sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_support_ticket_messages_ticket
      ON support_ticket_messages(ticket_id, created_at ASC);
  `);

  migrateProgressSchemaIfNeeded();
  migrateFaturasSchemaIfNeeded();
  migrateNotificationsLinkTabIfNeeded();
  migrateLegacyCatalogIfNeeded();
  seedInitialData();
  migrateAcademicDirectorIfNeeded();
  migrateModule1MediaIfNeeded();
  seedInitialForumTopicsIfEmpty();
  seedInitialNotificationsIfEmpty();
  seedInitialSupportDataIfEmpty();
  ensureCurriculumModulesAndExams(db);
}

function migrateProgressSchemaIfNeeded() {
  const cols = db.prepare('PRAGMA table_info(lesson_progress)').all() as Array<{ name: string }>;
  const colNames = new Set(cols.map((c) => c.name));
  if (!colNames.has('video_watched')) {
    db.exec('ALTER TABLE lesson_progress ADD COLUMN video_watched INTEGER NOT NULL DEFAULT 0');
    db.exec('UPDATE lesson_progress SET video_watched = 1 WHERE completed = 1');
  }
  if (!colNames.has('video_watched_at')) {
    db.exec('ALTER TABLE lesson_progress ADD COLUMN video_watched_at TEXT');
  }
}

function migrateFaturasSchemaIfNeeded() {
  const row = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'faturas'")
    .get() as { sql: string } | undefined;

  if (!row) return;
  if (row.sql.includes('DEBIT_CARD') && row.sql.includes('card_installments')) return;

  db.pragma('foreign_keys = OFF');
  try {
    const tx = db.transaction(() => {
      db.exec(`
        CREATE TABLE faturas_v2 (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          enrollment_id INTEGER NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
          student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
          description TEXT NOT NULL,
          installment_number INTEGER NOT NULL DEFAULT 1,
          total_installments INTEGER NOT NULL DEFAULT 1,
          amount_cents INTEGER NOT NULL,
          due_date TEXT NOT NULL,
          paid_at TEXT,
          billing_type TEXT NOT NULL CHECK(billing_type IN ('PIX', 'BOLETO', 'DEBIT_CARD', 'CREDIT_CARD')) DEFAULT 'PIX',
          payment_mode TEXT NOT NULL CHECK(payment_mode IN ('unico', 'recorrente')) DEFAULT 'recorrente',
          card_installments INTEGER NOT NULL DEFAULT 1,
          card_last4 TEXT,
          card_brand TEXT,
          card_holder_name TEXT,
          status TEXT NOT NULL CHECK(status IN ('PENDING', 'RECEIVED', 'CONFIRMED', 'OVERDUE', 'REFUNDED')) DEFAULT 'PENDING',
          asaas_customer_id TEXT,
          asaas_payment_id TEXT,
          asaas_subscription_id TEXT,
          asaas_invoice_url TEXT,
          pix_qr_code_base64 TEXT,
          pix_copy_paste TEXT,
          boleto_digitable_line TEXT,
          last_webhook_event TEXT,
          last_webhook_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        INSERT INTO faturas_v2 (
          id, enrollment_id, student_id, course_id, description, installment_number, total_installments,
          amount_cents, due_date, paid_at, billing_type, payment_mode, card_installments,
          card_last4, card_brand, card_holder_name, status, asaas_customer_id, asaas_payment_id,
          asaas_subscription_id, asaas_invoice_url, pix_qr_code_base64, pix_copy_paste,
          boleto_digitable_line, last_webhook_event, last_webhook_at, created_at
        )
        SELECT
          id, enrollment_id, student_id, course_id, description, installment_number, total_installments,
          amount_cents, due_date, paid_at, billing_type, payment_mode, 1,
          NULL, NULL, NULL, status, asaas_customer_id, asaas_payment_id,
          asaas_subscription_id, asaas_invoice_url, pix_qr_code_base64, pix_copy_paste,
          boleto_digitable_line, last_webhook_event, last_webhook_at, created_at
        FROM faturas;

        DROP TABLE faturas;
        ALTER TABLE faturas_v2 RENAME TO faturas;
      `);
    });
    tx();
  } finally {
    db.pragma('foreign_keys = ON');
  }
}

function migrateLegacyCatalogIfNeeded() {
  const updatedCourse = db
    .prepare("SELECT id FROM courses WHERE title = 'Cristologia: A Pessoa e a Obra de Cristo' AND workload_hours = 30 LIMIT 1")
    .get();
  if (updatedCourse) return;

  // Ensure Pr. Elias Castro is reflected as the Cristologia professor even on existing DBs
  db.prepare(
    `UPDATE users
     SET name = 'Pr. Elias Castro',
         specialty = 'Autor de "Tu És o Cristo" (2026) · Escola de Teologia IVED'
     WHERE email = 'prof.teologia@ived.edu.br'`
  ).run();

  const tx = db.transaction(() => {
    db.exec(`
      DELETE FROM webhook_logs;
      DELETE FROM issued_documents;
      DELETE FROM faturas;
      DELETE FROM discipline_records;
      DELETE FROM assessment_submissions;
      DELETE FROM assessment_questions;
      DELETE FROM assessments;
      DELETE FROM lesson_comments;
      DELETE FROM lesson_progress;
      DELETE FROM lesson_attachments;
      DELETE FROM lessons;
      DELETE FROM modules;
      DELETE FROM disciplines;
      DELETE FROM enrollments;
      DELETE FROM cohorts;
      DELETE FROM courses;
    `);
  });
  tx();

  seedCatalogAndAcademicData();
}

function migrateModule1MediaIfNeeded() {
  const VIDEO_MOD1_URL = '/assets/aistudio/Fundamentos_da_Pessoa_e_Obra_de_Cristo_720p_315cc7dc.mp4';
  const APOSTILA_MOD1_URL = '/assets/aistudio/Apostila_Modulo_1_Introducao_a_Cristologia_c74c5d46.pdf';

  const mod1Lessons = db
    .prepare(
      `SELECT l.id, l.title, l.video_url, l.order_index
       FROM lessons l
       JOIN modules m ON m.id = l.module_id
       JOIN disciplines d ON d.id = m.discipline_id
       JOIN courses c ON c.id = d.course_id
       WHERE c.area = 'Teológica'
         AND m.order_index = 1
         AND d.id = (SELECT MIN(id) FROM disciplines WHERE course_id = c.id)
       ORDER BY l.order_index ASC, l.id ASC`
    )
    .all() as Array<{ id: number; title: string; video_url: string; order_index: number }>;

  if (mod1Lessons.length === 0) return;

  const firstLesson = mod1Lessons[0];
  if (firstLesson.video_url !== VIDEO_MOD1_URL) {
    db.prepare('UPDATE lessons SET video_url = ? WHERE id = ?').run(VIDEO_MOD1_URL, firstLesson.id);
  }

  const existingPdf = db
    .prepare('SELECT id FROM lesson_attachments WHERE lesson_id = ? AND url = ? LIMIT 1')
    .get(firstLesson.id, APOSTILA_MOD1_URL);

  if (!existingPdf) {
    db.prepare('INSERT INTO lesson_attachments (lesson_id, title, type, url) VALUES (?, ?, ?, ?)').run(
      firstLesson.id,
      'Apostila Oficial — Módulo 1: Introdução à Cristologia (Pr. Elias Castro)',
      'PDF',
      APOSTILA_MOD1_URL
    );
  }
}

function migrateAcademicDirectorIfNeeded() {
  const directorName = 'Dr. Prof. Elias dos Santos Castro';
  const directorTitle = 'Diretor Acadêmico — IVED';

  const current = db.prepare("SELECT value FROM app_settings WHERE key = 'director_name'").get() as
    | { value: string }
    | undefined;
  if (!current || !current.value || current.value === 'Prof. Dr. Henrique Valadares') {
    db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('director_name', ?)").run(directorName);
  }

  const currentTitle = db.prepare("SELECT value FROM app_settings WHERE key = 'director_title'").get() as
    | { value: string }
    | undefined;
  if (!currentTitle || !currentTitle.value) {
    db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('director_title', ?)").run(directorTitle);
  }

  const docs = db.prepare('SELECT id, snapshot_json FROM issued_documents').all() as Array<{
    id: number;
    snapshot_json: string;
  }>;
  const updateDoc = db.prepare('UPDATE issued_documents SET snapshot_json = ? WHERE id = ?');
  for (const row of docs) {
    try {
      const snap = JSON.parse(row.snapshot_json);
      let changed = false;
      if (!snap.directorName || snap.directorName === 'Prof. Dr. Henrique Valadares') {
        snap.directorName = directorName;
        changed = true;
      }
      if (!snap.directorTitle) {
        snap.directorTitle = directorTitle;
        changed = true;
      }
      if (changed) {
        updateDoc.run(JSON.stringify(snap), row.id);
      }
    } catch {
      // Ignore malformed JSON
    }
  }
}

function seedInitialData() {
  const userCount = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count;
  if (userCount === 0) {
    // Settings
    const insertSetting = db.prepare('INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)');
    insertSetting.run('block_on_overdue', 'true');
    insertSetting.run('min_passing_grade', '7.0');
    insertSetting.run('min_attendance_pct', '75');
    insertSetting.run('certificate_auto_release', 'true');
    insertSetting.run('director_name', 'Dr. Prof. Elias dos Santos Castro');
    insertSetting.run('director_title', 'Diretor Acadêmico — IVED');

    // Users (password_hash NULL until First-Run Setup or user registration)
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, cpf, rg, birth_date, address, phone, document_file_name, specialty)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertUser.run(
      'Secretaria Acadêmica IVED',
      'secretaria@ived.edu.br',
      null,
      'admin',
      '000.000.000-00',
      'MG-10.200.300',
      '1982-04-12',
      'Av. Afonso Pena, 1500 — Centro, Belo Horizonte/MG',
      '(31) 3344-9000',
      null,
      'Direção e Secretaria Geral'
    );

    insertUser.run(
      'Pr. Elias Castro',
      'prof.teologia@ived.edu.br',
      null,
      'professor',
      '111.222.333-44',
      'PA-22.333.444-1',
      '1976-09-18',
      'Ananindeua/PA — Escola de Teologia IVED',
      '(91) 98765-4321',
      null,
      'Autor de "Tu És o Cristo" (2026) · Escola de Teologia IVED'
    );

    insertUser.run(
      'Profa. Dra. Clarice Mendonça',
      'prof.direito@ived.edu.br',
      null,
      'professor',
      '222.333.444-55',
      'RJ-18.902.111-0',
      '1980-02-25',
      'Rua do Ouvidor, 88 — Rio de Janeiro/RJ',
      '(21) 99123-8877',
      null,
      'Doutora em Direito Eclesiástico e Governança Religiosa'
    );

    insertUser.run(
      'Lucas Ribeiro Vasconcelos',
      'aluno@ived.edu.br',
      null,
      'aluno',
      '345.678.912-00',
      'MG-14.552.890',
      '1994-07-15',
      'Rua Espírito Santo, 910, Apto 402 — Belo Horizonte/MG',
      '(31) 99412-3310',
      'rg_lucas_vasconcelos.pdf',
      null
    );

    insertUser.run(
      'Mariana Oliveira Costa',
      'mariana.costa@ived.edu.br',
      null,
      'aluno',
      '456.789.123-11',
      'SP-33.412.778-9',
      '1991-11-03',
      'Alameda Campinas, 540 — São Paulo/SP',
      '(11) 98801-2209',
      'comprovante_mariana.pdf',
      null
    );
  }

  const courseCount = (db.prepare('SELECT COUNT(*) as count FROM courses').get() as { count: number }).count;
  if (courseCount === 0) {
    seedCatalogAndAcademicData();
  }
}

function seedCatalogAndAcademicData() {
  const profTeoId = (
    db.prepare("SELECT id FROM users WHERE email = 'prof.teologia@ived.edu.br'").get() as { id: number } | undefined
  )?.id || (db.prepare("SELECT id FROM users WHERE role = 'professor' ORDER BY id ASC LIMIT 1").get() as { id: number }).id;

  const profDirId = (
    db.prepare("SELECT id FROM users WHERE email = 'prof.direito@ived.edu.br'").get() as { id: number } | undefined
  )?.id || profTeoId;

  const student1Id = (
    db.prepare("SELECT id FROM users WHERE email = 'aluno@ived.edu.br'").get() as { id: number } | undefined
  )?.id || (db.prepare("SELECT id FROM users WHERE role = 'aluno' ORDER BY id ASC LIMIT 1").get() as { id: number }).id;

  const student2Id = (
    db.prepare("SELECT id FROM users WHERE email = 'mariana.costa@ived.edu.br'").get() as { id: number } | undefined
  )?.id || student1Id;

  // Portfólio prioritário 2026: 1. Cristologia (Escola de Teologia) e 2. Direito Eclesiástico Aplicado (Escola de Direito Eclesiástico)
  const insertCourse = db.prepare(`
    INSERT INTO courses (title, area, modality, workload_hours, syllabus, total_price_cents, installment_count, allows_single_payment, allows_recurring, cover_image)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const cCristoId = insertCourse.run(
    'Cristologia: A Pessoa e a Obra de Cristo',
    'Teológica',
    'Curso Livre',
    30,
    'Introdução à cristologia; testemunho dos Evangelhos sobre a identidade de Jesus; expectativas messiânicas e relação entre Antigo e Novo Testamento; divindade e humanidade de Cristo; encarnação; obra redentora; morte e ressurreição; exaltação e senhorio; principais marcos da cristologia na história da Igreja; síntese e aplicação teológica.',
    19700,
    3,
    1,
    1,
    '/src/assets/images/course_teologia_1795718544173.jpg'
  ).lastInsertRowid as number;

  const cDirEclId = insertCourse.run(
    'Direito Eclesiástico Aplicado: Gestão Jurídica de Igrejas',
    'Jurídica',
    'Curso Livre',
    30,
    'Liberdade religiosa e autonomia das organizações religiosas; personalidade jurídica; constituição e regularização; estatutos, assembleias e atas; governança e administração; noções de Direito do Trabalho e contratação; responsabilidade civil e prevenção de riscos; proteção de dados pessoais (LGPD); análise de casos e organização documental.',
    24700,
    3,
    1,
    1,
    '/src/assets/images/course_direito_1795718544445.jpg'
  ).lastInsertRowid as number;

  // Cohorts (Turma Piloto 2026.1)
  const insertCohort = db.prepare(`
    INSERT INTO cohorts (course_id, name, start_date, end_date, status)
    VALUES (?, ?, ?, ?, ?)
  `);

  const turmaCristoId = insertCohort.run(
    cCristoId,
    'Turma Piloto 2026.1 — Cristologia',
    '2026-04-06',
    '2026-07-06',
    'em_andamento'
  ).lastInsertRowid as number;

  const turmaDirEclId = insertCohort.run(
    cDirEclId,
    'Turma Piloto 2026.1 — Direito Eclesiástico Aplicado',
    '2026-04-13',
    '2026-07-13',
    'em_andamento'
  ).lastInsertRowid as number;

  // Disciplines (2 per course totaling 30h each)
  const insertDisc = db.prepare(`
    INSERT INTO disciplines (course_id, cohort_id, professor_id, title, workload_hours, syllabus)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const dCristo1 = insertDisc.run(
    cCristoId,
    turmaCristoId,
    profTeoId,
    'Fundamentos Bíblicos e a Pessoa de Cristo (Módulos 1 a 4)',
    16,
    'Introdução à Cristologia (3h), identidade de Jesus nos Evangelhos (4h), Cristo nas Escrituras entre promessa e cumprimento (4h) e divindade e humanidade de Cristo (5h).'
  ).lastInsertRowid as number;

  const dCristo2 = insertDisc.run(
    cCristoId,
    turmaCristoId,
    profTeoId,
    'A Obra, Exaltação e História da Cristologia (Módulos 5 a 8)',
    14,
    'A obra redentora de Cristo (4h), ressurreição, exaltação e senhorio (4h), cristologia na história da Igreja (3h) e síntese cristológica aplicada (3h).'
  ).lastInsertRowid as number;

  const dDir1 = insertDisc.run(
    cDirEclId,
    turmaDirEclId,
    profDirId,
    'Fundamentos, Estatutos e Governança Eclesiástica (Módulos 1 a 4)',
    16,
    'Fundamentos constitucionais da liberdade religiosa (4h), constituição e regularização (4h), estatuto, assembleias e atas (4h) e governança administrativa (4h).'
  ).lastInsertRowid as number;

  const dDir2 = insertDisc.run(
    cDirEclId,
    turmaDirEclId,
    profDirId,
    'Trabalho, Responsabilidade Civil, LGPD e Oficina (Módulos 5 a 8)',
    14,
    'Noções de Direito do Trabalho e contratação (4h), responsabilidade civil e prevenção de riscos (4h), proteção de dados e documentos — LGPD (3h) e oficina de casos (3h).'
  ).lastInsertRowid as number;

  // Modules (Exact 8 modules per course per Matriz Curricular 2026)
  const insertModule = db.prepare('INSERT INTO modules (discipline_id, title, order_index) VALUES (?, ?, ?)');

  // Cristologia: 8 módulos (30h)
  const mC1 = insertModule.run(dCristo1, 'Módulo 1 · Introdução à Cristologia (3h)', 1).lastInsertRowid as number;
  const mC2 = insertModule.run(dCristo1, 'Módulo 2 · A identidade de Jesus nos Evangelhos (4h)', 2).lastInsertRowid as number;
  const mC3 = insertModule.run(dCristo1, 'Módulo 3 · Cristo nas Escrituras: promessa e cumprimento (4h)', 3).lastInsertRowid as number;
  const mC4 = insertModule.run(dCristo1, 'Módulo 4 · A pessoa de Cristo: divindade e humanidade (5h)', 4).lastInsertRowid as number;
  const mC5 = insertModule.run(dCristo2, 'Módulo 5 · A obra de Cristo (4h)', 1).lastInsertRowid as number;
  const mC6 = insertModule.run(dCristo2, 'Módulo 6 · Ressurreição, exaltação e senhorio (4h)', 2).lastInsertRowid as number;
  const mC7 = insertModule.run(dCristo2, 'Módulo 7 · Cristologia na história da Igreja (3h)', 3).lastInsertRowid as number;
  const mC8 = insertModule.run(dCristo2, 'Módulo 8 · Síntese cristológica e aplicação (3h)', 4).lastInsertRowid as number;

  // Direito Eclesiástico: 8 módulos (30h)
  const mD1 = insertModule.run(dDir1, 'Módulo 1 · Fundamentos constitucionais e jurídicos (4h)', 1).lastInsertRowid as number;
  const mD2 = insertModule.run(dDir1, 'Módulo 2 · Constituição e regularização (4h)', 2).lastInsertRowid as number;
  const mD3 = insertModule.run(dDir1, 'Módulo 3 · Estatuto, assembleias e atas (4h)', 3).lastInsertRowid as number;
  const mD4 = insertModule.run(dDir1, 'Módulo 4 · Governança e administração (4h)', 4).lastInsertRowid as number;
  const mD5 = insertModule.run(dDir2, 'Módulo 5 · Noções de Direito do Trabalho e contratação (4h)', 1).lastInsertRowid as number;
  const mD6 = insertModule.run(dDir2, 'Módulo 6 · Responsabilidade civil e prevenção de riscos (4h)', 2).lastInsertRowid as number;
  const mD7 = insertModule.run(dDir2, 'Módulo 7 · Proteção de dados e documentos — LGPD (3h)', 3).lastInsertRowid as number;
  const mD8 = insertModule.run(dDir2, 'Módulo 8 · Oficina de casos e organização documental (3h)', 4).lastInsertRowid as number;

  // Lessons
  const insertLesson = db.prepare(`
    INSERT INTO lessons (module_id, title, description, video_url, duration_minutes, order_index)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  // Cristologia Módulo 1 — Exact 4 lessons from Apostila Módulo 1 (Pr. Elias Castro)
  const lC1_1 = insertLesson.run(
    mC1,
    'Aula 1: O que é Cristologia',
    'Texto-chave: Mateus 16:15–16 ("E vós, quem dizeis que eu sou? … Tu és o Cristo, o Filho do Deus vivo."). A pergunta de Cesareia de Filipe, a pessoa e a obra de Cristo, respostas que reduzem Jesus e a convergência entre cristologia e eclesiologia. Base: Introdução (pp. 3–4) de Tu És o Cristo (2026).',
    '/assets/aistudio/Fundamentos_da_Pessoa_e_Obra_de_Cristo_720p_315cc7dc.mp4',
    12,
    1
  ).lastInsertRowid as number;

  const lC1_2 = insertLesson.run(
    mC1,
    'Aula 2: Método histórico-gramatical',
    'Texto-chave: 2 Timóteo 3:16. A centralidade das Escrituras (a Escritura interpreta a Escritura; teologia cristocêntrica; tradição subordinada à Palavra), os 6 passos do método aplicados a Mateus 16:13–19 e os erros do racionalismo crítico e do subjetivismo interpretativo. Base: Metodologia (pp. xxv–xxvii).',
    'https://www.youtube.com/embed/jNQXAC9IVRw',
    15,
    2
  ).lastInsertRowid as number;

  const lC1_3 = insertLesson.run(
    mC1,
    'Aula 3: Revelação progressiva e tipologia',
    'Texto-chave: Hebreus 1:1–2. A unidade progressiva da revelação (Promessa em Gênesis 3:15 → Preparação nas alianças, sacerdócio e profetas → Plenitude em Mateus 16:16) e o uso cauteloso da tipologia bíblica (rocha, pedra angular, tabernáculo) sem confundi-la com alegoria. Base: Metodologia (pp. xxvii–xxviii).',
    'https://www.youtube.com/embed/ysz5S6PUM-U',
    15,
    3
  ).lastInsertRowid as number;

  const lC1_4 = insertLesson.run(
    mC1,
    'Aula 4: Teologia bíblica e sistemática',
    'Texto-chave: "Jesus Cristo é o centro da revelação divina e o fundamento da fé cristã." Duas disciplinas complementares, pressupostos confessionais explícitos (perspectiva evangélica, trinitária, cristocêntrica e confessional), síntese dos cinco eixos e glossário do módulo. Base: Metodologia (pp. xxviii–xxix).',
    'https://www.youtube.com/embed/jNQXAC9IVRw',
    12,
    4
  ).lastInsertRowid as number;

  // Cristologia Módulos 2 a 8
  const lC2 = insertLesson.run(
    mC2,
    'Aula 1: Títulos cristológicos e a confissão de Mateus 16:13–19',
    'Os termos Christós, Filho de Deus, Filho do Homem e Kyrios nos Evangelhos Sinóticos e em João, e a análise de Pétros, pétra e ekklesía em Mateus 16.',
    'https://www.youtube.com/embed/ysz5S6PUM-U',
    18,
    1
  ).lastInsertRowid as number;

  insertLesson.run(
    mC3,
    'Aula 1: Expectativas messiânicas e leitura contextual Antigo/Novo Testamento',
    'Promessa e cumprimento nas Escrituras: da descendência da mulher (Gn 3:15) e aliança davídica (2 Sm 7) ao Servo Sofredor de Isaías 53.',
    'https://www.youtube.com/embed/jNQXAC9IVRw',
    16,
    1
  );

  insertLesson.run(
    mC4,
    'Aula 1: Encarnação e as duas naturezas de Cristo',
    'Preexistência do Verbo (Jo 1:1–14; Fp 2:5–11), verdadeira divindade e verdadeira humanidade unidas na pessoa do Mediador.',
    'https://www.youtube.com/embed/ysz5S6PUM-U',
    20,
    1
  );

  insertLesson.run(
    mC5,
    'Aula 1: Ministério, obediência ativa e o significado teológico da Cruz',
    'Os ofícios de Cristo (Profeta, Sacerdote e Rei), sua obediência perfeita e a expiação substitutiva na obra redentora.',
    'https://www.youtube.com/embed/jNQXAC9IVRw',
    18,
    1
  );

  insertLesson.run(
    mC6,
    'Aula 1: Testemunhos da ressurreição, exaltação e intercessão sacerdotal',
    'A historicidade da ressurreição (1 Co 15), a ascensão à destra do Pai, o senhorio presente de Cristo e a esperança escatológica da Igreja.',
    'https://www.youtube.com/embed/ysz5S6PUM-U',
    17,
    1
  );

  insertLesson.run(
    mC7,
    'Aula 1: Dos Concílios de Niceia (325) e Calcedônia (451) à tradição confessional',
    'Resposta da Igreja antiga às controvérsias (arianismo, apolinarismo, nestorianismo, eutiquianismo) e a definição de Calcedônia.',
    'https://www.youtube.com/embed/jNQXAC9IVRw',
    16,
    1
  );

  insertLesson.run(
    mC8,
    'Aula 1: Síntese cristológica aplicada e reescrita da confissão pessoal',
    'Integração dos cinco eixos do curso, revisão dos textos-chave e encontro ao vivo para esclarecimento de dúvidas e atividade final de síntese.',
    'https://www.youtube.com/embed/ysz5S6PUM-U',
    20,
    1
  );

  // Direito Eclesiástico Módulos 1 a 8
  const lD1 = insertLesson.run(
    mD1,
    'Aula 1: Liberdade religiosa e autonomia das organizações religiosas (CF/88 e CC Art. 44, IV)',
    'Fundamentos constitucionais da liberdade de crença e de culto, laicidade estatal cooperativa e autonomia organizacional das igrejas no Direito Brasileiro.',
    'https://www.youtube.com/embed/ysz5S6PUM-U',
    18,
    1
  ).lastInsertRowid as number;

  const lD2 = insertLesson.run(
    mD2,
    'Aula 1: Personalidade jurídica, atos constitutivos e registro em cartório',
    'Passo a passo didático da constituição da organização religiosa, CNPJ, livros obrigatórios e documentação institucional básica.',
    'https://www.youtube.com/embed/jNQXAC9IVRw',
    16,
    1
  ).lastInsertRowid as number;

  const lD3 = insertLesson.run(
    mD3,
    'Aula 1: Estatuto social, convocação de assembleias, quóruns e atas',
    'Cláusulas essenciais do estatuto eclesiástico, competências assembleares, processos eletivos e formalização segura de atas.',
    'https://www.youtube.com/embed/ysz5S6PUM-U',
    19,
    1
  ).lastInsertRowid as number;

  insertLesson.run(
    mD4,
    'Aula 1: Governança eclesiástica, controles administrativos e prestação de contas',
    'Papéis de dirigentes, conselho fiscal, transparência financeira e boas práticas administrativas para prevenção de conflitos internos.',
    'https://www.youtube.com/embed/jNQXAC9IVRw',
    17,
    1
  );

  insertLesson.run(
    mD5,
    'Aula 1: Atividade religiosa voluntária, ministério e relações de trabalho',
    'Distinção jurídica entre vocação religiosa, trabalho voluntário (Lei 9.608/98), vínculo empregatício e prestação de serviços.',
    'https://www.youtube.com/embed/ysz5S6PUM-U',
    18,
    1
  );

  insertLesson.run(
    mD6,
    'Aula 1: Responsabilidade civil, proteção de pessoas e prevenção de litígios',
    'Deveres de cuidado em cultos, eventos e ministérios com menores, documentação de decisões e mitigação de riscos jurídicos.',
    'https://www.youtube.com/embed/jNQXAC9IVRw',
    16,
    1
  );

  insertLesson.run(
    mD7,
    'Aula 1: LGPD aplicada às igrejas: dados sensíveis, cadastros e uso de imagem',
    'Tratamento de dados de convicção religiosa (art. 5º, II, LGPD), termos de consentimento para transmissão de cultos e segurança documental.',
    'https://www.youtube.com/embed/ysz5S6PUM-U',
    15,
    1
  );

  const lD8 = insertLesson.run(
    mD8,
    'Aula 1: Oficina de casos práticos, checklist documental e encontro ao vivo',
    'Análise de situações hipotéticas com modelos exemplificativos de ata, roteiro de assembleia e lista de verificação administrativa.',
    'https://www.youtube.com/embed/jNQXAC9IVRw',
    20,
    1
  ).lastInsertRowid as number;

  // Lesson attachments — Attach real uploaded Apostila PDF to Módulo 1 lessons
  const APOSTILA_MOD1_URL = '/assets/aistudio/Apostila_Modulo_1_Introducao_a_Cristologia_c74c5d46.pdf';
  const PROPOSTA_PDF_URL = '/assets/aistudio/Proposta_Cursos_IVED___Instituto_Vocare_de_Educa__o_e_Desenvolvimento_9b4e77ac.pdf';

  const insertAtt = db.prepare('INSERT INTO lesson_attachments (lesson_id, title, type, url) VALUES (?, ?, ?, ?)');
  insertAtt.run(lC1_1, 'Apostila Oficial — Módulo 1: Introdução à Cristologia (Pr. Elias Castro)', 'PDF', APOSTILA_MOD1_URL);
  insertAtt.run(lC1_1, 'Matriz e Proposta Institucional do Curso Livre (PDF)', 'PDF', PROPOSTA_PDF_URL);
  insertAtt.run(lC1_2, 'Apostila Oficial — Módulo 1 (pp. 6–7: Método Histórico-Gramatical)', 'PDF', APOSTILA_MOD1_URL);
  insertAtt.run(lC1_3, 'Apostila Oficial — Módulo 1 (pp. 8–9: Revelação Progressiva e Tipologia)', 'PDF', APOSTILA_MOD1_URL);
  insertAtt.run(lC1_4, 'Apostila Oficial — Módulo 1 (pp. 10–12: Síntese e Glossário)', 'PDF', APOSTILA_MOD1_URL);
  insertAtt.run(lC2, 'Referência Patrística — Definição de Calcedônia e Credo Niceno', 'Texto Teológico', 'https://www.newadvent.org/fathers/2802.htm');
  insertAtt.run(lD1, 'Jurisprudência STF — Liberdade Religiosa e Organizações Religiosas', 'Jurisprudência', 'https://portal.stf.jus.br/');
  insertAtt.run(lD2, 'Proposta Acadêmica e Ementa Completa — Direito Eclesiástico Aplicado', 'PDF', PROPOSTA_PDF_URL);
  insertAtt.run(lD3, 'Roteiro Didático de Assembleia e Modelos Exemplificativos de Ata', 'Slides', PROPOSTA_PDF_URL);
  insertAtt.run(lD8, 'Checklist Documental para Regularidade de Igrejas (Curso Livre IVED)', 'PDF', PROPOSTA_PDF_URL);

  // Enrollments
  const insertEnroll = db.prepare(`
    INSERT INTO enrollments (student_id, cohort_id, payment_mode, status, financial_blocked)
    VALUES (?, ?, ?, ?, ?)
  `);
  const enr1 = insertEnroll.run(student1Id, turmaCristoId, 'recorrente', 'ativa', 0).lastInsertRowid as number;
  const enr2 = insertEnroll.run(student2Id, turmaDirEclId, 'recorrente', 'ativa', 1).lastInsertRowid as number;

  // Progress for student1 (2 lessons of Módulo 1 completed)
  db.prepare('INSERT INTO lesson_progress (student_id, lesson_id, completed) VALUES (?, ?, 1)').run(student1Id, lC1_1);
  db.prepare('INSERT INTO lesson_progress (student_id, lesson_id, completed) VALUES (?, ?, 1)').run(student1Id, lC1_2);

  // Comments
  db.prepare('INSERT INTO lesson_comments (lesson_id, user_id, content) VALUES (?, ?, ?)').run(
    lC1_1,
    student1Id,
    'Pr. Elias Castro, por que o cenário político-religioso de Cesareia de Filipe torna a pergunta de Jesus em Mateus 16:15 ainda mais impactante?'
  );
  db.prepare('INSERT INTO lesson_comments (lesson_id, user_id, content) VALUES (?, ?, ?)').run(
    lC1_1,
    profTeoId,
    'Excelente pergunta, Lucas! Diante dos símbolos de poder imperial e pagão daquela região, Jesus desloca o centro da discussão para sua própria identidade como o Cristo, o Filho do Deus vivo — fundamento sobre o qual a Igreja é edificada.'
  );

  // Assessments aligned to Módulo 1 of Cristologia and Módulo 1 of Direito Eclesiástico
  const insertAssess = db.prepare(`
    INSERT INTO assessments (discipline_id, module_id, title, instructions, time_limit_minutes, due_date, max_score)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const assCristo1 = insertAssess.run(
    dCristo1,
    mC1,
    'Questionário de Fixação — Módulo 1: Introdução à Cristologia',
    'Baseado na Apostila do Módulo 1 (Pr. Elias Castro). Responda às questões objetivas de revisão e à questão discursiva integrando cristologia e eclesiologia.',
    30,
    '2026-12-15',
    10.0
  ).lastInsertRowid as number;

  const assDir1 = insertAssess.run(
    dDir1,
    mD1,
    'Avaliação Módulo 1 — Direito Eclesiástico e Regime Estatutário',
    'Questões de revisão sobre liberdade religiosa, autonomia organizacional (art. 44, § 1º do Código Civil) e análise de situação hipotética.',
    45,
    '2026-12-20',
    10.0
  ).lastInsertRowid as number;

  const insertQ = db.prepare(`
    INSERT INTO assessment_questions (assessment_id, type, prompt, options_json, correct_option_index, points, order_index)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  insertQ.run(
    assCristo1,
    'multipla_escolha',
    'Segundo a Apostila do Módulo 1, quais são as duas dimensões inseparáveis que compõem o estudo da Cristologia?',
    JSON.stringify([
      'A pessoa de Cristo (Quem é Jesus?) e a obra de Cristo (O que Jesus fez, faz e fará?).',
      'Apenas a biografia histórica de Jesus e sua ética social.',
      'A tradição eclesiástica medieval e a filosofia grega clássica.',
      'Exclusivamente o estudo das profecias apocalípticas sem vínculo com a encarnação.'
    ]),
    0,
    3.0,
    1
  );

  insertQ.run(
    assCristo1,
    'multipla_escolha',
    'Qual é a diferença essencial entre tipologia bíblica e alegoria destacada na Aula 3 do Módulo 1?',
    JSON.stringify([
      'A alegoria preserva o contexto histórico, enquanto a tipologia ignora o texto bíblico.',
      'A tipologia preserva a historicidade dos acontecimentos e reconhece correspondência real no plano redentor de Deus; a alegoria atribui sentidos arbitrários desvinculados da história.',
      'Tipologia e alegoria são métodos idênticos de interpretação subjetiva.',
      'A tipologia aplica-se somente às epístolas paulinas, nunca ao Antigo Testamento.'
    ]),
    1,
    3.0,
    2
  );

  insertQ.run(
    assCristo1,
    'discursiva',
    'Com base no Módulo 1, explique por que a cristologia e a eclesiologia não podem ser separadas e como a confissão de Pedro em Mateus 16:16 fundamenta a identidade e a missão da Igreja.',
    null,
    null,
    4.0,
    3
  );

  insertQ.run(
    assDir1,
    'multipla_escolha',
    'Nos termos do art. 44, § 1º, do Código Civil Brasileiro, é livre a criação, organização, estruturação interna e funcionamento:',
    JSON.stringify([
      'Apenas mediante autorização prévia do Ministério da Justiça.',
      'Das organizações religiosas, sendo vedado ao poder público negar-lhes reconhecimento ou registro dos atos constitutivos necessários ao seu funcionamento.',
      'Somente após dez anos de funcionamento como associação civil comum.',
      'Exclusivamente mediante decreto legislativo estadual.'
    ]),
    1,
    5.0,
    1
  );

  insertQ.run(
    assDir1,
    'discursiva',
    'Analise a função do estatuto social e das atas de assembleia na governança de uma organização religiosa e explique por que um curso livre tem natureza educacional e não substitui assessoria jurídica individualizada.',
    null,
    null,
    5.0,
    2
  );

  // Discipline records
  const insertRec = db.prepare(`
    INSERT INTO discipline_records (student_id, discipline_id, attendance_pct, manual_grade_override, final_grade, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertRec.run(student1Id, dCristo1, 92, null, 8.8, 'Cursando');
  insertRec.run(student1Id, dCristo2, 95, 9.4, 9.4, 'Aprovado');
  insertRec.run(student2Id, dDir1, 90, 8.9, 8.9, 'Aprovado');
  insertRec.run(student2Id, dDir2, 82, null, 0, 'Cursando');

  // Seed Faturas (Invoices aligned to R$ 197,00 and R$ 247,00)
  const insertFatura = db.prepare(`
    INSERT INTO faturas (
      enrollment_id, student_id, course_id, description, installment_number, total_installments,
      amount_cents, due_date, paid_at, billing_type, payment_mode, status,
      asaas_customer_id, asaas_payment_id, asaas_subscription_id, asaas_invoice_url,
      pix_copy_paste, boleto_digitable_line, last_webhook_event, last_webhook_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertFatura.run(
    enr1,
    student1Id,
    cCristoId,
    'Mensalidade 01/03 — Curso Livre em Cristologia',
    1,
    3,
    6567,
    '2026-10-10',
    '2026-10-08T14:22:00Z',
    'PIX',
    'recorrente',
    'RECEIVED',
    'cus_000005418201',
    'pay_ived_90128301',
    'sub_ived_448102',
    'https://sandbox.asaas.com/i/ived90128301',
    '00020126580014br.gov.bcb.pix0136ived-pix-001-cristologia520400005303986540565.675802BR5925INSTITUTO VOCARE IVED6014BELO HORIZONTE62190515IVEDPAY901283016304A1B2',
    null,
    'PAYMENT_RECEIVED',
    '2026-10-08T14:22:05Z'
  );

  insertFatura.run(
    enr1,
    student1Id,
    cCristoId,
    'Mensalidade 02/03 — Curso Livre em Cristologia',
    2,
    3,
    6567,
    '2026-11-10',
    '2026-11-09T10:15:00Z',
    'PIX',
    'recorrente',
    'CONFIRMED',
    'cus_000005418201',
    'pay_ived_90128302',
    'sub_ived_448102',
    'https://sandbox.asaas.com/i/ived90128302',
    '00020126580014br.gov.bcb.pix0136ived-pix-002-cristologia520400005303986540565.675802BR5925INSTITUTO VOCARE IVED6014BELO HORIZONTE62190515IVEDPAY901283026304C3D4',
    null,
    'PAYMENT_CONFIRMED',
    '2026-11-09T10:15:03Z'
  );

  insertFatura.run(
    enr1,
    student1Id,
    cCristoId,
    'Mensalidade 03/03 — Curso Livre em Cristologia',
    3,
    3,
    6566,
    '2026-12-10',
    null,
    'PIX',
    'recorrente',
    'PENDING',
    'cus_000005418201',
    'pay_ived_90128303',
    'sub_ived_448102',
    'https://sandbox.asaas.com/i/ived90128303',
    '00020126580014br.gov.bcb.pix0136ived-pix-003-cristologia520400005303986540565.665802BR5925INSTITUTO VOCARE IVED6014BELO HORIZONTE62190515IVEDPAY901283036304E5F6',
    null,
    'PAYMENT_CREATED',
    '2026-11-20T08:00:00Z'
  );

  insertFatura.run(
    enr2,
    student2Id,
    cDirEclId,
    'Mensalidade 01/03 — Curso Livre em Direito Eclesiástico Aplicado',
    1,
    3,
    8233,
    '2026-10-15',
    '2026-10-14T16:40:00Z',
    'BOLETO',
    'recorrente',
    'RECEIVED',
    'cus_000005418202',
    'pay_ived_90128401',
    'sub_ived_448109',
    'https://sandbox.asaas.com/i/ived90128401',
    null,
    '46191.11004 00000.541825 02901.284013 7 12550000008233',
    'PAYMENT_RECEIVED',
    '2026-10-14T16:40:02Z'
  );

  insertFatura.run(
    enr2,
    student2Id,
    cDirEclId,
    'Mensalidade 02/03 — Curso Livre em Direito Eclesiástico Aplicado',
    2,
    3,
    8233,
    '2026-11-15',
    null,
    'PIX',
    'recorrente',
    'OVERDUE',
    'cus_000005418202',
    'pay_ived_90128402',
    'sub_ived_448109',
    'https://sandbox.asaas.com/i/ived90128402',
    '00020126580014br.gov.bcb.pix0136ived-pix-004-direito520400005303986540582.335802BR5925INSTITUTO VOCARE IVED6014BELO HORIZONTE62190515IVEDPAY901284026304B7C8',
    null,
    'PAYMENT_OVERDUE',
    '2026-11-16T00:05:00Z'
  );

  // Webhook logs
  const insertLog = db.prepare(`
    INSERT INTO webhook_logs (event_type, asaas_payment_id, asaas_subscription_id, payload_summary, processed_ok, received_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertLog.run('PAYMENT_CONFIRMED', 'pay_ived_90128302', 'sub_ived_448102', 'Parcela 02/03 de Cristologia confirmada via Pix Asaas (R$ 65,67)', 1, '2026-11-09T10:15:03Z');
  insertLog.run('PAYMENT_OVERDUE', 'pay_ived_90128402', 'sub_ived_448109', 'Parcela 02/03 de Direito Eclesiástico Aplicado vencida em 15/11/2026 (R$ 82,33)', 1, '2026-11-16T00:05:00Z');

  // Seed one verified issued document
  const hash1 = crypto.createHash('sha256').update(`IVED-${student1Id}-${turmaCristoId}-seed-1`).digest('hex').slice(0, 16).toUpperCase();
  db.prepare(`
    INSERT INTO issued_documents (student_id, cohort_id, doc_type, verification_hash, snapshot_json, issued_by, approved)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    student1Id,
    turmaCristoId,
    'declaracao_matricula',
    `IVED-${hash1}`,
    JSON.stringify({
      studentName: 'Lucas Ribeiro Vasconcelos',
      cpf: '345.678.912-00',
      courseTitle: 'Cristologia: A Pessoa e a Obra de Cristo',
      area: 'Teológica',
      modality: 'Curso Livre',
      cohortName: 'Turma Piloto 2026.1 — Cristologia',
      workloadHours: 30,
      status: 'Matrícula Ativa e Regular',
      startDate: '2026-04-06',
      endDate: '2026-07-06'
    }),
    'Secretaria Acadêmica Digital — IVED',
    1
  );
}

function seedInitialForumTopicsIfEmpty() {
  const existingCount = (db.prepare('SELECT COUNT(*) as count FROM module_forum_topics').get() as { count: number }).count;
  if (existingCount > 0) return;

  const mod1 = db
    .prepare(
      `SELECT m.id, d.professor_id
       FROM modules m
       JOIN disciplines d ON d.id = m.discipline_id
       JOIN courses c ON c.id = d.course_id
       WHERE c.area = 'Teológica' AND m.order_index = 1
       ORDER BY m.id ASC
       LIMIT 1`
    )
    .get() as { id: number; professor_id: number } | undefined;

  const student = db
    .prepare("SELECT id FROM users WHERE role = 'aluno' ORDER BY id ASC LIMIT 1")
    .get() as { id: number } | undefined;

  if (!mod1 || !student) return;

  const topicInfo = db
    .prepare(
      `INSERT INTO module_forum_topics (module_id, user_id, title, content, status)
       VALUES (?, ?, ?, ?, 'respondido')`
    )
    .run(
      mod1.id,
      student.id,
      'Diferença prática entre tipologia bíblica e alegoria no Módulo 1',
      'Professor Elias, ao estudar a apostila do Módulo 1, fiquei em dúvida sobre como aplicar os critérios da tipologia bíblica na leitura do Antigo Testamento sem cair na alegorização subjetiva. Pode dar um exemplo breve?'
    );

  db.prepare(
    `INSERT INTO module_forum_replies (topic_id, user_id, content)
     VALUES (?, ?, ?)`
  ).run(
    topicInfo.lastInsertRowid,
    mod1.professor_id,
    'Ótima pergunta! Na tipologia bíblica preservamos o sentido histórico-gramatical do texto original (por exemplo, o cordeiro pascal em Êxodo 12 foi um evento real de livramento) e reconhecemos a correspondência instituída por Deus que aponta para Cristo (1 Co 5:7). Já a alegoria busca sentidos ocultos desconectados da intenção histórica do texto.'
  );
}

function seedInitialNotificationsIfEmpty() {
  const count = (db.prepare('SELECT COUNT(*) as count FROM student_notifications').get() as { count: number }).count;
  if (count > 0) return;

  const enrollment = db
    .prepare(
      `SELECT e.student_id, e.cohort_id, c.name as cohort_name
       FROM enrollments e
       JOIN cohorts c ON c.id = e.cohort_id
       WHERE e.status = 'ativa'
       ORDER BY e.id ASC
       LIMIT 1`
    )
    .get() as { student_id: number; cohort_id: number; cohort_name: string } | undefined;

  if (!enrollment) return;

  const insertNotif = db.prepare(
    `INSERT INTO student_notifications (student_id, category, title, message, link_tab, cohort_id, is_read)
     VALUES (?, ?, ?, ?, ?, ?, 0)`
  );

  insertNotif.run(
    enrollment.student_id,
    'conteudo',
    'Videoaula e Apostila do Módulo 1 liberadas',
    'O conteúdo oficial "Fundamentos da Pessoa e Obra de Cristo" e a Apostila em PDF do Módulo 1 já estão disponíveis na Sala de Aula (AVA).',
    'classroom',
    enrollment.cohort_id
  );

  insertNotif.run(
    enrollment.student_id,
    'forum',
    'Nova resposta docente no Fórum dos Módulos',
    'Pr. Elias Castro respondeu ao tópico "Diferença prática entre tipologia bíblica e alegoria no Módulo 1".',
    'forum',
    enrollment.cohort_id
  );

  insertNotif.run(
    enrollment.student_id,
    'secretaria',
    'Aviso da Secretaria Acadêmica — Turma 2026.1',
    `Sua matrícula em ${enrollment.cohort_name} está ativa. Lembre-se de acompanhar os prazos das avaliações online e emitir sua Declaração na Secretaria Digital.`,
    'documents',
    enrollment.cohort_id
  );
}

function migrateNotificationsLinkTabIfNeeded() {
  const row = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'student_notifications'")
    .get() as { sql: string } | undefined;

  if (!row || row.sql.includes("'requests'")) return;

  db.pragma('foreign_keys = OFF');
  try {
    const tx = db.transaction(() => {
      db.exec(`
        CREATE TABLE student_notifications_v2 (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          category TEXT NOT NULL CHECK(category IN ('conteudo', 'forum', 'secretaria')),
          title TEXT NOT NULL,
          message TEXT NOT NULL,
          link_tab TEXT NOT NULL CHECK(link_tab IN ('overview', 'classroom', 'forum', 'requests', 'assessments', 'grades', 'financial', 'documents')) DEFAULT 'overview',
          cohort_id INTEGER REFERENCES cohorts(id) ON DELETE CASCADE,
          reference_id INTEGER,
          is_read INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        INSERT INTO student_notifications_v2
          (id, student_id, category, title, message, link_tab, cohort_id, reference_id, is_read, created_at)
        SELECT id, student_id, category, title, message, link_tab, cohort_id, reference_id, is_read, created_at
        FROM student_notifications;
        DROP TABLE student_notifications;
        ALTER TABLE student_notifications_v2 RENAME TO student_notifications;
        CREATE INDEX IF NOT EXISTS idx_student_notifications_student
          ON student_notifications(student_id, is_read, created_at DESC);
      `);
    });
    tx();
  } finally {
    db.pragma('foreign_keys = ON');
  }
}

function seedInitialSupportDataIfEmpty() {
  const ticketCount = (db.prepare('SELECT COUNT(*) as count FROM support_tickets').get() as { count: number }).count;
  if (ticketCount === 0) {
    const student = db.prepare("SELECT id FROM users WHERE role = 'aluno' ORDER BY id ASC LIMIT 1").get() as
      | { id: number }
      | undefined;
    const professor = db.prepare("SELECT id FROM users WHERE role = 'professor' ORDER BY id ASC LIMIT 1").get() as
      | { id: number }
      | undefined;
    const admin = db.prepare("SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1").get() as
      | { id: number }
      | undefined;
    const cohort = db.prepare('SELECT id FROM cohorts ORDER BY id ASC LIMIT 1').get() as
      | { id: number }
      | undefined;

    if (student && admin) {
      const t1 = db
        .prepare(
          `INSERT INTO support_tickets (protocol_code, requester_id, requester_role, target_role, cohort_id, category, priority, subject, status)
           VALUES (?, ?, 'aluno', 'secretaria', ?, 'Secretaria e Documentos', 'normal', ?, 'respondido')`
        )
        .run(
          'CHM-2026-1001',
          student.id,
          cohort?.id || null,
          'Solicitação de conferência de nome na Declaração de Matrícula'
        );

      const insMsg = db.prepare(
        'INSERT INTO support_ticket_messages (ticket_id, sender_id, message) VALUES (?, ?, ?)'
      );
      insMsg.run(
        t1.lastInsertRowid,
        student.id,
        'Prezados, poderiam confirmar se o nome completo no cadastro está atualizado antes da emissão da declaração com QR Code?'
      );
      insMsg.run(
        t1.lastInsertRowid,
        admin.id,
        'Cadastro conferido e regularizado pela Secretaria Acadêmica. Você já pode emitir sua Declaração em PDF na aba Secretaria Digital.'
      );
    }

    if (professor && admin) {
      const t2 = db
        .prepare(
          `INSERT INTO support_tickets (protocol_code, requester_id, requester_role, target_role, cohort_id, category, priority, subject, status)
           VALUES (?, ?, 'professor', 'secretaria', ?, 'Solicitação Docente', 'normal', ?, 'aberto')`
        )
        .run(
          'CHM-2026-1002',
          professor.id,
          cohort?.id || null,
          'Agendamento de encontro síncrono de revisão — Turma 2026.1'
        );

      db.prepare('INSERT INTO support_ticket_messages (ticket_id, sender_id, message) VALUES (?, ?, ?)').run(
        t2.lastInsertRowid,
        professor.id,
        'Solicito confirmação da Secretaria para divulgação do link da aula ao vivo de revisão aos discentes matriculados.'
      );
    }
  }
}



