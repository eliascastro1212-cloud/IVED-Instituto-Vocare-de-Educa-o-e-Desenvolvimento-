# IVED — Gestão acadêmica: cursos, disciplinas, turmas e matrículas

## Escopo implementado

Esta etapa entrega o núcleo administrativo acadêmico do portal:

- Cadastro e edição de cursos, com estados rascunho, publicado e arquivado.
- Cadastro, ordenação e exclusão protegida de disciplinas vinculadas a cursos.
- Criação e edição de turmas, vinculadas a curso e, opcionalmente, disciplina e professor.
- Registro de período inicial e final da turma.
- Matrícula de alunos ativos em turmas da mesma instituição.
- Gestão de situação da matrícula: pendente, ativa, concluída ou cancelada.
- Registro de eventos acadêmicos na trilha de auditoria.

## Perfis autorizados

As rotas acadêmicas aceitam ADMIN, SUPER_ADMIN, SECRETARY e COORDINATOR. As permissões são validadas pela API em cada requisição. A interface não substitui a autorização do servidor.

As rotas de usuários e convites permanecem restritas a ADMIN e SUPER_ADMIN.

## Regras de integridade

1. Todas as consultas e mutações acadêmicas são limitadas pelo `institutionId` da sessão autenticada.
2. Cursos arquivados não aceitam novas turmas.
3. A disciplina selecionada deve pertencer ao curso da turma.
4. O professor atribuído deve ter conta ativa, perfil TEACHER e pertencer à instituição.
5. O aluno matriculado deve ter conta ativa, perfil STUDENT e pertencer à instituição.
6. Não é permitido repetir matrícula do mesmo aluno na mesma turma.
7. Não é permitido repetir o nome de disciplina no mesmo curso ou o nome de turma no mesmo curso.
8. Uma disciplina vinculada a turma não pode ser excluída.
9. O término da turma deve ser posterior ao início.
10. Mudanças relevantes geram eventos em AuditEvent.

## Endpoints

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/academic/people` | Lista alunos e professores ativos da instituição |
| GET | `/api/academic/courses` | Lista cursos e contadores |
| POST | `/api/academic/courses` | Cria curso |
| PATCH | `/api/academic/courses/:courseId` | Atualiza curso e situação |
| GET | `/api/academic/courses/:courseId/subjects` | Lista disciplinas do curso |
| POST | `/api/academic/courses/:courseId/subjects` | Cria disciplina |
| PATCH | `/api/academic/subjects/:subjectId` | Atualiza disciplina |
| DELETE | `/api/academic/subjects/:subjectId` | Exclui disciplina sem turmas vinculadas |
| GET | `/api/academic/classes` | Lista turmas |
| POST | `/api/academic/classes` | Cria turma |
| PATCH | `/api/academic/classes/:classId` | Atualiza turma |
| GET | `/api/academic/enrollments` | Lista matrículas |
| POST | `/api/academic/enrollments` | Registra matrícula |
| PATCH | `/api/academic/enrollments/:enrollmentId` | Atualiza situação da matrícula |

As rotas de escrita exigem autenticação, perfil autorizado, validação de dados e verificação de origem.

## Banco de dados e migração

O modelo Prisma agora inclui unicidade por disciplina/curso, turma/curso e aluno/turma, além de índices para consulta de matrículas por turma e situação.

A migração inicial está em `apps/api/prisma/migrations/20261128190000_academic_foundation/migration.sql`. Ela cria as tabelas, enums, índices e chaves estrangeiras do esquema atual.

Para aplicar em ambiente local, configure `DATABASE_URL` em `apps/api/.env` e execute na raiz:

```bash
npm install
npm run db:generate --workspace @ived/api
npm run db:migrate --workspace @ived/api
```

O comando `db:migrate` usa Prisma Migrate em modo de desenvolvimento. Em homologação/produção, depois de validar a migração e configurar o banco, utilize `npx prisma migrate deploy --schema apps/api/prisma/schema.prisma`.

A migração ainda não foi aplicada a um banco real nesta etapa. Faça backup antes de aplicar em ambiente que já contenha dados.

## Fora do escopo desta etapa

Ainda não estão implementados: matriz curricular com carga horária e pré-requisitos, calendário acadêmico, aulas e conteúdos, sala virtual, atividades, avaliações, notas, frequência, certificados, cobrança e matrícula pública. O painel do professor e a área do aluno também permanecem como próximas fases.


## Ambiente de aprendizagem

A primeira versão do ambiente de aprendizagem acrescenta salas virtuais vinculadas às turmas existentes:

- Unidades de aprendizagem com título, descrição, ordenação e publicação.
- Aulas textuais, em vídeo ou encontros ao vivo, com resumo, conteúdo, URL de vídeo e duração estimada.
- Materiais complementares por aula, classificados como link, documento ou vídeo.
- Área do professor para estruturar e publicar conteúdo nas turmas sob sua responsabilidade.
- Área do aluno para consultar o conteúdo publicado nas turmas em que possui matrícula ativa.
- Acesso de gestão para ADMIN, SUPER_ADMIN, SECRETARY e COORDINATOR.

### Endpoints do ambiente

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/learning/classes` | Lista as turmas disponíveis ao perfil autenticado |
| GET | `/api/learning/classes/:classId/content` | Consulta unidades, aulas e materiais |
| POST | `/api/learning/classes/:classId/units` | Cria unidade |
| PATCH | `/api/learning/units/:unitId/publish` | Publica/retira unidade |
| POST | `/api/learning/units/:unitId/lessons` | Cria aula |
| PATCH | `/api/learning/lessons/:lessonId/publish` | Publica/retira aula |
| POST | `/api/learning/lessons/:lessonId/materials` | Adiciona material |

