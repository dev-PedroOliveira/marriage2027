import { MEDIA_SIZES } from "./media-sizes";

export const COUPLE = {
  bride: {
    name: "Luiza",
    fullName: "Luiza Araújo Baptista",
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

export interface StoryMedia {
  src: string;
  alt: string;
  caption?: string;
  width: number;
  height: number;
}

export type StoryImage = StoryMedia;

export interface StoryChapter {
  id: string;
  era: string;
  title: string;
  subtitle: string;
  description: string;
  /** A 1ª mídia é a capa do capítulo, a 2ª e a 3ª aparecem ao lado. O resto fica no álbum. */
  images: StoryMedia[];
  /** "wide": capa horizontal ocupando toda a largura. */
  layout?: "wide";
}

function photo(src: string, alt: string, caption?: string): StoryMedia {
  const [width, height] = MEDIA_SIZES[src] ?? [3, 4];
  return { src, alt, caption, width, height };
}

function galleryPhoto(n: number, alt: string): StoryMedia {
  return photo(`/media/galeria/foto-${String(n).padStart(3, "0")}.webp`, alt);
}

const CHAPTER_1_PHOTOS = [
  24, 10, 2, 49, 1, 3, 4, 5, 6, 8, 9, 12, 20, 22, 25, 30, 31, 36, 43, 50, 52,
  53, 62, 70,
];

const CHAPTER_2_PHOTOS = [
  7, 14, 15, 16, 17, 18, 19, 23, 26, 27, 32, 34, 35, 37, 38, 39, 40, 44, 47,
  51, 54, 55, 56, 58, 59, 60, 61, 63, 64, 66,
];

const CHAPTER_4_PHOTOS = [48, 45, 11, 13, 28, 29, 33, 46, 57, 68, 69];

const CHAPTER_5_PHOTOS = [21, 41, 42, 65, 67];

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: "onde-tudo-comecou",
    era: "Desde 14 de abril de 2018",
    title: "Onde tudo começou, ainda tão novos",
    subtitle: "O começo de uma história que virou destino",
    description:
      "Os primeiros registros de nós dois, ainda tão novos e sem imaginar o tamanho da vida linda que construiríamos lado a lado.",
    images: CHAPTER_1_PHOTOS.map((n, idx) =>
      galleryPhoto(n, `Nosso começo — memória ${idx + 1} de Luiza e Pedro`),
    ),
  },
  {
    id: "oito-anos-juntos",
    era: "Oito anos, quase nove",
    title: "Crescer juntos foi a melhor escolha",
    subtitle: "Oito anos de parceria, risadas e cumplicidade",
    description:
      "Cada fase ganhou mais sentido porque atravessamos lado a lado — celebrando as conquistas, dividindo os dias corridos e escolhendo um ao outro todos os dias.",
    images: [
      galleryPhoto(71, "Luiza e Pedro abraçados com as montanhas ao fundo"),
      photo(
        "/media/luiza-drink.jpg",
        "Luiza sorrindo durante um brinde especial",
        "Seu sorriso que ilumina qualquer noite.",
      ),
      photo(
        "/media/casal-beijo.jpg",
        "Pedro e Luiza se beijando em um momento de carinho",
        "O nosso lugar favorito sempre foi perto um do outro.",
      ),
      ...CHAPTER_2_PHOTOS.map((n, idx) =>
        galleryPhoto(n, `Oito anos juntos — memória ${idx + 1} de Luiza e Pedro`),
      ),
    ],
  },
  {
    id: "dra-luiza-uerj",
    era: "Medicina UERJ",
    title: "Ver você realizar o sonho do jaleco",
    subtitle: "Orgulho de acompanhar de perto a futura Dra. Luiza",
    description:
      "Entre estudos, plantões e corredores da UERJ, ver a sua dedicação à Medicina e o carinho com que você cuida das pessoas só me faz te admirar ainda mais.",
    images: [
      photo(
        "/media/luiza-jaleco-uerj.jpg",
        "Luiza de jaleco da Medicina UERJ",
        "Dra. Luiza — vocação, entrega e brilho nos olhos.",
      ),
      photo(
        "/media/casal-jaleco-uerj.jpg",
        "Pedro e Luiza juntos com o jaleco da UERJ",
        "Celebrando juntos cada degrau dessa conquista.",
      ),
      photo(
        "/media/luiza-uerj-campus.jpg",
        "Luiza no campus da UERJ",
        "Os dias na UERJ que moldaram esse sonho.",
      ),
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
      photo(
        "/media/pedro-cachorro-sofa.jpg",
        "Pedro descansando no sofá com o Bento",
        "Os melhores momentos de pausa com o Bento.",
      ),
      ...CHAPTER_4_PHOTOS.map((n, idx) =>
        galleryPhoto(n, `Nossa família com o Bento — registro ${idx + 1}`),
      ),
      photo(
        "/media/pedro-cachorro-cama.jpg",
        "Pedro e Bento na cama em um momento de descanso",
        "A tranquilidade de estar em casa.",
      ),
      photo(
        "/media/pedro-notebook.jpg",
        "Pedro trabalhando no notebook",
        "Construindo planos e sonhando alto pelo nosso futuro.",
      ),
    ],
  },
  {
    id: "nosso-pedido",
    era: "O dia do sim",
    title: "Nosso pedido de casamento",
    subtitle: "A pergunta mais fácil de responder",
    // Texto provisório: o Pedro ainda vai contar como foi
    description:
      "Depois de tantos anos lado a lado, faltava só uma pergunta.",
    images: [],
  },
  {
    id: "o-nosso-lugar",
    layout: "wide",
    era: "9 de agosto de 2027",
    title: "O cenário onde vamos dizer sim",
    subtitle: "Onde 8 anos de namoro viram o nosso para sempre",
    description:
      "Quando visitamos esse lugar juntos, tudo ficou ainda mais real. Em 9 de agosto de 2027, é aqui que começa o capítulo mais bonito das nossas vidas.",
    images: [
      photo(
        "/media/local-casamento-vista.jpg",
        "Vista panorâmica do local do casamento",
        "O horizonte que vai testemunhar o nosso sim.",
      ),
      photo(
        "/media/casal-local-casamento.jpg",
        "Pedro e Luiza no local do casamento",
        "Imaginando o nosso 09.08.2027 nesse cenário.",
      ),
      photo(
        "/media/casal-espelho-casamento.jpg",
        "Pedro e Luiza no espelho durante visita ao local do casamento",
        "O reflexo de tudo o que estamos prestes a viver.",
      ),
      ...CHAPTER_5_PHOTOS.map((n, idx) =>
        galleryPhoto(n, `Ocasião especial rumo a 09.08.2027 — registro ${idx + 1}`),
      ),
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
  dateLabel: "Na virada de 2026 para 2027",
  paragraphs: [
    "Luiza, antes de o relógio virar para o nosso ano, eu queria parar um pouco o tempo para dizer o quanto sou grato por cada um desses oito anos ao seu lado — já quase nove em 14 de abril. Crescer com você foi a escolha mais certa da minha vida.",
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
    previewHint: "Para abrir quando faltar exatamente um mês para o sim.",
    message:
      "Um mês! Respira fundo: cada detalhe vai sair lindo, mas o que mais importa já está pronto há 9 anos — nós dois. Aproveita cada segundo dessa reta final.",
  },
  {
    id: "grande-dia",
    title: "O nosso sim",
    unlockDateIso: "2027-08-09T00:00:00-03:00",
    previewHint: "Reservada para a manhã do nosso casamento.",
    message:
      "Chegou o dia, Luiza. 09.08.2027. Te encontro lá na frente, com o coração acelerado e a mesma certeza de sempre: você é o amor da minha vida.",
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
    title: "Celebrar cada conquista da Luiza na Medicina UERJ",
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
