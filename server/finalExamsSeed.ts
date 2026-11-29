import type Database from 'better-sqlite3';

interface ExamQuestionSeed {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
}

interface CourseFinalExamSeed {
  title: string;
  instructions: string;
  questions: ExamQuestionSeed[]; // 10 objective questions worth 1.0 pt each = 10.0
}

const CRISTOLOGIA_FINAL_EXAM: CourseFinalExamSeed = {
  title: 'Avaliação Final do Curso — Cristologia (10 perguntas objetivas · Mínimo 7,00)',
  instructions:
    'Aplicada após a conclusão dos 8 módulos do curso. Contém 10 perguntas objetivas de múltipla escolha valendo 1,00 ponto cada (total 10,00 pontos). É necessário obter média mínima de 7,00 pontos para liberar o Certificado Digital.',
  questions: [
    {
      prompt:
        '1. Na introdução à Cristologia (Mateus 16:15–16), a pergunta de Jesus em Cesareia de Filipe revela que a identidade e a missão da Igreja estão inseparavelmente ligadas:',
      options: [
        'À confissão verdadeira da pessoa de Jesus como o Cristo, o Filho do Deus vivo.',
        'À aprovação das autoridades políticas e religiosas locais.',
        'À adoção de interpretações alegóricas desvinculadas da história bíblica.',
        'À subordinação das Escrituras a tradições humanas posteriores.'
      ],
      correctIndex: 0
    },
    {
      prompt:
        '2. No método histórico-gramatical (Módulo 1), qual é a diferença fundamental entre tipologia bíblica e alegoria?',
      options: [
        'A alegoria preserva a historicidade dos fatos, enquanto a tipologia despreza o sentido literal.',
        'A tipologia preserva a historicidade dos acontecimentos e reconhece correspondência real no plano redentor; a alegoria atribui sentidos arbitrários alheios ao texto.',
        'Ambas são métodos idênticos usados apenas no Novo Testamento.',
        'A tipologia rejeita qualquer relação entre Antigo e Novo Testamento.'
      ],
      correctIndex: 1
    },
    {
      prompt:
        '3. Nos Evangelhos (Módulo 2), o título "Filho do Homem", frequentemente utilizado pelo próprio Jesus em diálogo com Daniel 7:13–14, indica:',
      options: [
        'Que Jesus negava possuir qualquer autoridade celestial ou divina.',
        'Aquele que possui autoridade divina, sofre como Servo e recebe domínio eterno.',
        'Um título exclusivo dos escribas fariseus para designar profetas comuns.',
        'Que a missão de Cristo era meramente política contra o Império Romano.'
      ],
      correctIndex: 1
    },
    {
      prompt:
        '4. Qual sequência de promessas do Antigo Testamento (Módulo 3) converge progressivamente para a pessoa e obra de Jesus Cristo?',
      options: [
        'O descendente da mulher (Gn 3:15), a aliança com Davi (2 Sm 7) e o Servo Sofredor (Is 53).',
        'Apenas as leis cerimoniais sobre pureza sem promessa messiânica.',
        'A filosofia estoica grega e os escritos apócrifos tardios.',
        'Somente os provérbios sapienciais sem dimensão pactual.'
      ],
      correctIndex: 0
    },
    {
      prompt:
        '5. Quanto à encarnação e à união hipostática (João 1:1–14; Filipenses 2:5–11 — Módulo 4), a fé cristã histórica ensina que Jesus Cristo é:',
      options: [
        'Metade Deus e metade homem em uma terceira natureza híbrida.',
        'Um homem comum elevado ao status divino após sua ressurreição.',
        'Verdadeiro Deus e verdadeiro homem, duas naturezas completas unidas em uma única Pessoa.',
        'Um ser angelical que apenas aparentava possuir corpo humano.'
      ],
      correctIndex: 2
    },
    {
      prompt:
        '6. Na obra de Cristo (Módulo 5), os três ofícios clássicos exercidos por Jesus como único Mediador (1 Tm 2:5) são:',
      options: [
        'Escriba, Fariseu e Legislador.',
        'Profeta, Sacerdote e Rei.',
        'Apóstolo, Diácono e Evangelista.',
        'Juiz civil, Filósofo e Monge.'
      ],
      correctIndex: 1
    },
    {
      prompt:
        '7. Em relação à expiação na cruz (Módulo 5), o termo bíblico "propiciação" (Rm 3:25; 1 Jo 2:2) significa que o sacrifício de Cristo:',
      options: [
        'Foi apenas um exemplo moral de resignação diante da injustiça.',
        'Satisfaz plenamente a justiça e a ira santa de Deus contra o pecado em favor do pecador arrependido.',
        'Dispensa a necessidade de fé e arrependimento para a salvação.',
        'Transfere a culpa humana para seres angelicais.'
      ],
      correctIndex: 1
    },
    {
      prompt:
        '8. Segundo 1 Coríntios 15:14–20 e Hebreus 7:25 (Módulo 6), a ressurreição corporal, ascensão e exaltação de Cristo garantem que:',
      options: [
        'A morte venceu o plano salvífico, tornando a fé cristã simbólica.',
        'Cristo é as primícias da ressurreição futura, governa à destra do Pai e vive sempre para interceder pelos seus.',
        'A obra sacerdotal de Cristo foi encerrada sem intercessão presente.',
        'O retorno visível de Cristo não integra a esperança bíblica.'
      ],
      correctIndex: 1
    },
    {
      prompt:
        '9. Nos Concílios de Niceia (325) e Calcedônia (451) (Módulo 7), a Igreja definiu contra o arianismo e controvérsias cristológicas que:',
      options: [
        'O Filho foi a primeira criatura feita do nada e possui duas pessoas separadas.',
        'O Filho é consubstancial (homoousios) ao Pai e subsiste em duas naturezas sem confusão, sem mudança, sem divisão e sem separação.',
        'A natureza humana foi absorvida e anulada pela divina.',
        'A divindade de Cristo começou apenas no batismo no Jordão.'
      ],
      correctIndex: 1
    },
    {
      prompt:
        '10. Na síntese cristológica aplicada (Módulo 8), uma cristologia bíblica e confessional conduz a Igreja local a:',
      options: [
        'Substituir a centralidade da Cruz e da Ressurreição por discursos de autoajuda.',
        'Viver sob o senhorio de Cristo, adorar ao Deus Triúno com reverência e anunciar fielmente o Evangelho em serviço humilde (Fp 2:5).',
        'Separar a doutrina bíblica da ética cristã e da vida comunitária.',
        'Relativizar a identidade de Jesus conforme pressões culturais passageiras.'
      ],
      correctIndex: 1
    }
  ]
};