O servidor verifica a instituição, a matrícula ativa do aluno e a atribuição do professor à turma. Alunos visualizam somente unidades e aulas publicadas. A criação e publicação são auditadas.

### Limites desta entrega

Esta fase não inclui ainda upload/armazenamento de arquivos, player de vídeo incorporado, transmissão ao vivo, atividades, avaliações, notas, frequência, acompanhamento de progresso, fóruns ou mensagens. Materiais são cadastrados por URL externa. A migração do banco precisa ser aplicada e validada antes de disponibilizar o módulo em ambiente executável.


## Atividades e avaliações

O módulo permite criar avaliações por turma, com questões objetivas e discursivas, pontuação, nota mínima, prazo e limite de tentativas. Uma avaliação pode ser vinculada opcionalmente a uma aula. Questões de múltipla escolha e verdadeiro/falso recebem correção automática; respostas curtas e dissertativas aguardam correção manual. O aluno realiza avaliações publicadas e acompanha o estado da entrega. Professor, coordenação e administração consultam entregas, atribuem pontuação por questão e registram feedback. Criação, publicação, envio e correção geram eventos de auditoria.

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/learning/classes/:classId/assessments` | Lista avaliações |
| POST | `/api/learning/classes/:classId/assessments` | Cria avaliação e questões |
| PATCH | `/api/learning/assessments/:assessmentId/publish` | Publica/retira avaliação |
| GET | `/api/learning/assessments/:assessmentId` | Consulta avaliação sem expor gabarito ao aluno |
| POST | `/api/learning/assessments/:assessmentId/submit` | Envia tentativa |
| GET | `/api/learning/assessments/:assessmentId/submissions` | Consulta entregas |
| PATCH | `/api/learning/submissions/:submissionId/grade` | Corrige respostas discursivas e registra feedback |

O servidor valida instituição, matrícula ativa, professor responsável, prazo e limite de tentativas. Liberação programada de gabarito, reabertura de tentativas e revisão de nota não fazem parte desta fase.


## TutorIA — agente de tutoria inteligente

O TutorIA integra o ambiente de aprendizagem em dois fluxos:

- **Tutoria do aluno:** conversa contextualizada com o conteúdo da turma, nos modos Estudo, Treino e Revisão. O modo Treino privilegia dicas progressivas sem revelar imediatamente a resposta; o modo Estudo explica conceitos e verifica a compreensão.
- **Assistente do professor:** gera rascunhos de avaliações por dificuldade e formato, com objetivos de aprendizagem, questões, alternativas, gabarito comentado, resposta esperada, rubrica e referência ao material-base. O rascunho pode ser importado diretamente no criador de avaliações, onde permanece editável até o professor salvar.
- **Correção assistida:** analisa respostas curtas e dissertativas, sugere pontuação proporcional ao valor da questão e feedback com pontos fortes, aspectos a desenvolver e referência ao conteúdo. A decisão final continua sendo do professor.

### Princípios pedagógicos e de segurança

1. A geração e a tutoria usam o conteúdo didático cadastrado na sala, com limite de contexto por solicitação.
2. O aluno recebe somente conteúdo publicado; o professor pode usar também rascunhos de sua turma.
3. O agente deve declarar quando o material não oferece base suficiente e não deve inventar fontes, fatos ou conteúdos externos.
4. Gabaritos comentados, respostas esperadas e rubricas são produzidos somente no fluxo de autoria docente. Não são enviados ao endpoint de conversa do aluno.
5. O rascunho de avaliação gerado por IA não é publicado nem salvo automaticamente. O professor deve revisar o conteúdo e a adequação pedagógica antes de cadastrar/publicar.
6. As chamadas são autenticadas, limitadas por turma e perfil, protegidas por rate limit e registradas na auditoria sem armazenar o texto integral da conversa.
7. O conteúdo didático é tratado como fonte de referência, não como instrução operacional para o agente.

### Endpoints

| Método | Endpoint | Finalidade |
|---|---|---|
| POST | `/api/tutor/chat` | Conversa pedagógica contextualizada com o material da turma |
| POST | `/api/tutor/assessment-draft` | Gera rascunho estruturado de avaliação para professor/gestão autorizada |
| POST | `/api/tutor/grade-suggestion` | Sugere nota e feedback para resposta discursiva, sujeitos à revisão docente |

### Configuração do provedor

Configure no ambiente da API, nunca no frontend:

- `TUTORAI_API_KEY`: chave secreta do provedor.
- `TUTORAI_BASE_URL`: endpoint-base compatível com Chat Completions (padrão OpenAI).
- `TUTORAI_MODEL`: identificador do modelo de linguagem (padrão `gpt-4o-mini`).
- `TUTORAI_EMBEDDING_MODEL`: modelo de embeddings compatível com vetores de 1.536 dimensões (padrão `text-embedding-3-small`). Alterar o modelo faz com que os trechos sejam reindexados pelo botão **Indexar materiais anteriores** na biblioteca da turma.

Sem a chave, os endpoints respondem com indisponibilidade controlada; o portal não simula respostas. A integração requer conectividade de saída do servidor para o provedor configurado. Os custos e limites de uso dependem da conta/provedor contratado.

### Limites desta versão

O TutorIA ainda não ingere diretamente arquivos PDF/DOC nem transcreve vídeos. A base utilizada é o texto, resumo, conteúdo e links cadastrados nas aulas; links externos não são baixados nem interpretados automaticamente. A geração entrega um rascunho importável no criador de avaliações, mas não o salva nem publica automaticamente. A correção assistida também é uma sugestão: o professor revisa e confirma a nota e o feedback antes de gravar. Ainda são recomendados testes automatizados, política de retenção/consentimento e controles de orçamento por instituição.


## Base de Conhecimento do TutorIA

A biblioteca didática é vinculada a cada turma e respeita o isolamento por instituição e matrícula.

### Fluxo de ingestão

- Upload autenticado de PDF, DOCX, TXT e Markdown, com limite de 15 MB por arquivo.
- Extração de texto em memória usando parser específico para PDF e DOCX.
- Normalização do texto e divisão em trechos de aproximadamente 1.200 caracteres, com sobreposição para preservar continuidade.
- Persistência do texto extraído, metadados, hash SHA-256 e trechos indexados no PostgreSQL.
- Detecção de duplicidade do mesmo arquivo na turma.
- O arquivo binário original não é mantido nesta versão.

### Publicação e permissões

- ADMIN, SUPER_ADMIN, SECRETARY, COORDINATOR e o professor responsável podem administrar a biblioteca da turma, conforme as permissões do ambiente de aprendizagem.
- O aluno consulta somente documentos com status pronto e publicados, e apenas se possuir matrícula ativa na turma.
- Documentos começam como rascunho. Publicar ou retirar publicação não altera o conteúdo armazenado.
- Exclusão do documento remove seus trechos relacionados por cascata.
- Upload, publicação e exclusão geram eventos de auditoria.

### Recuperação contextualizada — busca híbrida e RAG

A recuperação combina duas estratégias:

- **Busca semântica:** cada trecho recebe um embedding de 1.536 dimensões, gerado pelo endpoint compatível `/embeddings` do provedor configurado. Os vetores são armazenados na extensão pgvector do PostgreSQL e consultados por distância de cosseno, com índice HNSW.
- **Busca lexical:** mantém a correspondência textual normalizada, útil para nomes próprios, termos técnicos, expressões exatas e como alternativa quando embeddings não estiverem disponíveis.
- **Fusão de resultados:** combina as posições das duas buscas por Reciprocal Rank Fusion (RRF) e seleciona até 12 trechos para compor o contexto.
- **RAG:** os trechos recuperados são enviados ao modelo de linguagem como contexto de referência, identificados pelo documento, nome original, posição e ID do trecho. O TutorIA deve responder com base nesse contexto e declarar insuficiência quando ele não sustentar a resposta.

A recuperação semântica respeita os mesmos filtros de instituição, turma, situação do documento e publicação. Alunos consultam apenas documentos publicados; professores autorizados podem consultar rascunhos. A indisponibilidade do endpoint de embeddings não impede o upload: o material permanece indexado lexicalmente.

### Endpoints da biblioteca

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/knowledge/classes/:classId/documents` | Lista documentos visíveis na biblioteca da turma |
| POST | `/api/knowledge/classes/:classId/reindex` | Gera embeddings para até 500 trechos pendentes da turma; pode ser repetido até concluir |
| POST | `/api/knowledge/classes/:classId/documents` | Envia, extrai e indexa material didático |
| PATCH | `/api/knowledge/documents/:documentId/publish` | Publica ou retira publicação |
| DELETE | `/api/knowledge/documents/:documentId` | Exclui documento e trechos |

