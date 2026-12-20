export const COUPLE = {
  bride: {
    name: "Luíza",
    fullName: "Luíza Araújo Baptista",
    age: 25,
    course: "Medicina",
    university: "UERJ",
  },
  groom: {
    name: "Pedro",
    age: 23,
  },
  datingSinceIso: "2018-04-14",
  nextAnniversaryDisplay: "14.04.2027",
  yearsTogether: 8,
  weddingDateIso: "2027-08-09T00:00:00-03:00",
  weddingDateDisplay: "09.08.2027",
} as const;

export interface StoryImage {
  src: string;
  alt: string;
  caption?: string;
}

export interface StoryChapter {
  id: string;
  era: string;
  title: string;
  subtitle: string;
  description: string;
  images: StoryImage[];
  awaitingPhotos?: boolean;
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: "onde-tudo-comecou",
    era: "14.04.2018 · O Início",
    title: "Antes de tudo, nós dois pequenos",
    subtitle: "O começo de uma história que virou destino",
    description:
      "Espaço reservado para nossas fotos pequenos — chegando em breve.",
    images: [],
    awaitingPhotos: true,
  },
  {
    id: "oito-anos-juntos",
    era: "8 anos → 9 anos em 14.04.2027",
    title: "Crescer juntos foi a melhor escolha",
    subtitle: "Oito anos de parceria, risadas e cumplicidade",
    description:
      "Cada fase ganhou mais sentido porque atravessamos lado a lado — celebrando as conquistas, dividindo os dias corridos e escolhendo um ao outro todos os dias.",
    images: [
      {
        src: "/media/casal-beijo.jpg",
        alt: "Pedro e Luíza se beijando em um momento de carinho",
        caption: "O nosso lugar favorito sempre foi perto um do outro.",
      },
      {
        src: "/media/luiza-drink.jpg",
        alt: "Luíza sorrindo durante um brinde especial",
        caption: "Seu sorriso que ilumina qualquer noite.",
      },
    ],
  },
  {
    id: "dra-luiza-uerj",
    era: "Medicina UERJ · Lux in Umbra",
    title: "Ver você realizar o sonho do jaleco",
    subtitle: "Orgulho de acompanhar de perto a futura Dra. Luíza",
    description:
      "Entre estudos, plantões e corredores da UERJ, ver a sua dedicação à Medicina e o carinho com que você cuida das pessoas só me faz te admirar ainda mais.",
    images: [
      {
        src: "/media/luiza-jaleco-uerj.jpg",
        alt: "Luíza de jaleco da Medicina UERJ",
        caption: "Dra. Luíza — vocação, entrega e brilho nos olhos.",
      },
      {
        src: "/media/casal-jaleco-uerj.jpg",
        alt: "Pedro e Luíza juntos com o jaleco da UERJ",
        caption: "Celebrando juntos cada degrau dessa conquista.",
      },
      {
        src: "/media/luiza-uerj-campus.jpg",
        alt: "Luíza no campus da UERJ",
        caption: "Os dias na UERJ que moldaram esse sonho.",
      },
    ],
  },
  {
    id: "nossa-familia",
    era: "Nosso lar",
    title: "A vida simples com o Bento",
    subtitle: "Os dias calmos que já têm cara de casa nossa",
    description:
      "Nos domingos preguiçosos, nos cochilos no sofá e na rotina leve ao lado do Bento, já dá para sentir o gostinho da família que estamos construindo.",
    images: [
      {
        src: "/media/pedro-cachorro-sofa.jpg",
        alt: "Pedro descansando no sofá com o Bento",
        caption: "Os melhores momentos de pausa com o Bento.",
      },
      {
        src: "/media/pedro-cachorro-cama.jpg",
        alt: "Pedro e Bento na cama em um momento de descanso",
        caption: "A tranquilidade de estar em casa.",
      },
      {
        src: "/media/pedro-notebook.jpg",
        alt: "Pedro trabalhando no notebook",
        caption: "Construindo planos e sonhando alto pelo nosso futuro.",
      },
    ],
  },
  {
    id: "o-nosso-lugar",
    era: "Rumo a 09.08.2027",
    title: "O cenário onde vamos dizer sim",
    subtitle: "Onde 8 anos de namoro viram o nosso para sempre",
    description:
      "Quando visitamos esse lugar juntos, tudo ficou ainda mais real. Em 9 de agosto de 2027, é aqui que começa o capítulo mais bonito das nossas vidas.",
    images: [
      {
        src: "/media/casal-local-casamento.jpg",
        alt: "Pedro e Luíza no local do casamento",
        caption: "Imaginando o nosso 09.08.2027 nesse cenário.",
      },
      {
        src: "/media/casal-espelho-casamento.jpg",
        alt: "Pedro e Luíza no espelho durante visita ao local do casamento",
        caption: "O reflexo de tudo o que estamos prestes a viver.",
      },
      {
        src: "/media/local-casamento-vista.jpg",
        alt: "Vista panorâmica do local do casamento",
        caption: "O horizonte que vai testemunhar o nosso sim.",
      },
    ],
  },
];

