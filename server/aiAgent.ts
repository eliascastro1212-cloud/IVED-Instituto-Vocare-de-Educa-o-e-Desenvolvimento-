import { GoogleGenAI, Type } from '@google/genai';

const GEMINI_MODEL = 'gemini-4-hydrogen';

function createGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY não configurada no servidor. Configure a chave da API Gemini nas variáveis de ambiente para usar o Agente de IA Avaliador.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

export interface GeneratedQuestionItem {
  prompt: string;
  options: [string, string, string, string];
  correctOptionIndex: number;
  rationale: string;
}

export interface GeneratedModuleExamResult {
  agentSummary: string;
  questions: GeneratedQuestionItem[];
  modelUsed: string;
}

export async function generateModuleExamWithAI(input: {
  courseTitle: string;
  courseArea: string;
  moduleTitle: string;
  moduleOrderIndex: number;
  moduleSummary: string;
  didacticContent: string;
  instructionsNote?: string;
}): Promise<GeneratedModuleExamResult> {
  const ai = createGeminiClient();

  const trimmedMaterial = String(input.didacticContent || '').slice(0, 12000);
  const promptText = [
    `Você é o Agente de IA Avaliador oficial do IVED — Instituto Vocare de Educação e Desenvolvimento (Marca Editorial Escriba).`,
    `Elabore uma avaliação objetiva rigorosa para o módulo abaixo, exclusivamente fundamentada na ementa e no material didático fornecido.`,
    ``,
    `Curso: ${input.courseTitle} (Área: ${input.courseArea})`,
    `Módulo ${input.moduleOrderIndex}: ${input.moduleTitle}`,
    `Ementa / Resumo do Módulo: ${input.moduleSummary}`,
    input.instructionsNote ? `Orientações adicionais do docente: ${input.instructionsNote}` : '',
    ``,
    `--- MATERIAL DIDÁTICO DE REFERÊNCIA ---`,
    trimmedMaterial,
    `--- FIM DO MATERIAL ---`,
    ``,
    `Requisitos obrigatórios:`,
    `1. Gere exatamente 10 questões objetivas de múltipla escolha (numeradas de 1 a 10 no enunciado).`,
    `2. Cada questão deve ter exatamente 4 alternativas plausíveis (options com 4 textos claros, sem prefixos como "A)" ou "B)", apenas o texto da alternativa).`,
    `3. Indique o índice correto em correctOptionIndex (0, 1, 2 ou 3), variando a posição das respostas corretas entre as 10 questões.`,
    `4. Inclua em rationale uma justificativa pedagógica objetiva citando o conceito do material didático que fundamenta a resposta correta.`,
    `5. Toda a redação deve estar em português culto do Brasil, fiel ao conteúdo do módulo.`
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: promptText,
    config: {
      temperature: 0.35,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          agentSummary: {
            type: Type.STRING,
            description: 'Resumo breve da abordagem avaliativa aplicada pelo agente neste módulo.'
          },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                prompt: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                correctOptionIndex: { type: Type.INTEGER },
                rationale: { type: Type.STRING }
              },
              required: ['prompt', 'options', 'correctOptionIndex', 'rationale']
            }
          }
        },
        required: ['agentSummary', 'questions']
      }
    }
  });

  const rawText = (response.text || '').trim();
  if (!rawText) {
    throw new Error('O Agente de IA retornou uma resposta vazia ao gerar as questões.');
  }

  let parsed: any;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Falha ao interpretar o JSON estruturado retornado pelo Agente de IA.');
  }

  const rawQuestions = Array.isArray(parsed?.questions) ? parsed.questions : [];
  if (rawQuestions.length !== 10) {
    throw new Error(
      `O Agente de IA gerou ${rawQuestions.length} questões em vez das 10 exigidas. Tente gerar novamente.`
    );
  }

  const normalized: GeneratedQuestionItem[] = rawQuestions.map((q: any, idx: number) => {
    const opts = Array.isArray(q?.options) ? q.options.map((o: any) => String(o || '').trim()) : [];
    if (opts.length !== 4 || opts.some((o: string) => !o)) {
      throw new Error(`Questão ${idx + 1} gerada sem 4 alternativas válidas.`);
    }
    const corr = Number(q?.correctOptionIndex);
    const safeIdx = Number.isInteger(corr) && corr >= 0 && corr <= 3 ? corr : 0;
    return {
      prompt: String(q?.prompt || `Questão ${idx + 1}`).trim(),
      options: [opts[0], opts[1], opts[2], opts[3]],
      correctOptionIndex: safeIdx,
      rationale: String(q?.rationale || 'Fundamentado no material didático oficial do módulo.').trim()
    };
  });

  return {
    agentSummary: String(
      parsed?.agentSummary ||
        `Avaliação de 10 questões objetivas gerada pelo Agente de IA para ${input.moduleTitle}.`
    ).trim(),
    questions: normalized,
    modelUsed: GEMINI_MODEL
  };
}