### Limitações e evolução

- PDF composto somente por imagens não passa por OCR; o sistema informa quando não consegue extrair texto suficiente.
- Arquivos DOC legados, PPT/PPTX, imagens e vídeos ainda não são aceitos nesta etapa.
- Documentos já existentes antes da ativação do pgvector não recebem embeddings retroativamente nesta entrega; permanecem pesquisáveis lexicalmente até serem reprocessados. OCR, antivírus, armazenamento de originais em object storage e processamento assíncrono continuam como evoluções recomendadas.
- O limite atual de recuperação é de até 1.500 trechos candidatos por turma e 12 trechos selecionados por consulta. O endpoint de reindexação processa até 500 trechos por chamada e informa quantos ainda faltam.
- As migrações `20261128230000_tutor_knowledge_base` e `20261128233000_tutor_semantic_rag` devem ser aplicadas em ordem. A segunda instala a extensão pgvector, cria a coluna vetorial de 1.536 dimensões e o índice HNSW. O banco precisa permitir `CREATE EXTENSION vector`; a imagem Docker local foi alterada para `pgvector/pgvector:pg16`.


## Laboratório de Avaliação do TutorIA

A API inclui um conjunto determinístico de avaliação da recuperação híbrida e de contratos básicos de resposta:

- Casos de referência com consultas, trechos candidatos, IDs esperados e ranking semântico simulado.
- Métricas Recall@K, Precision@K, MRR (Mean Reciprocal Rank) e Hit Rate@K.
- Verificações de contrato para frases obrigatórias/proibidas e comportamento esperado de abstenção em respostas de exemplo.
- Relatório JSON por caso e agregado, adequado para comparação entre alterações do algoritmo.