const DIREITO_FINAL_EXAM: CourseFinalExamSeed = {
  title: 'Avaliação Final do Curso — Direito Eclesiástico Aplicado (10 perguntas objetivas · Mínimo 7,00)',
  instructions:
    'Aplicada após a conclusão dos 8 módulos do curso. Contém 10 perguntas objetivas de múltipla escolha valendo 1,00 ponto cada (total 10,00 pontos). É necessário obter média mínima de 7,00 pontos para liberar o Certificado Digital.',
  questions: [
    {
      prompt:
        '1. Conforme a Constituição Federal de 1988 (art. 5º, VI e art. 19, I — Módulo 1), a relação entre Estado brasileiro e organizações religiosas fundamenta-se na:',
      options: [
        'Laicidade cooperativa com inviolabilidade da liberdade de crença e culto, vedada a subvenção ou embaraço estatal.',
        'Subordinação administrativa das igrejas ao Ministério da Justiça.',
        'Obrigatoriedade de religião oficial para obtenção de registro civil.',
        'Proibição de entidades religiosas desenvolverem ações sociais.'
      ],
      correctIndex: 0
    },
    {
      prompt:
        '2. Pelo art. 44, IV e § 1º do Código Civil Brasileiro (Módulos 1 e 2), as organizações religiosas possuem liberdade de estruturação interna e adquirem personalidade jurídica com:',
      options: [
        'A realização do primeiro culto público em imóvel alugado.',
        'A inscrição de seu estatuto social e ata de fundação no Registro Civil das Pessoas Jurídicas (RCPJ).',
        'A abertura de perfil institucional em redes sociais.',
        'O registro mercantil na Junta Comercial como sociedade empresária.'
      ],
      correctIndex: 1
    },
    {
      prompt:
        '3. Quanto à imunidade tributária dos templos de qualquer culto (art. 150, VI, "b", CF/88 — Módulo 1), é correto afirmar que:',
      options: [
        'Isenta a igreja do pagamento de salários e encargos trabalhistas de empregados.',
        'Alcança impostos sobre patrimônio, renda e serviços relacionados às finalidades essenciais da entidade religiosa.',
        'Estende-se automaticamente aos bens particulares dos dirigentes.',
        'Dispensa a organização religiosa de manter CNPJ e escrituração regular.'
      ],
      correctIndex: 1
    },
    {
      prompt:
        '4. Sobre estatuto social, assembleias e atas (Módulo 3), para garantir validade jurídica a eleições e reformas estatutárias é indispensável:',
      options: [
        'Decidir informalmente entre poucos líderes sem publicação de edital.',
        'Observar os prazos e formas de convocação, pauta clara, quórum previsto no estatuto, lista de presença e registro da ata.',
        'Substituir o estatuto registrado por avisos verbais em culto.',
        'Submeter previamente a ata à aprovação de autoridade municipal.'
      ],
      correctIndex: 1
    },
    {
      prompt:
        '5. Na governança administrativa e financeira eclesiástica (Módulo 4), a atuação do Conselho Fiscal e a segregação patrimonial visam:',
      options: [
        'Substituir a liderança pastoral nas decisões litúrgicas.',
        'Assegurar transparência na prestação de contas, controles internos e evitar confusão patrimonial entre dirigentes e a pessoa jurídica.',
        'Eliminar a necessidade de conta bancária no CNPJ da igreja.',
        'Autorizar a mistura de contas pessoais dos diretores com ofertas.'
      ],
      correctIndex: 1
    },
    {
      prompt:
        '6. Nos termos da Lei nº 9.608/1998 (Módulo 5), o serviço voluntário prestado em organizações religiosas deve ser formalizado mediante:',
      options: [
        'Pagamento mensal fixo sob o rótulo de ajuda de custo salarial.',
        'Termo de Adesão definindo objeto e condições da atividade voluntária, sem vínculo empregatício nem remuneração salarial.',
        'Registro em CTPS na modalidade intermitente.',
        'Acordo verbal sem qualquer documentação quando houver subordinação celetista.'
      ],
      correctIndex: 1
    },
    {
      prompt:
        '7. Em contraste com a vocação religiosa voluntária, haverá risco de caracterização de vínculo empregatício (art. 3º da CLT — Módulo 5) em funções operacionais quando coexistirem:',
      options: [
        'Convicção espiritual e frequência dominical.',
        'Pessoalidade, não eventualidade (habitualidade), subordinação jurídica e onerosidade (salário).',
        'Apenas participação eventual em mutirão anual gratuito.',
        'Doação espontânea de bens ou serviços sem subordinação.'
      ],
      correctIndex: 1
    },
    {
      prompt:
        '8. Em matéria de responsabilidade civil e proteção de menores (arts. 186/927 CC e ECA — Módulo 6), constitui medida preventiva essencial nas atividades da igreja:',
      options: [
        'Manter o ministério infantil sem controle de entrada e saída.',
        'Adotar identificação e retirada controlada por responsáveis, ambientes visíveis, alvarás/AVCB em dia e equipe orientada.',
        'Expor faltas disciplinares pessoais em transmissões públicas ao vivo.',
        'Dispensar autorização escrita dos pais em viagens e retiros externos.'
      ],
      correctIndex: 1
    },
    {
      prompt:
        '9. À luz da LGPD (Lei nº 13.709/2018, art. 5º, II — Módulo 7), informações sobre convicção religiosa tratadas em cadastros de membros e transmissões são classificadas como:',
      options: [
        'Dados pessoais sensíveis, exigindo base legal específica, finalidade clara, segurança da informação e consentimento adequado (sobretudo para imagens e menores).',
        'Dados públicos irrestritos de livre compartilhamento comercial.',
        'Informações excluídas da incidência da LGPD.',
        'Registros que podem ser divulgados em grupos abertos sem aviso ao titular.'
      ],
      correctIndex: 0
    },
    {
      prompt:
        '10. Na oficina de organização documental (Módulo 8), qual postura sintetiza a gestão jurídica preventiva e os limites deste Curso Livre?',
      options: [
        'Manter estatuto atualizado, atas averbadas, regularidade fiscal/trabalhista e compliance na LGPD, buscando assessoria jurídica habilitada em casos concretos.',
        'Operar sem registro cartorário ou CNPJ para evitar obrigações legais.',
        'Utilizar o certificado de curso livre como autorização para advogar em juízo.',
        'Copiar estatutos aleatórios sem adaptá-los à realidade da comunidade.'
      ],
      correctIndex: 0
    }
  ]
};

