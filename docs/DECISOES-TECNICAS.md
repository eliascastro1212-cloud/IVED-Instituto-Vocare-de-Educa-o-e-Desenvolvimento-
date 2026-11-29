# Decisões técnicas — IVED

## Stack aprovada

- Frontend: React 19 + TypeScript + Vite.
- Estilização: CSS responsivo com identidade visual própria; Tailwind poderá ser adotado quando o design system crescer.
- Backend: Node.js + Express + TypeScript.
- Banco de dados: PostgreSQL 16.
- Execução local do banco: Docker Compose.
- Organização: monorepo npm workspaces (`apps/web` e `apps/api`).

## Diretrizes

- API e banco são autoridades para autenticação, autorização e regras acadêmicas.
- Não armazenar tokens de longa duração no localStorage.
- Sessões deverão usar cookies seguros e proteção CSRF adequada.
- Senhas serão armazenadas com Argon2id (ou implementação gerenciada equivalente).
- Segredos apenas em variáveis de ambiente/secret manager.
- Modelagem e migrações serão versionadas; dados pessoais terão acesso mínimo e auditoria.

## Estado da implementação

A primeira fundação inclui uma página institucional/entrada acadêmica, API com health check e serviço PostgreSQL para desenvolvimento local. Login real, cadastro, persistência acadêmica e módulos protegidos ainda não estão implementados.