export interface SubmissionFeedbackInput {
  studentName: string;
  courseTitle: string;
  moduleTitle: string;
  score: number;
  maxScore: number;
  items: Array<{
    orderIndex: number;
    questionPrompt: string;
    selectedOptionText: string;
    correctOptionText: string;
    isCorrect: boolean;
    rationale: string;
  }>;
}

export interface SubmissionFeedbackResult {
  overallFeedback: string;
  strengths: string[];
  reviewRecommendations: string[];
  source: 'gemini_ai' | 'rubric_fallback';
}

export async function generateSubmissionFeedbackWithAI(
  input: SubmissionFeedbackInput
): Promise<SubmissionFeedbackResult> {
  const correctItems = input.items.filter((i) => i.isCorrect);
  const wrongItems = input.items.filter((i) => !i.isCorrect);

  const buildFallback = (): SubmissionFeedbackResult => {
    const passed = input.score >= 7.0;
    const overallFeedback = passed
      ? `Excelente desempenho em ${input.moduleTitle}: você alcançou ${input.score.toFixed(1)}/${input.maxScore.toFixed(1)} (${correctItems.length}/${input.items.length} acertos). Seu domínio dos conceitos centrais contribui positivamente para a sua Média Final do curso.`
      : `Você concluiu a avaliação de ${input.moduleTitle} com nota ${input.score.toFixed(1)}/${input.maxScore.toFixed(1)} (${correctItems.length}/${input.items.length} acertos). Recomenda-se revisar os tópicos das questões incorretas abaixo na apostila do módulo para consolidar a aprendizagem e elevar sua Média Final (mínimo 7,00).`;

    const strengths =
      correctItems.length > 0
        ? correctItems.slice(0, 3).map((item) => `Questão ${item.orderIndex}: acerto confirmado — ${item.rationale}`)
        : ['Participação concluída dentro da trilha sequencial do módulo.'];

    const reviewRecommendations =
      wrongItems.length > 0
        ? wrongItems.map(
            (item) =>
              `Questão ${item.orderIndex}: ${item.rationale} (Resposta correta: "${item.correctOptionText}")`
          )
        : ['Nenhum erro registrado nesta avaliação. Prossiga com segurança para o próximo módulo.'];

    return {
      overallFeedback,
      strengths,
      reviewRecommendations,
      source: 'rubric_fallback'
    };
  };

  try {
    const ai = createGeminiClient();
    const summaryLines = input.items
      .map(
        (i) =>
          `Q${i.orderIndex} [${i.isCorrect ? 'ACERTO' : 'ERRO'}]: ${i.questionPrompt}\n- Resposta do aluno: ${i.selectedOptionText}\n- Gabarito: ${i.correctOptionText}\n- Fundamentação: ${i.rationale}`
      )
      .join('\n\n');

    const prompt = [
      `Você é o Agente de IA Avaliador Pedagógico do IVED — Instituto Vocare de Educação e Desenvolvimento.`,
      `Redija um parecer formativo conciso e encorajador em português para o(a) discente ${input.studentName}, baseado exclusivamente nos resultados abaixo.`,
      `Curso: ${input.courseTitle}`,
      `Módulo: ${input.moduleTitle}`,
      `Nota obtida: ${input.score.toFixed(1)} de ${input.maxScore.toFixed(1)} (${correctItems.length}/${input.items.length} acertos).`,
      ``,
      summaryLines,
      ``,
      `Retorne JSON com:`,
      `- overallFeedback: parágrafo de 2 a 4 frases avaliando o desempenho no módulo e orientando o próximo passo.`,
      `- strengths: lista de 1 a 3 pontos fortes demonstrados nos acertos.`,
      `- reviewRecommendations: lista de recomendações objetivas de revisão para os erros (ou confirmação de domínio caso 10/10).`
    ].join('\n');

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        temperature: 0.3,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallFeedback: { type: Type.STRING },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            reviewRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ['overallFeedback', 'strengths', 'reviewRecommendations']
        }
      }
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    if (!parsed?.overallFeedback) return buildFallback();

    return {
      overallFeedback: String(parsed.overallFeedback).trim(),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map((s: any) => String(s)) : [],
      reviewRecommendations: Array.isArray(parsed.reviewRecommendations)
        ? parsed.reviewRecommendations.map((s: any) => String(s))
        : [],
      source: 'gemini_ai'
    };
  } catch {
    return buildFallback();
  }
}
