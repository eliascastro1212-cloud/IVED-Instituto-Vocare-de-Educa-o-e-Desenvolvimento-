import type Database from 'better-sqlite3';

export interface ModuleQuestionSeed {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  rationale: string;
}

export interface ModuleBlueprint {
  globalOrder: number; // 1..8
  title: string;
  workloadHours: number;
  summary: string;
  didacticContent: string;
  bonusAttachment?: {
    title: string;
    type: 'PDF' | 'Slides' | 'Jurisprudência' | 'Texto Teológico' | 'Link Externo';
    url: string;
  };
  examTitle: string;
  examInstructions: string;
  questions: ModuleQuestionSeed[];
}

const APOSTILA_MOD1_URL = '/assets/aistudio/Apostila_Modulo_1_Introducao_a_Cristologia_c74c5d46.pdf';
const PROPOSTA_PDF_URL = '/assets/aistudio/Proposta_Cursos_IVED___Instituto_Vocare_de_Educa__o_e_Desenvolvimento_9b4e77ac.pdf';

export const CRISTOLOGIA_MODULES: ModuleBlueprint[] = [
  {
    globalOrder: 1,
    title: 'Módulo 1 — Introdução à Cristologia',
    workloadHours: 3,
    summary: 'Objeto de estudo, fontes bíblicas, métodos de abordagem e importância da cristologia para a teologia cristã.',
    didacticContent: `## 1. Objeto de Estudo e Natureza da Cristologia (Tu És o Cristo · Escriba)
A Cristologia é o ramo central da teologia cristã dedicado ao estudo sistemático e bíblico da pessoa e da obra de Jesus Cristo. Seu ponto de partida emblemático encontra-se na pergunta dirigida por Jesus aos discípulos em Cesareia de Filipe: "E vós, quem dizeis que eu sou?" e na confissão apostólica de Pedro: "Tu és o Cristo, o Filho do Deus vivo" (Mateus 16:15–16).

Duas dimensões inseparáveis estruturam toda a disciplina cristológica:
1. A Pessoa de Cristo (Quem é Jesus?): sua preexistência eterna, divindade plena, encarnação real, humanidade sem pecado e a união hipostática das duas naturezas em uma única pessoa.
2. A Obra de Cristo (O que Jesus realizou e realiza?): seu ministério profético, obediência ativa e passiva, sacrifício expiatório na cruz, ressurreição corporal, ascensão, intercessão sacerdotal e retorno glorioso.

## 2. Fontes Bíblicas e Relação com a Eclesiologia
A revelação escrita das Escrituras Sagradas constitui a fonte normativa primária da Cristologia. Na declaração de Jesus "sobre esta pedra edificarei a minha igreja" (Mt 16:18), evidencia-se que cristologia e eclesiologia são inseparáveis: a identidade e a missão da Igreja dependem diretamente da confissão verdadeira acerca de Cristo. Reduzir Jesus a mero mestre ético, reformador social ou profeta comum compromete a própria existência espiritual do povo de Deus.

## 3. Métodos de Abordagem: Histórico-Gramatical, Revelação Progressiva e Tipologia
O estudo responsável adota o método histórico-gramatical, respeitando o contexto histórico-cultural, a gramática original e o gênero literário de cada texto, sob o princípio da Reforma de que a Escritura interpreta a Escritura. Esse método rejeita tanto o racionalismo crítico cético quanto o subjetivismo interpretativo desconectado do texto.

Além disso, reconhece-se a revelação progressiva (Hebreus 1:1–2): a promessa seminal de Gênesis 3:15 desdobra-se nas alianças, no sacerdócio e nos profetas até alcançar sua plenitude em Cristo. Nesse horizonte, a tipologia bíblica identifica correspondências reais e historicamente fundadas instituídas por Deus entre pessoas, eventos e instituições do Antigo Testamento e sua consumação em Cristo — distinguindo-se rigorosamente da alegoria arbitrária, que despreza a historicidade do texto.

## 4. Teologia Bíblica, Sistemática e Pressupostos Confessionais
A Teologia Bíblica acompanha o desenvolvimento histórico da revelação ao longo do cânon, enquanto a Teologia Sistemática organiza e sintetiza os ensinamentos totais das Escrituras em diálogo com a história da Igreja. Este curso adota pressupostos confessionais explícitos: perspectiva evangélica, trinitária, cristocêntrica e fiel à autoridade das Escrituras.`,
    bonusAttachment: {
      title: 'Quadro Síntese Escriba — Método Histórico-Gramatical, Tipologia e Glossário (Módulo 1)',
      type: 'PDF',
      url: APOSTILA_MOD1_URL
    },
    examTitle: 'Avaliação do Módulo 1 — Introdução à Cristologia',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada integralmente no Módulo 1.',
    questions: [
      {
        prompt: '1. Qual passagem bíblica inaugura o eixo estruturante do curso ao apresentar a pergunta "E vós, quem dizeis que eu sou?"?',
        options: [
          'Mateus 16:13–19, em Cesareia de Filipe.',
          'Atos 17:22–24, no Areópago de Atenas.',
          'Apocalipse 1:9–11, na ilha de Patmos.',
          'Êxodo 3:14, junto à sarça ardente.'
        ],
        correctIndex: 0,
        rationale: 'A confissão de Pedro em Mateus 16:15–16 ("Tu és o Cristo, o Filho do Deus vivo") orienta a introdução da apostila do Módulo 1.'
      },
      {
        prompt: '2. Quais são as duas dimensões fundamentais e inseparáveis do estudo da Cristologia?',
        options: [
          'A arqueologia palestina e a filosofia helenística.',
          'A pessoa de Cristo (Quem é Jesus?) e a obra de Cristo (O que Ele realizou e realiza?).',
          'A liturgia medieval e a administração eclesiástica.',
          'A cronologia dos reis de Israel e a poesia hebraica.'
        ],
        correctIndex: 1,
        rationale: 'Toda Cristologia clássica se organiza em torno da Pessoa (identidade ontológica) e da Obra (ministério redentor) de Cristo.'
      },
      {
        prompt: '3. Por que cristologia e eclesiologia não podem ser separadas segundo Mateus 16:16–18?',
        options: [
          'Porque a Igreja foi criada antes da encarnação sem vínculo com Jesus.',
          'Porque a edificação, identidade e missão da Igreja repousam sobre a confissão verdadeira de quem Cristo é.',
          'Porque Pedro substituiu Cristo como único mediador da aliança.',
          'Porque a doutrina cristã dispensa o testemunho comunitário.'
        ],
        correctIndex: 1,
        rationale: 'Em Mt 16:18, Cristo afirma edificar sua Igreja sobre a confissão apostólica de sua identidade messiânica e filial.'
      },
      {
        prompt: '4. Qual é a fonte normativa primária para o conhecimento da pessoa e da obra de Cristo?',
        options: [
          'As especulações filosóficas contemporâneas.',
          'As tradições orais desprovidas de registro canônico.',
          'As Escrituras Sagradas do Antigo e do Novo Testamento.',
          'Os tratados políticos do Império Romano.'
        ],
        correctIndex: 2,
        rationale: 'No método cristocêntrico e evangélico do IVED, a Escritura Sagrada é a norma normans (regra suprema) de fé e teologia.'
      },
      {
        prompt: '5. O método histórico-gramatical de interpretação bíblica caracteriza-se por:',
        options: [
          'Desconsiderar o contexto histórico para aplicar sentidos puramente emocionais.',
          'Analisar o texto em seu contexto histórico-cultural, estrutura gramatical e gênero literário, deixando a Escritura interpretar a Escritura.',
          'Negar a possibilidade de milagres e revelação sobrenatural no texto bíblico.',
          'Submeter todos os Evangelhos à filosofia racionalista moderna.'
        ],
        correctIndex: 1,
        rationale: 'O método histórico-gramatical busca o sentido pretendido pelo autor humano e divino mediante análise histórica, literária e gramatical.'
      },
      {
        prompt: '6. Qual é a diferença essencial entre tipologia bíblica e alegoria?',
        options: [
          'A alegoria valoriza a história literal e a tipologia a rejeita.',
          'A tipologia preserva a historicidade do evento original e discerne correspondência instituída por Deus com Cristo; a alegoria atribui sentidos arbitrários alheios ao texto.',
          'Não existe diferença metodológica entre ambas.',
          'A tipologia só pode ser usada nos livros poéticos.'
        ],
        correctIndex: 1,
        rationale: 'A tipologia bíblica respeita a realidade histórica do tipo (ex.: cordeiro pascal) apontando para o antítipo em Cristo.'
      },
      {
        prompt: '7. O conceito de "revelação progressiva" (Hebreus 1:1–2) ensina que:',
        options: [
          'O Antigo Testamento contradiz o Novo Testamento em suas promessas.',
          'Deus revelou seu plano redentor de modo gradual, da promessa em Gênesis 3:15 às alianças e profetas, até a plenitude em Cristo.',
          'A revelação bíblica permanece incompleta e aguarda novos livros canônicos.',
          'Apenas os escritos posteriores ao século IV possuem valor doutrinário.'
        ],
        correctIndex: 1,
        rationale: 'Hebreus 1:1–2 demonstra a unidade progressiva da revelação divina que culmina no Filho.'
      },
      {
        prompt: '8. Como a Teologia Bíblica e a Teologia Sistemática se relacionam no estudo cristológico?',
        options: [
          'São disciplinas inimigas que se anulam mutuamente.',
          'São complementares: a Teologia Bíblica traça o desdobramento histórico da revelação, e a Sistemática sintetiza o ensino integral das Escrituras.',
          'A Teologia Sistemática dispensa a exegese dos textos bíblicos.',
          'A Teologia Bíblica limita-se a traduzir credos medievais.'
        ],
        correctIndex: 1,
        rationale: 'A Teologia Bíblica fornece a progressão histórico-redentora sobre a qual a Teologia Sistemática formula sínteses coerentes.'
      },
      {
        prompt: '9. Reduzir Jesus Cristo apenas a um "grande mestre moral" ou "líder revolucionário" resulta em:',
        options: [
          'Enriquecimento da fé apostólica tradicional.',
          'Distorção cristológica que esvazia sua divindade, mediação salvífica e senhorio.',
          'Fidelidade plena ao testemunho dos quatro Evangelhos.',
          'Síntese fiel dos concílios ecumênicos.'
        ],
        correctIndex: 1,
        rationale: 'A apostila alerta contra respostas reducionistas que ignoram o testemunho bíblico sobre a divindade e a obra redentora de Jesus.'
      },
      {
        prompt: '10. Os pressupostos confessionais explícitos adotados pelo IVED nesta disciplina descrevem uma abordagem:',
        options: [
          'Agnóstica e exclusivamente sociológica.',
          'Evangélica, trinitária, cristocêntrica e fiel à autoridade das Escrituras.',
          'Eclética e sincrética sem compromisso com credos históricos.',
          'Meramente especulativa e desvinculada da vida da Igreja.'
        ],
        correctIndex: 1,
        rationale: 'O Módulo 1 define explicitamente a perspectiva trinitária, cristocêntrica e bíblico-confessional da Escola de Teologia.'
      }
    ]
  },
  {
    globalOrder: 2,
    title: 'Módulo 2 — A identidade de Jesus nos Evangelhos',
    workloadHours: 4,
    summary: 'Títulos cristológicos, testemunhos dos Evangelhos e confissão de Pedro em Mateus 16:13-19.',
    didacticContent: `## 1. O Retrato Complementar dos Quatro Evangelhos
Os Evangelhos Sinóticos (Mateus, Marcos e Lucas) e o Evangelho de João convergem na apresentação da identidade singular de Jesus de Nazaré. Cada evangelista destaca ângulos teológicos próprios sem romper a unidade do testemunho apostólico: Mateus enfatiza o Messias Rei prometido a Israel; Marcos realça o Servo poderoso em ação; Lucas evidencia o Salvador compassivo de todas as nações; e João revela o Verbo eterno encarnado, Filho unigênito do Pai.

## 2. Principais Títulos Cristológicos nos Evangelhos
- **Cristo / Messias (Christós / Mashiach):** o Ungido de Deus como Profeta, Sacerdote e Rei, cumprimento das expectativas pactuais de Israel.
- **Filho do Homem:** título predileto nos lábios de Jesus. Longe de negar sua divindade, ecoa Daniel 7:13–14, designando a figura celestial que recebe domínio eterno, ao mesmo tempo em que assume a humilhação vicária do Servo (Mc 10:45).
- **Filho de Deus:** expressa não apenas filiação messiânica, mas comunhão única e ontológica com o Pai (Mt 11:27; Jo 5:18; Jo 10:30).
- **Senhor (Kyrios):** título que traduz o nome pactual de Deus (YHWH) na Septuaginta e atribui a Jesus soberania divina, adoração e autoridade sobre a criação, a lei e o perdão dos pecados.

## 3. Análise de Mateus 16:13–19
Em Cesareia de Filipe, diante das opiniões populares insuficientes ("João Batista", "Elias", "Jeremias"), Pedro confessa por revelação do Pai: "Tu és o Cristo, o Filho do Deus vivo". Na sequência, Jesus distingue *Pétros* (Pedro) e *pétra* (a rocha da confissão apostólica fundada em Cristo) e promete edificar sua *ekklesía* (Igreja), contra a qual as portas do inferno não prevalecerão.`,
    examTitle: 'Avaliação do Módulo 2 — A identidade de Jesus nos Evangelhos',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 2.',
    questions: [
      {
        prompt: '1. Qual é a relação teológica correta entre os Evangelhos Sinóticos e o Evangelho de João?',
        options: [
          'João inventou a divindade de Jesus ausente nos Sinóticos.',
          'São testemunhos complementares: os Sinóticos já pressupõem a autoridade divina de Jesus que João explicita com ênfase teológica.',
          'Os Sinóticos descrevem apenas um profeta humano sem milagres.',
          'João rejeita a humanidade histórica de Jesus.'
        ],
        correctIndex: 1,
        rationale: 'Tanto os Sinóticos (ex.: Mt 11:27; Mc 2:5–10) quanto João (Jo 1:1–14) testificam plenamente a identidade divino-humana de Jesus.'
      },
      {
        prompt: '2. O termo grego "Christós" (hebraico "Mashiach") significa literalmente:',
        options: [
          'Filósofo errante.',
          'O Ungido, designando o cumprimento dos ofícios de Profeta, Sacerdote e Rei.',
          'Governador militar da Judeia.',
          'Sacerdote exclusivo da tribo de Levi.'
        ],
        correctIndex: 1,
        rationale: 'Cristo significa "Ungido" e concentra a plenitude da expectativa messiânica bíblica.'
      },
      {
        prompt: '3. Ao usar o título "Filho do Homem", Jesus estabelece diálogo direto com qual profecia do Antigo Testamento?',
        options: [
          'Daniel 7:13–14, que apresenta uma figura celestial recebendo reino eterno.',
          'Provérbios 31, sobre a sabedoria prática.',
          'Ester 4, sobre o livramento na Pérsia.',
          'Rute 2, sobre o resgatador.'
        ],
        correctIndex: 0,
        rationale: 'Daniel 7:13–14 retrata o "Filho do Homem" vindo com as nuvens do céu e recebendo domínio universal e eterno.'
      },
      {
        prompt: '4. Nos Evangelhos, o perdão de pecados pronunciado diretamente por Jesus (como em Marcos 2:5–12) demonstra:',
        options: [
          'Que Jesus exercia autoridade divina exclusiva de Deus.',
          'Um equívoco pastoral corrigido pelos escribas.',
          'Que o pecado não exigia expiação.',
          'Uma prerrogativa comum a qualquer rabino da Galileia.'
        ],
        correctIndex: 0,
        rationale: 'Os escribas reconheceram corretamente que só Deus perdoa pecados; Jesus confirmou sua autoridade divina curando o paralítico.'
      },
      {
        prompt: '5. A aplicação do título "Kyrios" (Senhor) a Jesus no Novo Testamento tem profundo peso teológico porque:',
        options: [
          'Era apenas uma saudação educada sem conotação espiritual.',
          'Na Septuaginta (LXX), "Kyrios" traduz o nome sagrado de Deus (YHWH).',
          'Indicava submissão ao culto imperial romano.',
          'Restringia a autoridade de Jesus ao território da Galileia.'
        ],
        correctIndex: 1,
        rationale: 'Ao confessar Jesus como Kyrios (Rm 10:9; Fp 2:11), a Igreja primitiva lhe atribui a soberania e a honra próprias de YHWH.'
      },
      {
        prompt: '6. Em Mateus 16:17, Jesus afirma que Pedro compreendeu sua verdadeira identidade por meio de:',
        options: [
          'Pesquisa filosófica realizada em Jerusalém.',
          'Consenso político da maioria popular.',
          'Revelação direta do Pai celestial ("não to revelou carne e sangue, mas meu Pai").',
          'Tradição secreta dos saduceus.'
        ],
        correctIndex: 2,
        rationale: 'A confissão cristológica verdadeira resulta da ação reveladora de Deus Pai, não de mera especulação humana.'
      },
      {
        prompt: '7. Na confissão de Pedro em Mateus 16:16, a combinação "o Cristo, o Filho do Deus vivo" une:',
        options: [
          'A função messiânica prometida a Israel e a filiação divina singular e eterna de Jesus.',
          'Duas figuras históricas distintas que atuaram em séculos diferentes.',
          'Um título exclusivamente político e um elogio literário.',
          'Apenas a linhagem davídica sem relação com a divindade.'
        ],
        correctIndex: 0,
        rationale: 'Pedro afirma simultaneamente o ofício messiânico ("Cristo") e a natureza filial divina ("Filho do Deus vivo").'
      },
      {
        prompt: '8. Qual ênfase teológica distingue especialmente a abertura do Evangelho de João (Jo 1:1–18)?',
        options: [
          'A genealogia a partir de Abraão em ordem descendente.',
          'A preexistência eterna do Logos (Verbo) que era Deus e se fez carne habitando entre nós.',
          'A lista de impostos pagos em Cafarnaum.',
          'A descrição detalhada da arquitetura do templo de Herodes.'
        ],
        correctIndex: 1,
        rationale: 'O Prólogo joanino declara expressamente a eternidade, a divindade pessoal e a encarnação real do Verbo.'
      },
      {
        prompt: '9. Nas declarações "Eu Sou" (Egô Eimi) do Evangelho de João (como Jo 8:58), Jesus:',
        options: [
          'Negava sua existência anterior ao nascimento em Belém.',
          'Evocava a auto-revelação divina de Êxodo 3:14, reivindicando identidade e eternidade divinas.',
          'Apresentava-se apenas como continuador de Moisés sem autoridade própria.',
          'Usava uma figura poética sem implicação doutrinária.'
        ],
        correctIndex: 1,
        rationale: '"Antes que Abraão existisse, EU SOU" (Jo 8:58) levou os ouvintes a reconhecerem uma reivindicação direta de divindade.'
      },
      {
        prompt: '10. Qual significado possui a promessa de Jesus "as portas do inferno (Hades) não prevalecerão contra ela" (Mt 16:18)?',
        options: [
          'Que a morte e os poderes espirituais hostis jamais destruirão a Igreja edificada sobre Cristo.',
          'Que os cristãos estarão isentos de perseguições ou sofrimentos históricos.',
          'Que a Igreja possui poder político para dominar governos seculares.',
          'Que não é necessário discernimento doutrinário na comunidade cristã.'
        ],
        correctIndex: 0,
        rationale: 'Em Cristo, vencedor da morte, a Igreja possui vitalidade invencível diante do Hades e das forças opositoras.'
      }
    ]
  },
  {
    globalOrder: 3,
    title: 'Módulo 3 — Cristo nas Escrituras: promessa e cumprimento',
    workloadHours: 4,
    summary: 'Expectativas messiânicas, relação entre Antigo e Novo Testamento e leitura dos textos em seu contexto.',
    didacticContent: `## 1. Unidade Pactual entre Antigo e Novo Testamento
Em Lucas 24:27 e 44, o próprio Cristo ressurreto demonstra que "tudo o que estava escrito na Lei de Moisés, nos Profetas e nos Salmos" apontava para Ele. O Antigo e o Novo Testamento formam uma única história redentora estruturada no eixo **Promessa → Preparação → Cumprimento**.

## 2. Eixos Messiânicos Progressivos
- **Protoevangelho (Gênesis 3:15):** a primeira promessa da vitória do descendente da mulher sobre a serpente.
- **Aliança Abraâmica (Gênesis 12:1–3):** bênção estendida a todas as famílias da terra por meio da descendência prometida (Gl 3:16).
- **Aliança Davídica (2 Samuel 7:12–16):** promessa de um trono eterno e de um Rei justo cuja dinastia não terá fim.
- **Cânticos do Servo Sofredor (Isaías 52:13–53:12):** o paradoxo messiânico do Rei que triunfa mediante sofrimento vicário, carregando as iniquidades do povo.

## 3. Leitura Contextual e Cumprimento Pleno
Ler os textos messiânicos em seu contexto imediato evita anacronismos: cada oráculo teve significado real para os contemporâneos de Israel, ao mesmo tempo em que apontava, pela inspiração profética, para uma consumação que ultrapassava os reis e sacerdotes humanos. Em Cristo, as sombras sacrificiais, o sacerdócio levítico e o templo encontram seu cumprimento definitivo (Hebreus 8–10).`,
    examTitle: 'Avaliação do Módulo 3 — Cristo nas Escrituras: promessa e cumprimento',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 3.',
    questions: [
      {
        prompt: '1. Segundo Lucas 24:27 e 44, qual chave hermenêutica o próprio Jesus ensinou aos discípulos para compreender o Antigo Testamento?',
        options: [
          'Ler o Antigo Testamento apenas como manual de história civil antiga.',
          'Reconhecer que a Lei, os Profetas e os Salmos convergem testemunhando acerca de Cristo (sofrimento e glória).',
          'Descartar o Antigo Testamento após a ressurreição.',
          'Interpretar apenas os Salmos excluindo os livros históricos.'
        ],
        correctIndex: 1,
        rationale: 'No caminho de Emaús, Jesus expôs em todas as Escrituras o que a seu respeito constava.'
      },
      {
        prompt: '2. Por que Gênesis 3:15 é tradicionalmente denominado "Protoevangelho"?',
        options: [
          'Porque registra a fundação de Jerusalém.',
          'Porque contém o primeiro anúncio da redenção por meio da vitória do descendente da mulher sobre a serpente.',
          'Porque foi escrito originalmente em grego koiné.',
          'Porque institui os dez mandamentos.'
        ],
        correctIndex: 1,
        rationale: 'Logo após a Queda, Deus promete o esmagamento da cabeça da serpente pelo descendente da mulher.'
      },
      {
        prompt: '3. Na Aliança Abraâmica (Gênesis 12:3; Gálatas 3:16), a promessa de bênção para todas as famílias da terra cumpre-se ultimamente:',
        options: [
          'Na expansão militar do império persa.',
          'Em Jesus Cristo, o descendente singular no qual judeus e gentios são abençoados pela fé.',
          'Apenas na prosperidade agrícola de Canaã.',
          'Na observância exclusiva de ritos cerimoniais.'
        ],
        correctIndex: 1,
        rationale: 'Paulo em Gálatas 3:16 identifica Cristo como o Descendente em quem se cumpre a promessa universal feita a Abraão.'
      },
      {
        prompt: '4. Qual promessa estruturante da Aliança Davídica (2 Samuel 7:12–16) aponta diretamente para o reinado de Cristo?',
        options: [
          'A construção de um exército naval permanente.',
          'O estabelecimento de um trono e reino perpétuos na descendência de Davi.',
          'A transferência da capital para Babilônia.',
          'A abolição definitiva do ofício real em Israel.'
        ],
        correctIndex: 1,
        rationale: 'O anjo Gabriel em Lucas 1:32–33 conecta expressamente o reinado eterno de Jesus ao trono de Davi.'
      },
      {
        prompt: '5. A grande contribuição profética de Isaías 53 para a Cristologia consiste em revelar que o Messias:',
        options: [
          'Alcançaria vitória política evitando qualquer sofrimento.',
          'Triunfaria como Servo Sofredor, traspassado pelas nossas transgressões para justificar a muitos.',
          'Seria um rei exclusivamente terreno sem missão expiatória.',
          'Rejeitaria o papel de intercessor pelos pecadores.'
        ],
        correctIndex: 1,
        rationale: 'Isaías 53 integra realeza e sofrimento vicário, cumprindo-se na paixão redentora de Cristo.'
      },
      {
        prompt: '6. Como a Carta aos Hebreus interpreta o sacerdócio levítico e os sacrifícios do Antigo Testamento diante de Cristo?',
        options: [
          'Como rituais eternos que precisam ser repetidos continuamente mesmo após a cruz.',
          'Como sombras e figuras pedagógicas que encontram substância e cumprimento único e suficiente em Cristo.',
          'Como práticas pagãs sem qualquer origem divina.',
          'Como normas superiores ao sacrifício do Calvário.'
        ],
        correctIndex: 1,
        rationale: 'Hebreus 10:1–14 ensina que os antigos sacrifícios eram sombra dos bens vindouros, consumados na oferta única de Jesus.'
      },
      {
        prompt: '7. Ler um texto profético messiânico "em seu contexto" exige do estudante:',
        options: [
          'Ignorar a situação histórica dos destinatários originais de Israel.',
          'Compreender o sentido histórico imediato no livro bíblico e discernir sua ampliação legítima no plano progressivo de Deus.',
          'Substituir o sentido do texto por previsões jornalísticas atuais.',
          'Desvincular o Antigo Testamento de qualquer leitura teológica.'
        ],
        correctIndex: 1,
        rationale: 'A boa exegese honra o horizonte histórico original sem negar a dimensão profético-messiânica do cânon.'
      },
      {
        prompt: '8. Em João 5:39, Jesus repreende os líderes religiosos afirmando que as Escrituras:',
        options: [
          'São suficientes apenas para debates acadêmicos.',
          'São elas mesmas que testificam a respeito dEle.',
          'Não possuem conexão com a vida eterna.',
          'Deveriam ser substituídas pela tradição oral dos anciãos.'
        ],
        correctIndex: 1,
        rationale: 'Jesus declara que toda a Escritura converge para Ele como fonte de vida.'
      },
      {
        prompt: '9. A expectativa de um "Profeta semelhante a Moisés" (Deuteronômio 18:15–18) encontra cumprimento definitivo:',
        options: [
          'Em nenhum personagem do Novo Testamento.',
          'Em Jesus Cristo, o Mediador perfeito da Nova Aliança que fala a palavra definitiva de Deus (At 3:22).',
          'Apenas em João Batista como último profeta da Nova Aliança.',
          'Nos imperadores romanos convertidos no século IV.'
        ],
        correctIndex: 1,
        rationale: 'Atos 3:22–23 e Hebreus 1:1–2 aplicam Dt 18 diretamente a Cristo.'
      },
      {
        prompt: '10. Qual princípio resume corretamente a relação entre promessa e cumprimento nas Escrituras?',
        options: [
          'Continuidade orgânica e superação gloriosa em Cristo (não ruptura nem mera repetição).',
          'Oposição irreconciliável entre o Deus do AT e o Deus do NT.',
          'Igualdade absoluta entre ritos cerimoniais e a Nova Aliança sem transformação.',
          'Independência total dos Evangelhos em relação aos profetas.'
        ],
        correctIndex: 0,
        rationale: 'Há continuidade pactual (um só plano de salvação) e plenitude consumadora na pessoa e obra de Jesus.'
      }
    ]
  },
  {
    globalOrder: 4,
    title: 'Módulo 4 — A pessoa de Cristo: divindade e humanidade',
    workloadHours: 5,
    summary: 'Encarnação, natureza divina e humana, controvérsias cristológicas e formulações históricas da Igreja.',
    didacticContent: `## 1. A Encarnação do Verbo Eterno
"No princípio era o Verbo... e o Verbo se fez carne e habitou entre nós" (João 1:1, 14). A encarnação não significou que o Filho deixou de ser Deus, mas que a segunda Pessoa da Trindade assumiu integralmente uma natureza humana real — corpo e alma racional — sem pecado, nascendo da virgem Maria por obra do Espírito Santo (Lc 1:35; Fp 2:5–8).

## 2. Verdadeira Divindade e Verdadeira Humanidade
A ortodoxia bíblica sustenta simultaneamente duas verdades essenciais à salvação:
- **Verdadeira Divindade:** Cristo possui todos os atributos divinos (eternidade, onipotência, onisciência, imutabilidade), recebe adoração e realiza a obra que só Deus pode realizar: perdoar pecados e dar vida eterna (Cl 2:9; Tt 2:13).
- **Verdadeira Humanidade:** Jesus nasceu, cresceu, sentiu fome, sede, cansaço, compaixão, angústia e morreu fisicamente na cruz (Hb 2:14–18; Hb 4:15). Sua humanidade é impecável (sem pecado), capacitando-o a representar os seres humanos como último Adão e Sumo Sacerdote compassivo.

## 3. Controvérsias e União Hipostática
Para proteger esse mistério bíblico, a Igreja confrontou quatro erros principais:
- **Docetismo:** negava a humanidade real de Cristo (apenas aparência física).
- **Ebionismo / Arianismo:** negavam sua divindade eterna, reduzindo-o a homem adotado ou primeira criatura.
- **Apolinarismo:** negava que Jesus possuísse mente/alma humana completa.
- **Nestorianismo e Eutiquianismo:** ou dividiam Cristo em duas pessoas (Nestório), ou fundiam as naturezas anulando a integridade humana (Êutiques).

A **União Hipostática** expressa que em Jesus Cristo subsistem duas naturezas completas — divina e humana — em uma única Pessoa divina, sem confusão, sem mudança, sem divisão e sem separação.`,
    bonusAttachment: {
      title: 'Quadro Comparativo Escriba — Heresias Cristológicas vs. Ortodoxia Bíblica (Módulo 4)',
      type: 'Texto Teológico',
      url: APOSTILA_MOD1_URL
    },
    examTitle: 'Avaliação do Módulo 4 — A pessoa de Cristo: divindade e humanidade',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 4.',
    questions: [
      {
        prompt: '1. O que ensina a doutrina bíblica da Encarnação (João 1:14; Filipenses 2:6–7)?',
        options: [
          'Que o Filho perdeu sua natureza divina ao nascer em Belém.',
          'Que o Filho eterno assumiu uma natureza humana verdadeira sem deixar de ser plenamente Deus.',
          'Que um homem comum foi promovido a Deus após o batismo.',
          'Que Deus apenas se disfarçou temporariamente de humano.'
        ],
        correctIndex: 1,
        rationale: 'A encarnação é assunção da humanidade (adição de natureza humana), não subtração da divindade eterna.'
      },
      {
        prompt: '2. Na teologia paulina de Filipenses 2:7 ("esvaziou-se a si mesmo" — kenosis), o esvaziamento de Cristo significa:',
        options: [
          'Renúncia à onipotência e à essência divina.',
          'Ocultamento voluntário de sua glória majestática e assunção da condição de servo até a morte de cruz.',
          'Abandono da condição de Filho da Trindade.',
          'Transformação da divindade em carne mortal.'
        ],
        correctIndex: 1,
        rationale: 'Cristo não esvaziou a si mesmo subtraindo atributos divinos, mas assumindo a forma de servo em profunda humilhação.'
      },
      {
        prompt: '3. Por que era teologicamente indispensável que o Mediador fosse verdadeiro homem (Hebreus 2:14–17)?',
        options: [
          'Para poder representar a humanidade sob a Lei, compadecer-se de nossas fraquezas e morrer como sacrifício pelos pecados humanos.',
          'Para adquirir sabedoria divina que antes não possuía.',
          'Porque Deus não poderia criar o universo sem corpo físico.',
          'Para evitar qualquer vínculo com a descendência de Abraão.'
        ],
        correctIndex: 0,
        rationale: 'Somente quem partilha da carne e do sangue humanos pode atuar como representante pactual e sacrifício substitutivo pelos homens.'
      },
      {
        prompt: '4. Por que era igualmente indispensável que o Mediador fosse verdadeiro Deus?',
        options: [
          'Para obter influência política sobre o Império Romano.',
          'Para que sua obediência e sacrifício tivessem valor infinito, capazes de vencer o pecado e a morte e reconciliar a humanidade com Deus.',
          'Para dispensar a necessidade de sua humanidade física.',
          'Para anular as promessas do Antigo Testamento.'
        ],
        correctIndex: 1,
        rationale: 'Nenhuma mera criatura poderia suportar o peso da justiça divina e conferir mérito salvífico eterno à expiação.'
      },
      {
        prompt: '5. O erro histórico conhecido como "Docetismo" afirmava que:',
        options: [
          'Jesus era apenas um mestre judeu sem divindade.',
          'O corpo físico e os sofrimentos de Jesus eram apenas aparentes, negando sua humanidade real.',
          'Havia duas pessoas separadas dentro de Jesus.',
          'O Espírito Santo substituiu a mente humana de Cristo.'
        ],
        correctIndex: 1,
        rationale: 'Do grego dokein ("parecer"), o docetismo negava a realidade da carne de Cristo (combatido em 1 Jo 4:2–3).'
      },
      {
        prompt: '6. Qual heresia do século IV sustentava que o Filho foi a primeira criatura feita do nada ("houve um tempo em que Ele não existia")?',
        options: [
          'Arianismo.',
          'Docetismo.',
          'Monotelismo.',
          'Adocionismo.'
        ],
        correctIndex: 0,
        rationale: 'Ário negava a eternidade e a consubstancialidade do Filho com o Pai, reduzindo-o a criatura excelsa.'
      },
      {
        prompt: '7. O que significa o termo teológico "União Hipostática"?',
        options: [
          'A mistura química entre divindade e humanidade gerando uma terceira natureza.',
          'A união das duas naturezas completas — divina e humana — na única Pessoa eterna do Filho de Deus.',
          'A separação de Cristo em dois sujeitos autônomos.',
          'A substituição da alma humana de Jesus pelo Logos.'
        ],
        correctIndex: 1,
        rationale: 'Hipóstase refere-se à Pessoa única de Cristo na qual subsistem integralmente as duas naturezas.'
      },
      {
        prompt: '8. Segundo Hebreus 4:15, qual característica distingue a humanidade de Jesus da humanidade caída?',
        options: [
          'Ele nunca experimentou tentações ou emoções humanas.',
          'Ele foi tentado em todas as coisas à nossa semelhança, porém sem pecado.',
          'Ele possuía um corpo etéreo imune à dor física.',
          'Ele não tinha necessidade de orar ao Pai.'
        ],
        correctIndex: 1,
        rationale: 'Cristo assumiu humanidade plena e impecável; sua santidade pessoal tornou-o Cordeiro sem mácula.'
      },
      {
        prompt: '9. O erro nestoriano caracterizou-se historicamente por:',
        options: [
          'Negar que Jesus teve nascimento humano.',
          'Fragmentar Cristo de tal modo a sugerir quase duas pessoas distintas (divina e humana) apenas moralmente associadas.',
          'Fundir as naturezas até absorver a humanidade na divindade.',
          'Negar a existência do Espírito Santo.'
        ],
        correctIndex: 1,
        rationale: 'Contra o divisionismo atribuído a Nestório, a Igreja afirmou a unidade pessoal do Filho encarnado (Theotokos).'
      },
      {
        prompt: '10. Qual passagem afirma explicitamente que "em Cristo habita corporalmente toda a plenitude da divindade"?',
        options: [
          'Colossenses 2:9.',
          'Tiago 1:17.',
          'Filemom 1:8.',
          'Judas 1:3.'
        ],
        correctIndex: 0,
        rationale: 'Colossenses 2:9 é uma das formulações paulinas mais diretas sobre a plenitude divina encarnada em Cristo.'
      }
    ]
  },
  {
    globalOrder: 5,
    title: 'Módulo 5 — A obra de Cristo',
    workloadHours: 4,
    summary: 'Ensinamentos, ministério, obediência, morte e significados teológicos da obra redentora.',
    didacticContent: `## 1. O Tríplice Ofício de Cristo (*Munus Triplex*)
Como único Mediador entre Deus e os homens (1 Tm 2:5), Cristo exerce plenamente os três ofícios ungidos do Antigo Testamento:
1. **Profeta:** revela plenamente a vontade e o caráter de Deus por suas palavras, sinais e por ser Ele próprio a Palavra viva (Dt 18:15; Hb 1:1–2).
2. **Sacerdote:** oferece a si mesmo como sacrifício perfeito e sem mácula (Hb 9:14) e intercede continuamente pelo seu povo.
3. **Rei:** governa seu Reino espiritual com justiça, subjuga os inimigos espirituais e consumará toda a criação.

## 2. Obediência Ativa e Obediência Passiva
A obra salvífica de Cristo abrange toda a sua vida terrena:
- **Obediência Ativa:** cumprimento perfeito e voluntário de toda a Lei de Deus em nosso favor, cumprindo a justiça exigida pela aliança (Rm 5:19; Gl 4:4–5).
- **Obediência Passiva:** submissão voluntária ao sofrimento, maldição vicária e morte na cruz, pagando a penalidade devida aos nossos pecados (Fp 2:8; 1 Pe 2:24).

## 3. Significados Teológicos da Cruz (Expiação)
O Novo Testamento descreve a riqueza da cruz por meio de conceitos complementares:
- **Substituição Penal:** Cristo tomou o nosso lugar sob o juízo justo contra o pecado (Is 53:5; 2 Co 5:21).
- **Propiciação:** satisfação da justa ira santa de Deus (Rm 3:25; 1 Jo 2:2).
- **Redenção:** resgate pago pelo sangue de Cristo para libertar o pecador da escravidão do pecado (Mc 10:45; Ef 1:7).
- **Reconciliação:** remoção da inimizade e restauração da paz entre Deus e os homens (Rm 5:10; 2 Co 5:18–19).`,
    examTitle: 'Avaliação do Módulo 5 — A obra de Cristo',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 5.',
    questions: [
      {
        prompt: '1. Na teologia cristã clássica, quais são os três ofícios (*munus triplex*) exercidos por Jesus como Mediador?',
        options: [
          'Juiz civil, escriba e ancião.',
          'Profeta, Sacerdote e Rei.',
          'Apóstolo, bispo e diácono.',
          'Legislador, filósofo e mártir.'
        ],
        correctIndex: 1,
        rationale: 'Cristo unifica e consuma os três ofícios ungidos de Israel: Profeta, Sacerdote e Rei.'
      },
      {
        prompt: '2. Como Cristo exerce o ofício de Profeta por excelência?',
        options: [
          'Apenas prevendo datas do fim do mundo.',
          'Revelando plenamente o Pai por seu ensino, suas obras e sua própria pessoa como Palavra encarnada.',
          'Repetindo leis humanas farisaicas.',
          'Limitando sua mensagem aos sacerdotes do templo.'
        ],
        correctIndex: 1,
        rationale: 'Em Cristo, o mensageiro e a própria revelação de Deus convergem em plenitude (Jo 1:18; Hb 1:2).'
      },
      {
        prompt: '3. O que diferencia a "obediência ativa" da "obediência passiva" de Cristo?',
        options: [
          'A ativa refere-se à sua vida de cumprimento perfeito da Lei em nosso favor; a passiva, à sua entrega voluntária ao sofrimento e à morte de cruz.',
          'A ativa ocorreu antes da criação e a passiva apenas após a ascensão.',
          'A passiva significa que Jesus foi forçado contra sua vontade a morrer.',
          'Ambas referem-se apenas aos milagres realizados na Galileia.'
        ],
        correctIndex: 0,
        rationale: 'Ambas compõem a única justiça salvífica imputada ao crente: vida sem pecado + morte vicária.'
      },
      {
        prompt: '4. No contexto da cruz (Romanos 3:25; 1 João 2:2), o conceito bíblico de "propiciação" significa:',
        options: [
          'Que o sacrifício de Cristo aplaca e satisfaz plenamente a justa ira santa de Deus contra o pecado.',
          'Um mero exemplo emocional destinado apenas a comover os homens.',
          'Que Deus decidiu ignorar sua própria justiça sem punir o pecado.',
          'A compra de favores religiosos por obras humanas.'
        ],
        correctIndex: 0,
        rationale: 'Propiciação refere-se diretamente à satisfação da justiça e ira santa de Deus no sacrifício substitutivo de Cristo.'
      },
      {
        prompt: '5. Qual conceito bíblico destaca que a morte de Cristo pagou o preço de resgate para libertar pecadores da escravidão do pecado?',
        options: [
          'Redenção (agorazō / lytrosis).',
          'Alegorização.',
          'Adocionismo.',
          'Sincretismo.'
        ],
        correctIndex: 0,
        rationale: 'Redenção (Mc 10:45; Ef 1:7) enfatiza a libertação mediante o preço pago pelo sangue de Cristo.'
      },
      {
        prompt: '6. Em 2 Coríntios 5:21 ("Àquele que não conheceu pecado, Deus o fez pecado por nós"), Paulo expressa:',
        options: [
          'Que Jesus cometeu pecados secretos ao longo do ministério.',
          'A dupla imputação na substituição vicária: nossos pecados atribuídos a Cristo, e sua justiça atribuída aos crentes.',
          'Que o pecado é apenas uma ilusão psicológica.',
          'Que a morte de Cristo foi um acidente político inesperado.'
        ],
        correctIndex: 1,
        rationale: 'Trata-se do coração da substituição penal: Cristo tratado como culpado em nosso lugar para que sejamos feitos justiça de Deus nEle.'
      },
      {
        prompt: '7. Qual passagem dos Evangelhos apresenta a declaração explícita de Jesus sobre o propósito vicário de sua vinda ("dar a sua vida em resgate por muitos")?',
        options: [
          'Marcos 10:45.',
          'Mateus 1:1.',
          'Lucas 2:1.',
          'João 2:4.'
        ],
        correctIndex: 0,
        rationale: 'Em Marcos 10:45, Jesus define sua missão como serviço sacrificial e resgate (lytron) em lugar de muitos.'
      },
      {
        prompt: '8. Qual é a relação entre os sinais/milagres do ministério terreno de Jesus e o Reino de Deus?',
        options: [
          'Eram espetáculos isolados para atrair fama pessoal.',
          'Eram sinais inaugurais do Reino, demonstrando poder sobre a doença, a natureza, os demônios e a morte.',
          'Eram ilusões alegóricas sem ocorrência real.',
          'Destinavam-se apenas a confirmar a lei de Roma.'
        ],
        correctIndex: 1,
        rationale: 'Os milagres autenticavam a pessoa de Jesus e manifestavam a irrupção do Reino redentor de Deus.'
      },
      {
        prompt: '9. A "reconciliação" operada na cruz (2 Coríntios 5:18–19; Romanos 5:10) consiste em:',
        options: [
          'Uma iniciativa humana para conquistar o perdão por méritos próprios.',
          'Uma obra graciosa de Deus em Cristo que remove a inimizade do pecado e restaura a paz com Ele.',
          'Uma trégua temporária entre povos vizinhos.',
          'A suspensão definitiva do juízo ético.'
        ],
        correctIndex: 1,
        rationale: 'Deus mesmo tomou a iniciativa de reconciliar consigo o mundo em Cristo, não lhes imputando seus pecados.'
      },
      {
        prompt: '10. Por que o sacrifício sacerdotal de Cristo é único e irrepetível segundo Hebreus 9:26–28?',
        options: [
          'Porque sua oferta perfeita consumou definitivamente a purificação dos pecados de uma vez por todas.',
          'Porque foi realizado no templo de Herodes por sacerdotes levitas.',
          'Porque exige sacrifícios sangrentos anuais para manter sua validade.',
          'Porque não abrange pecados futuros.'
        ],
        correctIndex: 0,
        rationale: '"De uma vez por todas" (ephapax) expressa a suficiência absoluta e irrepetível da cruz de Cristo.'
      }
    ]
  },
  {
    globalOrder: 6,
    title: 'Módulo 6 — Ressurreição, exaltação e senhorio',
    workloadHours: 4,
    summary: 'Testemunhos bíblicos da ressurreição, exaltação, intercessão e esperança cristã.',
    didacticContent: `## 1. A Historicidade e Centralidade da Ressurreição Corporal
A ressurreição de Jesus ao terceiro dia não é metáfora espiritualizada, mas evento histórico corporal atestado pelo túmulo vazio e pelas múltiplas aparições registradas no credo primitivo de 1 Coríntios 15:3–8. Para Paulo, "se Cristo não ressuscitou, é vã a nossa pregação e vã a nossa fé" (1 Co 15:14). A ressurreição vindica a inocência de Jesus, confirma a aceitação do sacrifício da cruz pelo Pai (Rm 4:25) e inaugura a nova criação como "primícias dos que dormem".

## 2. Ascensão e Sessão à Destra do Pai
Quarenta dias após a ressurreição, Cristo ascendeu corporalmente aos céus (At 1:9–11) e assentou-se à destra da Majestade nas alturas (Hb 1:3; Fp 2:9–11). Essa entronização real marca o início de sua exaltação gloriosa, conferindo-lhe o Nome acima de todo nome e submetendo-lhe todos os principados e potestades (Ef 1:20–22).

## 3. Intercessão Sacerdotal e Esperança Cristã
À destra do Pai, o Cristo exaltado não está inativo: Ele vive sempre para interceder pelos seus (Hb 7:25; Rm 8:34), garantindo nossa perseverança e enviando o Espírito Santo sobre a Igreja (At 2:33). Sua glorificação fundamenta a esperança cristã segura: o mesmo Jesus que subiu aos céus voltará pessoal e visivelmente para julgar os vivos e os mortos, ressuscitar os corpos dos remidos e consumar o novo céu e a nova terra.`,
    examTitle: 'Avaliação do Módulo 6 — Ressurreição, exaltação e senhorio',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 6.',
    questions: [
      {
        prompt: '1. Conforme 1 Coríntios 15:14–17, qual seria a consequência direta se Cristo não tivesse ressuscitado corporalmente?',
        options: [
          'A fé cristã permaneceria intacta apenas como filosofia ética.',
          'A pregação e a fé seriam vãs e os crentes ainda permaneceriam em seus pecados.',
          'O Antigo Testamento perderia apenas seu valor literário.',
          'Apenas os apóstolos precisariam ajustar seu método missionário.'
        ],
        correctIndex: 1,
        rationale: 'Paulo vincula de modo absoluto a eficácia da fé e da justificação à ressurreição real e histórica de Cristo.'
      },
      {
        prompt: '2. Qual evidência combinada sustenta o testemunho bíblico da ressurreição de Jesus?',
        options: [
          'Apenas sonhos individuais de seguidores séculos depois.',
          'O túmulo vazio, as aparições corporais a testemunhas (inclusive a mais de quinhentos irmãos) e a transformação radical dos apóstolos.',
          'O desaparecimento dos escritos evangélicos no século I.',
          'A aprovação oficial do Sinédrio em Jerusalém.'
        ],
        correctIndex: 1,
        rationale: 'Os Evangelhos e 1 Co 15:3–8 combinam túmulo vazio e aparições sensíveis e verificáveis a múltiplos testemunhos.'
      },
      {
        prompt: '3. O que significa afirmar que Cristo ressurreto é as "primícias dos que dormem" (1 Coríntios 15:20)?',
        options: [
          'Que Ele foi apenas um espírito sem corpo glorificado.',
          'Que sua ressurreição inaugura e garante a ressurreição corporal futura de todos os que lhe pertencem.',
          'Que ninguém mais ressuscitará no fim dos tempos.',
          'Que a morte física deixou de existir imediatamente na história presente.'
        ],
        correctIndex: 1,
        rationale: 'Na colheita bíblica, as primícias garantiam a colheita integral vindoura; assim Cristo garante a ressurreição dos crentes.'
      },
      {
        prompt: '4. Em Romanos 4:25 ("entregue por causa das nossas transgressões e ressuscitado por causa da nossa justificação"), a ressurreição funciona como:',
        options: [
          'Recibo público de Deus Pai confirmando que o sacrifício da cruz foi aceito para nossa justificação.',
          'Anulação da necessidade da morte na cruz.',
          'Substituição da fé pela observância ritual.',
          'Evento meramente privado sem impacto salvífico.'
        ],
        correctIndex: 0,
        rationale: 'A ressurreição declara que a dívida foi quitada e o Mediador foi publicamente justificado (1 Tm 3:16).'
      },
      {
        prompt: '5. A "Ascensão" de Cristo e sua "Sessão à destra do Pai" (Efésios 1:20–22) significam:',
        options: [
          'Que Jesus deixou de se interessar pela Igreja na terra.',
          'Sua entronização soberana como Rei e Cabeça da Igreja, acima de todo principado e poder.',
          'Que a natureza humana de Cristo foi dissolvida no espaço.',
          'Que o governo de Cristo é adiado apenas para o século XXII.'
        ],
        correctIndex: 1,
        rationale: 'Assentar-se à destra significa partilhar da soberania cósmica e governar ativamente em favor da Igreja.'
      },
      {
        prompt: '6. De acordo com Atos 2:33, qual dádiva decisiva Jesus exaltado derramou sobre a Igreja no Pentecostes?',
        options: [
          'O Espírito Santo prometido pelo Pai.',
          'Poder político sobre a Judeia.',
          'Imunidade contra tribulações.',
          'Novas tábuas de pedra.'
        ],
        correctIndex: 0,
        rationale: 'Exaltado à destra de Deus, Cristo recebeu do Pai a promessa do Espírito Santo e o derramou sobre os discípulos.'
      },
      {
        prompt: '7. Em Hebreus 7:25 e Romanos 8:34, o ministério contínuo de Cristo nos céus inclui:',
        options: [
          'Repetir sua morte crucificada diariamente.',
          'Interceder continuamente pelos salvos, sustentando sua segurança diante de Deus.',
          'Afastar-se dos crentes quando enfrentam tentações.',
          'Transferir sua mediação aos anjos.'
        ],
        correctIndex: 1,
        rationale: '"Vive sempre para interceder por eles": a presença do Filho glorificado é garantia perene da graça.'
      },
      {
        prompt: '8. Em Filipenses 2:9–11, a exaltação de Cristo culminará universalmente em:',
        options: [
          'Que todo joelho se dobre e toda língua confesse que Jesus Cristo é o Senhor, para glória de Deus Pai.',
          'Que cada cultura escolha um senhor diferente.',
          'Que o senhorio de Cristo permaneça oculto eternamente.',
          'Que o Pai deixe de ser glorificado.'
        ],
        correctIndex: 0,
        rationale: 'O cântico cristológico de Fp 2 aplica Is 45:23 a Jesus, proclamando seu senhorio universal.'
      },
      {
        prompt: '9. Como a doutrina da volta gloriosa de Cristo (Parusia) molda a esperança cristã?',
        options: [
          'Estimula o desleixo ético no presente.',
          'Alimenta vigilância, santidade, consolo diante do luto (1 Ts 4:13–18) e certeza da restauração final.',
          'Impede qualquer engajamento no serviço cristão.',
          'Sustenta datas secretas calculadas por especulação humana.'
        ],
        correctIndex: 1,
        rationale: 'A esperança bíblica une consolo escatológico, fidelidade ética e expectativa do retorno visível do Senhor.'
      },
      {
        prompt: '10. Qual afirmação sintetiza corretamente o senhorio presente de Cristo?',
        options: [
          'Jesus reina apenas nos corações individuais, sem autoridade sobre a criação.',
          'Jesus é Senhor tanto da Igreja quanto de toda a história e criação, conduzindo tudo à consumação final.',
          'O senhorio de Cristo depende da permissão dos poderes terrenos.',
          'Cristo abdicou de sua autoridade até o juízo final.'
        ],
        correctIndex: 1,
        rationale: 'Em Mt 28:18, o Ressurreto declara: "Toda a autoridade me foi dada no céu e na terra."'
      }
    ]
  },
  {
    globalOrder: 7,
    title: 'Módulo 7 — Cristologia na história da Igreja',
    workloadHours: 3,
    summary: 'Marcos históricos, concílios antigos e desenvolvimento das formulações cristológicas.',
    didacticContent: `## 1. Por que a Igreja Formulou Credos e Concílios?
Nos primeiros séculos, a Igreja não inventou novas doutrinas, mas foi desafiada por interpretações distorcidas (heresias) a definir com precisão filosófica e bíblica aquilo que as Escrituras sempre ensinaram sobre Jesus Cristo. Os credos ecumênicos funcionam como balizas hermenêuticas subordinadas à Bíblia (*norma normata*).

## 2. Principais Marcos Históricos
- **Concílio de Niceia (325 d.C.):** respondeu ao arianismo afirmando que o Filho é "Deus de Deus, Luz de Luz, gerado, não criado, consubstancial (*homoousios*) ao Pai".
- **Concílio de Constantinopla (381 d.C.):** reafirmou a fé nicena, condenou o apolinarismo (defendendo a humanidade plena com alma racional) e confessou a divindade plena do Espírito Santo.
- **Concílio de Éfeso (431 d.C.):** afirmou a unidade da Pessoa de Cristo contra o divisionismo atribuído a Nestório, legitimando o termo *Theotokos* ("portadora de Deus") para proteger a unidade pessoal do Verbo encarnado.
- **Concílio de Calcedônia (451 d.C.):** formulou a síntese clássica contra o eutiquianismo e o nestorianismo: um só e mesmo Cristo, perfeito na divindade e perfeito na humanidade, conhecido em duas naturezas **sem confusão, sem mudança, sem divisão e sem separação**.

## 3. Legado para a Tradição Cristã e Confessional
A Reforma Protestante do século XVI e as confissões evangélicas posteriores reafirmaram integralmente os quatro primeiros concílios ecumênicos como sínteses fiéis da cristologia bíblica, aplicando-as à centralidade da obra mediadora de Cristo (*Solus Christus*).`,
    bonusAttachment: {
      title: 'Linha do Tempo Escriba — Concílios de Niceia (325) a Calcedônia (451) (Módulo 7)',
      type: 'Slides',
      url: PROPOSTA_PDF_URL
    },
    examTitle: 'Avaliação do Módulo 7 — Cristologia na história da Igreja',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 7.',
    questions: [
      {
        prompt: '1. Qual foi a motivação principal dos primeiros concílios cristológicos da Igreja antiga?',
        options: [
          'Criar uma nova religião independente do Novo Testamento.',
          'Proteger e esclarecer a fé apostólica bíblica diante de desvios doutrinários (heresias) sobre quem Cristo é.',
          'Substituir os quatro Evangelhos por tratados gregos.',
          'Reduzir a importância da ressurreição na liturgia.'
        ],
        correctIndex: 1,
        rationale: 'Os concílios buscaram defender a fé recebida nas Escrituras contra leituras reducionistas ou contraditórias.'
      },
      {
        prompt: '2. O Concílio de Niceia (325 d.C.) destacou-se por combater o arianismo empregando qual termo-chave grego?',
        options: [
          'Homoousios (consubstancial, da mesma substância/essência do Pai).',
          'Kenosis.',
          'Sola Fide.',
          'Agnostós.'
        ],
        correctIndex: 0,
        rationale: 'Contra Ário, Niceia afirmou que o Filho é homoousios (da mesma essência) ao Pai, gerado e não criado.'
      },
      {
        prompt: '3. Qual teólogo destacou-se na defesa incansável da ortodoxia nicena contra o arianismo no século IV?',
        options: [
          'Atanásio de Alexandria.',
          'Pelágio.',
          'Marcion de Sinope.',
          'Celso.'
        ],
        correctIndex: 0,
        rationale: 'Atanásio defendeu que se o Filho não fosse plenamente Deus, não poderia salvar e redimir a humanidade.'
      },
      {
        prompt: '4. Qual erro cristológico o Primeiro Concílio de Constantinopla (381 d.C.) rejeitou ao afirmar que Cristo assumiu mente/alma humana completa?',
        options: [
          'Apolinarismo.',
          'Donatismo.',
          'Montanismo.',
          'Sabellianismo apenas.'
        ],
        correctIndex: 0,
        rationale: 'Apolinário negava que Jesus tivesse mente racional humana; os capadócios responderam que "o que não é assumido não é redimido".'
      },
      {
        prompt: '5. A máxima patrística "O que não é assumido não é redimido" (Gregório de Nazianzo) defende:',
        options: [
          'Que Cristo assumiu toda a natureza humana (corpo e alma) para poder salvá-la integralmente.',
          'Que o corpo humano não precisa de salvação.',
          'Que apenas a razão humana foi redimida, não o corpo.',
          'Que Cristo assumiu também o pecado pessoal.'
        ],
        correctIndex: 0,
        rationale: 'Esse princípio demonstra que a integridade da humanidade de Cristo é condição da redenção integral do ser humano.'
      },
      {
        prompt: '6. Qual era o objetivo cristológico do Concílio de Éfeso (431 d.C.) ao validar o título "Theotokos"?',
        options: [
          'Divinizar Maria acima da Trindade.',
          'Assegurar a unidade pessoal de Cristo desde a concepção, contra a ideia de duas pessoas separadas.',
          'Negar que Jesus teve nascimento humano real.',
          'Romper com o Credo Niceno.'
        ],
        correctIndex: 1,
        rationale: 'Theotokos ("portadora/mãe daquele que é Deus") foi um título cristológico para proteger a unidade do único Filho encarnado.'
      },
      {
        prompt: '7. Os quatro advérbios famosos da Definição de Calcedônia (451 d.C.) sobre a relação entre as duas naturezas de Cristo são:',
        options: [
          'Com mistura, com mudança, com separação e com hierarquia.',
          'Sem confusão, sem mudança, sem divisão e sem separação.',
          'Apenas espiritual, apenas simbólica, temporária e local.',
          'Oculta, mística, indefinida e alegórica.'
        ],
        correctIndex: 1,
        rationale: 'Os quatro advérbios equilibram a rejeição de Êutiques ("sem confusão, sem mudança") e de Nestório ("sem divisão, sem separação").'
      },
      {
        prompt: '8. Qual erro específico de Êutiques (monofisismo radical) foi condenado em Calcedônia?',
        options: [
          'Dizer que a natureza humana foi absorvida ou fundida na natureza divina como uma gota no oceano.',
          'Negar a existência histórica de Jesus de Nazaré.',
          'Defender duas pessoas totalmente desconectadas.',
          'Rejeitar o batismo nas águas.'
        ],
        correctIndex: 0,
        rationale: 'Calcedônia preservou a distinção permanente das duas naturezas sem absorção da humanidade.'
      },
      {
        prompt: '9. Na relação entre Escritura e Credos históricos da Igreja antiga, a postura evangélica confessional entende que os credos são:',
        options: [
          'Autoridade superior às Escrituras Sagradas.',
          'Sínteses históricas subordinadas à autoridade suprema da Bíblia (norma normata).',
          'Textos inúteis que devem ser ignorados pelos cristãos modernos.',
          'Livros acrescentados ao cânon do Novo Testamento.'
        ],
        correctIndex: 1,
        rationale: 'Somente a Escritura é norma normans; os credos de Niceia e Calcedônia são testemunhos históricos fiéis a ela subordinados.'
      },
      {
        prompt: '10. Como os Reformadores do século XVI (Lutero, Calvino e confissões reformadas) se posicionaram diante de Niceia e Calcedônia?',
        options: [
          'Rejeitaram totalmente a cristologia dos quatro primeiros concílios.',
          'Acolheram e reafirmaram integralmente a ortodoxia trinitária e cristológica de Niceia e Calcedônia.',
          'Adotaram o arianismo como doutrina oficial.',
          'Negaram a união hipostática de Cristo.'
        ],
        correctIndex: 1,
        rationale: 'A Reforma rompeu com acréscimos tardios medievais, mas manteve rigorosa fidelidade à cristologia clássica ecumênica.'
      }
    ]
  },
  {
    globalOrder: 8,
    title: 'Módulo 8 — Síntese cristológica e aplicação',
    workloadHours: 3,
    summary: 'Integração dos conteúdos, análise de textos bíblicos e elaboração de uma síntese teológica.',
    didacticContent: `## 1. Integração dos Cinco Eixos da Cristologia
Ao chegar à conclusão da jornada de 8 módulos, o estudante integra os grandes eixos estudados:
1. **Fundamento Bíblico-Metodológico:** Cristo no centro das Escrituras interpretadas pelo método histórico-gramatical e revelação progressiva.
2. **Identidade nos Evangelhos:** os títulos messiânicos e divinos convergindo na confissão de Pedro (Mt 16:16).
3. **Pessoa do Mediador:** verdadeiro Deus e verdadeiro homem em unidade pessoal (Cl 2:9; Calcedônia).
4. **Obra Redentora Completa:** tríplice ofício, obediência ativa e passiva, cruz expiatória, túmulo vazio, ascensão e intercessão.
5. **Discernimento Histórico e Pastoral:** fidelidade confessional diante dos desafios contemporâneos.

## 2. Aplicação à Pregação, Ensino e Vida da Igreja
Uma cristologia sólida jamais termina em abstração acadêmica; ela transforma:
- **Adoração e Liturgia:** centraliza o culto no Cordeiro digno e ressurreto, não em protagonismo humano.
- **Pregação e Discipulado:** evita reduzir o Evangelho a moralismo terapêutico ou triunfalismo materialista, anunciando Cristo crucificado e exaltado.
- **Ética Cristã e Serviço:** segue a mente de Cristo em Filipenses 2:5 — humildade, amor sacrificial e esperança inabalável.

## 3. Elaboração da Síntese Teológica Pessoal
Cada discente é encorajado a articular com clareza bíblica e confessional sua resposta à pergunta de Cesareia de Filipe: "Quem dizeis que eu sou?", integrando exegese, doutrina histórica e aplicação prática para sua comunidade.`,
    bonusAttachment: {
      title: 'Roteiro Escriba — Guia de Síntese Cristológica e Aplicação Ministerial (Módulo 8)',
      type: 'PDF',
      url: PROPOSTA_PDF_URL
    },
    examTitle: 'Avaliação do Módulo 8 — Síntese cristológica e aplicação',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 8.',
    questions: [
      {
        prompt: '1. Qual é o objetivo central da síntese cristológica no encerramento do curso?',
        options: [
          'Memorizar datas históricas sem relação com a Bíblia ou a Igreja.',
          'Integrar fundamentos bíblicos, pessoa e obra de Cristo, formulações históricas e aplicação fiel à vida e missão da Igreja.',
          'Substituir a pregação do Evangelho por filosofia secular.',
          'Separar a teologia acadêmica da espiritualidade cristã.'
        ],
        correctIndex: 1,
        rationale: 'A síntese une exegese bíblica, teologia sistemática/histórica e prática pastoral coerente.'
      },
      {
        prompt: '2. Na pregação e no ensino bíblico (EBD e púlpito), uma abordagem genuinamente cristocêntrica:',
        options: [
          'Reduz as Escrituras a regras morais desligadas da obra redentora de Jesus.',
          'Conecta cada texto bíblico ao plano redentor de Deus que encontra em Cristo seu centro e cumprimento.',
          'Evita mencionar a cruz para não causar desconforto.',
          'Ignora o contexto histórico das passagens.'
        ],
        correctIndex: 1,
        rationale: 'A hermenêutica cristocêntrica (Lc 24:27) proclama a graça e a obra de Cristo como coração de toda a Escritura.'
      },
      {
        prompt: '3. Como o erro contemporâneo do "moralismo terapêutico" distorce a Cristologia?',
        options: [
          'Proclama com fidelidade a expiação substitutiva.',
          'Reduz Jesus a mero coach ou exemplo ético de bem-estar, silenciando sobre pecado, cruz e arrependimento.',
          'Enfatiza excessivamente a Trindade e os credos antigos.',
          'Ensina a divindade eterna de Cristo.'
        ],
        correctIndex: 1,
        rationale: 'Quando Jesus vira apenas conselheiro de autoajuda, perde-se a essência de quem Ele é como Salvador e Senhor.'
      },
      {
        prompt: '4. Em Filipenses 2:5 ("Tende em vós o mesmo sentimento que houve também em Cristo Jesus"), Paulo aplica a Cristologia diretamente à:',
        options: [
          'Ética comunitária de humildade, serviço mútuo e unidade na Igreja.',
          'Busca por status e competição entre líderes.',
          'Isolamento monástico distante do próximo.',
          'Disputa por cargos políticos.'
        ],
        correctIndex: 0,
        rationale: 'O hino mais sublime sobre a encarnação e exaltação de Cristo (Fp 2:6–11) é introduzido para corrigir o orgulho e gerar serviço humilde.'
      },
      {
        prompt: '5. Como a doutrina da união das duas naturezas de Cristo orienta a adoração cristã?',
        options: [
          'Proíbe orar em nome de Jesus.',
          'Permite adorar a Cristo como verdadeiro Deus e aproximar-se dEle com confiança como nosso irmão e Sumo Sacerdote compassivo.',
          'Impede que a Igreja celebre a Ceia do Senhor.',
          'Transforma a adoração em homenagem meramente humana.'
        ],
        correctIndex: 1,
        rationale: 'Divindade e humanidade juntas fundamentam tanto a reverência adoradora quanto a intimidade consoladora.'
      },
      {
        prompt: '6. Ao analisar uma passagem bíblica para elaborar uma síntese teológica, qual sequência metodológica é recomendada?',
        options: [
          'Aplicação subjetiva imediata → escolha aleatória de versículos → conclusão.',
          'Observação do texto no contexto histórico-gramatical → conexão bíblico-teológica com Cristo → formulação doutrinária → aplicação fiel.',
          'Consulta exclusiva a opiniões populares sem ler o texto.',
          'Substituição do sentido literal por alegoria livre.'
        ],
        correctIndex: 1,
        rationale: 'Essa progressão garante fidelidade exegética antes da síntese sistemática e da aplicação prática.'
      },
      {
        prompt: '7. Em termos de apologética contemporânea, qual postura reflete o equilíbrio cristológico estudado nos 8 módulos?',
        options: [
          'Negar a humanidade de Jesus para defender sua divindade.',
          'Sustentar com mansidão e firmeza bíblica tanto a historicidade encarnada de Jesus quanto sua singularidade divina e salvífica.',
          'Ceder ao relativismo dizendo que todos os caminhos levam igualmente a Deus.',
          'Abandonar o diálogo com a cultura e as Escrituras.'
        ],
        correctIndex: 1,
        rationale: 'A confissão bíblica mantém firme a exclusividade salvífica de Cristo (At 4:12) com rigor e graça (1 Pe 3:15).'
      },
      {
        prompt: '8. Qual é a relação correta entre a obra consumada de Cristo na cruz e o discipulado cristão?',
        options: [
          'As boas obras do crente substituem o sacrifício de Cristo.',
          'A salvação é pela graça mediante a fé em Cristo, e essa mesma graça produz uma vida de obediência, serviço e fruto espiritual.',
          'A graça dispensa qualquer transformação ética ou santificação.',
          'Somente líderes ordenados participam da obra de Cristo.'
        ],
        correctIndex: 1,
        rationale: 'Efésios 2:8–10 une salvação exclusivamente graciosa em Cristo ao propósito das boas obras preparadas por Deus.'
      },
      {
        prompt: '9. A confissão "Jesus é o Senhor" no contexto atual da Igreja implica:',
        options: [
          'Restringir a fé à esfera privada sem impacto na ética familiar, profissional e comunitária.',
          'Submeter toda a vida, teologia, missão e esperança da Igreja à autoridade soberana e amorosa de Cristo.',
          'Buscar alianças partidárias como fonte do poder espiritual da Igreja.',
          'Substituir as Escrituras por preferências culturais.'
        ],
        correctIndex: 1,
        rationale: 'O senhorio de Cristo reivindica fidelidade integral em toda esfera da existência cristã.'
      },
      {
        prompt: '10. Qual declaração resume de forma mais fiel a jornada completa do curso de Cristologia do IVED?',
        options: [
          'A Cristologia é uma disciplina secundária diante da gestão administrativa.',
          'Conhecer biblicamente quem Cristo é e o que Ele realizou fundamenta a fé, protege a Igreja do erro e impulsiona adoração e missão fiéis.',
          'Cada geração deve reinventar um Cristo adaptado às modas culturais.',
          'A história da Igreja e as Escrituras são fontes opostas.'
        ],
        correctIndex: 1,
        rationale: 'A resposta madura à pergunta de Mt 16:15 alicerça toda a teologia, devoção e testemunho da Igreja.'
      }
    ]
  }
];

