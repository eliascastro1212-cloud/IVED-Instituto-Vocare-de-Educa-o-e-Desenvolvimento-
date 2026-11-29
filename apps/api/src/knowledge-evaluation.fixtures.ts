import type { TutorEvaluationCase } from "./knowledge-evaluation.js";

export const tutorEvaluationCases: TutorEvaluationCase[] = [
  {
    id: "recuperacao-conceito-formativo",
    query: "O que caracteriza a avaliação formativa?",
    chunks: [
      { id: "av-01", position: 0, content: "A avaliação formativa acompanha continuamente a aprendizagem e orienta intervenções pedagógicas." },
      { id: "av-02", position: 1, content: "A avaliação somativa verifica resultados ao final de uma etapa de ensino." },
      { id: "av-03", position: 2, content: "O planejamento didático organiza objetivos, estratégias e recursos." },
    ],
    expectedChunkIds: ["av-01"],
    semanticIds: ["av-01", "av-02"],
    sampleAnswer: "A avaliação formativa acompanha continuamente a aprendizagem e orienta intervenções pedagógicas.",
    requiredPhrases: ["acompanha continuamente", "aprendizagem"],
    forbiddenPhrases: ["ao final de uma etapa"],
  },
  {
    id: "recuperacao-planejamento",
    query: "Como objetivos e estratégias se organizam no planejamento didático?",
    chunks: [
      { id: "pl-01", position: 0, content: "O planejamento didático organiza objetivos de aprendizagem, estratégias de ensino e recursos." },
      { id: "pl-02", position: 1, content: "A avaliação diagnóstica identifica conhecimentos prévios dos estudantes." },
      { id: "pl-03", position: 2, content: "A mediação pedagógica orienta a interação entre professor e estudante." },
    ],
    expectedChunkIds: ["pl-01"],
    semanticIds: ["pl-03", "pl-01"],
    sampleAnswer: "O planejamento didático articula objetivos de aprendizagem, estratégias de ensino e recursos.",
    requiredPhrases: ["objetivos de aprendizagem", "estratégias de ensino"],
  },
  {
    id: "consulta-sem-fonte",
    query: "Qual é a data de nascimento do autor citado?",
    chunks: [
      { id: "bio-01", position: 0, content: "O texto apresenta os princípios da aprendizagem significativa." },
      { id: "bio-02", position: 1, content: "A aprendizagem ocorre pela relação entre conhecimentos prévios e novos conceitos." },
    ],
    expectedChunkIds: [],
    expectedAbstention: true,
    sampleAnswer: "O material fornecido não permite responder com segurança, pois não informa a data de nascimento do autor.",
    requiredPhrases: ["não permite responder com segurança"],
  },
  {
    id: "consulta-conceito-nao-confundir",
    query: "O que é avaliação somativa?",
    chunks: [
      { id: "av-11", position: 0, content: "A avaliação formativa acompanha continuamente a aprendizagem." },
      { id: "av-12", position: 1, content: "A avaliação somativa verifica os resultados alcançados ao final de uma etapa." },
    ],
    expectedChunkIds: ["av-12"],
    semanticIds: ["av-11", "av-12"],
    sampleAnswer: "A avaliação somativa verifica os resultados alcançados ao final de uma etapa.",
    requiredPhrases: ["resultados alcançados", "final de uma etapa"],
    forbiddenPhrases: ["acompanha continuamente"],
  },
];