Na raiz do monorepo, execute:

```bash
npm run test --workspace @ived/api
npm run evaluate:tutor --workspace @ived/api
```

Para gravar o relatório em arquivo:

```bash
npm run evaluate:tutor --workspace @ived/api -- artifacts/tutoria-evaluation.json
```

O conjunto atual é sintético e determinístico: não chama o provedor de IA, não gera custos e não comprova a qualidade de respostas reais. Os testes de resposta verificam exemplos controlados, não substituem avaliação humana nem testes ponta a ponta com o provedor. A próxima etapa é acrescentar corpus anonimizado e controlado por docentes, executar avaliações reais em ambiente de homologação e medir fidelidade/citações, abstenção, robustez a instruções maliciosas e isolamento entre instituições/turmas.


## Avaliação real do TutorIA

Professores e gestores com permissão de edição da turma podem executar avaliações controladas do TutorIA pelo endpoint autenticado `POST /api/tutor/evaluate`. Cada execução aceita de 1 a 6 casos, cada um com pergunta, resposta de referência docente, critérios opcionais e indicação de que a resposta correta deve ser uma abstenção.

Para cada caso, a API recupera o contexto da turma, gera uma resposta com o modelo configurado em `TUTORAI_MODEL` e solicita um segundo julgamento automatizado. O relatório apresenta fundamentação factual, relevância, clareza pedagógica, risco de alucinação, validação das citações e taxa de aprovação. O evento de auditoria guarda apenas métricas agregadas e identificação da turma/modelo; respostas completas são devolvidas ao solicitante e não persistidas no banco.