export const DIREITO_MODULES: ModuleBlueprint[] = [
  {
    globalOrder: 1,
    title: 'Módulo 1 — Fundamentos constitucionais e jurídicos',
    workloadHours: 4,
    summary: 'Liberdade religiosa, autonomia das organizações religiosas, personalidade jurídica e limites legais.',
    didacticContent: `## 1. Liberdade Religiosa na Constituição Federal de 1988
O ordenamento jurídico brasileiro consagra a liberdade de consciência, de crença e de exercício dos cultos religiosos como direito fundamental inviolável (art. 5º, VI, CF/88). Adicionalmente, o art. 19, I estabelece o princípio da laicidade cooperativa: o Estado não possui religião oficial nem pode embaraçar o funcionamento de cultos ou igrejas, mantendo colaboração de interesse público quando prevista em lei.

## 2. Autonomia das Organizações Religiosas e Personalidade Jurídica
Com a Lei nº 10.825/2003, o Código Civil (art. 44, IV e § 1º) passou a reconhecer as **organizações religiosas** como categoria própria de pessoa jurídica de direito privado, distinta das associações civis comuns. É expressamente livre sua criação, organização, estruturação interna e funcionamento, sendo vedado ao poder público negar reconhecimento ou registro dos atos constitutivos necessários ao seu funcionamento.

## 3. Imunidade Tributária e Limites Legais
Nos termos do art. 150, VI, "b", da CF/88, os templos de qualquer culto gozam de imunidade de impostos sobre patrimônio, renda e serviços relacionados às suas finalidades essenciais. Contudo, autonomia religiosa não equivale a imunidade absoluta perante a ordem jurídica: a igreja responde civil, trabalhista, penal e administrativamente por atos ilícitos, devendo cumprir normas urbanísticas, sanitárias, de segurança contra incêndio (AVCB) e de proteção a vulneráveis. Este curso livre possui caráter exclusivamente educacional e não substitui assessoria jurídica individualizada.`,
    examTitle: 'Avaliação do Módulo 1 — Fundamentos constitucionais e jurídicos',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 1.',
    questions: [
      {
        prompt: '1. De acordo com o art. 5º, VI da Constituição Federal de 1988, é assegurado no Brasil:',
        options: [
          'Apenas o culto privado, dependendo o culto público de autorização policial prévia.',
          'A inviolabilidade da liberdade de consciência e de crença, sendo assegurado o livre exercício dos cultos religiosos e garantida a proteção aos locais de culto.',
          'O monopólio estatal sobre a abertura de novos templos.',
          'A obrigatoriedade de vinculação institucional a uma denominação oficial.'
        ],
        correctIndex: 1,
        rationale: 'O art. 5º, VI protege expressamente a liberdade de crença, o livre exercício dos cultos e suas liturgias.'
      },
      {
        prompt: '2. O modelo de laicidade adotado pela Constituição brasileira (art. 19, I) caracteriza-se como:',
        options: [
          'Laicismo hostil que proíbe qualquer manifestação religiosa em sociedade.',
          'Estado teocrático subordinado a autoridades eclesiásticas.',
          'Laicidade cooperativa/benevolente: o Estado não adota religião oficial nem embaraça cultos, admitindo colaboração de interesse público na forma da lei.',
          'Dispensa de cumprimento de leis civis e municipais pelas igrejas.'
        ],
        correctIndex: 2,
        rationale: 'O Brasil veda estabelecer ou subvencionar cultos, mas reconhece o valor social da religião e coopera em áreas sociais.'
      },
      {
        prompt: '3. Pelo art. 44, IV do Código Civil Brasileiro (alterado pela Lei 10.825/2003), as igrejas enquadram-se juridicamente como:',
        options: [
          'Sociedades limitadas de fins lucrativos.',
          'Organizações religiosas, categoria específica de pessoa jurídica de direito privado.',
          'Autarquias públicas municipais.',
          'Cooperativas mercantis de serviços.'
        ],
        correctIndex: 1,
        rationale: 'A Lei 10.825/2003 inseriu o inciso IV no art. 44 reconhecendo a natureza própria das organizações religiosas.'
      },
      {
        prompt: '4. O que determina o § 1º do art. 44 do Código Civil quanto à atuação do poder público diante das organizações religiosas?',
        options: [
          'Que o Estado pode definir quem deve ser eleito pastor presidente.',
          'Que são livres a criação, organização, estruturação interna e funcionamento, sendo vedado ao poder público negar reconhecimento ou registro dos atos constitutivos.',
          'Que os estatutos precisam ser redigidos por servidor federal.',
          'Que toda igreja deve renovar licença ideológica anual.'
        ],
        correctIndex: 1,
        rationale: 'O dispositivo protege a autodeterminação doutrinária, litúrgica e organizacional das organizações religiosas.'
      },
      {
        prompt: '5. A imunidade tributária dos templos de qualquer culto (art. 150, VI, "b", CF/88) abrange:',
        options: [
          'Qualquer imposto pessoal dos membros e pastores em seus negócios privados.',
          'Impostos sobre patrimônio, renda e serviços vinculados às finalidades essenciais da entidade religiosa.',
          'Contribuições trabalhistas e FGTS de empregados celetistas.',
          'Multas de trânsito aplicadas a veículos particulares.'
        ],
        correctIndex: 1,
        rationale: 'A imunidade recai sobre impostos (não sobre taxas ou contribuições previdenciárias) vinculados às finalidades essenciais (§ 4º).'
      },
      {
        prompt: '6. Como se harmonizam autonomia organizacional da igreja e limites legais do Estado Democrático de Direito?',
        options: [
          'A autonomia torna a igreja totalmente isenta de cumprir normas de segurança (AVCB), trabalhistas e penais.',
          'A autonomia garante liberdade teológica e de governo interno, mas não autoriza violação a direitos fundamentais, segurança predial ou normas de ordem pública.',
          'O juiz civil deve participar das reuniões doutrinárias da igreja.',
          'As igrejas não possuem personalidade jurídica própria perante terceiros.'
        ],
        correctIndex: 1,
        rationale: 'Autonomia religiosa coexiste com a responsabilidade civil, fiscal, sanitária e de proteção à dignidade humana.'
      },
      {
        prompt: '7. A personalidade jurídica distingue o patrimônio e as obrigações da igreja em relação aos de seus membros e dirigentes. Esse princípio evita:',
        options: [
          'A necessidade de abrir conta bancária no CNPJ.',
          'A confusão patrimonial indevida, protegendo a governança institucional desde que não haja abuso ou fraude.',
          'A obrigação de manter escrituração contábil regular.',
          'O registro de atas no cartório.'
        ],
        correctIndex: 1,
        rationale: 'A separação patrimonial (art. 49-A do CC) preserva a instituição e seus líderes quando há gestão transparente.'
      },
      {
        prompt: '8. Qual afirmativa sobre "taxas" e "impostos" no regime tributário das igrejas está correta?',
        options: [
          'A imunidade do art. 150, VI, "b" exime a igreja de pagar taxas de serviços específicos ou tarifas de água/energia.',
          'A imunidade constitucional refere-se especificamente a impostos (IPTU, ISS, IR sobre atividades essenciais), não afastando automaticamente taxas nem obrigações acessórias.',
          'Igrejas são isentas de entregar declarações fiscais à Receita Federal.',
          'O dízimo é tributado como lucro mercantil distribuível.'
        ],
        correctIndex: 1,
        rationale: 'Imunidade tributária incide sobre impostos, devendo a organização religiosa cumprir obrigações acessórias (ECF/DCTF etc.) e taxas.'
      },
      {
        prompt: '9. Em relação ao exercício de ação social e filantropia por igrejas, a ordem constitucional:',
        options: [
          'Proíbe que organizações religiosas atendam pessoas em vulnerabilidade.',
          'Permite e incentiva a atuação assistencial e educacional, observando-se os requisitos legais específicos caso a entidade pleiteie certificações como CEBAS.',
          'Exige que a igreja encerre os cultos para realizar assistência social.',
          'Converte automaticamente qualquer igreja em órgão do Ministério Público.'
        ],
        correctIndex: 1,
        rationale: 'A atuação beneficente é compatível com a missão religiosa e segue regras próprias quando busca parcerias ou imunidade previdenciária.'
      },
      {
        prompt: '10. Qual é o escopo e limite institucional deste Curso Livre de Direito Eclesiástico Aplicado?',
        options: [
          'Habilitar automaticamente o aluno a atuar como advogado em tribunais sem OAB.',
          'Oferecer formação educacional prática para governança e prevenção jurídica, sem substituir assessoria advocatícia ou contábil em casos concretos.',
          'Emitir pareceres judiciais vinculantes para cartórios.',
          'Substituir o estatuto social de cada igreja por um texto único obrigatório.'
        ],
        correctIndex: 1,
        rationale: 'O IVED esclarece expressamente a natureza educativa de curso livre, incentivando o apoio de profissionais habilitados em demandas concretas.'
      }
    ]
  },
  {
    globalOrder: 2,
    title: 'Módulo 2 — Constituição e regularização',
    workloadHours: 4,
    summary: 'Pessoa jurídica, atos constitutivos, estatuto, registros e documentação básica.',
    didacticContent: `## 1. Nascimento da Pessoa Jurídica Eclesiástica
Embora uma comunidade de fé possa reunir-se livremente antes da formalização registral, a aquisição de **personalidade jurídica própria** ocorre somente com a inscrição dos atos constitutivos no **Registro Civil das Pessoas Jurídicas (RCPJ)** competente (art. 45, Código Civil). Sem esse registro, a entidade atua como ente despersonalizado, expondo os líderes a responsabilidade direta e impedindo conta bancária institucional, contratos de locação no nome da igreja e regularidade fiscal.

## 2. Atos Constitutivos Essenciais
Para constituir regularmente uma organização religiosa, elaboram-se:
1. **Edital/Convocação da Assembleia de Fundação** (com lista de presença dos membros fundadores);
2. **Ata de Fundação, Aprovação do Estatuto e Eleição da Primeira Diretoria** (devidamente assinada por presidente, secretário e visto de advogado no estatuto, conforme exigência legal aplicável);
3. **Estatuto Social:** lei orgânica interna da organização religiosa.

## 3. Cadastros e Documentação Básica Pós-Registro
Após o registro em cartório (RCPJ), providencia-se:
- **Inscrição no CNPJ** junto à Receita Federal (via Redesim/DBE, CNAE 9491-0/00 — Atividades de organizações religiosas);
- **Alvará de Funcionamento municipal** e **Auto de Vistoria do Corpo de Bombeiros (AVCB/CLCB)** para o templo;
- **Conta bancária exclusiva no CNPJ da igreja**, **livros contábeis/atas** e **certificado digital e-CNPJ** para envio regular das obrigações acessórias.`,
    bonusAttachment: {
      title: 'Checklist Escriba — Roteiro de Constituição em Cartório RCPJ, CNPJ e Alvarás (Módulo 2)',
      type: 'PDF',
      url: PROPOSTA_PDF_URL
    },
    examTitle: 'Avaliação do Módulo 2 — Constituição e regularização',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 2.',
    questions: [
      {
        prompt: '1. Em qual momento uma organização religiosa adquire formalmente personalidade jurídica de direito privado segundo o art. 45 do Código Civil?',
        options: [
          'No dia em que realiza seu primeiro culto inaugural.',
          'Com a inscrição de seu ato constitutivo (estatuto e ata de fundação) no Registro Civil das Pessoas Jurídicas (RCPJ).',
          'Apenas após a compra de imóvel próprio.',
          'Com a publicação de página institucional na internet.'
        ],
        correctIndex: 1,
        rationale: 'A personalidade jurídica das pessoas jurídicas de direito privado inicia-se com a inscrição do ato constitutivo no respectivo registro (RCPJ).'
      },
      {
        prompt: '2. Qual é o principal risco jurídico de uma igreja funcionar por anos sem registro em cartório nem CNPJ?',
        options: [
          'Nenhum risco, pois a liberdade religiosa dispensa qualquer conta ou contrato.',
          'Atuar como sociedade de fato/ente sem personalidade jurídica, expondo patrimônio pessoal de líderes a cobranças e impedindo movimentação bancária institucional.',
          'Perder automaticamente a liberdade litúrgica garantida pela Constituição.',
          'Ser multada por não distribuir lucros aos fiéis.'
        ],
        correctIndex: 1,
        rationale: 'Sem CNPJ e personalidade jurídica, contas, aluguéis e contratos recaem sobre o CPF dos dirigentes.'
      },
      {
        prompt: '3. Quais documentos formam o núcleo básico para registro inaugural no Cartório de Registro Civil das Pessoas Jurídicas?',
        options: [
          'Apenas uma declaração simples assinada por duas testemunhas.',
          'Requerimento ao oficial, Ata de Fundação/Eleição da Diretoria, lista de presença e Estatuto Social aprovado (observado visto de advogado quando exigido).',
          'Contrato social mercantil padrão da Junta Comercial.',
          'Nota fiscal de compra do mobiliário do templo.'
        ],
        correctIndex: 1,
        rationale: 'O RCPJ exige ata constitutiva, lista de fundadores qualificados, estatuto social e documentação cadastral da diretoria.'
      },
      {
        prompt: '4. Qual é o código CNAE principal adequado às atividades de igrejas e organizações religiosas no CNPJ?',
        options: [
          '4711-3/02 (Comércio varejista de mercadorias).',
          '9491-0/00 (Atividades de organizações religiosas ou filosóficas).',
          '6911-7/01 (Serviços advocatícios).',
          '8531-7/00 (Educação superior).'
        ],
        correctIndex: 1,
        rationale: 'O CNAE 9491-0/00 identifica corretamente a natureza de organização religiosa perante a Receita Federal.'
      },
      {
        prompt: '5. A exigência do visto de advogado nos atos constitutivos de pessoas jurídicas (art. 1º, § 2º, Lei 8.906/94) aplica-se ao estatuto de fundação com o propósito de:',
        options: [
          'Permitir que o advogado interfira na teologia da igreja.',
          'Assegurar a conformidade técnico-jurídica do texto estatutário com a legislação civil e registral vigente.',
          'Substituir a assinatura do presidente da assembleia.',
          'Dispensar a realização da assembleia de fundação.'
        ],
        correctIndex: 1,
        rationale: 'O visto de advogado confere verificação jurídica formal dos requisitos obrigatórios previstos em lei (ex.: art. 46 do CC).'
      },
      {
        prompt: '6. Após a emissão do CNPJ da organização religiosa, por que é indispensável abrir conta bancária exclusiva em nome da igreja?',
        options: [
          'Para facilitar a transferência dos valores para a conta pessoal do tesoureiro.',
          'Para assegurar segregação patrimonial, rastreabilidade de dízimos/ofertas e conformidade contábil e tributária.',
          'Porque bancos proíbem depósitos em espécie.',
          'Para pagar dividendos mensais aos membros.'
        ],
        correctIndex: 1,
        rationale: 'Manter recursos institucionais em conta CPF de dirigentes gera risco severo de confusão patrimonial e autuação fiscal.'
      },
      {
        prompt: '7. Em relação à abertura física de templos e locais de reunião, o AVCB/CLCB (Corpo de Bombeiros) e o Alvará Municipal visam:',
        options: [
          'Controlar o conteúdo das pregações religiosas.',
          'Garantir segurança estrutural, saídas de emergência, acessibilidade, prevenção contra incêndios e regularidade urbanística para proteger os frequentadores.',
          'Cobrar imposto sobre a fé dos visitantes.',
          'Impedir reuniões noturnas de oração.'
        ],
        correctIndex: 1,
        rationale: 'Normas de segurança predial protegem vidas e evitam interdições e responsabilização civil/criminal dos dirigentes.'
      },
      {
        prompt: '8. Qual precaução documental deve ser adotada ao alugar um imóvel para funcionar como templo?',
        options: [
          'Celebrar contrato verbal sem cláusula de destinação.',
          'Verificar previamente o zoneamento urbano permitido, celebrar contrato escrito em nome do CNPJ da igreja e prever condições claras de benfeitorias e rescisão.',
          'Assinar o contrato apenas no CPF do secretário sem autorização assemblear.',
          'Dispensar vistoria inicial do imóvel.'
        ],
        correctIndex: 1,
        rationale: 'Checar zoneamento, formalizar contrato no CNPJ e registrar vistoria previne despejos, multas e conflitos locatícios.'
      },
      {
        prompt: '9. Quando uma igreja possui filiais ou congregações vinculadas à sede, como deve ocorrer o registro cadastral?',
        options: [
          'Cada congregação pode usar CNPJs aleatórios de terceiros.',
          'Conforme o modelo estatutário adotado: seja mediante inscrição de CNPJ de filial vinculado ao CNPJ matriz da sede, ou constituição de pessoa jurídica autônoma se assim definir a convenção/estatuto.',
          'Filiais não precisam constar em nenhum cadastro oficial.',
          'Basta comunicar verbalmente à prefeitura local.'
        ],
        correctIndex: 1,
        rationale: 'O estatuto deve definir claramente se congregações são filiais da sede (CNPJ filial) ou pessoas jurídicas independentes.'
      },
      {
        prompt: '10. Qual ferramenta digital simplifica a guarda e entrega das declarações obrigatórias da organização religiosa perante a Receita Federal e o eSocial?',
        options: [
          'Certificado digital e-CNPJ válido vinculado ao responsável legal no cadastro da Receita Federal.',
          'Apenas recibos manuscritos sem livro caixa.',
          'Cadastro exclusivamente como MEI.',
          'E-mail pessoal sem vinculação cadastral.'
        ],
        correctIndex: 0,
        rationale: 'O e-CNPJ é indispensável para transmissão segura de obrigações fiscais, contábeis e trabalhistas.'
      }
    ]
  },
  {
    globalOrder: 3,
    title: 'Módulo 3 — Estatuto, assembleias e atas',
    workloadHours: 4,
    summary: 'Competências, convocação, deliberação, eleições, quóruns e formalização documental conforme as regras aplicáveis.',
    didacticContent: `## 1. O Estatuto Social como Constituição Interna da Igreja
O estatuto social disciplina a identidade confessional, a sede, a finalidade, as fontes de recursos, os requisitos de admissão e desligamento de membros, o modo de administração, a representação ativa e passiva, as condições de alteração estatutária e o destino do patrimônio em caso de extinção (art. 46 e parâmetros aplicáveis do Código Civil).

## 2. Competências e Convocação de Assembleias
A **Assembleia Geral** (ou órgão deliberativo máximo previsto no estatuto) detém competências estratégicas como aprovar contas, eleger ou destituir administradores e reformar o estatuto. Para que suas deliberações sejam juridicamente válidas e resistentes a anulações judiciais, é obrigatório respeitar:
- **Forma e prazo de convocação** exatamente previstos no estatuto (edital em mural do templo, aviso em culto, meio eletrônico se previsto);
- **Ordem do dia clara** (especialmente quando houver reforma estatutária ou destituição de dirigentes);
- **Quórum de instalação e de deliberação** (1ª e 2ª chamadas);
- **Lista de presença assinada** pelos membros votantes aptos.

## 3. Atas de Reunião e Averbação Cartorária
A ata deve narrar fielmente data, horário, local, composição da mesa, verificação do quórum, matérias votadas, resultados numéricos e assinaturas exigidas. Atas de eleição de diretoria e reformas estatutárias devem ser **averbadas no RCPJ** para gerar eficácia perante bancos, cartórios de imóveis e órgãos públicos.`,
    bonusAttachment: {
      title: 'Kit Didático Escriba — Modelo de Edital de Convocação e Roteiro de Ata de Assembleia (Módulo 3)',
      type: 'Slides',
      url: PROPOSTA_PDF_URL
    },
    examTitle: 'Avaliação do Módulo 3 — Estatuto, assembleias e atas',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 3.',
    questions: [
      {
        prompt: '1. Qual é o risco jurídico mais comum quando uma igreja realiza assembleia de eleição ou reforma estatutária sem observar o prazo e a forma de convocação previstos em seu próprio estatuto?',
        options: [
          'Nenhum, pois assembleias informais substituem o estatuto.',
          'Anulação judicial das deliberações por vício formal de convocação e recusa de averbação pelo cartório RCPJ.',
          'Conversão automática do estatuto em contrato comercial.',
          'Impossibilidade definitiva de realizar cultos.'
        ],
        correctIndex: 1,
        rationale: 'O desrespeito às regras internas de convocação torna os atos anuláveis e frequentemente impede o registro cartorário.'
      },
      {
        prompt: '2. Na pauta (ordem do dia) de um edital de convocação de Assembleia Extraordinária para alterar o estatuto, é recomendável:',
        options: [
          'Colocar apenas "assuntos gerais" sem mencionar a reforma.',
          'Indicar expressamente que a pauta inclui a reforma/alteração do Estatuto Social, garantindo transparência aos membros convocados.',
          'Omitir a data e o local da segunda chamada.',
          'Convocar apenas a diretoria executiva em sigilo.'
        ],
        correctIndex: 1,
        rationale: 'Matérias graves como reforma estatutária e eleições exigem menção clara no edital para evitar alegação de surpresa ou cerceamento.'
      },
      {
        prompt: '3. Qual elemento comprova objetivamente quem participou e votou em uma assembleia eclesiástica?',
        options: [
          'Estimativa verbal feita pelo porteiro do templo.',
          'Lista de presença física (ou registro auditável previsto no estatuto) devidamente assinada pelos membros presentes.',
          'Fotografia panorâmica sem identificação nominal.',
          'Apenas a assinatura solitária do tesoureiro.'
        ],
        correctIndex: 1,
        rationale: 'A lista de presença vinculada à ata é requisito exigido pelos cartórios RCPJ para comprovar o quórum estatutário.'
      },
      {
        prompt: '4. Ao redigir uma ata de eleição e posse de diretoria para averbação em cartório, é indispensável constar:',
        options: [
          'Apenas os apelidos dos eleitos e o resumo do sermão do dia.',
          'Data, local, verificação de quórum, cargos, nomes completos e qualificação civil (CPF/RG/estado civil/endereço) dos eleitos, duração do mandato e assinaturas estatutárias.',
          'Somente o valor arrecadado no mês.',
          'Transcrição literal de todos os hinos cantados.'
        ],
        correctIndex: 1,
        rationale: 'Os cartórios e bancos exigem qualificação completa dos administradores eleitos e indicação clara do período de mandato.'
      },
      {
        prompt: '5. Caso uma igreja enfrente o vencimento do mandato da diretoria sem realização de nova eleição em tempo hábil, qual problema prático imediato costuma ocorrer?',
        options: [
          'Bloqueio ou recusa de movimentação de contas bancárias e incapacidade de assinar contratos válidos perante terceiros.',
          'Aumento automático da imunidade tributária.',
          'Prorrogação vitalícia automática em todos os bancos.',
          'Extinção imediata do CNPJ no dia seguinte.'
        ],
        correctIndex: 0,
        rationale: 'Instituições financeiras exigem ata vigente averbada; mandato vencido trava assinaturas e operações.'
      },
      {
        prompt: '6. Como o estatuto deve tratar o destino do patrimônio da organização religiosa na hipótese de sua dissolução ou extinção?',
        options: [
          'Distribuindo os imóveis igualmente em dinheiro entre os membros da diretoria.',
          'Destinando o patrimônio remanescente a outra organização religiosa ou entidade sem fins lucrativos congênere prevista no estatuto (observado o art. 61 do CC no que couber).',
          'Transferindo automaticamente aos herdeiros do fundador.',
          'Deixando em aberto sem qualquer cláusula.'
        ],
        correctIndex: 1,
        rationale: 'Por não possuir fins lucrativos, o patrimônio residual deve ser destinado a entidade congênere sem finalidade econômica.'
      },
      {
        prompt: '7. Em termos de disciplina interna e desligamento de membros, qual cuidado estatutário previne demandas judiciais por danos morais?',
        options: [
          'Expor faltas íntimas publicamente sem previsão estatutária.',
          'Prever procedimento claro no estatuto assegurando apuração serena, contraditório/ampla defesa interna e registro reservado de decisões.',
          'Aplicar multas pecuniárias aos membros faltosos.',
          'Proibir o membro de constituir advogado caso deseje consultar documentos.'
        ],
        correctIndex: 1,
        rationale: 'O STF e o STJ reconhecem a autonomia disciplinar da igreja, mas coíbem abusos, exposição vexatória e supressão de defesa quando prevista.'
      },
      {
        prompt: '8. O que deve prever o estatuto quanto ao "quórum" de instalação e deliberação?',
        options: [
          'Apenas percentuais impossíveis de atingir (ex.: 100% em todas as chamadas).',
          'Critérios realistas em primeira e segunda convocação, bem como quóruns qualificados proporcionais para reforma estatutária, alienação de imóveis ou destituição.',
          'Decisão exclusiva por sorteio sem votação.',
          'Delegação irrestrita a pessoas não pertencentes à igreja.'
        ],
        correctIndex: 1,
        rationale: 'Quóruns equilibrados combinam legitimidade representativa com viabilidade prática de convocação.'
      },
      {
        prompt: '9. Para que atas de assembleia tenham segurança de conservação e validade contínua, recomenda-se:',
        options: [
          'Anotá-las em folhas soltas sem numeração nem assinatura.',
          'Manter livro de atas organizado (físico ou digital autenticado), sem rasuras, com assinaturas exigidas e averbação tempestiva no RCPJ quando alterarem representação ou estatuto.',
          'Descartar atas antigas a cada dois anos.',
          'Alterar o texto da ata depois de registrada sem nova assembleia.'
        ],
        correctIndex: 1,
        rationale: 'A integridade cronológica do livro de atas é prova fundamental em auditorias, cartórios e litígios.'
      },
      {
        prompt: '10. Qual papel desempenha o "Conselho Deliberativo / Diretoria" em face da Assembleia Geral na maioria dos modelos estatutários?',
        options: [
          'Pode ignorar o estatuto registrado quando julgar conveniente.',
          'Exerce a administração ordinária e representação legal nos exatos limites das competências delegadas pelo estatuto e pela assembleia.',
          'É superior ao estatuto e pode vender imóveis sem observar cláusulas restritivas.',
          'Não responde por atos praticados com excesso de poderes.'
        ],
        correctIndex: 1,
        rationale: 'Administradores estão vinculados aos poderes estatutários; atos *ultra vires* ou abusivos geram responsabilidade.'
      }
    ]
  },
  {
    globalOrder: 4,
    title: 'Módulo 4 — Governança e administração',
    workloadHours: 4,
    summary: 'Papéis de dirigentes, órgãos internos, controles administrativos, prestação de contas e prevenção de conflitos.',
    didacticContent: `## 1. Governança Eclesiástica Íntegra e Transparente
A boa governança em igrejas une fidelidade bíblica à mordomia transparente dos recursos confiados pela comunidade. Separar claramente as funções espirituais/pastorais das funções administrativo-financeiras fortalece a confiança dos membros e protege os próprios líderes contra suspeitas injustas ou erros de gestão.

## 2. Papéis dos Órgãos Internos e Controles Administrativos
- **Diretoria Executiva (Presidente, Vice, Secretário, Tesoureiro):** conduz a rotina administrativa e assina documentos conforme regras estatutárias (preferencialmente com dupla assinatura em movimentações relevantes).
- **Conselho Fiscal (ou Comissão de Contas):** órgão autônomo responsável por examinar balancetes, notas fiscais, conciliações bancárias e emitir parecer anual antes da aprovação de contas pela Assembleia.
- **Controles Mínimos:** contagem de ofertas por equipe dupla com ata/boletim assinado, pagamento preferencial por transferência bancária identificada no CNPJ, guarda de comprovantes fiscais e orçamento anual aprovado.

## 3. Prevenção de Conflitos de Interesse e Desconsideração da Personalidade
Negócios entre a igreja e empresas pertencentes a dirigentes ou parentes exigem absoluta transparência, valores de mercado, registro em ata e abstenção do interessado na votação. Misturar contas pessoais com o caixa da igreja (confusão patrimonial) ou desviar finalidades estatutárias pode levar à desconsideração da personalidade jurídica (art. 50 do Código Civil), atingindo bens particulares dos administradores.`,
    examTitle: 'Avaliação do Módulo 4 — Governança e administração',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 4.',
    questions: [
      {
        prompt: '1. Qual é a função precípua do Conselho Fiscal dentro da estrutura de governança de uma organização religiosa?',
        options: [
          'Elaborar os sermões dominicais da igreja.',
          'Examinar os livros contábeis, balancetes, extratos bancários e documentos fiscais, emitindo parecer técnico sobre a regularidade das contas.',
          'Substituir o pastor presidente na liderança espiritual.',
          'Realizar campanhas eleitorais partidárias.'
        ],
        correctIndex: 1,
        rationale: 'O Conselho Fiscal atua como órgão independente de controle interno e fiscalização financeira em prol da assembleia.'
      },
      {
        prompt: '2. Por que membros da Diretoria Executiva (como Presidente e Tesoureiro) NÃO devem compor simultaneamente o Conselho Fiscal?',
        options: [
          'Porque violaria o princípio da segregação de funções (ninguém deve fiscalizar e aprovar as próprias contas).',
          'Porque o Conselho Fiscal não precisa ler balancetes.',
          'Porque a lei proíbe que tesoureiros tenham CPF.',
          'Para aumentar os gastos administrativos sem necessidade.'
        ],
        correctIndex: 0,
        rationale: 'A independência do Conselho Fiscal exige que seus membros não integrem a diretoria fiscalizada.'
      },
      {
        prompt: '3. Qual prática administrativa protege simultaneamente a igreja e os voluntários na arrecadação de dízimos e ofertas em espécie?',
        options: [
          'Contagem solitária pelo tesoureiro sem registro escrito.',
          'Contagem realizada em equipe (mínimo duas ou três pessoas sem parentesco direto), lavratura de boletim assinado e depósito integral na conta do CNPJ.',
          'Guarda permanente do dinheiro em residência particular.',
          'Pagamento direto de despesas pessoais antes de contabilizar a entrada.'
        ],
        correctIndex: 1,
        rationale: 'A conferência em dupla/equipe com registro imediato e depósito integral elimina desvios e suspeitas.'
      },
      {
        prompt: '4. Nos termos do art. 50 do Código Civil, quando pode ocorrer a "desconsideração da personalidade jurídica", atingindo bens pessoais de dirigentes?',
        options: [
          'Sempre que a igreja adquirir um imóvel novo.',
          'Em caso de abuso da personalidade jurídica caracterizado por desvio de finalidade ou confusão patrimonial.',
          'Automaticamente ao completar dez anos de CNPJ.',
          'Quando o Conselho Fiscal aprova as contas com louvor.'
        ],
        correctIndex: 1,
        rationale: 'Confusão patrimonial (mistura de contas/bens) e desvio de finalidade rompem a blindagem da pessoa jurídica.'
      },
      {
        prompt: '5. Como uma igreja deve proceder caso necessite contratar serviços ou adquirir bens de empresa ligada a um dirigente ou familiar?',
        options: [
          'Firmar o contrato em segredo e sem pesquisa de preços.',
          'Observar política de integridade: pesquisa de mercado comprovando preço justo, declaração de conflito de interesses, abstenção do interessado e aprovação formal.',
          'Realizar o pagamento em dinheiro vivo sem nota fiscal.',
          'Evitar qualquer registro em ata para economizar papel.'
        ],
        correctIndex: 1,
        rationale: 'Transparência, preços de mercado e abstenção do interessado previnem acusações de enriquecimento ilícito ou distribuição disfarçada de resultados.'
      },
      {
        prompt: '6. A exigência estatutária de "dupla assinatura" (ex.: Presidente + Tesoureiro) em movimentações bancárias e contratos relevantes visa:',
        options: [
          'Impedir o pagamento dos tributos da igreja.',
          'Reduzir o risco de decisões unilaterais e fortalecer o controle mútuo na gestão financeira.',
          'Substituir a necessidade de contabilidade.',
          'Tornar o processo impossível em casos urgentes.'
        ],
        correctIndex: 1,
        rationale: 'A dupla assinatura é um mecanismo clássico de governança preventiva contra fraudes e erros individuais.'
      },
      {
        prompt: '7. Em relação aos documentos fiscais e contábeis (notas fiscais, recibos, guias, extratos), a organização religiosa deve:',
        options: [
          'Descartá-los após 30 dias.',
          'Manter escrituração contábil regular assinada por contador habilitado e arquivar comprovantes pelos prazos legais aplicáveis (em regra 5 a 10 anos ou conforme natureza).',
          'Registrar apenas despesas acima de dez mil reais.',
          'Dispensar notas fiscais por ser entidade religiosa.'
        ],
        correctIndex: 1,
        rationale: 'A imunidade tributária exige escrituração regular e manutenção de livros/documentos que comprovem a aplicação dos recursos nas finalidades essenciais.'
      },
      {
        prompt: '8. Qual medida contribui diretamente para prevenir conflitos societários ou divisões administrativas em torno do patrimônio da igreja?',
        options: [
          'Deixar imóveis registrados no CPF particular do pastor fundador.',
          'Registrar imóveis em nome da pessoa jurídica da igreja, manter inventário patrimonial atualizado e regras sucessórias claras no estatuto.',
          'Omitir o inventário de bens nas prestações de contas.',
          'Prometer oralmente que bens particulares serão restituídos sem contrato.'
        ],
        correctIndex: 1,
        rationale: 'Bens eclesiásticos titulados no CNPJ da igreja e inventariados evitam disputas hereditárias e confusão patrimonial.'
      },
      {
        prompt: '9. O que caracteriza a "prestação de contas" anual saudável perante a Assembleia Geral?',
        options: [
          'Leitura vaga apenas do saldo final sem demonstrar receitas e despesas.',
          'Apresentação clara das demonstrações financeiras, comparativo orçamentário, parecer do Conselho Fiscal e abertura respeitosa para esclarecimentos.',
          'Proibição de os membros consultarem os relatórios financeiros.',
          'Publicação exclusiva de metas espirituais sem números.'
        ],
        correctIndex: 1,
        rationale: 'A prestação de contas transparente gera confiança comunitária e cumpre o dever fiduciário dos administradores.'
      },
      {
        prompt: '10. Qual postura resume a governança preventiva diante de crises ou divergências internas na diretoria?',
        options: [
          'Resolver por bloqueio unilateral de senhas bancárias sem atas.',
          'Seguir estritamente o rito estatutário, documentar decisões colegiadas, buscar mediação conciliatória e recorrer à assessoria jurídica especializada.',
          'Ignorar o problema até gerar ação judicial.',
          'Substituir o estatuto informalmente em reunião privada.'
        ],
        correctIndex: 1,
        rationale: 'Fidelidade ao rito estatutário e mediação documentada protegem a instituição contra judicializações destrutivas.'
      }
    ]
  },
  {
    globalOrder: 5,
    title: 'Módulo 5 — Noções de Direito do Trabalho e contratação',
    workloadHours: 4,
    summary: 'Atividade religiosa voluntária, vínculo empregatício, prestação de serviços, riscos e obrigações.',
    didacticContent: `## 1. Vocação Ministerial, Trabalho Voluntário e Vínculo Celetista
Na gestão jurídica das igrejas, é vital distinguir três realidades jurídicas distintas:
1. **Ministério Pastoral / Vocação Religiosa:** a jurisprudência trabalhista brasileira reconhece, como regra, que o exercício do ministério religioso movido por convicção de fé não gera vínculo empregatício (CLT), mesmo quando há pagamento de prebenda ou côngrua para subsistência — salvo desvirtuamento evidente com metas comerciais ou subordinação empresarial alheia ao campo espiritual.
2. **Trabalho Voluntário (Lei nº 9.608/1998):** atividade não remunerada prestada por pessoa física a entidade sem fins lucrativos (inclusive organizações religiosas) com objetivos cívicos, culturais, educacionais, científicos, recreativos ou de assistência à pessoa. Exige **Termo de Adesão formalizado** com objeto e condições de exercício.
3. **Vínculo Empregatício (art. 3º da CLT):** sempre que funções operacionais (secretaria administrativa, limpeza, portaria, manutenção, tecnologia, música profissional contratada sob subordinação) reunirem **pessoalidade, não eventualidade (habitualidade), subordinação jurídica e onerosidade**, o registro em CTPS/eSocial é obrigatório.

## 2. Contratação de Prestadores Autônomos e Terceirizados
A contratação de prestadores eventuais (MEI, autônomos RPA, empresas de manutenção) não pode mascarar relação de emprego subordinada e habitual ("pejotização ilícita"). Deve haver contrato escrito, autonomia técnica na execução e recolhimento tributário adequado (INSS/ISS conforme o caso).`,
    bonusAttachment: {
      title: 'Roteiro Informativo Escriba — Termo de Adesão ao Serviço Voluntário (Lei 9.608/98) (Módulo 5)',
      type: 'PDF',
      url: PROPOSTA_PDF_URL
    },
    examTitle: 'Avaliação do Módulo 5 — Noções de Direito do Trabalho e contratação',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 5.',
    questions: [
      {
        prompt: '1. Quais são os quatro requisitos cumulativos do art. 3º da CLT que caracterizam vínculo de emprego em funções operacionais na igreja?',
        options: [
          'Fé cristã, batismo, frequência dominical e dízimo.',
          'Pessoalidade, não eventualidade (habitualidade), subordinação jurídica e onerosidade (remuneração).',
          'Apenas o uso de uniforme durante os cultos.',
          'Assinatura de termo de voluntariado sem qualquer remuneração.'
        ],
        correctIndex: 1,
        rationale: 'Pelo princípio da primazia da realidade, presentes pessoalidade, habitualidade, subordinação e salário, há vínculo celetista.'
      },
      {
        prompt: '2. Segundo a Lei nº 9.608/1998, como deve ser formalizado o serviço voluntário prestado em igrejas e organizações religiosas?',
        options: [
          'Mediante acordo verbal combinado com pagamento fixo mensal de salário.',
          'Mediante assinatura de Termo de Adesão especificando o objeto do serviço e as condições de seu exercício, sem remuneração salarial nem vínculo empregatício.',
          'Por registro em carteira de trabalho na modalidade experiência.',
          'Por contrato comercial com emissão de nota fiscal mensal fixa.'
        ],
        correctIndex: 1,
        rationale: 'O art. 2º da Lei 9.608/98 exige expressamente a celebração de Termo de Adesão entre a entidade e o voluntário.'
      },
      {
        prompt: '3. O pagamento regular de "ajuda de custo" fixa, desvinculada de reembolso comprovado de despesas, a quem atua diariamente em recepção ou limpeza sob ordens gera:',
        options: [
          'Imunidade trabalhista absoluta para a igreja.',
          'Alto risco de reconhecimento de vínculo empregatício na Justiça do Trabalho por descaracterização do voluntariado.',
          'Isenção de FGTS e férias.',
          'Conversão automática da pessoa em ministro religioso.'
        ],
        correctIndex: 1,
        rationale: 'A Lei 9.608/98 permite apenas ressarcimento de despesas comprovadas previamente autorizadas, nunca contraprestação salarial disfarçada.'
      },
      {
        prompt: '4. Qual é o entendimento predominante dos tribunais trabalhistas quanto à natureza do vínculo entre pastor/ministro religioso e sua igreja?',
        options: [
          'Considera-se automaticamente contrato de emprego comercial em toda hipótese.',
          'Reconhece-se vocação religiosa/assistência espiritual sem vínculo celetista (mesmo havendo prebenda de sustento), salvo desvirtuamento empresarial comprovado.',
          'Proíbe qualquer auxílio de subsistência (côngrua/prebenda) ao pastor.',
          'Enquadra o pastor obrigatoriamente como servidor público.'
        ],
        correctIndex: 1,
        rationale: 'O vínculo pastoral decorre de chamada espiritual e eclesiástica, desde que não haja fraude ou desvirtuamento mercantil.'
      },
      {
        prompt: '5. Como deve ser tratada a contribuição previdenciária (INSS) sobre a prebenda/sustento pago ao ministro de confissão religiosa?',
        options: [
          'Os ministros religiosos são isentos de inscrição previdenciária.',
          'O ministro religioso é contribuinte individual da Previdência Social, devendo observar as regras vigentes de recolhimento e informação fiscal (eSocial/GFIP).',
          'A imunidade de impostos dos templos elimina a contribuição individual ao INSS.',
          'Deve ser paga apenas na aposentadoria.'
        ],
        correctIndex: 1,
        rationale: 'A imunidade tributária refere-se a impostos da instituição; o ministro enquadra-se como contribuinte individual perante o RGPS/INSS.'
      },
      {
        prompt: '6. O que caracteriza o risco trabalhista conhecido como "pejotização ilícita" na contratação de secretários, músicos ou zeladores?',
        options: [
          'Contratar empresa especializada de limpeza com equipe própria e autonomia real.',
          'Exigir que o trabalhador abra MEI apenas para mascarar rotina subordinada, pessoal, contínua e com horário fixo típico de empregado.',
          'Contratar advogado autônomo para parecer pontual.',
          'Firmar Termo de Voluntariado gratuito para ação social mensal.'
        ],
        correctIndex: 1,
        rationale: 'No Direito do Trabalho vigora a primazia da realidade: MEI com subordinação, habitualidade e pessoalidade pode ser convertido judicialmente em CLT.'
      },
      {
        prompt: '7. Em caso de contratação regular de empregado (ex.: auxiliar administrativo ou zelador) sob o regime da CLT, a igreja deve:',
        options: [
          'Pagar metade do salário mínimo por ser entidade religiosa.',
          'Registrar em CTPS/eSocial, recolher INSS patronal/terceiros conforme enquadramento legal, depositar FGTS, pagar férias + 1/3 e 13º salário.',
          'Dispensar exames admissionais e controle de jornada.',
          'Substituir férias por participação em retiros.'
        ],
        correctIndex: 1,
        rationale: 'A organização religiosa equipara-se a empregador comum quando contrata empregados celetistas em funções operacionais.'
      },
      {
        prompt: '8. Qual é o cuidado essencial ao remunerar um profissional autônomo eventual (ex.: técnico de som para um congresso anual)?',
        options: [
          'Pagar sem recibo e sem verificar retenções.',
          'Formalizar contrato ou Recibo de Pagamento Autônomo (RPA) / Nota Fiscal de prestação de serviço pontual, observando as retenções tributárias cabíveis.',
          'Exigir presença diária de segunda a sexta sem vínculo.',
          'Registrar o pagamento como "doação anônima".'
        ],
        correctIndex: 1,
        rationale: 'O RPA ou NFS-e para serviços genuinamente eventuais e autônomos formaliza a despesa e evita passivos fiscais e trabalhistas.'
      },
      {
        prompt: '9. Por que é importante separar no estatuto e nas atas o papel do "voluntário eclesiástico" do papel do "empregado contratado"?',
        options: [
          'Para proibir que membros contribuam voluntariamente.',
          'Para evitar confusão jurídica caso um empregado também frequente cultos como membro, delimitando jornada contratual versus participação religiosa espontânea.',
          'Para obrigar todo membro batizado a assinar carteira de trabalho.',
          'Para eliminar a necessidade de livro de atas.'
        ],
        correctIndex: 1,
        rationale: 'Muitas ações trabalhistas surgem quando empregados alegam horas extras por atividades religiosas fora do expediente sem clara distinção documental.'
      },
      {
        prompt: '10. Qual ferramenta preventiva deve acompanhar a gestão de pessoal e voluntariado em uma igreja organizada?',
        options: [
          'Ausência completa de cadastros para não gerar provas.',
          'Prontuários organizados com termos de voluntariado assinados, contratos de prestação de serviços, registros de CLT em dia e exames ocupacionais (PCMSO/PGR).',
          'Acordos informais registrados apenas em mensagens apagáveis.',
          'Substituição de contratos escritos por promessas verbais.'
        ],
        correctIndex: 1,
        rationale: 'Documentação trabalhista e de voluntariado em ordem é a melhor defesa em fiscalizações e reclamações.'
      }
    ]
  },
  {
    globalOrder: 6,
    title: 'Módulo 6 — Responsabilidade civil e prevenção de riscos',
    workloadHours: 4,
    summary: 'Deveres institucionais, proteção de pessoas, documentação de decisões e prevenção de situações litigiosas.',
    didacticContent: `## 1. Dever de Cuidado e Responsabilidade Civil da Igreja
Nos termos dos arts. 186, 927 e 932 do Código Civil, a organização religiosa responde pelos danos materiais ou morais causados a terceiros por ação ou omissão culposa de seus dirigentes, empregados ou prepostos no exercício de atividades institucionais. Isso inclui acidentes estruturais no templo, lesões em eventos e exposições indevidas à honra alheia.

## 2. Proteção Integral de Crianças, Adolescentes e Vulneráveis
O Estatuto da Criança e do Adolescente (ECA — Lei nº 8.069/1990) impõe prioridade absoluta na proteção de menores. Nas atividades da igreja (ministério infantil, acampamentos, retiros e ensaios), são medidas preventivas obrigatórias:
- Controle rigoroso de entrada e saída de crianças apenas pelos responsáveis autorizados (pulseira/crachá);
- Salas com visibilidade (portas com visor transparente) e proibição de permanência isolada de um adulto a sós com criança;
- Autorização expressa e escrita dos pais/responsáveis para passeios, retiros e deslocamentos externos (observando inclusive exigências do ECA para hospedagem e viagem).

## 3. Comunicação Pastoral, Disciplina e Mitigação de Litígios
Aconselhamentos pastorais devem respeitar sigilo e limites éticos, evitando conselhos que substituam atendimento médico/psicológico especializado quando necessário. Em processos disciplinares internos, jamais se deve expor faltas íntimas pelo nome em púlpito ou transmissão ao vivo (risco elevado de indenização por dano moral).`,
    bonusAttachment: {
      title: 'Protocolo Preventivo Escriba — Proteção de Menores, Eventos e Gestão de Crises (Módulo 6)',
      type: 'PDF',
      url: PROPOSTA_PDF_URL
    },
    examTitle: 'Avaliação do Módulo 6 — Responsabilidade civil e prevenção de riscos',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 6.',
    questions: [
      {
        prompt: '1. Nos termos do art. 932, III do Código Civil, a pessoa jurídica da igreja pode ser responsabilizada civilmente por atos danosos praticados por:',
        options: [
          'Apenas por estrangeiros sem vínculo com a comunidade.',
          'Seus dirigentes, empregados, serviçais e prepostos no exercício do trabalho ou função institucional que lhes competir.',
          'Exclusivamente por órgãos do governo municipal.',
          'Ninguém, pois organizações religiosas são imunes à responsabilidade civil.'
        ],
        correctIndex: 1,
        rationale: 'O art. 932 do CC prevê responsabilidade objetiva do empregador/comitente pelos atos ilícitos de seus prepostos em serviço.'
      },
      {
        prompt: '2. Qual medida preventiva é indispensável no funcionamento do Ministério Infantil da igreja?',
        options: [
          'Permitir que qualquer visitante retire a criança sem identificação.',
          'Adotar controle de check-in/check-out com identificação do responsável, ambientes com visibilidade, presença de ao menos dois monitores capacitados e ficha de alergias/saúde.',
          'Manter portas totalmente fechadas sem janelas ou controle de acesso.',
          'Dispensar cadastro de contatos de emergência dos pais.'
        ],
        correctIndex: 1,
        rationale: 'Protocolos rígidos de entrega de menores e supervisão em dupla reduzem drasticamente riscos de acidentes, extravios e abusos.'
      },
      {
        prompt: '3. Ao organizar acampamento ou retiro fora do templo envolvendo adolescentes menores de idade, é obrigação legal e preventiva essencial:',
        options: [
          'Levar os adolescentes apenas com aviso verbal no culto.',
          'Obter autorização expressa e assinada pelos pais ou responsáveis legais, observar regras do ECA sobre hospedagem/viagem e assegurar assistência médica básica.',
          'Permitir que menores dirijam veículos do evento.',
          'Omitir o endereço do local do retiro às famílias.'
        ],
        correctIndex: 1,
        rationale: 'O ECA exige autorizações específicas para viagem/hospedagem de menores e impõe rigoroso dever de guarda.'
      },
      {
        prompt: '4. Em relação à disciplina eclesiástica ou desligamento de membro, qual prática costuma gerar condenação judicial por danos morais?',
        options: [
          'Tratamento reservado, fraterno e documentado junto ao conselho competente previsto no estatuto.',
          'Exposição pública detalhada de falhas íntimas ou acusações nominais no púlpito e em transmissões on-line.',
          'Concessão de direito de resposta e oitiva prévia.',
          'Arquivamento sigiloso da ata de reunião reservada.'
        ],
        correctIndex: 1,
        rationale: 'A jurisprudência protege a autonomia disciplinar, mas condena humilhação pública e violação à honra e imagem.'
      },
      {
        prompt: '5. Caso um fiel sofra acidente físico nas dependências do templo em razão de piso escorregadio sem sinalização ou falha grave de manutenção, a igreja:',
        options: [
          'Está isenta automaticamente porque a entrada no culto é gratuita.',
          'Pode ser condenada a indenizar danos materiais, estéticos e morais por omissão do dever de segurança e manutenção predial.',
          'Transfere a culpa integralmente à prefeitura.',
          'Só responde se tiver cobrado ingresso.'
        ],
        correctIndex: 1,
        rationale: 'Quem mantém espaço aberto ao público tem o dever de zelar pela segurança estrutural e sinalização de riscos.'
      },
      {
        prompt: '6. Qual procedimento ético-jurídico deve ser observado no aconselhamento pastoral diante de casos de violência doméstica ou abuso contra menores?',
        options: [
          'Ocultar os fatos e desencorajar a vítima de procurar autoridades competentes.',
          'Acolher e proteger a vítima com segurança, encaminhar para rede de proteção profissional e comunicar autoridades competentes nos termos legais (ECA/Lei Maria da Penha).',
          'Realizar acareação forçada entre abusador e vítima menor de idade.',
          'Tratar crime contra menor exclusivamente como assunto interno sem proteção à vítima.'
        ],
        correctIndex: 1,
        rationale: 'A proteção integral da vida e da criança prevalece; acobertar violências agrava danos e gera responsabilização.'
      },
      {
        prompt: '7. Em eventos com grande aglomeração ou contratação de transporte fretado pela igreja, qual cuidado preventivo reduz riscos de sinistro?',
        options: [
          'Contratar transporte clandestino mais barato sem verificar habilitação ou seguro.',
          'Exigir documentação regular da empresa transportadora, seguro de passageiros, respeito à lotação do templo (AVCB) e brigada/apoio treinado.',
          'Bloquear saídas de emergência para controlar entrada.',
          'Dispensar qualquer plano de contingência.'
        ],
        correctIndex: 1,
        rationale: 'Diligência na contratação de terceiros e respeito às normas de lotação e evacuação previnem tragédias e responsabilidade civil.'
      },
      {
        prompt: '8. Sobre o uso de equipamentos sonoros em cultos (limites de decibéis e direito de vizinhança), a postura preventiva recomenda:',
        options: [
          'Ignorar reclamações de vizinhos invocando liberdade religiosa absoluta.',
          'Realizar tratamento acústico adequado e respeitar os limites municipais de ruído (horários e decibéis), buscando diálogo cordial com a vizinhança.',
          'Aumentar o volume durante a madrugada como resposta.',
          'Alegar que a Lei do Silêncio não se aplica a imóveis comerciais ou templos.'
        ],
        correctIndex: 1,
        rationale: 'O STF e os tribunais estaduais entendem que a liberdade de culto deve compatibilizar-se com o sossego público e limites acústicos municipais.'
      },
      {
        prompt: '9. Por que a documentação formal de decisões administrativas e termos de ciência (ex.: regulamentos de espaço, entrega de chaves, protocolos de segurança) é importante?',
        options: [
          'Para burocratizar desnecessariamente a liturgia.',
          'Porque demonstra boa-fé, diligência preventiva e comprova responsabilidades definidas em eventual apuração judicial.',
          'Para substituir o estatuto social.',
          'Para impedir a participação de novos membros.'
        ],
        correctIndex: 1,
        rationale: 'Registros claros demonstram diligência (ausência de culpa/negligência) e delimitam atribuições.'
      },
      {
        prompt: '10. Qual postura deve orientar a liderança ao receber notificação extrajudicial, intimação ou notícia de sinistro envolvendo a igreja?',
        options: [
          'Rasgar a notificação e não comparecer em audiência.',
          'Preservar todas as provas e registros, evitar declarações impulsivas em redes sociais e acionar imediatamente assessoria jurídica habilitada.',
          'Apagar gravações de câmeras de segurança do templo.',
          'Expor o autor da ação no culto seguinte.'
        ],
        correctIndex: 1,
        rationale: 'Preservação probatória e atuação técnica imediata evitam revelia, multas e agravamento de litígios.'
      }
    ]
  },
  {
    globalOrder: 7,
    title: 'Módulo 7 — Proteção de dados e documentos',
    workloadHours: 3,
    summary: 'Fundamentos da LGPD, dados sensíveis, cadastros, imagens, acesso a documentos e segurança.',
    didacticContent: `## 1. A LGPD (Lei nº 13.709/2018) nas Organizações Religiosas
A Lei Geral de Proteção de Dados aplica-se plenamente às organizações religiosas sempre que realizarem tratamento de dados pessoais (fichas de membros, listas de oração, inscrições em eventos, transmissões ao vivo e cadastros financeiros). Mais ainda: o art. 5º, II da LGPD classifica expressamente a **convicção religiosa** como **dado pessoal sensível**, exigindo proteção jurídica e técnica reforçada.

## 2. Bases Legais, Consentimento e Transparência
Todo tratamento de dados na igreja deve ter **finalidade específica, adequação e necessidade** (minimização de coleta). Recomenda-se:
- **Aviso de Privacidade claro** nas fichas de membresia e formulários digitais de inscrição;
- **Termo de Autorização de Uso de Imagem e Voz**, com atenção redobrada e **consentimento específico de pelo menos um dos pais ou responsável legal** quando houver captação de imagem ou dados de crianças (art. 14 da LGPD);
- **Cuidado em pedidos de oração e grupos de mensagens:** jamais divulgar problemas de saúde, endereços ou situações familiares íntimas sem autorização do titular.

## 3. Segurança da Informação e Controle de Documentos
As planilhas, sistemas de secretaria e arquivos físicos da igreja devem adotar controle de acesso restrito (senhas individuais, backups criptografados, armários trancados), evitando compartilhamento irrestrito em celulares particulares de voluntários e garantindo ao membro titular o direito de atualização ou eliminação de seus dados quando aplicável.`,
    examTitle: 'Avaliação do Módulo 7 — Proteção de dados e documentos',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 7.',
    questions: [
      {
        prompt: '1. Segundo o art. 5º, II da LGPD (Lei nº 13.709/2018), a informação sobre a "convicção religiosa" de uma pessoa física é classificada como:',
        options: [
          'Dado público irrestrito de livre comercialização.',
          'Dado pessoal sensível, sujeito a hipóteses legais mais rigorosas de tratamento e segurança.',
          'Dado excluído totalmente da incidência da LGPD.',
          'Informação meramente estatística sem titular.'
        ],
        correctIndex: 1,
        rationale: 'A convicção religiosa figura expressamente no rol de dados sensíveis do art. 5º, II da LGPD.'
      },
      {
        prompt: '2. As organizações religiosas estão dispensadas de cumprir a LGPD por não possuírem fins lucrativos?',
        options: [
          'Sim, a LGPD aplica-se apenas a bancos e lojas virtuais.',
          'Não. A LGPD aplica-se a qualquer pessoa natural ou jurídica (inclusive igrejas) que realize tratamento de dados pessoais, especialmente no exercício de atividades organizacionais e digitais.',
          'Apenas igrejas com mais de dez mil membros precisam cumprir a lei.',
          'A lei aplica-se apenas a dados bancários, não a fichas de membros.'
        ],
        correctIndex: 1,
        rationale: 'A exceção do art. 4º da LGPD abrange fins exclusivamente particulares ou jornalísticos/artísticos específicos, não a gestão cadastral institucional de igrejas.'
      },
      {
        prompt: '3. Qual princípio da LGPD orienta a igreja a coletar na ficha de membro apenas os dados realmente necessários para a finalidade pastoral/administrativa?',
        options: [
          'Princípio da acumulação máxima.',
          'Princípio da necessidade (minimização de dados) e da finalidade.',
          'Princípio da publicidade irrestrita.',
          'Princípio da gratuidade contratual.'
        ],
        correctIndex: 1,
        rationale: 'Não se deve coletar dados excessivos ou desconectados do propósito legítimo informado ao titular.'
      },
      {
        prompt: '4. Ao transmitir cultos ao vivo pela internet ou publicar fotos de eventos da igreja nas redes sociais, qual é a medida preventiva recomendada?',
        options: [
          'Focar propositalmente em crianças em close sem ciência dos pais.',
          'Informar claramente sobre a captação de imagens nos ambientes (avisos visíveis), adotar termos de autorização de imagem e resguardar áreas reservadas a quem não deseja ser filmado.',
          'Vender o banco de imagens para anunciantes externos.',
          'Publicar nomes completos e endereços junto às fotos de visitantes.'
        ],
        correctIndex: 1,
        rationale: 'Informação prévia, consentimento específico (especialmente para menores) e respeito a quem não quer exposição evitam conflitos de imagem.'
      },
      {
        prompt: '5. Conforme o art. 14 da LGPD, o tratamento de dados pessoais de crianças (como cadastros do Ministério Infantil ou uso de imagem) deve ser realizado:',
        options: [
          'Com o consentimento específico e em destaque dado por pelo menos um dos pais ou pelo responsável legal.',
          'Mediante autorização apenas da própria criança de 7 anos.',
          'Sem conhecimento dos pais para agilizar o cadastro.',
          'Com publicação aberta na página inicial do site da igreja.'
        ],
        correctIndex: 0,
        rationale: 'O art. 14, § 1º exige consentimento específico e destacado de pelo menos um dos pais ou responsável legal para dados de crianças.'
      },
      {
        prompt: '6. Qual é um erro grave à luz da LGPD no manejo de "pedidos de oração" ou acompanhamento pastoral?',
        options: [
          'Manter o pedido apenas entre a equipe pastoral autorizada sob sigilo.',
          'Compartilhar diagnósticos médicos, crises conjugais ou documentos pessoais em grupos abertos de WhatsApp ou boletins sem autorização expressa do titular.',
          'Solicitar apenas o primeiro nome quando o titular prefere reserva.',
          'Excluir a anotação quando o titular solicita.'
        ],
        correctIndex: 1,
        rationale: 'Dados de saúde e vida privada também são sensíveis; divulgá-los sem consentimento viola privacidade e LGPD.'
      },
      {
        prompt: '7. Como a secretaria da igreja deve armazenar fichas cadastrais, atas digitais e planilhas financeiras com CPFs?',
        options: [
          'Em pastas públicas na nuvem com link aberto para qualquer pessoa.',
          'Com controle de acesso restrito por perfil, senhas fortes, armazenamento seguro/criptografado e backup regular, evitando trânsito em dispositivos pessoais sem proteção.',
          'Em caixas abertas na entrada do templo.',
          'Enviando a planilha completa para todos os membros por e-mail.'
        ],
        correctIndex: 1,
        rationale: 'Medidas técnicas e administrativas de segurança (art. 46 da LGPD) protegem os dados contra acessos não autorizados e vazamentos.'
      },
      {
        prompt: '8. Caso um ex-membro solicite à igreja acesso aos dados pessoais mantidos em seu cadastro ou a correção/eliminação de dados não obrigatórios por lei:',
        options: [
          'A igreja pode ignorar o pedido indefinidamente.',
          'A igreja deve responder tempestivamente ao titular (art. 18 da LGPD), corrigindo ou eliminando dados tratados com base em consentimento, ressalvados os registros que precisem ser guardados por obrigação legal/fiscal ou atas históricas.',
          'A igreja deve cobrar uma taxa punitiva para apagar o cadastro.',
          'A igreja deve apagar também todas as atas de assembleia registradas em cartório.'
        ],
        correctIndex: 1,
        rationale: 'O titular tem direito de acesso, correção e eliminação, conciliado com a obrigação legal de guarda de documentos fiscais e atos societários (art. 16).'
      },
      {
        prompt: '9. Quando a igreja utiliza softwares terceirizados de gestão eclesiástica ou envio de cobranças/doações, ela deve:',
        options: [
          'Escolher qualquer sistema gratuito sem verificar quem acessa os dados.',
          'Avaliar a idoneidade e segurança do fornecedor (operador de dados) e verificar termos/cláusulas de confidencialidade e conformidade com a LGPD.',
          'Compartilhar uma única senha entre todos os usuários.',
          'Desativar todas as senhas para facilitar o acesso.'
        ],
        correctIndex: 1,
        rationale: 'Como controladora, a igreja responde solidariamente se escolher ou gerir negligentemente operadores sem segurança adequada.'
      },
      {
        prompt: '10. Qual documento interno ajuda uma igreja a organizar e comprovar suas boas práticas de proteção de dados e documentos?',
        options: [
          'Uma Política de Privacidade e Governança Documental simples, acessível e aplicada ao treinamento da equipe de secretaria, mídia e ministério infantil.',
          'Um aviso proibindo reclamações internas.',
          'A exclusão completa de todas as fichas de membresia.',
          'A substituição da secretaria por postagens públicas em redes sociais.'
        ],
        correctIndex: 0,
        rationale: 'Política interna clara + treinamento periódico da equipe formam a base da conformidade contínua em proteção de dados.'
      }
    ]
  },
  {
    globalOrder: 8,
    title: 'Módulo 8 — Oficina de casos e organização documental',
    workloadHours: 3,
    summary: 'Estudos de caso e exercícios com modelos didáticos e listas de verificação.',
    didacticContent: `## 1. Metodologia de Auditoria Documental Preventiva
No último módulo do curso, o aluno integra os sete módulos anteriores por meio de estudos de caso práticos e listas de verificação aplicáveis à rotina das igrejas:
- **Eixo Societário e Registral:** estatuto atualizado ao Código Civil, atas de eleição vigentes averbadas no RCPJ, livro de presença e cadastro de membros.
- **Eixo Fiscal e Imobiliário:** CNPJ ativo (CNAE 9491-0/00), e-CNPJ válido, escrituração contábil assinada, entregas acessórias em dia, alvará e AVCB vigentes, contratos/escrituras em nome da pessoa jurídica.
- **Eixo Trabalhista e Voluntariado:** registro CLT para funções subordinadas operacionais, termos da Lei 9.608/98 para voluntários e RPAs/contratos para autônomos eventuais.
- **Eixo Riscos e LGPD:** protocolo do Ministério Infantil, autorizações de viagem/imagem e controle seguro de dados sensíveis.

## 2. Análise de Casos Hipotéticos (Síntese Decisória)
Ao diagnosticar pendências (ex.: mandato vencido há dois anos, conta bancária em CPF do tesoureiro, ausência de termo de voluntariado ou coleta excessiva de dados), o gestor eclesiástico aprende a priorizar ações corretivas documentadas junto a contador e advogado habilitado, transformando a administração da igreja em testemunho de ordem, integridade e segurança jurídica.`,
    bonusAttachment: {
      title: 'Checklist Geral Escriba — Auditoria Documental e Regularidade de Igrejas (Módulo 8)',
      type: 'PDF',
      url: PROPOSTA_PDF_URL
    },
    examTitle: 'Avaliação do Módulo 8 — Oficina de casos e organização documental',
    examInstructions:
      'Avaliação objetiva composta por 10 questões de múltipla escolha (1,0 ponto cada · escala 0,0 a 10,0), baseada no Módulo 8.',
    questions: [
      {
        prompt: '1. Caso prático: Uma igreja descobre que o mandato de sua diretoria expirou há 14 meses e o banco bloqueou o acesso à conta. Qual é a solução juridicamente adequada?',
        options: [
          'Passar a depositar os dízimos na conta pessoal do tesoureiro.',
          'Convocar Assembleia Geral conforme o rito estatutário (ou rito de regularização previsto), eleger/ratificar a diretoria em ata com lista de presença e averbar no RCPJ para atualizar o banco e a Receita.',
          'Alterar manualmente a data da ata antiga sem nova assembleia.',
          'Abrir um segundo CNPJ paralelo para contornar o bloqueio.'
        ],
        correctIndex: 1,
        rationale: 'Somente a regularização assemblear documentada e averbada no RCPJ restabelece legitimamente a representação legal.'
      },
      {
        prompt: '2. Caso prático: Um templo funciona há três anos em galpão alugado sem AVCB do Corpo de Bombeiros nem alvará. Qual providência prioritária a gestão deve adotar?',
        options: [
          'Continuar indefinidamente invocando imunidade tributária.',
          'Consultar engenheiro/despachante técnico e prefeitura para adequar saídas de emergência, extintores/sinalização e obter CLCB/AVCB e alvará de funcionamento.',
          'Retirar todas as cadeiras e proibir extintores.',
          'Transferir o contrato de aluguel para o CPF do zelador.'
        ],
        correctIndex: 1,
        rationale: 'A proteção da vida dos frequentadores e a regularidade administrativa exigem AVCB/CLCB e alvará válidos.'
      },
      {
        prompt: '3. Caso prático: Uma igreja precisa de alguém diariamente, de terça a domingo, das 8h às 17h, para limpeza e recepção sob ordens diretas do secretário, recebendo valor fixo mensal. O enquadramento correto é:',
        options: [
          'Voluntariado sem contrato.',
          'Empregado contratado sob o regime da CLT, com registro formal e encargos trabalhistas.',
          'Autônomo eventual sem vínculo.',
          'Ministro de confissão religiosa.'
        ],
        correctIndex: 1,
        rationale: 'Pessoalidade, subordinação, habitualidade diária e remuneração configuram relação de emprego típica (art. 3º CLT).'
      },
      {
        prompt: '4. Caso prático: Membros atuam espontaneamente aos domingos no acolhimento e cantina social sem salário nem jornada imposta. Qual documento deve ser assinado?',
        options: [
          'Carteira de Trabalho (CTPS).',
          'Termo de Adesão ao Serviço Voluntário nos termos da Lei nº 9.608/1998.',
          'Contrato social de sociedade limitada.',
          'Nota promissória em branco.'
        ],
        correctIndex: 1,
        rationale: 'O Termo de Adesão da Lei 9.608/98 formaliza o voluntariado genuíno e previne interpretações equivocadas.'
      },
      {
        prompt: '5. Caso prático: Durante um retiro de jovens, a equipe de mídia deseja publicar vídeos com crianças do departamento infantil no canal público da igreja. O que deve existir previamente?',
        options: [
          'Apenas boa intenção da equipe de comunicação.',
          'Consentimento específico e destacado de pelo menos um dos pais ou responsável legal autorizando o uso de imagem (art. 14 da LGPD).',
          'Autorização verbal dada pela própria criança.',
          'Publicação sem identificação mas com dados de endereço na legenda.'
        ],
        correctIndex: 1,
        rationale: 'O tratamento de imagem/dados de crianças depende de consentimento específico de um dos pais/responsável legal.'
      },
      {
        prompt: '6. Em uma auditoria documental preventiva anual da igreja, quais pastas fundamentais devem ser conferidas?',
        options: [
          'Apenas folder de congressos antigos.',
          '1) Atos societários/atas no RCPJ; 2) Fiscal/contábil e e-CNPJ; 3) Imóveis/alvarás/AVCB; 4) Trabalhista/voluntariado; 5) LGPD e protocolos de proteção.',
          'Somente recibos de supermercado sem notas fiscais.',
          'Exclusivamente listas de presença de cultos festivos.'
        ],
        correctIndex: 1,
        rationale: 'A organização por cinco eixos documentais cobre todos os riscos críticos da administração eclesiástica.'
      },
      {
        prompt: '7. Caso prático: O estatuto da igreja foi redigido em 1995 e nunca foi adaptado às disposições do Código Civil de 2002 (Lei 10.825/2003). Qual recomendação é correta?',
        options: [
          'Ignorar o texto antigo e aplicar regras inventadas em reunião.',
          'Promover revisão jurídica técnica e aprovar reforma estatutária em Assembleia Geral regularmente convocada, averbando o novo estatuto no RCPJ.',
          'Jogar fora o estatuto de 1995 e abrir outro CNPJ sem encerrar o anterior.',
          'Registrar o novo estatuto apenas na prefeitura.'
        ],
        correctIndex: 1,
        rationale: 'Atualizar o estatuto mediante reforma regular preserva a continuidade histórica do CNPJ e adequa quóruns e governança ao CC vigente.'
      },
      {
        prompt: '8. Qual papel deve ser desempenhado pelo "Arquivo Histórico e Documental" da secretaria da igreja?',
        options: [
          'Descartar livros de atas e escrituras após cinco anos.',
          'Preservar permanentemente estatutos, atas, escrituras e registros fundacionais, além de guardar documentos fiscais e trabalhistas pelos prazos prescricionais legais.',
          'Circular documentos confidenciais em grupos de mensagens.',
          'Manter tudo em um único pen drive sem cópia de segurança.'
        ],
        correctIndex: 1,
        rationale: 'Atos constitutivos e documentos imobiliários exigem guarda permanente; documentos fiscais/trabalhistas seguem prazos legais com backup seguro.'
      },
      {
        prompt: '9. Quando uma organização religiosa adota controles internos sérios, prestação de contas e conformidade jurídica, o resultado institucional é:',
        options: [
          'Perda de espiritualidade na congregação.',
          'Proteção dos líderes, segurança patrimonial, credibilidade pública e liberdade para cumprir a missão espiritual sem embaraços evitáveis.',
          'Obrigatoriedade de converter a igreja em empresa comercial.',
          'Substituição dos cultos por reuniões cartoriais.'
        ],
        correctIndex: 1,
        rationale: 'Boa governança jurídica é instrumento de proteção e fidelidade para que a igreja foque com tranquilidade em sua vocação espiritual e social.'
      },
      {
        prompt: '10. Qual atitude demonstra maturidade jurídica ao utilizar os checklists e modelos didáticos obtidos neste curso livre?',
        options: [
          'Aplicar minutas genéricas cegamente sem conferir o estatuto local.',
          'Usar os modelos como referência educativa e organizacional, adaptando-os à realidade da comunidade com acompanhamento de advogado e contador quando o caso exigir.',
          'Assinar contratos em nome de terceiros sem procuração.',
          'Dispensar registros contábeis por entender que modelos substituem balanços.'
        ],
        correctIndex: 1,
        rationale: 'Modelos didáticos orientam a organização interna, devendo ser validados tecnicamente por profissionais habilitados em demandas concretas.'
      }
    ]
  }
];

