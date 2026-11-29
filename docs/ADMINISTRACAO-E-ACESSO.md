# Administração, acesso e provisionamento — IVED

## Provisionamento do primeiro administrador

O primeiro administrador não é criado por endpoint HTTP. O provisionamento é um comando operacional e deve ser executado por alguém autorizado a acessar o ambiente e o banco.

1. Configure as variáveis do arquivo de ambiente da API:
   - `IVED_ALLOW_BOOTSTRAP=YES`
   - `BOOTSTRAP_INSTITUTION_NAME`
   - `BOOTSTRAP_INSTITUTION_SLUG` (minúsculas, números e hífens)
   - `BOOTSTRAP_ADMIN_NAME`
   - `BOOTSTRAP_ADMIN_EMAIL`
   - `BOOTSTRAP_ADMIN_PASSWORD` (mínimo de 14 caracteres)
2. Execute uma única vez: `npm run db:bootstrap --workspace @ived/api`.
3. Remova imediatamente as variáveis de provisionamento e volte `IVED_ALLOW_BOOTSTRAP` para `NO`.
4. Não coloque credenciais reais em arquivos versionados, logs ou mensagens.

O comando recusa o provisionamento se a confirmação explícita estiver ausente ou se o identificador da instituição já existir. A senha é armazenada com Argon2id.

## Controle de acesso

A API possui middleware de autenticação de sessão e autorização por papel. Nesta etapa, as rotas administrativas de usuários são limitadas a ADMIN e SUPER_ADMIN e todas as consultas e alterações ficam restritas ao `institutionId` da sessão autenticada.

Um administrador institucional pode convidar SECRETARY, COORDINATOR, TEACHER e STUDENT. Não pode criar nem alterar contas ADMIN ou SUPER_ADMIN pela API de convites. A gestão de administradores deve ser um processo operacional separado.

## Convites e ativação

- `GET /api/admin/users`: lista até 200 usuários da instituição autenticada.
- `POST /api/admin/users`: cria cadastro INVITED e emite token de ativação aleatório.
- `PATCH /api/admin/users/:userId/status`: suspende, desativa ou reativa usuários gerenciáveis.
- `POST /api/auth/activate`: consome token de uso único, define senha (mínimo de 12 caracteres) e ativa a conta.

O token é armazenado no banco somente como hash SHA-256 e expira em 48 horas. Nesta fase, a API devolve o token ao administrador uma única vez para entrega por canal seguro. O envio automático por e-mail ainda não está integrado. Não publique tokens em canais abertos.

## Limites desta etapa

A autorização cobre o módulo inicial de usuários. As rotas de cursos, turmas, disciplinas e matrículas ainda precisam ser implementadas com as mesmas verificações de papel e escopo institucional. Antes da produção, acrescentar testes de integração, gestão de segredos, monitoramento, backups, política de retenção e revisão de segurança.