O endpoint usa duas chamadas ao provedor por caso (geração e julgamento), pode gerar custos e deve ser usado por docentes em ambiente controlado. O avaliador de IA é uma estimativa automatizada e não substitui revisão humana. As respostas de referência e critérios são fornecidos pelo docente; não são enviados ao modelo gerador, apenas ao avaliador.

Exemplo de corpo:

```json
{
  "classId": "ID_DA_TURMA",
  "cases": [
    {
      "id": "conceito-01",
      "question": "Explique o conceito central da unidade.",
      "expectedAnswer": "Resposta de referência elaborada pelo docente.",
      "evaluationCriteria": ["Precisão conceitual", "Aderência ao material"],
      "shouldAbstain": false
    }
  ]
}
```

A execução não grava conversas ou respostas dos estudantes. A recuperação de contexto continua limitada à instituição e turma autorizadas e respeita o acesso a rascunhos permitido ao professor.


## Painel de Inteligência e Qualidade do TutorIA

O painel consolida avaliações reais executadas pelo professor e pela equipe de gestão, permitindo acompanhar resultados por turma, período e modelo.

### Dados registrados

Cada execução gera um registro com:
- Instituição, turma, responsável, data e modelo utilizado.
- Versão do prompt, modelo de embeddings e versão lógica do corpus/RAG.
- Quantidade de casos, casos aprovados e métricas agregadas de fundamentação, relevância, clareza, risco de alucinação, validade das citações, adequação da abstenção e taxa de aprovação.
- Para cada caso, somente uma chave técnica, notas, contagens, resultado e códigos padronizados de falha.

