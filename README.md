# IVED — Instituto Vocare de Educação e Desenvolvimento

Portal institucional e ambiente acadêmico online do Instituto Vocare de Educação e Desenvolvimento (IVED).

## Stack técnica

- Frontend: React 19, TypeScript e Vite.
- API: Node.js, Express e TypeScript.
- Persistência: PostgreSQL 16 e Prisma 6.
- Autenticação: sessão opaca em cookie HttpOnly e senhas com Argon2id.
- Organização: npm workspaces em monorepo.

## Módulos já implementados na branch de desenvolvimento

- Login, sessão, logout e ativação de conta por convite.
- Painel administrativo com indicadores institucionais.
- Gestão de usuários e convites.
- Cursos: cadastro e estados rascunho, publicado e arquivado.
- Disciplinas: vínculo com curso, ordenação e exclusão protegida.
- Turmas: vínculo com curso, disciplina e professor, com período.
- Matrículas: vínculo de aluno ativo a turma e gestão de situação.
- Ambiente de aprendizagem: salas por turma, unidades, aulas textuais/em vídeo/ao vivo, materiais complementares e publicação controlada para alunos.
- Atividades e avaliações: provas por turma, questões objetivas/discursivas, entregas, correção automática/manual e feedback.
- TutorIA: tutoria contextualizada para alunos e geração assistida de rascunhos de avaliações para professores, com gabarito comentado separado e revisão humana obrigatória.
- Base de Conhecimento do TutorIA: ingestão de PDF, DOCX, TXT e Markdown, extração e segmentação de texto, biblioteca por turma, publicação controlada e recuperação híbrida lexical e semântica com embeddings pgvector e RAG para tutoria, avaliações e correção.
- Auditoria das principais operações administrativas e acadêmicas.

Consulte [gestão acadêmica](docs/GESTAO-ACADEMICA.md) para as rotas e limites do ambiente de aprendizagem. Consulte [documentação de arquitetura](docs/ARQUITETURA-PORTAL-ACADEMICO.md), [gestão acadêmica](docs/GESTAO-ACADEMICA.md), [dados e autenticação](docs/DADOS-E-AUTENTICACAO.md) e [administração e acesso](docs/ADMINISTRACAO-E-ACESSO.md).

## Ambiente isolado de testes integrados

O ambiente de homologação usa um serviço e volume Docker próprios, sem compartilhar o banco de desenvolvimento:

- Compose: `docker-compose.test.yml`.
- Banco: `ived_test`, usuário `ived_test`, PostgreSQL 16 com pgvector.
- Porta local: `127.0.0.1:55432` (não exposta à rede).
- Volume exclusivo: `ived_test_postgres_data`.
- API de testes: porta `3334`; frontend de testes: origem `http://localhost:5174`.
- Configuração de exemplo: copie `apps/api/.env.test.example` para `apps/api/.env.test` e ajuste a senha para coincidir com `IVED_TEST_POSTGRES_PASSWORD` usada pelo Compose.

Primeiro, copie `apps/api/.env.test.example` para `apps/api/.env.test`. O arquivo real é ignorado pelo Git. Altere a senha de teste se desejar; mantenha o mesmo valor em `IVED_TEST_POSTGRES_PASSWORD` e na URL `DATABASE_URL`.

Subir e parar o banco:

```bash
npm run test:db:up
npm run test:db:down
```

Aguarde o healthcheck ficar saudável. No PowerShell, configure a conexão para os comandos Prisma e a API:

```powershell
npm run db:generate:test --workspace @ived/api
npm run db:migrate:test --workspace @ived/api
npm run dev:test --workspace @ived/api
```

Em outro terminal, inicie a interface web apontando o proxy para a API isolada:

```bash
npm run dev:test --workspace @ived/web
```

Acesse `http://localhost:5174`. O proxy usa `VITE_API_PROXY_TARGET` do arquivo `.env.test` e encaminha `/api` para `http://localhost:3334`.

No Bash:

```bash
npm run db:generate:test --workspace @ived/api
npm run db:migrate:test --workspace @ived/api
npm run dev:test --workspace @ived/api
```

Para executar testes unitários, typecheck e build:

```bash
npm run test --workspace @ived/api
npm run typecheck
npm run build
```

**Atenção:** `npm run test:db:reset` apaga permanentemente o volume exclusivo de testes e recria o banco vazio. Não execute com dados que deseja preservar. Nunca aponte `DATABASE_URL` para produção durante esta homologação. O bootstrap inicial deve ser executado manualmente e somente com `IVED_ALLOW_BOOTSTRAP=YES`, usando credenciais fictícias e exclusivas deste ambiente.

## Desenvolvimento local

Requisitos: Node.js 20 ou superior e PostgreSQL 16.

1. Copie `apps/api/.env.example` para `apps/api/.env` e configure `DATABASE_URL` e `WEB_ORIGIN`.
2. Instale as dependências com `npm install`.
3. Gere o cliente Prisma: `npm run db:generate --workspace @ived/api`.
4. Aplique a migração local: `npm run db:migrate --workspace @ived/api`.
5. Provisione a instituição e o primeiro administrador conforme [administração e acesso](docs/ADMINISTRACAO-E-ACESSO.md).
6. Inicie frontend e API com `npm run dev`.

## Segurança e operação

- Nunca versione senhas, tokens ou credenciais.
- Toda operação acadêmica valida a instituição associada à sessão.
- A API valida perfil e relações entre curso, disciplina, turma, professor e aluno.
- Faça backup do banco antes de migrações em ambientes com dados.
- A migração versionada ainda precisa ser aplicada e validada em banco de desenvolvimento/homologação.
- Envio de convites por e-mail, testes automatizados de integração, observabilidade e implantação de produção ainda estão pendentes.

A implementação segue em branch de desenvolvimento; a branch `main` não deve ser alterada sem autorização.