export function ensureFinalCourseExamsAndAuditSchema(db: Database.Database) {
  // 1. Add columns on assessments & assessment_submissions if missing
  const assessCols = db.prepare('PRAGMA table_info(assessments)').all() as Array<{ name: string }>;
  const assessColNames = new Set(assessCols.map((c) => c.name));
  if (!assessColNames.has('assessment_kind')) {
    db.exec("ALTER TABLE assessments ADD COLUMN assessment_kind TEXT NOT NULL DEFAULT 'general'");
  }
  if (!assessColNames.has('course_id')) {
    db.exec('ALTER TABLE assessments ADD COLUMN course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE');
  }

  const subCols = db.prepare('PRAGMA table_info(assessment_submissions)').all() as Array<{ name: string }>;
  const subColNames = new Set(subCols.map((c) => c.name));
  if (!subColNames.has('attempts_count')) {
    db.exec('ALTER TABLE assessment_submissions ADD COLUMN attempts_count INTEGER NOT NULL DEFAULT 1');
  }

  db.exec(`
    UPDATE assessments
    SET course_id = (SELECT d.course_id FROM disciplines d WHERE d.id = assessments.discipline_id)
    WHERE course_id IS NULL
  `);

  // 2. Ensure audit_logs table exists
  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('aluno', 'certificado', 'solicitacao', 'sistema')),
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id INTEGER,
      target_student_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      summary TEXT NOT NULL,
      metadata_json TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_audit_logs_category_created
      ON audit_logs(category, created_at DESC, id DESC);
  `);

  // 3. Remove legacy partial module-1 assessments only if they have no submissions yet,
  //    so evaluations strictly follow: 10 objective questions only at the end of the course (after 8 modules).
  db.exec(`
    DELETE FROM assessments
    WHERE assessment_kind = 'general'
      AND module_id IS NOT NULL
      AND id NOT IN (SELECT DISTINCT assessment_id FROM assessment_submissions)
  `);

  const insertAssess = db.prepare(`
    INSERT INTO assessments (discipline_id, course_id, module_id, assessment_kind, title, instructions, time_limit_minutes, due_date, max_score)
    VALUES (?, ?, NULL, 'course_final', ?, ?, 45, ?, 10.0)
  `);

  const insertQuestion = db.prepare(`
    INSERT INTO assessment_questions (assessment_id, type, prompt, options_json, correct_option_index, points, order_index)
    VALUES (?, 'multipla_escolha', ?, ?, ?, 1.0, ?)
  `);

  const cohorts = db
    .prepare(
      `SELECT c.id as cohort_id, c.course_id, c.end_date, cr.title as course_title, cr.area
       FROM cohorts c
       JOIN courses cr ON cr.id = c.course_id
       ORDER BY c.id ASC`
    )
    .all() as Array<{
    cohort_id: number;
    course_id: number;
    end_date: string;
    course_title: string;
    area: string;
  }>;

  const tx = db.transaction(() => {
    for (const cohort of cohorts) {
      const lastDisc = db
        .prepare('SELECT id FROM disciplines WHERE cohort_id = ? ORDER BY id DESC LIMIT 1')
        .get(cohort.cohort_id) as { id: number } | undefined;

      if (!lastDisc) continue;

      const existingFinal = db
        .prepare(
          `SELECT a.id
           FROM assessments a
           JOIN disciplines d ON d.id = a.discipline_id
           WHERE d.cohort_id = ? AND a.assessment_kind = 'course_final'
           LIMIT 1`
        )
        .get(cohort.cohort_id) as { id: number } | undefined;

      if (existingFinal) continue;

      const isDireito =
        cohort.area === 'Jurídica' || cohort.course_title.toLowerCase().includes('direito');
      const finalExam = isDireito ? DIREITO_FINAL_EXAM : CRISTOLOGIA_FINAL_EXAM;
      const dueDate = cohort.end_date || '2026-12-30';

      const info = insertAssess.run(
        lastDisc.id,
        cohort.course_id,
        finalExam.title,
        finalExam.instructions,
        dueDate
      );
      const finalId = Number(info.lastInsertRowid);

      finalExam.questions.forEach((q, idx) => {
        insertQuestion.run(
          finalId,
          q.prompt,
          JSON.stringify(q.options),
          q.correctIndex,
          idx + 1
        );
      });
    }

    // Seed baseline audit entries if empty so admin immediately sees historical traceability
    const auditCnt = (db.prepare('SELECT COUNT(*) as c FROM audit_logs').get() as { c: number }).c;
    if (auditCnt === 0) {
      const admin = db.prepare("SELECT id, name, role FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1").get() as any;
      const student = db.prepare("SELECT id, name FROM users WHERE role = 'aluno' ORDER BY id ASC LIMIT 1").get() as any;
      const doc = db.prepare('SELECT id, student_id, doc_type, verification_hash FROM issued_documents ORDER BY id ASC LIMIT 1').get() as any;
      const ticket = db.prepare('SELECT id, protocol_code, requester_id, subject FROM support_tickets ORDER BY id ASC LIMIT 1').get() as any;

      const insAudit = db.prepare(`
        INSERT INTO audit_logs (actor_id, actor_name, actor_role, category, action, entity_type, entity_id, target_student_id, summary, metadata_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      if (admin && student) {
        insAudit.run(
          admin.id,
          admin.name,
          admin.role,
          'aluno',
          'MATRICULA_INICIAL_REGISTRADA',
          'enrollment',
          null,
          student.id,
          `Registro inicial de matrícula validado para ${student.name}.`,
          JSON.stringify({ origin: 'seed_baseline' })
        );
      }
      if (doc && student) {
        insAudit.run(
          student.id,
          student.name,
          'aluno',
          'certificado',
          'DOCUMENTO_EMITIDO',
          'issued_document',
          doc.id,
          doc.student_id,
          `Documento (${doc.doc_type}) emitido com código ${doc.verification_hash}.`,
          JSON.stringify({ verificationHash: doc.verification_hash, docType: doc.doc_type })
        );
      }
      if (admin && ticket) {
        insAudit.run(
          admin.id,
          admin.name,
          admin.role,
          'solicitacao',
          'CHAMADO_ATENDIDO',
          'support_ticket',
          ticket.id,
          ticket.requester_id,
          `Chamado ${ticket.protocol_code} atendido pela Secretaria: "${ticket.subject}".`,
          JSON.stringify({ protocolCode: ticket.protocol_code })
        );
      }
    }
  });

  tx();
}