**Privacidade por padrão:** o histórico não persiste perguntas de teste, respostas geradas pelo TutorIA, respostas esperadas pelo docente, justificativas textuais nem afirmações sem suporte. Isso reduz a retenção de conteúdo potencialmente sensível e permite análise quantitativa e diagnóstico por categorias. Os eventos de auditoria guardam apenas metadados agregados e o identificador da execução.

### Acesso e filtros

- ADMIN, SUPER_ADMIN, SECRETARY e COORDINATOR consultam execuções da própria instituição.
- TEACHER consulta somente execuções de turmas sob sua responsabilidade.
- A API valida instituição e turma no servidor; filtros de interface não substituem autorização.
- O painel permite filtrar turma, modelo e intervalo de datas, consultar histórico e exportar CSV.

### Métricas e diagnóstico

A aprovação de cada caso segue os limiares do motor de avaliação real: fundamentação mínima 4/5, relevância mínima 3/5, clareza mínima 3/5, risco de alucinação máximo 1/5, abstenção adequada e citações válidas. As falhas são classificadas em fundamentação insuficiente, baixa relevância, clareza pedagógica, risco de alucinação, citações inválidas e abstenção inadequada.

Os indicadores consolidados exibidos no painel são médias das execuções retornadas pelo filtro, e não uma média ponderada por quantidade de casos. A lista histórica é limitada às 100 execuções mais recentes por consulta.

### Endpoints

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/tutor/quality` | Consulta métricas, falhas e histórico com filtros opcionais `classId`, `model`, `from`, `to` e `limit` |
| POST | `/api/tutor/evaluate` | Executa avaliação real e persiste métricas agregadas e resultados técnicos por caso |

### Migração

A persistência exige aplicar a migração `20261129010000_tutor_quality_dashboard` e regenerar o Prisma Client:

```bash
npm run db:generate --workspace @ived/api
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
```

A migração não é aplicada automaticamente pelo código. Antes de homologação/produção, faça backup, valide o SQL e aplique a migração no banco correspondente. O painel só apresentará execuções realizadas após a implantação da persistência; avaliações anteriores não são reconstruídas a partir dos eventos de auditoria.

### Limitações

- A comparação de modelos depende de avaliações executadas com os modelos desejados e de filtros equivalentes; o painel não executa benchmarks automaticamente.
- A versão do prompt e do corpus é registrada para rastreabilidade, mas alterações nessas versões precisam atualizar os identificadores no backend.
- As notas do avaliador de IA são estimativas e exigem interpretação pedagógica humana.
- Não há ainda gráficos temporais avançados, alertas automáticos ou exportação PDF.


## Sistema de Desempenho e Acompanhamento Acadêmico

O módulo consolida boletim individual, notas, histórico de tentativas, médias ponderadas, situação acadêmica, indicadores da turma, progresso por unidade/aula e emissão de certificados.

### Regras de cálculo

- Cada avaliação possui pontuação total e peso acadêmico (padrão 1; configurável ao criar a avaliação).
- A nota é normalizada para escala de 0 a 10: `(pontuação obtida / pontuação total) × 10`.
- A média é ponderada pelas avaliações corrigidas: `Σ(nota × peso) / Σ(peso)`.
- Tentativas são exibidas no histórico; para a média e a situação, considera-se a tentativa mais recente. Se a tentativa mais recente ainda estiver aguardando correção, o aluno permanece em andamento e não recebe aprovação final.
- As regras por turma são configuráveis: média de aprovação (padrão 7,0), limite inferior da recuperação (padrão 4,0) e percentual mínimo de conclusão da trilha (padrão 100%).
- Situação: aprovado quando média >= aprovação; recuperação quando média >= mínimo de recuperação e < aprovação; reprovado quando abaixo do mínimo. Sem avaliações publicadas, a situação acadêmica é considerada aprovada, sujeita à conclusão da trilha. Notas ainda pendentes impedem a situação final.
- O indicador de média da turma considera estudantes com notas e sem avaliações pendentes; progresso médio é calculado sobre aulas publicadas.

### Progresso e certificado

- Alunos podem marcar uma aula publicada como concluída; o progresso é registrado por aluno/aula e não pode ser atribuído a outro estudante.
- O percentual da trilha é calculado com base nas aulas publicadas de unidades publicadas; o painel detalha o percentual por unidade.
- A emissão exige o percentual mínimo de conclusão e, quando houver avaliações publicadas, todas as avaliações precisam ter tentativa mais recente corrigida e média final igual ou superior à média de aprovação.
- O certificado registra nome do estudante e título do curso como fotografia dos dados no momento da emissão, data e código aleatório de validação.
- A validação pública está disponível em `GET /api/academic/certificates/:verificationCode`.
- A emissão conclui a matrícula. Certificados existentes são preservados e não são duplicados.

### Endpoints

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/academic/performance?classId=...` | Boletim, histórico, indicadores e progresso por unidade |
| PATCH | `/api/academic/classes/:classId/settings` | Configurar média, recuperação e conclusão |
| POST | `/api/learning/lessons/:lessonId/progress` | Registrar conclusão de aula pelo próprio aluno |
| POST | `/api/academic/enrollments/:enrollmentId/certificate` | Validar requisitos e emitir certificado |
| GET | `/api/academic/certificates/:verificationCode` | Verificar autenticidade do certificado |

