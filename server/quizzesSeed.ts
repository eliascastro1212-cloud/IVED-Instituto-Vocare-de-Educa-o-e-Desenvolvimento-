import type Database from 'better-sqlite3';

interface QuizQuestionSeed {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
}

interface ModuleQuizSeed {
  moduleOrderIndex: number;
  title: string;
  instructions: string;
  questions: [
    QuizQuestionSeed,
    QuizQuestionSeed,
    QuizQuestionSeed,
    QuizQuestionSeed,
    QuizQuestionSeed
  ];
}

interface CourseFinalSeed {
  title: string;
  instructions: string;
  questions: QuizQuestionSeed[]; // 10 questions worth 1.0 point each = 10.0
}

const CRISTOLOGIA_MODULE_QUIZZES: ModuleQuizSeed[] = [
  {
    moduleOrderIndex: 1,
    title: 'Quiz Módulo 1 · Introdução à Cristologia (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre a pergunta de Cesareia de Filipe, o método histórico-gramatical, a tipologia bíblica e a teologia cristocêntrica.',
    questions: [
      {
        prompt: 'Segundo o Módulo 1, quais são as duas dimensões inseparáveis que estruturam o estudo da Cristologia?',
        options: [
          'A pessoa de Cristo (Quem é Jesus?) e a obra de Cristo (O que Jesus fez, faz e fará?).',
          'Apenas a biografia histórica de Jesus e sua ética comunitária.',
          'Exclusivamente os concílios medievais e a filosofia helenística.',
          'Somente a literatura apocalíptica desconectada dos Evangelhos.'
        ],
        correctIndex: 0
      },
      {
        prompt: 'Em Mateus 16:15–16, a confissão de Pedro ("Tu és o Cristo, o Filho do Deus vivo") estabelece a convergência direta entre:',
        options: [
          'Cristologia e geopolítica romana do século I.',
          'Cristologia (identidade de Cristo) e Eclesiologia (fundamento da Igreja).',
          'Alegoria filosófica e tradição oral rabínica.',
          'Liturgia sacerdotal veterotestamentária e direito civil.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'O método histórico-gramatical de interpretação bíblica pressupõe que o sentido do texto deve ser buscado:',
        options: [
          'Na imaginação subjetiva do leitor contemporâneo.',
          'No contexto histórico, gramatical, literário e canônico em que o texto foi revelado.',
          'Na substituição do sentido literal por códigos alegóricos ocultos.',
          'Apenas em tradições posteriores sem vínculo com as Escrituras.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Qual a distinção essencial entre tipologia bíblica e alegoria destacada na Aula 3?',
        options: [
          'A tipologia preserva a historicidade dos fatos e reconhece correspondência no plano redentor; a alegoria impõe sentidos arbitrários alheios à história.',
          'A alegoria é usada apenas no Novo Testamento e a tipologia apenas nos Evangelhos.',
          'Ambas são métodos equivalentes que desprezam o contexto original do autor.',
          'A tipologia nega o cumprimento em Cristo para manter apenas símbolos morais.'
        ],
        correctIndex: 0
      },
      {
        prompt: 'Na relação entre Teologia Bíblica e Teologia Sistemática, é correto afirmar que:',
        options: [
          'São disciplinas rivais que se anulam mutuamente.',
          'A Teologia Sistemática dispensa a exegese bíblica histórica.',
          'São complementares: a Teologia Bíblica acompanha a revelação progressiva e a Sistemática organiza a doutrina de forma coerente.',
          'A Teologia Bíblica trata apenas do Antigo Testamento e a Sistemática apenas das epístolas.'
        ],
        correctIndex: 2
      }
    ]
  },
  {
    moduleOrderIndex: 2,
    title: 'Quiz Módulo 2 · A Identidade de Jesus nos Evangelhos (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre os títulos cristológicos nos Evangelhos Sinóticos e em João.',
    questions: [
      {
        prompt: 'O título grego "Christós", equivalente ao hebraico "Mashiach" (Messias), significa literalmente:',
        options: ['Sacerdote Eterno', 'O Ungido', 'O Profeta Galileu', 'O Legislador'],
        correctIndex: 1
      },
      {
        prompt: 'Qual título era frequentemente usado pelo próprio Jesus para referir-se a si mesmo, evocando a figura gloriosa e escatológica de Daniel 7:13–14?',
        options: ['Filho de Davi', 'Mestre da Lei', 'Filho do Homem', 'Sumo Sacerdote'],
        correctIndex: 2
      },
      {
        prompt: 'No Antigo Testamento grego (Septuaginta), o termo "Kyrios" (Senhor) traduz o nome pactual de Deus (YHWH). Nos Evangelhos e no Novo Testamento, aplicá-lo a Jesus indica:',
        options: [
          'Reconhecimento de sua soberania divina e senhorio absoluto.',
          'Apenas um tratamento educado reservado a professores itinerantes.',
          'Subordinação ontológica de Jesus aos anjos.',
          'Um título exclusivamente político ligado ao Império Romano.'
        ],
        correctIndex: 0
      },
      {
        prompt: 'Em Mateus 16:18, a relação entre Pétros (Pedro) e pétra (rocha) aponta para:',
        options: [
          'A negação da autoridade apostólica na igreja primitiva.',
          'A edificação da ekklesía de Cristo sobre a confissão cristológica de que Jesus é o Cristo, Filho do Deus vivo.',
          'A construção literal de um templo em Cesareia de Filipe.',
          'A superioridade da lei mosaica sobre o Evangelho.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'No Evangelho de João, os sete "Eu Sou" (como "Eu sou o pão da vida", "Eu sou o bom pastor") cumprem o propósito de:',
        options: [
          'Apresentar provérbios populares da Galileia.',
          'Revelar a identidade divina de Jesus em eco direto à autorrevelação de Deus em Êxodo 3:14.',
          'Substituir a narrativa da crucificação e ressurreição.',
          'Limitar a missão de Jesus apenas à região da Judeia.'
        ],
        correctIndex: 1
      }
    ]
  },
  {
    moduleOrderIndex: 3,
    title: 'Quiz Módulo 3 · Cristo nas Escrituras: Promessa e Cumprimento (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre as expectativas messiânicas e a unidade bíblica entre Antigo e Novo Testamento.',
    questions: [
      {
        prompt: 'Gênesis 3:15 é tradicionalmente chamado de Protoevangelho porque:',
        options: [
          'Registra o primeiro código civil de Israel.',
          'Anuncia a primeira promessa redentora de que o descendente da mulher esmagará a cabeça da serpente.',
          'Descreve a construção do Tabernáculo no deserto.',
          'Estabelece o reinado de Davi em Jerusalém.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'A aliança davídica registrada em 2 Samuel 7 promete:',
        options: [
          'Um reino temporário limitado à geração de Salomão.',
          'Um descendente cujo trono e reino seriam estabelecidos para sempre.',
          'A extinção da linhagem real de Judá antes do exílio.',
          'A transferência da promessa messiânica para o Egito.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Em Isaías 53, o Servo Sofredor antecipa a obra de Cristo ao descrever que ele:',
        options: [
          'Conquistaria as nações pela força militar sem sofrer.',
          'Seria traspassado pelas nossas transgressões e carregaria as iniquidades de muitos.',
          'Rejeitaria qualquer papel expiatório ou vicário.',
          'Seria lembrado apenas como um sábio filósofo.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Em Lucas 24:27, no caminho de Emaús, Jesus ensina que:',
        options: [
          'O Antigo Testamento deve ser descartado após a ressurreição.',
          'Moisés e todos os Profetas dão testemunho acerca do Cristo e de seu sofrimento seguido de glória.',
          'Apenas os Salmos possuem valor cristológico.',
          'As profecias messiânicas se cumprem somente em sentido figurado sem relação histórica.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'A relação bíblica entre promessa e cumprimento significa que:',
        options: [
          'O Novo Testamento inventa sentidos desconectados do Antigo Testamento.',
          'As promessas, alianças e instituições do Antigo Testamento encontram sua plenitude histórica e redentora em Jesus Cristo.',
          'O Antigo Testamento apresenta um Deus distinto do Deus do Novo Testamento.',
          'As promessas a Abraão não têm alcance para os gentios.'
        ],
        correctIndex: 1
      }
    ]
  },
  {
    moduleOrderIndex: 4,
    title: 'Quiz Módulo 4 · A Pessoa de Cristo: Divindade e Humanidade (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre a encarnação, preexistência, união hipostática e impecabilidade de Cristo.',
    questions: [
      {
        prompt: 'João 1:1–14 afirma simultaneamente a preexistência divina do Verbo e a sua encarnação ao declarar que:',
        options: [
          'O Verbo foi criado no tempo e depois adotado como filho.',
          'O Verbo era Deus, estava com Deus e se fez carne, habitando entre nós.',
          'O Verbo apenas aparentava ter um corpo físico.',
          'A carne absorveu e anulou a natureza divina.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Na teologia paulina de Filipenses 2:5–11, o esvaziamento (kenosis) de Cristo consiste em:',
        options: [
          'Deixar de ser Deus durante o ministério terreno.',
          'Assumir a forma de servo e a condição humana, humilhando-se até a morte de cruz sem perder sua divindade.',
          'Renunciar à sua missão salvífica diante do sofrimento.',
          'Separar sua alma humana do Verbo eterno.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Por que a verdadeira humanidade de Cristo é indispensável para a nossa salvação, segundo Hebreus 2:14–17 e 4:15?',
        options: [
          'Para que ele pudesse morrer como representante genuíno dos homens e compadecer-se de nossas fraquezas sem pecado.',
          'Porque Deus não poderia criar anjos sem um corpo humano.',
          'Para limitar o conhecimento de Deus ao território da Palestina.',
          'Para indicar que Cristo pecou e precisou de purificação.'
        ],
        correctIndex: 0
      },
      {
        prompt: 'A expressão doutrinária "União Hipostática" designa que em Jesus Cristo:',
        options: [
          'Existem duas pessoas distintas vivendo em um mesmo corpo.',
          'As naturezas divina e humana unem-se perfeitamente em uma única Pessoa, mantendo suas propriedades.',
          'Uma terceira natureza híbrida substitui a divina e a humana.',
          'A humanidade existiu antes da concepção virginal.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Em 1 Timóteo 2:5, Paulo sintetiza a singularidade mediadora de Cristo ao declarar que há:',
        options: [
          'Vários mediadores equivalentes distribuídos entre os profetas.',
          'Um só Deus e um só Mediador entre Deus e os homens, Cristo Jesus, homem.',
          'Mediação angelical indispensável acima da obra de Cristo.',
          'Mediação restrita apenas aos discípulos do primeiro século.'
        ],
        correctIndex: 1
      }
    ]
  },
  {
    moduleOrderIndex: 5,
    title: 'Quiz Módulo 5 · A Obra de Cristo (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre o tríplice ofício (munus triplex), a obediência de Cristo e a expiação na cruz.',
    questions: [
      {
        prompt: 'Quais são os três ofícios clássicos exercidos por Cristo como Mediador (munus triplex)?',
        options: [
          'Escriba, Fariseu e Juiz.',
          'Profeta, Sacerdote e Rei.',
          'Apóstolo, Diácono e Presbítero.',
          'Mestre, Filósofo e Legislador.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Na soteriologia cristã, a distinção entre obediência ativa e obediência passiva de Cristo refere-se, respectivamente, a:',
        options: [
          'Seus milagres públicos e suas parábolas privadas.',
          'Seu cumprimento perfeito da lei de Deus em vida e sua submissão voluntária ao sofrimento e morte substitutiva.',
          'Sua infância em Nazaré e sua ascensão ao céu.',
          'Apenas seu batismo no Jordão e a ceia com os discípulos.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'O conceito bíblico de propiciação (Rm 3:25; 1 Jo 2:2) significa que o sacrifício de Cristo na cruz:',
        options: [
          'Apenas oferece um exemplo moral de coragem diante da injustiça.',
          'Satisfaz plenamente a justiça e a ira santa de Deus contra o pecado, tornando-o propício ao pecador.',
          'Anula a necessidade de arrependimento e fé.',
          'Transfere a culpa humana para os anjos caídos.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Como Sumo Sacerdote segundo a ordem de Melquisedeque (Hb 7–10), Cristo:',
        options: [
          'Precisa repetir seu sacrifício anualmente no templo terreno.',
          'Ofereceu a si mesmo de uma vez por todas, assegurando redenção eterna.',
          'Exerce seu sacerdócio somente durante a última ceia.',
          'Depende dos sacrifícios levíticos para validar a Nova Aliança.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Qual passagem paulinal resume a troca substitutiva da cruz ("aquele que não conheceu pecado, ele o fez pecado por nós")?',
        options: ['1 Coríntios 13:4', '2 Coríntios 5:21', 'Gálatas 6:10', 'Efésios 4:11'],
        correctIndex: 1
      }
    ]
  },
  {
    moduleOrderIndex: 6,
    title: 'Quiz Módulo 6 · Ressurreição, Exaltação e Senhorio (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre a historicidade da ressurreição, ascensão, intercessão sacerdotal e retorno de Cristo.',
    questions: [
      {
        prompt: 'Em 1 Coríntios 15:14–20, Paulo argumenta que, se Cristo não ressuscitou corporalmente:',
        options: [
          'O cristianismo ainda permaneceria válido como sistema ético.',
          'É vã a nossa pregação e vã é a nossa fé, pois permaneceríamos ainda nos nossos pecados.',
          'Apenas os Evangelhos Sinóticos precisariam ser revisados.',
          'A expiação na cruz continuaria completa sem a ressurreição.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'A expressão bíblica "Cristo é as primícias dos que dormem" (1 Co 15:20) garante que:',
        options: [
          'Apenas os apóstolos serão ressuscitados no fim dos tempos.',
          'A ressurreição de Cristo é o penhor e o modelo da ressurreição futura de todos os que lhe pertencem.',
          'A morte física foi eliminada imediatamente na era presente.',
          'A ressurreição é meramente simbólica ou espiritualizada.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'A ascensão e a sessão de Cristo à destra do Pai (At 1:9–11; Ef 1:20–22) significam que Jesus:',
        options: [
          'Afastou-se definitivamente da história e da Igreja.',
          'Assumiu a posição de soberania universal, governando todas as coisas em favor da Igreja.',
          'Perdeu sua natureza humana ao retornar ao céu.',
          'Iniciou um período de inatividade até o juízo final.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Segundo Hebreus 7:25, o ministério contínuo de Cristo exaltado em favor dos crentes é:',
        options: [
          'Viver sempre para interceder por eles como Sumo Sacerdote.',
          'Redigir novas revelações canônicas a cada século.',
          'Instituir novos sacrifícios expiatórios diários.',
          'Substituir o Espírito Santo na regeneração.'
        ],
        correctIndex: 0
      },
      {
        prompt: 'A esperança escatológica cristã centrada na volta de Cristo (Parousia) afirma que:',
        options: [
          'O retorno será secreto, invisível e sem consumação do Reino.',
          'Cristo voltará pessoal e visivelmente em glória para julgar vivos e mortos e consumar a criação.',
          'A Igreja desaparecerá antes de qualquer testemunho no mundo.',
          'O juízo final ocorrerá apenas no plano interior de cada indivíduo.'
        ],
        correctIndex: 1
      }
    ]
  },
  {
    moduleOrderIndex: 7,
    title: 'Quiz Módulo 7 · Cristologia na História da Igreja (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre as controvérsias patrísticas e os Concílios de Niceia (325) e Calcedônia (451).',
    questions: [
      {
        prompt: 'Qual heresia negava a plena divindade eterna do Filho ao afirmar que "houve um tempo em que ele não existia"?',
        options: ['Docetismo', 'Arianismo', 'Eutiquianismo', 'Pelagianismo'],
        correctIndex: 1
      },
      {
        prompt: 'O termo grego "homoousios" (consubstancial / da mesma substância), adotado no Concílio de Niceia (325), afirma que o Filho:',
        options: [
          'É uma criatura superior semelhante ao Pai, porém inferior.',
          'Possui a mesma essência divina que o Pai, sendo "Deus verdadeiro de Deus verdadeiro".',
          'É apenas um modo temporário de manifestação do Pai.',
          'Tornou-se divino apenas no batismo.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Qual erro cristológico afirmava que o corpo de Cristo era apenas uma aparência fantasmagórica, negando sua humanidade real?',
        options: ['Docetismo', 'Modalismo', 'Adocionismo', 'Nestorianismo'],
        correctIndex: 0
      },
      {
        prompt: 'A Definição de Calcedônia (451) estabeleceu o padrão ortodoxo de que Cristo deve ser reconhecido em duas naturezas:',
        options: [
          'Misturadas em uma nova substância intermediária.',
          'Sem confusão, sem mudança, sem divisão e sem separação, concorrendo em uma só pessoa.',
          'Alternando-se conforme a necessidade de cada milagre.',
          'Subordinadas uma à outra como duas pessoas distintas.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Qual era o equívoco do Apolinarismo condenado no século IV?',
        options: [
          'Negar que Cristo possuía uma mente/alma humana racional completa, substituindo-a pelo Logos divino.',
          'Ensinar que Maria não poderia ser chamada mãe do Senhor.',
          'Afirmar que havia dois Filhos separados.',
          'Rejeitar a inspiração do Antigo Testamento.'
        ],
        correctIndex: 0
      }
    ]
  },
  {
    moduleOrderIndex: 8,
    title: 'Quiz Módulo 8 · Síntese Cristológica e Aplicação (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha integrando os cinco eixos do curso de Cristologia à vida da Igreja e à confissão pessoal.',
    questions: [
      {
        prompt: 'Integrando os eixos do curso, a resposta cristã madura à pergunta "E vós, quem dizeis que eu sou?" articula:',
        options: [
          'Apenas admiração ética desvinculada da cruz e da ressurreição.',
          'A confissão da plena divindade e humanidade de Cristo unida à confiança em sua obra redentora e senhorio presente.',
          'O isolamento individual sem vínculo com a Igreja local.',
          'A relativização da confissão histórica conforme tendências culturais.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Qual impacto direto uma cristologia ortodoxa produz na adoração e na espiritualidade cristã?',
        options: [
          'Reduz o culto a palestras de autoajuda moralista.',
          'Centraliza a adoração na graça do Mediador crucificado e ressurreto, unindo reverência teológica e alegria pactual.',
          'Torna desnecessária a leitura expositiva das Escrituras.',
          'Substitui a oração comunitária por ritos secretos.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Na missão da Igreja (eclesiologia aplicada), a centralidade de Cristo implica que:',
        options: [
          'A Igreja prega a si mesma como fonte primária de salvação.',
          'A Igreja é serva do Senhor ressurreto e anuncia o Evangelho da Pessoa e Obra de Cristo a todas as nações.',
          'A ação social substitui integralmente a proclamação do Evangelho.',
          'Cada comunidade pode redefinir livremente a natureza de Jesus.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Segundo Filipenses 2:5–8, a aplicação ética da cristologia no relacionamento entre irmãos exige:',
        options: [
          'Busca por status e disputa de poder institucional.',
          'Humildade, serviço mútuo e disposição sacrificial seguindo a mente de Cristo.',
          'Indiferença diante das necessidades do próximo.',
          'Isolamento ascético fora da comunhão.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Por que a síntese confessional é relevante para o ministério pastoral e docente contemporâneo?',
        options: [
          'Porque protege o rebanho contra reducionismos cristológicos e fundamenta a fé com clareza bíblica e histórica.',
          'Porque dispensa o estudo bíblico pessoal dos membros.',
          'Porque limita o Evangelho a debates acadêmicos abstratos.',
          'Porque elimina a necessidade de discipulado.'
        ],
        correctIndex: 0
      }
    ]
  }
];

const CRISTOLOGIA_FINAL_EXAM: CourseFinalSeed = {
  title: 'Avaliação Final do Curso — Cristologia (10 perguntas · Mínimo 7,00)',
  instructions:
    'Avaliação final objetiva com 10 perguntas de múltipla escolha valendo 1,00 ponto cada (total 10,00 pontos). É necessário atingir média mínima de 7,00 pontos para liberar o Certificado Digital.',
  questions: [
    {
      prompt: '1. Na introdução à Cristologia (Mt 16:15–16), a pergunta de Jesus em Cesareia de Filipe revela que o fundamento da Igreja está inseparavelmente ligado:',
      options: [
        'À confissão verdadeira da pessoa de Jesus como o Cristo, o Filho do Deus vivo.',
        'À aprovação das autoridades políticas locais.',
        'À adoção de métodos alegóricos desvinculados da história.',
        'À superioridade de tradições humanas sobre o texto sagrado.'
      ],
      correctIndex: 0
    },
    {
      prompt: '2. Aplicando o método histórico-gramatical, qual erro interpretativo deve ser evitado ao ler textos do Antigo Testamento sobre o Messias?',
      options: [
        'Considerar a gramática e o gênero literário original.',
        'Confundir tipologia bíblica fundamentada na história redentora com alegorização arbitrária.',
        'Observar o desenvolvimento progressivo da revelação.',
        'Comparar a Escritura com a própria Escritura.'
      ],
      correctIndex: 1
    },
    {
      prompt: '3. Nos Evangelhos, o uso do título "Filho do Homem" por Jesus (em diálogo com Daniel 7:13–14) aponta para:',
      options: [
        'Uma simples negação de qualquer autoridade celestial.',
        'Aquele que possui autoridade divina, sofre como servo e recebe domínio eterno.',
        'Um título usado exclusivamente pelos escribas fariseus.',
        'A rejeição da aliança davídica.'
      ],
      correctIndex: 1
    },
    {
      prompt: '4. Qual tríade de promessas do Antigo Testamento converge diretamente para a pessoa de Jesus no Novo Testamento?',
      options: [
        'Descendente da mulher (Gn 3:15), herdeiro do trono de Davi (2 Sm 7) e Servo Sofredor (Is 53).',
        'Código de Hamurabi, filosofia estoica e guerras macabeias.',
        'Apenas os provérbios de Salomão sem dimensão pactual.',
        'Exclusivamente as leis cerimoniais sobre pureza ritual.'
      ],
      correctIndex: 0
    },
    {
      prompt: '5. Quanto à encarnação e à união hipostática (Jo 1:14; Fp 2:6–8), a fé cristã histórica confessa que Jesus Cristo é:',
      options: [
        'Metade Deus e metade homem em uma natureza mista.',
        'Um homem comum que alcançou status divino após a cruz.',
        'Verdadeiro Deus e verdadeiro homem, duas naturezas unidas em uma única Pessoa.',
        'Um ser angelical preexistente que apenas vestiu aparência humana.'
      ],
      correctIndex: 2
    },
    {
      prompt: '6. No estudo da obra de Cristo (munus triplex), o ofício sacerdotal de Jesus cumpre-se mediante:',
      options: [
        'A repetição contínua de sacrifícios animais no templo.',
        'Seu sacrifício único, perfeito e substitutivo na cruz, seguido de sua intercessão eterna diante do Pai.',
        'Apenas o ensino ético do Sermão do Monte sem expiação.',
        'A mediação compartilhada com outros salvadores.'
      ],
      correctIndex: 1
    },
    {
      prompt: '7. Segundo 1 Coríntios 15, qual é o significado teológico central da ressurreição corporal de Cristo?',
      options: [
        'É uma metáfora subjetiva sobre a persistência das ideias de Jesus.',
        'Confirma a aceitação do sacrifício expiatório, vence a morte e garante a ressurreição futura dos crentes.',
        'Indica que o corpo físico é irrelevante para a redenção.',
        'Teve impacto restrito apenas aos onze apóstolos.'
      ],
      correctIndex: 1
    },
    {
      prompt: '8. O Concílio de Niceia (325) enfrentou diretamente a controvérsia ariana ao definir que o Filho:',
      options: [
        'Foi a primeira e maior criatura feita do nada.',
        'É consubstancial (homoousios) ao Pai, gerado e não criado.',
        'Surgiu somente em Belém pela ação do Espírito.',
        'Não compartilha da eternidade divina.'
      ],
      correctIndex: 1
    },
    {
      prompt: '9. A Definição de Calcedônia (451) protegeu a ortodoxia cristã contra erros opostos ao afirmar que as duas naturezas de Cristo permanecem:',
      options: [
        'Separadas em duas pessoas distintas.',
        'Fundidas em uma única natureza puramente divina.',
        'Sem confusão, sem mudança, sem divisão e sem separação.',
        'Sujeitas a alteração contínua após a ascensão.'
      ],
      correctIndex: 2
    },
    {
      prompt: '10. Na síntese final do curso, a integração entre Cristologia, Eclesiologia e vida cristã exige que:',
      options: [
        'A Igreja viva sob o senhorio de Cristo, proclamando sua pessoa e obra com fidelidade bíblica e serviço humilde.',
        'O estudo doutrinário seja separado da prática missionária e ética.',
        'Cada geração reescreva a identidade de Jesus conforme o relativismo cultural.',
        'A confissão cristã dispense a centralidade da Cruz e da Ressurreição.'
      ],
      correctIndex: 0
    }
  ]
};

const DIREITO_MODULE_QUIZZES: ModuleQuizSeed[] = [
  {
    moduleOrderIndex: 1,
    title: 'Quiz Módulo 1 · Fundamentos Constitucionais e Jurídicos (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre liberdade religiosa na CF/88, laicidade estatal e autonomia das organizações religiosas.',
    questions: [
      {
        prompt: 'Segundo o art. 5º, inciso VI, da Constituição Federal de 1988, é inviolável a liberdade de consciência e de crença, sendo assegurado:',
        options: [
          'O livre exercício dos cultos religiosos e a garantia, na forma da lei, da proteção aos locais de culto e a suas liturgias.',
          'O funcionamento de cultos apenas mediante licença prévia anual do município.',
          'A proteção exclusiva a denominações com mais de cinquenta anos.',
          'O controle doutrinário estatal sobre sermões públicos.'
        ],
        correctIndex: 0
      },
      {
        prompt: 'No modelo constitucional brasileiro (art. 19, I, CF/88), a laicidade do Estado caracteriza-se por:',
        options: [
          'Hostilidade absoluta contra qualquer manifestação religiosa pública.',
          'Separação institucional entre Estado e religiões, vedada a subvenção ou embaraço, admitida a colaboração de interesse público.',
          'Adoção de uma religião oficial de Estado em âmbito federal.',
          'Proibição de entidades confessionais atuarem em assistência social ou educação.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Nos termos do art. 44, IV e § 1º, do Código Civil Brasileiro, as organizações religiosas são pessoas jurídicas de direito privado e:',
        options: [
          'Precisam seguir obrigatoriamente o estatuto-padrão das sociedades empresárias.',
          'Possuem liberdade de criação, organização, estruturação interna e funcionamento, vedado ao poder público negar-lhes reconhecimento.',
          'Só adquirem personalidade jurídica após autorização judicial especial.',
          'São equiparadas a autarquias federais.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'A imunidade tributária dos templos de qualquer culto prevista no art. 150, VI, "b", da CF/88 abrange:',
        options: [
          'Todos os impostos e contribuições trabalhistas sem exceção.',
          'Os impostos sobre patrimônio, renda e serviços relacionados com as finalidades essenciais das entidades religiosas.',
          'Apenas taxas municipais de iluminação e coleta de lixo.',
          'Empresas comerciais privadas pertencentes a membros da igreja.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'A autonomia interna das organizações religiosas garante que:',
        options: [
          'A igreja está imune ao cumprimento de leis trabalhistas, civis ou de proteção de dados.',
          'Critérios doutrinários, disciplina eclesiástica e estrutura ministerial são definidos internamente, respeitados os direitos fundamentais e a lei.',
          'Os dirigentes não precisam responder por atos ilícitos civis ou penais.',
          'O estatuto social pode dispensar o registro em cartório.'
        ],
        correctIndex: 1
      }
    ]
  },
  {
    moduleOrderIndex: 2,
    title: 'Quiz Módulo 2 · Constituição e Regularização (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre personalidade jurídica, registro em cartório (RCPJ), CNPJ e obrigações cadastrais.',
    questions: [
      {
        prompt: 'Em que momento uma organização religiosa passa a ter existência legal como pessoa jurídica de direito privado?',
        options: [
          'Na realização da primeira reunião de oração.',
          'Com a inscrição de seu ato constitutivo (estatuto e ata de fundação) no Registro Civil das Pessoas Jurídicas (RCPJ).',
          'Apenas após a abertura de conta bancária comercial.',
          'Com a impressão de boletins informativos da igreja.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Qual documentação básica é exigida para o registro inicial da organização religiosa em cartório e posterior inscrição no CNPJ?',
        options: [
          'Contrato social mercantil na Junta Comercial.',
          'Ata de fundação com eleição/posse da diretoria, estatuto social aprovado e qualificação dos representantes.',
          'Alvará de funcionamento expedido pelo Ministério do Trabalho.',
          'Apenas o CPF do pastor presidente sem ata.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Qual a consequência jurídica de uma igreja funcionar sem registro em cartório e sem CNPJ próprio?',
        options: [
          'Nenhuma, pois imunidade constitucional dispensa registro civil.',
          'Configura sociedade de fato/ente despersonalizado, gerando risco patrimonial pessoal direto aos líderes e impedimento de contratos formais.',
          'Recebe automaticamente CNPJ provisório da prefeitura.',
          'Fica isenta de prestar contas ou observar regras de segurança.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Sobre a contabilidade e a escrituração financeira de uma organização religiosa regularizada, é boa prática jurídica:',
        options: [
          'Misturar recursos pessoais dos dirigentes com os da igreja em conta física única.',
          'Manter conta bancária titularizada pelo CNPJ da igreja, escrituração contábil regular e guarda ordenada de comprovantes.',
          'Dispensar recibos e relatórios anuais por se tratar de entidade sem fins lucrativos.',
          'Emitir notas fiscais de venda mercantil para dízimos e ofertas.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'A atualização cadastral após mudança de diretoria ou de endereço da sede exige:',
        options: [
          'Apenas comunicação informal em culto dominical.',
          'Averbação da ata correspondente no cartório (RCPJ) e atualização do quadro de responsáveis perante a Receita Federal (CNPJ) e bancos.',
          'Abertura de um novo CNPJ a cada eleição.',
          'Autorização prévia do Conselho Nacional de Justiça.'
        ],
        correctIndex: 1
      }
    ]
  },
  {
    moduleOrderIndex: 3,
    title: 'Quiz Módulo 3 · Estatuto, Assembleias e Atas (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre cláusulas essenciais do estatuto, convocação de assembleias, quóruns e atas.',
    questions: [
      {
        prompt: 'De acordo com o art. 54 do Código Civil (aplicado subsidiariamente no que couber à estrutura associativa), o estatuto deve conter com clareza:',
        options: [
          'Denominação, fins, sede, requisitos de admissão/exclusão, fontes de recursos, modo de administração, representação e forma de reforma estatutária.',
          'Apenas o nome da igreja e a lista nominal de todos os frequentadores.',
          'O valor fixo de dízimo obrigatório de cada membro.',
          'Somente o hino oficial e o calendário anual de cultos.'
        ],
        correctIndex: 0
      },
      {
        prompt: 'Para que uma Assembleia Geral extraordinária ou ordinária tenha validade jurídica e não seja anulada judicialmente, é imprescindível:',
        options: [
          'Convidar apenas os membros da diretoria sem edital.',
          'Observar rigorosamente os prazos, meios de convocação, pauta clara e quórum previstos no próprio estatuto.',
          'Realizar a reunião sem lista de presença.',
          'Delegar todas as decisões exclusivamente a terceiros externos.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Qual é a função jurídica da Ata de Assembleia devidamente lavrada e assinada?',
        options: [
          'Servir apenas como lembrança devocional sem valor probatório.',
          'Documentar formalmente presenças, pauta, deliberações, eleições e alterações estatutárias, permitindo registro cartorário e oponibilidade.',
          'Substituir o estatuto social em todas as matérias.',
          'Impedir que o conselho fiscal analise contas futuras.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Em caso de exclusão disciplinar de membro ou destituição de dirigente prevista no estatuto, a jurisprudência brasileira exige:',
        options: [
          'Ato unilateral imediato sem comunicação ao interessado.',
          'Observância do procedimento estatutário, assegurando direito de defesa e contraditório conforme art. 57 do Código Civil.',
          'Proibição absoluta de qualquer disciplina eclesiástica.',
          'Aprovação prévia do Ministério Público estadual.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'A cláusula de destinação patrimonial em caso de dissolução da organização religiosa deve prever:',
        options: [
          'A divisão imediata dos bens imóveis entre os fundadores ou diretores.',
          'A destinação do patrimônio líquido remanescente a entidade congênere sem fins lucrativos ou instituição prevista no estatuto.',
          'A venda direta sem aprovação assemblear.',
          'O perdimento automático em favor de partidos políticos.'
        ],
        correctIndex: 1
      }
    ]
  },
  {
    moduleOrderIndex: 4,
    title: 'Quiz Módulo 4 · Governança e Administração (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre papéis de dirigentes, conselho fiscal, transparência financeira e controles internos.',
    questions: [
      {
        prompt: 'Qual a principal atribuição do Conselho Fiscal dentro da estrutura de governança eclesiástica?',
        options: [
          'Definir a liturgia dos cultos e o conteúdo das pregações.',
          'Examinar balancetes, livros contábeis, comprovantes e emitir parecer sobre a prestação de contas da diretoria.',
          'Substituir o pastor titular em decisões disciplinares.',
          'Contratar funcionários sem conhecimento da diretoria.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'A segregação de funções financeiras na administração da igreja recomenda que:',
        options: [
          'Uma única pessoa conte ofertas, efetue pagamentos e aprove suas próprias contas.',
          'Haja conferência conjunta, registro transparente de entradas/saídas e revisão periódica independente das contas.',
          'Todas as movimentações ocorram exclusivamente em espécie sem recibos.',
          'Os relatórios financeiros fiquem ocultos até mesmo da assembleia.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'A confusão patrimonial entre bens particulares de dirigentes e o patrimônio da organização religiosa pode resultar em:',
        options: [
          'Ampliação automática da imunidade tributária para bens privados.',
          'Desconsideração da personalidade jurídica, questionamentos fiscais e responsabilização pessoal por dívidas.',
          'Conversão da igreja em sociedade anônima.',
          'Isenção de responsabilidade civil.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Ao firmar contratos relevantes (locação, reforma, aquisição de imóvel), a diretoria deve verificar:',
        options: [
          'Apenas se o fornecedor frequenta a igreja.',
          'Se o estatuto exige autorização prévia da assembleia ou assinatura conjunta de dirigentes e regularidade documental.',
          'Somente acordos verbais para evitar burocracia.',
          'Se o contrato pode ser assinado em nome de terceiro sem procuração.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'A transparência na prestação de contas anuais à assembleia de membros fortalece:',
        options: [
          'A burocracia improdutiva sem efeito jurídico.',
          'A confiança comunitária, a conformidade estatutária e a proteção jurídica dos próprios administradores.',
          'A tributação sobre as ofertas voluntárias.',
          'A transferência do controle da igreja para o poder público.'
        ],
        correctIndex: 1
      }
    ]
  },
  {
    moduleOrderIndex: 5,
    title: 'Quiz Módulo 5 · Direito do Trabalho e Contratação (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre vocação religiosa, trabalho voluntário (Lei 9.608/98), vínculo empregatício e serviços.',
    questions: [
      {
        prompt: 'Segundo o art. 3º da CLT, configura-se vínculo empregatício quando estão presentes simultaneamente:',
        options: [
          'Apenas a assinatura de termo de voluntariado.',
          'Pessoalidade, não eventualidade (habitualidade), subordinação jurídica e onerosidade (salário).',
          'Qualquer atividade realizada dentro de um templo religioso.',
          'Exclusivamente o uso de uniforme ou crachá.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Na jurisprudência trabalhista brasileira, o exercício do ministério religioso vocacionado (pastores, missionários) difere da relação de emprego quando:',
        options: [
          'Decorre de convicção espiritual, adesão missionária e vocação religiosa, sem subordinação empregatícia típica de empresa.',
          'O ministro recebe hora extra, férias de CLT e comissão por conversões.',
          'Há contrato formal de emprego registrado em CTPS.',
          'A função exercida é exclusivamente de limpeza ou segurança armada.'
        ],
        correctIndex: 0
      },
      {
        prompt: 'De acordo com a Lei nº 9.608/1998, o serviço voluntário prestado a entidades religiosas ou sem fins lucrativos exige:',
        options: [
          'Pagamento de salário mínimo proporcional às horas de culto.',
          'Celebração de Termo de Adesão formal especificando objeto e condições, sem geração de vínculo empregatício nem obrigação trabalhista.',
          'Registro em carteira profissional como aprendiz.',
          'Substituição de empregados celetistas em jornada integral obrigatória e remunerada.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Quanto a colaboradores em funções administrativas, manutenção, limpeza, portaria ou mídia remunerados com habitualidade e subordinação:',
        options: [
          'As igrejas estão dispensadas da CLT por causa da imunidade tributária.',
          'Aplicam-se integralmente as normas trabalhistas e previdenciárias (registro em CTPS ou contratação formal lícita adequada).',
          'Basta firmar um termo de voluntariado mesmo pagando salário mensal fixo.',
          'Podem ser contratados apenas verbalmente sem recolhimentos.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'O ressarcimento de despesas comprovadas ao voluntário (como transporte ou alimentação no exercício do voluntariado), previsto na Lei 9.608/98:',
        options: [
          'Caracteriza automaticamente salário e vínculo de emprego.',
          'É permitido por lei quando expressamente autorizado e limitado às despesas efetivamente realizadas no desempenho das atividades.',
          'É proibido em organizações religiosas.',
          'Exige emissão de nota fiscal de venda.'
        ],
        correctIndex: 1
      }
    ]
  },
  {
    moduleOrderIndex: 6,
    title: 'Quiz Módulo 6 · Responsabilidade Civil e Prevenção de Riscos (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre dever de cuidado, proteção de menores, segurança em eventos e mitigação de litígios.',
    questions: [
      {
        prompt: 'No âmbito da responsabilidade civil (arts. 186 e 927 do Código Civil), a organização religiosa pode responder por danos causados a terceiros quando:',
        options: [
          'Houver ação ou omissão culposa/dolosa (negligência, imprudência ou imperícia) em suas dependências ou por seus prepostos que cause dano.',
          'Apenas quando o dano ocorrer fora do templo em dias úteis.',
          'Nunca, pois entidades religiosas possuem imunidade civil absoluta.',
          'Somente se houver contrato de seguro prévio.'
        ],
        correctIndex: 0
      },
      {
        prompt: 'Nos ministérios infantis e atividades com adolescentes, a prevenção jurídica em conformidade com o ECA exige:',
        options: [
          'Deixar crianças sem identificação para preservar a informalidade.',
          'Controle de entrada/saída com responsáveis, ambientes visíveis, equipe capacitada e protocolo claro de proteção contra abusos e acidentes.',
          'Dispensar autorização dos pais em acampamentos externos.',
          'Permitir transporte em veículos superlotados sem revisão.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Sobre a liberdade de expressão religiosa e disciplina interna, a prevenção de ações por dano moral recomenda:',
        options: [
          'Exposição nominal pública de faltas pessoais de membros em transmissões ao vivo.',
          'Tratamento pastoral reservado, prudente, respeitoso à dignidade e estrita observância ao devido processo estatutário.',
          'Publicação de atas disciplinares em redes sociais abertas.',
          'Ausência de qualquer orientação prévia às lideranças.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Em eventos de grande público, retiros e cultos regulares, medidas essenciais de mitigação de risco incluem:',
        options: [
          'Ignorar capacidade de lotação e saídas de emergência.',
          'Observância de alvarás, AVCB (Corpo de Bombeiros), acessibilidade, equipe de acolhimento e termos de ciência em viagens.',
          'Realizar instalações elétricas improvisadas sem laudo técnico.',
          'Proibir o acesso de ambulâncias ou socorro médico.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Por que o registro documental adequado de decisões, termos de autorização e manutenção predial é estratégico?',
        options: [
          'Serve apenas para ocupar espaço em arquivos.',
          'Demonstra boa-fé, diligência preventiva e fornece prova objetiva em eventuais demandas judiciais ou administrativas.',
          'Elimina a necessidade de cumprimento das normas municipais.',
          'Substitui a obrigatoriedade do estatuto social.'
        ],
        correctIndex: 1
      }
    ]
  },
  {
    moduleOrderIndex: 7,
    title: 'Quiz Módulo 7 · Proteção de Dados e Documentos — LGPD (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre a Lei Geral de Proteção de Dados (Lei 13.709/2018) aplicada às igrejas.',
    questions: [
      {
        prompt: 'De acordo com o art. 5º, inciso II, da LGPD (Lei nº 13.709/2018), o dado pessoal referente à convicção religiosa é classificado como:',
        options: [
          'Dado público irrestrito sem proteção legal.',
          'Dado pessoal sensível, sujeito a regime jurídico mais rigoroso de proteção e bases legais específicas (art. 11).',
          'Dado estritamente comercial de livre comercialização.',
          'Informação fora do alcance da LGPD.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'A LGPD aplica-se às organizações religiosas brasileiras?',
        options: [
          'Não, pois a lei exclui totalmente igrejas e associações sem fins lucrativos.',
          'Sim, sempre que houver tratamento de dados pessoais em território nacional, inclusive em cadastros de membros, visitantes, dízimos e transmissões.',
          'Apenas se a igreja tiver mais de dez mil membros.',
          'Somente para dados armazenados fora do Brasil.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Para realizar transmissões de cultos ao vivo, fotografias de eventos e publicação de testemunhos envolvendo crianças ou fiéis, é recomendável:',
        options: [
          'Publicar close-ups de crianças sem conhecimento ou autorização dos pais.',
          'Informar claramente sobre a captação de imagens, colher termos de consentimento específicos (especialmente para menores, pelos pais) e respeitar pedidos de remoção.',
          'Compartilhar listas de telefones de visitantes em grupos abertos sem aviso.',
          'Vender cadastros de membros a empresas parceiras.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Em relação ao armazenamento de fichas cadastrais, atas, dados bancários e pedidos de oração sensíveis, boas práticas de segurança incluem:',
        options: [
          'Deixar pastas impressas e senhas de planilhas expostas na recepção.',
          'Acesso restrito a pessoas autorizadas, senhas individuais, backup seguro, política de privacidade e descarte adequado após perda de finalidade.',
          'Manter dados confidenciais em grupos públicos de mensagens sem controle.',
          'Exigir dados irrelevantes sem finalidade legítima.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'O princípio da necessidade (ou minimização) na LGPD orienta a igreja a:',
        options: [
          'Coletar o máximo possível de dados pessoais dos visitantes para uso futuro indefinido.',
          'Limitar a coleta ao mínimo estritamente necessário e pertinente para a finalidade pastoral ou administrativa informada.',
          'Impedir qualquer cadastro de membros.',
          'Compartilhar dados médicos sem consentimento.'
        ],
        correctIndex: 1
      }
    ]
  },
  {
    moduleOrderIndex: 8,
    title: 'Quiz Módulo 8 · Oficina de Casos e Organização Documental (5 perguntas)',
    instructions:
      'Quiz de retenção com 5 perguntas de múltipla escolha sobre auditoria documental preventiva, checklist de regularidade e prática eclesiástica responsável.',
    questions: [
      {
        prompt: 'Ao realizar uma auditoria documental preventiva em uma igreja local, os documentos prioritários para verificação imediata são:',
        options: [
          'Apenas cartazes de eventos passados.',
          'Estatuto registrado atualizado, ata de eleição da diretoria vigente, cartão CNPJ, alvarás/AVCB, termos de voluntariado e registros trabalhistas.',
          'Somente a lista de músicas cantadas nos últimos seis meses.',
          'Exclusivamente recibos informais sem assinatura.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Quando uma igreja identifica divergência entre o endereço atual do templo e o constante no CNPJ e no estatuto, deve:',
        options: [
          'Manter a divergência indefinidamente.',
          'Convocar assembleia conforme o estatuto, registrar a ata/alteração no cartório (RCPJ) e atualizar o cadastro nos órgãos competentes.',
          'Criar outra associação informal paralela.',
          'Cancelar o estatuto e operar sem registro.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Na realização de uma Assembleia Geral para reforma estatutária, qual cuidado procedimental evita nulidades?',
        options: [
          'Aprovar o novo texto sem disponibilizar a proposta prévia ou sem atingir o quórum qualificado previsto no estatuto atual.',
          'Respeitar o prazo e forma do edital, conferir o quórum específico de reforma no estatuto vigente, registrar a lista de presença e lavrar ata fiel.',
          'Substituir a assinatura do presidente pela de um visitante.',
          'Dispensar o registro em cartório após a votação.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Qual a postura jurídica recomendada diante de um pedido de desligamento de membro ou exclusão de dados pessoais (LGPD)?',
        options: [
          'Ignorar formalmente o pedido para manter números estatísticos altos.',
          'Protocolar a solicitação, atualizar a condição cadastral respeitando o estatuto e observar obrigações legais de guarda ou eliminação de dados.',
          'Divulgar a saída em notas públicas acusatórias.',
          'Cobrar multa financeira para efetivar o desligamento.'
        ],
        correctIndex: 1
      },
      {
        prompt: 'Sobre a natureza educacional deste Curso Livre de Direito Eclesiástico Aplicado, é correto afirmar que:',
        options: [
          'Substitui a atuação privativa de advogado ou contador em processos específicos.',
          'Capacita líderes e administradores com conhecimentos preventivos e estruturantes, sem substituir assessoria jurídica individualizada quando necessária.',
          'Concede registro automático na Ordem dos Advogados do Brasil (OAB).',
          'Autoriza o aluno a assinar peças judiciais em nome da igreja.'
        ],
        correctIndex: 1
      }
    ]
  }
];

const DIREITO_FINAL_EXAM: CourseFinalSeed = {
  title: 'Avaliação Final do Curso — Direito Eclesiástico Aplicado (10 perguntas · Mínimo 7,00)',
  instructions:
    'Avaliação final objetiva com 10 perguntas de múltipla escolha valendo 1,00 ponto cada (total 10,00 pontos). É necessário atingir média mínima de 7,00 pontos para liberar o Certificado Digital.',
  questions: [
    {
      prompt: '1. Conforme a Constituição Federal de 1988 (art. 5º, VI e art. 19, I), a relação entre Estado brasileiro e organizações religiosas rege-se pela:',
      options: [
        'Laicidade cooperativa com liberdade de crença, culto e vedação de subvenção ou embaraço estatal.',
        'Subordinação administrativa das igrejas ao Ministério da Justiça.',
        'Obrigatoriedade de religião oficial para obtenção de registro civil.',
        'Proibição de atuação social beneficente por entidades religiosas.'
      ],
      correctIndex: 0
    },
    {
      prompt: '2. Pelo art. 44, IV e § 1º do Código Civil, as organizações religiosas têm autonomia de estruturação interna, adquirindo personalidade jurídica com:',
      options: [
        'A inauguração pública do primeiro templo.',
        'O registro de seu estatuto social e ata de fundação no Registro Civil das Pessoas Jurídicas (RCPJ).',
        'Apenas o cadastro em rede social.',
        'A inscrição na Junta Comercial como sociedade limitada.'
      ],
      correctIndex: 1
    },
    {
      prompt: '3. Para validade de assembleias eletivas e reformas estatutárias, a diretoria deve observar principalmente:',
      options: [
        'A vontade informal da maioria presente sem edital.',
        'Os prazos de convocação, pauta, quórum e formalidades de ata previstos no estatuto vigente.',
        'Apenas decisões verbais gravadas em áudio informal.',
        'Autorização judicial prévia antes de cada votação.'
      ],
      correctIndex: 1
    },
    {
      prompt: '4. Na governança administrativa eclesiástica, a atuação do Conselho Fiscal e a segregação patrimonial visam:',
      options: [
        'Substituir o conselho espiritual nas decisões doutrinárias.',
        'Assegurar transparência na prestação de contas e evitar confusão patrimonial entre líderes e a pessoa jurídica.',
        'Eliminar a necessidade de contabilidade formal.',
        'Transferir imóveis da igreja para contas pessoais de diretores.'
      ],
      correctIndex: 1
    },
    {
      prompt: '5. A imunidade tributária prevista no art. 150, VI, "b" da CF/88 alcança:',
      options: [
        'Qualquer tributo ou contribuição previdenciária de empregados.',
        'Impostos sobre patrimônio, renda e serviços vinculados às finalidades essenciais dos templos de qualquer culto.',
        'Atividades comerciais estranhas às finalidades religiosas sem destinação institucional.',
        'Rendimentos particulares de membros.'
      ],
      correctIndex: 1
    },
    {
      prompt: '6. Nos termos da Lei nº 9.608/1998, a prestação de serviço voluntário na igreja requer:',
      options: [
        'Pagamento mensal fixo disfarçado de ajuda de custo.',
        'Termo de Adesão formal definindo objeto e condições, sem vínculo empregatício nem remuneração salarial.',
        'Registro em CTPS na modalidade intermitente.',
        'Dispensa de qualquer acordo escrito quando houver subordinação celetista.'
      ],
      correctIndex: 1
    },
    {
      prompt: '7. Em contraste com a vocação ministerial voluntária, haverá risco concreto de vínculo empregatício (art. 3º da CLT) em funções operacionais quando coexistirem:',
      options: [
        'Espiritualidade e frequência aos cultos.',
        'Pessoalidade, habitualidade, subordinação jurídica e onerosidade (salário).',
        'Apenas participação ocasional em eventos anuais gratuitos.',
        'Doação espontânea de bens móveis.'
      ],
      correctIndex: 1
    },
    {
      prompt: '8. Em matéria de responsabilidade civil e proteção de menores (ECA), constitui boa prática preventiva obrigatória:',
      options: [
        'Ausência de controle de acesso no ministério infantil.',
        'Registro de entrega/retirada de crianças pelos responsáveis, ambientes adequados, alvarás em dia e equipe treinada.',
        'Exposição pública de conflitos disciplinares em transmissões.',
        'Dispensa de autorização formal dos pais para viagens.'
      ],
      correctIndex: 1
    },
    {
      prompt: '9. Sob a LGPD (Lei nº 13.709/2018, art. 5º, II), dados sobre convicção religiosa tratados por igrejas em cadastros e sistemas:',
      options: [
        'São dados pessoais sensíveis que exigem base legal adequada, finalidade clara, consentimento quando aplicável e segurança da informação.',
        'Podem ser compartilhados livremente sem aviso ao titular.',
        'Não se submetem à LGPD por força da laicidade.',
        'São públicos por natureza.'
      ],
      correctIndex: 0
    },
    {
      prompt: '10. Qual medida resume a gestão jurídica preventiva ensinada na oficina documental do curso?',
      options: [
        'Manter estatuto atualizado, atas averbadas, regularidade trabalhista/fiscal, compliance na LGPD e buscar assessoria jurídica habilitada em casos concretos.',
        'Operar sem CNPJ para evitar obrigações acessórias.',
        'Usar modelos genéricos de internet sem revisão estatutária.',
        'Substituir o advogado constituído pelo certificado de curso livre.'
      ],
      correctIndex: 0
    }
  ]
};

export function ensureQuizzesAndFinalExams(db: Database.Database) {
  // 1. Add columns if missing on existing DB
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

  // Ensure existing general assessments have course_id populated
  db.exec(`
    UPDATE assessments
    SET course_id = (SELECT d.course_id FROM disciplines d WHERE d.id = assessments.discipline_id)
    WHERE course_id IS NULL
  `);

  const insertAssess = db.prepare(`
    INSERT INTO assessments (discipline_id, course_id, module_id, assessment_kind, title, instructions, time_limit_minutes, due_date, max_score)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertQuestion = db.prepare(`
    INSERT INTO assessment_questions (assessment_id, type, prompt, options_json, correct_option_index, points, order_index)
    VALUES (?, 'multipla_escolha', ?, ?, ?, ?, ?)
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
      const modules = db
        .prepare(
          `SELECT m.id, m.title, m.order_index, d.id as discipline_id
           FROM modules m
           JOIN disciplines d ON d.id = m.discipline_id
           WHERE d.cohort_id = ?
           ORDER BY d.id ASC, m.order_index ASC, m.id ASC`
        )
        .all(cohort.cohort_id) as Array<{
        id: number;
        title: string;
        order_index: number;
        discipline_id: number;
      }>;

      if (modules.length === 0) continue;

      const isDireito =
        cohort.area === 'Jurídica' || cohort.course_title.toLowerCase().includes('direito');
      const moduleQuizzes = isDireito ? DIREITO_MODULE_QUIZZES : CRISTOLOGIA_MODULE_QUIZZES;
      const finalExam = isDireito ? DIREITO_FINAL_EXAM : CRISTOLOGIA_FINAL_EXAM;

      // 2. Ensure 5-question multiple choice quiz at the end of EVERY module
      modules.forEach((mod, idx) => {
        const existingModQuiz = db
          .prepare(
            "SELECT id FROM assessments WHERE module_id = ? AND assessment_kind = 'module_quiz' LIMIT 1"
          )
          .get(mod.id) as { id: number } | undefined;

        if (existingModQuiz) return;

        const seed = moduleQuizzes[idx] || moduleQuizzes[idx % moduleQuizzes.length];
        const dueDate = cohort.end_date || '2026-12-30';
        const info = insertAssess.run(
          mod.discipline_id,
          cohort.course_id,
          mod.id,
          'module_quiz',
          seed.title,
          seed.instructions,
          15,
          dueDate,
          10.0
        );
        const assessmentId = Number(info.lastInsertRowid);
        seed.questions.forEach((q, qIdx) => {
          insertQuestion.run(
            assessmentId,
            q.prompt,
            JSON.stringify(q.options),
            q.correctIndex,
            2.0,
            qIdx + 1
          );
        });
      });

      // 3. Ensure 10-question multiple choice final exam (1 pt each = 10.0) at the end of the course
      const existingFinal = db
        .prepare(
          `SELECT a.id
           FROM assessments a
           JOIN disciplines d ON d.id = a.discipline_id
           WHERE d.cohort_id = ? AND a.assessment_kind = 'course_final'
           LIMIT 1`
        )
        .get(cohort.cohort_id) as { id: number } | undefined;

      if (!existingFinal) {
        const lastDisciplineId = modules[modules.length - 1].discipline_id;
        const dueDate = cohort.end_date || '2026-12-30';
        const info = insertAssess.run(
          lastDisciplineId,
          cohort.course_id,
          null,
          'course_final',
          finalExam.title,
          finalExam.instructions,
          45,
          dueDate,
          10.0
        );
        const finalId = Number(info.lastInsertRowid);
        finalExam.questions.forEach((q, qIdx) => {
          insertQuestion.run(
            finalId,
            q.prompt,
            JSON.stringify(q.options),
            q.correctIndex,
            1.0,
            qIdx + 1
          );
        });
      }
    }
  });

  tx();
}