function stripModulePrefix(rawTitle: string): string {
  return String(rawTitle || '').trim();
}

export function seedAssessmentsForCohortModules(db: Database.Database, cohortId: number) {
  const cohort = db
    .prepare(
      `SELECT c.id as cohort_id, c.course_id, c.end_date, cr.title as course_title, cr.area
       FROM cohorts c
       JOIN courses cr ON cr.id = c.course_id
       WHERE c.id = ?`
    )
    .get(cohortId) as
    | { cohort_id: number; course_id: number; end_date: string; course_title: string; area: string }
    | undefined;

  if (!cohort) return;

  const isDireito =
    cohort.area === 'Jurídica' || cohort.course_title.toLowerCase().includes('direito');
  const blueprints = isDireito ? DIREITO_MODULES : CRISTOLOGIA_MODULES;

  const modules = db
    .prepare(
      `SELECT m.id, m.title, m.order_index, m.discipline_id
       FROM modules m
       JOIN disciplines d ON d.id = m.discipline_id
       WHERE d.cohort_id = ?
       ORDER BY d.id ASC, m.order_index ASC, m.id ASC`
    )
    .all(cohortId) as Array<{ id: number; title: string; order_index: number; discipline_id: number }>;

  const updateModuleStmt = db.prepare(
    `UPDATE modules
     SET title = ?, workload_hours = ?, summary = ?, didactic_content = ?
     WHERE id = ?`
  );

  const insertAssessStmt = db.prepare(
    `INSERT INTO assessments (discipline_id, course_id, module_id, assessment_kind, title, instructions, time_limit_minutes, due_date, max_score, generated_by_ai)
     VALUES (?, ?, ?, 'module_exam', ?, ?, 35, ?, 10.0, 0)`
  );

  const insertQStmt = db.prepare(
    `INSERT INTO assessment_questions (assessment_id, type, prompt, options_json, correct_option_index, rationale, points, order_index)
     VALUES (?, 'multipla_escolha', ?, ?, ?, ?, 1.0, ?)`
  );

  const dueDate = cohort.end_date || '2026-12-30';

  modules.forEach((mod, idx) => {
    const bp = blueprints[idx];
    if (!bp) return;

    updateModuleStmt.run(
      stripModulePrefix(bp.title),
      bp.workloadHours,
      bp.summary,
      bp.didacticContent,
      mod.id
    );

    // Ensure at least one lesson exists per module
    let firstLesson = db
      .prepare('SELECT id FROM lessons WHERE module_id = ? ORDER BY order_index ASC, id ASC LIMIT 1')
      .get(mod.id) as { id: number } | undefined;

    if (!firstLesson) {
      const insLes = db
        .prepare(
          `INSERT INTO lessons (module_id, title, description, video_url, duration_minutes, order_index)
           VALUES (?, ?, ?, ?, ?, 1)`
        )
        .run(
          mod.id,
          `Aula 1: ${bp.title}`,
          bp.summary,
          'https://www.youtube.com/embed/ysz5S6PUM-U',
          18
        );
      firstLesson = { id: Number(insLes.lastInsertRowid) };
    }

    // Sync conditional bonus attachment: ONLY modules with bonusAttachment have is_bonus = 1
    db.prepare(
      `UPDATE lesson_attachments
       SET is_bonus = 0
       WHERE lesson_id IN (SELECT id FROM lessons WHERE module_id = ?)`
    ).run(mod.id);

    if (bp.bonusAttachment) {
      const existingBonus = db
        .prepare(
          `SELECT la.id
           FROM lesson_attachments la
           JOIN lessons l ON l.id = la.lesson_id
           WHERE l.module_id = ? AND la.title = ?
           LIMIT 1`
        )
        .get(mod.id, bp.bonusAttachment.title) as { id: number } | undefined;

      if (existingBonus) {
        db.prepare('UPDATE lesson_attachments SET is_bonus = 1, type = ?, url = ? WHERE id = ?').run(
          bp.bonusAttachment.type,
          bp.bonusAttachment.url,
          existingBonus.id
        );
      } else {
        db.prepare(
          `INSERT INTO lesson_attachments (lesson_id, title, type, url, is_bonus)
           VALUES (?, ?, ?, ?, 1)`
        ).run(
          firstLesson.id,
          bp.bonusAttachment.title,
          bp.bonusAttachment.type,
          bp.bonusAttachment.url
        );
      }
    }

    // Ensure 10-question module_exam for this module
    const existingExam = db
      .prepare(
        `SELECT id FROM assessments
         WHERE module_id = ? AND assessment_kind = 'module_exam'
         ORDER BY id ASC LIMIT 1`
      )
      .get(mod.id) as { id: number } | undefined;

    let examId = existingExam?.id;
    if (!examId) {
      const info = insertAssessStmt.run(
        mod.discipline_id,
        cohort.course_id,
        mod.id,
        bp.examTitle,
        bp.examInstructions,
        dueDate
      );
      examId = Number(info.lastInsertRowid);
    } else {
      db.prepare(
        `UPDATE assessments
         SET title = ?, instructions = ?, max_score = 10.0, course_id = ?
         WHERE id = ?`
      ).run(bp.examTitle, bp.examInstructions, cohort.course_id, examId);
    }

    const qCount = (
      db.prepare('SELECT COUNT(*) as cnt FROM assessment_questions WHERE assessment_id = ?').get(examId) as {
        cnt: number;
      }
    ).cnt;

    if (qCount === 0) {
      bp.questions.forEach((q, qIdx) => {
        insertQStmt.run(
          examId,
          q.prompt,
          JSON.stringify(q.options),
          q.correctIndex,
          q.rationale,
          qIdx + 1
        );
      });
    } else {
      // Backfill rationale on existing seeded questions if missing
      const existingQs = db
        .prepare('SELECT id, order_index, rationale FROM assessment_questions WHERE assessment_id = ? ORDER BY order_index ASC')
        .all(examId) as Array<{ id: number; order_index: number; rationale: string | null }>;

      for (const eq of existingQs) {
        if (!eq.rationale) {
          const matched = bp.questions[eq.order_index - 1];
          if (matched) {
            db.prepare('UPDATE assessment_questions SET rationale = ? WHERE id = ?').run(matched.rationale, eq.id);
          }
        }
      }
    }
  });
}