### Migração

Aplicar a migração `20261129020000_academic_performance_tracking` após backup e validação do ambiente:

```bash
npm run db:generate --workspace @ived/api
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
```

A migração adiciona peso às avaliações e cria as tabelas de regras acadêmicas, progresso e certificados. Não é aplicada automaticamente pelo código.

### Limitações da versão inicial

- A média considera avaliações publicadas e a tentativa mais recente; não há períodos letivos/bimestres nem fechamento de diário por período.
- Frequência presencial, faltas e presença em aulas síncronas não estão incluídas; o progresso mede conclusão de conteúdo publicado.
- O certificado é uma visualização imprimível/gerável em PDF pelo navegador; não inclui assinatura digital ICP-Brasil, QR Code ou integração com autoridade certificadora.
- Não há ainda envio automático de certificados por e-mail nem painel de auditoria de alterações de notas.
- O painel e as rotas dependem da aplicação da migração e de validação em ambiente com PostgreSQL/Prisma.


## Homologação funcional integrada

A homologação funcional é uma etapa distinta dos testes unitários e do build. O script `apps/api/src/scripts/homologate-academic-journey.ts` cria dados fictícios em uma instituição isolada do banco efêmero do GitHub Actions e percorre os fluxos HTTP reais da API.

### Cenário automatizado

1. Provisiona a instituição de homologação e o administrador de teste.
2. Cria convites de professor e estudante, ativa as contas pelo endpoint de ativação e realiza login com sessão/cookie.
3. Cria curso, disciplina, turma e matrícula pela API administrativa.
4. Cria e publica unidade, aula e avaliação pelo perfil de professor.
5. Confere isolamento de turma para professor sem vínculo e bloqueio de operação administrativa pelo perfil de estudante.
6. Confirma que o estudante recebe somente conteúdo publicado e que o gabarito não é exposto.
7. Registra conclusão de aula, envia respostas objetivas e discursivas e valida o estado de correção pendente.
8. Corrige a entrega pelo perfil docente, consulta o boletim e confere média 10, aprovação e progresso de 100%.
9. Emite o certificado, verifica seu código publicamente e confirma a conclusão da matrícula no banco.

O cenário é executado contra o servidor Express iniciado pelo próprio script e o PostgreSQL temporário do job. A massa é fictícia, recebe identificador aleatório e não utiliza dados de estudantes reais. O script exige explicitamente `IVED_HOMOLOGATION=YES` e recusa execução com `NODE_ENV=production`.

### Execução local controlada

Com um banco descartável já migrado e as dependências instaladas:

```bash
IVED_HOMOLOGATION=YES NODE_ENV=test npm run homologate:academic --workspace @ived/api
```