export interface MemoryItem {
  id: string;
  type: "image" | "video";
  src: string;
  caption: string;
  date: string;
  location?: string;
  featured?: boolean;
}

export interface TimeCapsule {
  id: string;
  title: string;
  unlockDateIso: string;
  previewHint: string;
  message: string;
}

export interface YearGoal {
  id: string;
  title: string;
  category: string;
  done: boolean;
}

// Placeholders iniciais para os Atos II–IV (próximos passos).
export const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: "placeholder-memory-1",
    type: "image",
    src: "/media/casal-beijo.jpg",
    caption: "Nosso abraço favorito rumo a 2027.",
    date: "2026-12-31",
    location: "Rio de Janeiro, RJ",
    featured: true,
  },
  {
    id: "placeholder-memory-2",
    type: "image",
    src: "/media/casal-jaleco-uerj.jpg",
    caption: "Entre plantões, cafés e planos para o grande dia.",
    date: "2026-08-09",
    location: "UERJ · Rio de Janeiro",
  },
];

export interface NewYearLetter {
  title: string;
  dateLabel: string;
  paragraphs: string[];
  signature: string;
  audioSrc: string | null;
}

export const NEW_YEAR_LETTER: NewYearLetter = {
  title: "Para você, antes de 2027 começar",
  dateLabel: "31.12.2026 → 01.01.2027",
  paragraphs: [
    "Luíza, antes de o relógio virar para o nosso ano, eu queria parar um pouco o tempo para dizer o quanto sou grato por cada um desses oito anos ao seu lado — já quase nove em 14 de abril. Crescer com você foi a escolha mais certa da minha vida.",
    "Ver a dedicação com que você trilha a Medicina na UERJ, o carinho no jeito de cuidar das pessoas e o brilho nos seus olhos quando veste o jaleco só me fazem te admirar mais a cada dia. Eu tenho um orgulho imenso da mulher e da médica que você está se tornando.",
    "Até nos dias mais simples — nos nossos descansos no sofá com o Bento, nos risos sem pressa e na paz de estar em casa — você transforma rotina em lar. Com você, o futuro nunca parece distante; ele já mora aqui.",
    "Este é o nosso último Réveillon como noivos. Em 09.08.2027, vamos dizer sim no cenário que escolhemos juntos e começar o capítulo mais bonito da nossa história. Obrigado por ser o meu lugar favorito no mundo.",
  ],
  signature: "Com todo o meu amor, Pedro",
  audioSrc: null,
};

export const INITIAL_TIME_CAPSULES: TimeCapsule[] = [
  {
    id: "virada-2027",
    title: "Virada 2026 → 2027",
    unlockDateIso: "2026-12-20T00:00:00-03:00",
    previewHint: "A primeira cápsula do nosso ano já pode ser aberta agora.",
    message:
      "Feliz ano do nosso casamento, meu amor! Que 2027 seja leve, cheio de saúde, conquistas na UERJ, muitos momentos com o Bento e a certeza de que o melhor ainda está por vir.",
  },
  {
    id: "nove-anos",
    title: "9 anos de nós dois",
    unlockDateIso: "2027-04-14T00:00:00-03:00",
    previewHint: "Guardada para o nosso aniversário de 9 anos juntos.",
    message:
      "Nove anos desde 14.04.2018 — e parece que cada ano ficou ainda melhor. Obrigado por escolher caminhar comigo por tanto tempo e por transformar cada fase em casa.",
  },
  {
    id: "um-mes",
    title: "Falta apenas 1 mês",
    unlockDateIso: "2027-07-09T00:00:00-03:00",
    previewHint: "Para abrir quando faltarem exatamente 30 dias para o sim.",
    message:
      "Trinta dias! Respira fundo: cada detalhe vai sair lindo, mas o que mais importa já está pronto há 9 anos — nós dois. Aproveita cada segundo dessa reta final.",
  },
  {
    id: "grande-dia",
    title: "O nosso sim",
    unlockDateIso: "2027-08-09T00:00:00-03:00",
    previewHint: "Reservada para a manhã do nosso casamento.",
    message:
      "Chegou o dia, Luíza. 09.08.2027. Te encontro lá na frente, com o coração acelerado e a mesma certeza de sempre: você é o amor da minha vida.",
  },
];

export const INITIAL_YEAR_GOALS: YearGoal[] = [
  {
    id: "goal-detalhes-casamento",
    title: "Fechar cada detalhe do casamento sem perder a leveza",
    category: "Casamento",
    done: false,
  },
  {
    id: "goal-nove-anos",
    title: "Comemorar nossos 9 anos juntos em 14/04 com um jantar especial",
    category: "Nós dois",
    done: false,
  },
  {
    id: "goal-medicina-uerj",
    title: "Celebrar cada conquista da Luíza na Medicina UERJ",
    category: "Carreira",
    done: false,
  },
  {
    id: "goal-passeio-bento",
    title: "Fazer um passeio de domingo inesquecível com o Bento",
    category: "Família",
    done: false,
  },
  {
    id: "goal-viagem-noivos",
    title: "Fazer nossa última viagem como noivos antes de 09.08.2027",
    category: "Viagem",
    done: false,
  },
];
