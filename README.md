# IVED — Instituto Vocare de Educação e Desenvolvimento

Portal acadêmico e ambiente de aprendizagem online do Instituto Vocare de Educação e Desenvolvimento (IVED).

## Objetivo

Construir uma plataforma educacional responsiva que integre o portal institucional, a gestão acadêmica e a experiência de aprendizagem de alunos e docentes.

## Módulos planejados

- Portal institucional e catálogo de cursos
- Autenticação, sessões e controle de acesso por perfil
- Painéis de aluno, professor, coordenação, secretaria e administração
- Cursos, disciplinas, turmas e matrículas
- Sala virtual, aulas e materiais didáticos
- Atividades, avaliações, notas e frequência
- Secretaria digital, documentos e certificados
- Comunicados, notificações e relatórios

## Estado atual

O repositório está em fase de fundação. A branch `main` continha apenas o README padrão do template Google AI Studio, sem aplicação funcional ou backend versionado.

A branch de trabalho `feat/portal-academico-foundation` inicia a documentação de arquitetura e o planejamento técnico. Consulte:

- [Arquitetura inicial do Portal Acadêmico](docs/ARQUITETURA-PORTAL-ACADEMICO.md)

## Próximas decisões técnicas

Antes de implementar a aplicação, devem ser confirmados:
1. Stack frontend e backend.
2. Banco de dados e provedor de autenticação.
3. Hospedagem, domínio e ambientes.
4. Regras acadêmicas, catálogo de cursos e processo de matrícula.
5. Identidade visual e conteúdo institucional.

## Segurança e privacidade

A plataforma deverá aplicar autorização no servidor, proteção de dados acadêmicos e pessoais, sessões seguras, armazenamento adequado de senhas, trilhas de auditoria e controles compatíveis com a LGPD.

Nenhuma senha, chave privada, token de acesso ou credencial de produção deve ser versionada neste repositório.

## Desenvolvimento

Toda implementação deve ser feita em branches de trabalho, com commits pequenos, documentação, testes e revisão antes de integrar à branch principal.