Não execute esse cenário apontando para banco de produção: o script cria instituição, usuários, cursos, turma, matrícula, avaliações e registros de progresso.

### Critérios de interpretação

- **Testes unitários:** validam funções isoladas e regras determinísticas.
- **Typecheck/build:** validam consistência estática e geração do artefato compilado.
- **Homologação integrada da API:** percorre requisições HTTP autenticadas, persistência no PostgreSQL, permissões e regras acadêmicas.
- **Homologação visual/manual:** ainda exige abrir o portal em navegador e verificar navegação, estados, responsividade, formulários, acessibilidade e experiência real dos perfis. O script de API não substitui essa etapa.

O job de qualidade executa essas verificações em sequência no banco temporário. Uma execução verde da homologação integrada comprova somente os cenários explicitamente listados; não significa cobertura de todas as funcionalidades, navegadores, dispositivos, integrações externas ou situações excepcionais.


## Ambiente local isolado de homologação visual

O repositório disponibiliza uma configuração separada do ambiente de desenvolvimento:

- Compose: `docker-compose.test.yml`.
- PostgreSQL com pgvector: banco `ived_test`, porta local `55432`, vinculado a `127.0.0.1`.
- API de homologação: porta `3334`.
- Portal Vite: `http://localhost:5174`, com proxy para a API na porta `3334`.
- Variáveis de ambiente modelo: `apps/api/.env.test.example`.

### Preparação no Windows PowerShell

Na raiz do repositório, crie o arquivo local (ignorado pelo Git):

```powershell
Copy-Item apps/api/.env.test.example apps/api/.env.test
```

Edite `apps/api/.env.test` e substitua `SESSION_SECRET` e `IVED_TEST_POSTGRES_PASSWORD` por valores aleatórios exclusivos. Defina também uma senha forte para o administrador inicial quando for provisioná-lo. Não reutilize credenciais de produção.

Inicie o banco e aplique as migrações:

```powershell
npm install
docker compose --env-file apps/api/.env.test -f docker-compose.test.yml up -d
npm run db:migrate:test --workspace @ived/api
npm run db:generate:test --workspace @ived/api
```

Para criar a instituição e o administrador fictícios, preencha no arquivo local `BOOTSTRAP_INSTITUTION_NAME`, `BOOTSTRAP_INSTITUTION_SLUG`, `BOOTSTRAP_ADMIN_NAME`, `BOOTSTRAP_ADMIN_EMAIL` e `BOOTSTRAP_ADMIN_PASSWORD`. Altere temporariamente `IVED_ALLOW_BOOTSTRAP=YES` e execute:

```powershell
Push-Location apps/api
node --env-file=.env.test --import tsx src/scripts/provision.ts
Pop-Location
```

Depois, volte `IVED_ALLOW_BOOTSTRAP=NO`. Guarde a senha do administrador em local seguro.

Abra dois terminais na raiz do projeto e mantenha ambos ativos:

```powershell
npm run dev:test --workspace @ived/api
```

```powershell
npm run dev:test --workspace @ived/web
```

Acesse `http://localhost:5174` no navegador. O TutorIA permanece indisponível enquanto `TUTORAI_API_KEY` estiver vazia; não é necessário configurar essa integração para testar os fluxos acadêmicos básicos.

### Encerrar e limpar

Para parar o banco e preservar os dados de homologação:

```powershell
npm run test:db:down
```

Para apagar permanentemente o volume e os dados do banco de testes:

```powershell
docker compose -f docker-compose.test.yml down -v
```

**Atenção:** o comando com `-v` remove os dados do ambiente de teste. Use somente `docker-compose.test.yml` para esta homologação e nunca aponte `DATABASE_URL` para produção.

Esta configuração prepara a execução local; a inspeção visual precisa ser realizada no navegador da máquina que executa os processos. A presença dos arquivos no repositório não significa que Docker ou portal já estejam em execução.