export function ensureCurriculumModulesAndExams(db: Database.Database) {
  // 1. Add missing columns across modules, lesson_attachments, assessments, assessment_questions, assessment_submissions
  const modCols = db.prepare('PRAGMA table_info(modules)').all() as Array<{ name: string }>;
  const modColNames = new Set(modCols.map((c) => c.name));
  if (!modColNames.has('workload_hours')) {
    db.exec('ALTER TABLE modules ADD COLUMN workload_hours INTEGER NOT NULL DEFAULT 4');
  }
  if (!modColNames.has('summary')) {
    db.exec("ALTER TABLE modules ADD COLUMN summary TEXT NOT NULL DEFAULT ''");
  }
  if (!modColNames.has('didactic_content')) {
    db.exec("ALTER TABLE modules ADD COLUMN didactic_content TEXT NOT NULL DEFAULT ''");
  }

  const attCols = db.prepare('PRAGMA table_info(lesson_attachments)').all() as Array<{ name: string }>;
  const attColNames = new Set(attCols.map((c) => c.name));
  if (!attColNames.has('is_bonus')) {
    db.exec('ALTER TABLE lesson_attachments ADD COLUMN is_bonus INTEGER NOT NULL DEFAULT 0');
  }

  const assessCols = db.prepare('PRAGMA table_info(assessments)').all() as Array<{ name: string }>;
  const assessColNames = new Set(assessCols.map((c) => c.name));
  if (!assessColNames.has('assessment_kind')) {
    db.exec("ALTER TABLE assessments ADD COLUMN assessment_kind TEXT NOT NULL DEFAULT 'general'");
  }
  if (!assessColNames.has('course_id')) {
    db.exec('ALTER TABLE assessments ADD COLUMN course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE');
  }
  if (!assessColNames.has('generated_by_ai')) {
    db.exec('ALTER TABLE assessments ADD COLUMN generated_by_ai INTEGER NOT NULL DEFAULT 0');
  }

  const qCols = db.prepare('PRAGMA table_info(assessment_questions)').all() as Array<{ name: string }>;
  const qColNames = new Set(qCols.map((c) => c.name));
  if (!qColNames.has('rationale')) {
    db.exec('ALTER TABLE assessment_questions ADD COLUMN rationale TEXT');
  }

  const subCols = db.prepare('PRAGMA table_info(assessment_submissions)').all() as Array<{ name: string }>;
  const subColNames = new Set(subCols.map((c) => c.name));
  if (!subColNames.has('attempts_count')) {
    db.exec('ALTER TABLE assessment_submissions ADD COLUMN attempts_count INTEGER NOT NULL DEFAULT 1');
  }
  if (!subColNames.has('ai_feedback')) {
    db.exec('ALTER TABLE assessment_submissions ADD COLUMN ai_feedback TEXT');
  }
  if (!subColNames.has('ai_review_json')) {
    db.exec('ALTER TABLE assessment_submissions ADD COLUMN ai_review_json TEXT');
  }
  if (!subColNames.has('graded_by')) {
    db.exec("ALTER TABLE assessment_submissions ADD COLUMN graded_by TEXT DEFAULT 'Sistema'");
  }

  db.exec(`
    UPDATE assessments
    SET course_id = (SELECT d.course_id FROM disciplines d WHERE d.id = assessments.discipline_id)
    WHERE course_id IS NULL
  `);

  // 2. Ensure module_material_reads and audit_logs tables exist
  db.exec(`
    CREATE TABLE IF NOT EXISTS module_material_reads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      module_id INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
      read_at TEXT NOT NULL DEFAULT (datetime('now')),
      downloaded_pdf INTEGER NOT NULL DEFAULT 0,
      UNIQUE(student_id, module_id)
    );

    CREATE INDEX IF NOT EXISTS idx_module_material_reads_student
      ON module_material_reads(student_id, module_id);

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('aluno', 'certificado', 'solicitacao', 'sistema')),
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id INTEGER,
      target_student_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      summary TEXT NOT NULL,
      metadata_json TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_audit_logs_category_created
      ON audit_logs(category, created_at DESC, id DESC);
  `);

  // 3. Remove unsubmitted legacy course_final or unsubmitted old general module-1 quizzes
  //    so each of the 8 modules holds its official 10-question module_exam
  db.exec(`
    DELETE FROM assessments
    WHERE assessment_kind IN ('course_final', 'general')
      AND id NOT IN (SELECT DISTINCT assessment_id FROM assessment_submissions)
  `);

  // 4. Sync all existing cohorts with the 8-module architecture, didactic content, conditional bonus items, and 10-question module exams
  const cohorts = db.prepare('SELECT id FROM cohorts ORDER BY id ASC').all() as Array<{ id: number }>;
  const tx = db.transaction(() => {
    for (const c of cohorts) {
      seedAssessmentsForCohortModules(db, c.id);
    }

    // Seed baseline audit entries if empty
    const auditCnt = (db.prepare('SELECT COUNT(*) as c FROM audit_logs').get() as { c: number }).c;
    if (auditCnt === 0) {
      const admin = db.prepare("SELECT id, name, role FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1").get() as any;
      const student = db.prepare("SELECT id, name FROM users WHERE role = 'aluno' ORDER BY id ASC LIMIT 1").get() as any;
      const doc = db.prepare('SELECT id, student_id, doc_type, verification_hash FROM issued_documents ORDER BY id ASC LIMIT 1').get() as any;
      const ticket = db.prepare('SELECT id, protocol_code, requester_id, subject FROM support_tickets ORDER BY id ASC LIMIT 1').get() as any;

      const insAudit = db.prepare(`
        INSERT INTO audit_logs (actor_id, actor_name, actor_role, category, action, entity_type, entity_id, target_student_id, summary, metadata_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      if (admin && student) {
        insAudit.run(
          admin.id,
          admin.name,
          admin.role,
          'aluno',
          'MATRICULA_INICIAL_REGISTRADA',
          'enrollment',
          null,
          student.id,
          `Registro inicial de matrícula validado para ${student.name}.`,
          JSON.stringify({ origin: 'seed_baseline' })
        );
      }

      if (admin && doc) {
        insAudit.run(
          admin.id,
          admin.name,
          admin.role,
          'certificado',
          'DOCUMENTO_ACADEMICO_EMITIDO',
          'issued_document',
          doc.id,
          doc.student_id,
          `Documento oficial (${doc.doc_type}) emitido com código ${doc.verification_hash}.`,
          JSON.stringify({ docType: doc.doc_type, verificationHash: doc.verification_hash })
        );
      }

      if (admin && ticket) {
        insAudit.run(
          admin.id,
          admin.name,
          admin.role,
          'solicitacao',
          'SOLICITACAO_RESPONDIDA',
          'support_ticket',
          ticket.id,
          ticket.requester_id,
          `Solicitação ${ticket.protocol_code} ("${ticket.subject}") atendida pela Secretaria Acadêmica.`,
          JSON.stringify({ protocolCode: ticket.protocol_code })
        );
      }
    }
  });

  tx();
}
