# IVED — Arquitetura inicial do Portal Acadêmico

## 1. Situação do repositório

A branch de desenvolvimento contém uma aplicação React/TypeScript, API Express/TypeScript, modelo PostgreSQL com Prisma, autenticação por sessão e painel administrativo. A branch `main` permanece separada e não foi alterada. O núcleo acadêmico implementado nesta fase abrange cursos, disciplinas, turmas e matrículas.

## 2. Objetivo do produto

Construir uma plataforma educacional online para o Instituto Vocare de Educação e Desenvolvimento (IVED), com área pública institucional e ambiente acadêmico autenticado, responsivo e acessível.

## 3. Perfis e autorização

A autorização deverá ser aplicada no servidor/API, e não apenas pela ocultação de elementos na interface.

- **Administrador:** configura a instituição, usuários, permissões, cursos e parâmetros globais.
- **Gestor/Secretaria:** gerencia matrículas, turmas, calendário, documentos e atendimento acadêmico.
- **Coordenador:** acompanha cursos, disciplinas, docentes, turmas e indicadores acadêmicos.
- **Professor/Tutor:** publica materiais, organiza aulas, acompanha atividades, avaliações e frequência.
- **Aluno:** acessa cursos e disciplinas em que está matriculado, materiais, aulas, atividades, notas, frequência, avisos e documentos próprios.

As permissões devem seguir o princípio do menor privilégio. Toda consulta de dados acadêmicos deve validar o vínculo do usuário com a instituição, curso, turma ou matrícula correspondente.

## 4. Módulos funcionais propostos

1. **Portal institucional:** apresentação do IVED, cursos, notícias, contato e acesso ao ambiente acadêmico.
2. **Identidade e acesso:** login, recuperação e redefinição de senha, gestão de sessão, convites/cadastro controlado, perfis e permissões.
3. **Painel do aluno:** visão geral, cursos ativos, progresso, próximas atividades, avisos e documentos.
4. **Gestão acadêmica:** alunos, docentes, cursos, matrizes, disciplinas, turmas, matrículas e situação acadêmica.
5. **Sala virtual:** unidades, aulas, materiais, links, atividades e recursos de aprendizagem.
6. **Avaliações:** questões, entregas, correção, notas, feedback e critérios.
7. **Frequência e progresso:** registros de participação, acompanhamento e relatórios.
8. **Secretaria digital:** requerimentos, declarações, certificados e histórico, conforme regras institucionais.
9. **Comunicação:** mural, notificações e mensagens institucionais.
10. **Administração e relatórios:** indicadores, auditoria, exportações e configurações.

## 5. Fluxo de autenticação recomendado

1. O usuário envia identificador e senha por conexão HTTPS.
2. A API valida os dados e o estado da conta.
3. A senha é verificada contra hash forte (preferencialmente Argon2id; nunca texto puro ou hash rápido simples).
4. Após autenticação, o servidor cria uma sessão opaca, aleatória, com expiração e possibilidade de revogação.
5. O identificador da sessão é entregue em cookie `HttpOnly`, `Secure` e `SameSite` adequado ao fluxo; evitar guardar tokens de longa duração em `localStorage`.
6. Em cada requisição protegida, o servidor valida a sessão e as permissões do usuário no recurso solicitado.
7. Logout, troca de senha, bloqueio de conta e eventos de risco revogam sessões conforme a política.
8. Recuperação de senha usa token aleatório de uso único, armazenado no servidor somente como hash e com prazo curto.

A implementação final dependerá da stack e do provedor de identidade/banco escolhidos. Não colocar segredos, chaves privadas ou credenciais administrativas no frontend, no repositório ou em logs.

## 6. Entidades de domínio iniciais

- Institution
- User
- Role / Permission
- StudentProfile / TeacherProfile
- Course / CourseModule / Subject
- ClassGroup / Enrollment
- Lesson / LearningMaterial
- Assignment / Submission
- Assessment / Question / Grade
- Attendance
- Announcement / Notification
- AcademicRequest / Certificate
- AuditEvent

As entidades devem possuir identificadores estáveis, datas de criação/atualização e regras de integridade. Dados pessoais e acadêmicos exigem controles de acesso, minimização, retenção e trilhas de auditoria compatíveis com a LGPD.

## 7. Requisitos não funcionais

- Interface responsiva, acessível e em português do Brasil.
- Separação clara entre frontend, API e persistência.
- Validação de entrada no cliente e no servidor.
- Autorização por recurso e por vínculo acadêmico.
- Proteção contra CSRF, XSS, injeção, enumeração de contas e força bruta.
- Limitação de tentativas de login e monitoramento de eventos de segurança.
- Senhas com Argon2id ou mecanismo equivalente mantido pela plataforma escolhida.
- Backups, migrações versionadas, logs sem credenciais/tokens e testes automatizados.
- Ambientes separados para desenvolvimento, homologação e produção.

## 8. Plano de implementação

### Fase 0 — Descoberta e decisões
Confirmar stack, banco/serviços, hospedagem, regras de matrícula, catálogo de cursos e identidade visual.

### Fase 1 — Fundação técnica
Criar aplicação, design system, navegação, configuração por ambiente, persistência, migrações, testes e pipeline de implantação.

### Fase 2 — Autenticação e autorização
Implementar contas, sessão segura, recuperação de senha, RBAC e proteção das rotas/API.

### Fase 3 — Núcleo acadêmico
Implementar cursos, disciplinas, turmas, matrículas e painéis por perfil.

### Fase 4 — Aprendizagem
Implementar sala virtual, materiais, atividades, avaliações, notas e frequência.

### Fase 5 — Secretaria e gestão
Implementar requerimentos, documentos, relatórios, notificações e auditoria.

### Fase 6 — Homologação e produção
Testes funcionais, segurança, acessibilidade, carga, backup/restore e implantação monitorada.

## 9. Decisões pendentes para as próximas fases

- Stack frontend/backend e runtime.
- Banco de dados e serviço de autenticação.
- Hospedagem e domínio.
- Se o IVED terá matrícula pública ou somente cadastro administrativo.
- Se haverá cursos livres, extensão, formação profissional ou cursos com certificação específica.
- Regras de avaliação, frequência, conclusão e emissão de certificados.

## 10. Critério de pronto

Cada módulo só será considerado concluído quando possuir interface, regras de negócio no servidor, autorização por perfil e vínculo, validação, estados de erro/vazio/carregamento, testes e documentação de operação.
