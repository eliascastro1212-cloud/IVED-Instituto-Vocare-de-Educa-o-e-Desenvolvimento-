# Modelo de dados e autenticação — IVED

O schema PostgreSQL/Prisma contempla instituição, usuários, sessões, cursos, disciplinas, turmas, matrículas, tokens de redefinição e auditoria.

## Papéis
- SUPER_ADMIN: administração global.
- ADMIN: administração institucional.
- SECRETARY: secretaria e cadastros acadêmicos.
- COORDINATOR: coordenação pedagógica.
- TEACHER: professor/tutor.
- STUDENT: aluno.

A autorização por papel e vínculo institucional deverá ser validada em cada rota de negócio. O middleware atual autentica a identidade, mas não substitui autorização RBAC.

## Autenticação nesta entrega
- Login com identificação da instituição (slug), validação Zod e verificação de hash Argon2id.
- Sessão opaca aleatória em cookie HttpOnly, SameSite=Lax e Secure em produção.
- Somente o hash SHA-256 do token da sessão é persistido.
- Expiração em sete dias, logout com revogação no banco e bloqueio de usuários não ativos.
- Limitação de tentativas e evento de auditoria de login.
- GET /api/auth/me recupera a identidade autenticada.

Não há usuário administrador padrão. O primeiro administrador deverá ser provisionado por processo controlado, após configuração do ambiente. O fluxo de recuperação de senha está modelado, mas ainda depende de integração com provedor de e-mail e implementação dos endpoints.

## Configuração local
1. Copie apps/api/.env.example para apps/api/.env e configure uma senha local exclusiva.
2. Execute docker compose up -d postgres.
3. Na raiz, execute npm install.
4. Execute npm run db:migrate --workspace @ived/api -- --name init.
5. Execute npm run db:generate --workspace @ived/api.
6. Execute npm run dev.

Antes de produção: implementar RBAC centralizado, isolamento institucional em todas as consultas, recuperação/convite por e-mail, proteção CSRF explícita conforme a topologia de domínios, migrations revisadas, testes e política de backup. Não use credenciais de exemplo em produção.
