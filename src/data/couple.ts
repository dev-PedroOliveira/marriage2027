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
  /** Linha pequena acima do título. */
  era?: string;
  title: string;
  description: string;
  /** As três primeiras são as maiores da parede de fotos e começam no centro. */
  images: StoryMedia[];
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
    title: "Onde tudo começou, o início da nossa história",
    description:
      "Alguns dos nossos primeiros momentos juntos. A gente era muito novo e não tinha noção do quanto ainda ia ser feliz. Esse é o primeiro capítulo da nossa história. Obrigado por tudo, meu amor.",
    images: CHAPTER_1_PHOTOS.map((n, idx) =>
      galleryPhoto(n, `Nosso começo — memória ${idx + 1} de Luiza e Pedro`),
    ),
  },
  {
    id: "oito-anos-juntos",
    era: "Nossa vida",
    title: "Crescer juntos foi a melhor escolha",
    description:
      "Terminar a escola, tirar a primeira habilitação, comemorar cada conquista: a gente cresceu lado a lado, um torcendo pelo outro.",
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
        galleryPhoto(n, `Crescendo juntos — memória ${idx + 1} de Luiza e Pedro`),
      ),
    ],
  },
  {
    id: "nossa-familia",
    title: "A vida simples com o Bento",
    description:
      "Os cochilos de domingo depois do culto, a rotina de se ver só no fim de semana e, agora, as seis idas à rua para o Bentão fazer xixi. Ele chegou para deixar a nossa vida mais bonita, e é com ele que vamos construir o nosso futuro. Te amo, meu amor.",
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
    description:
      "Depois de seis anos juntos, só faltava uma pergunta.",
    images: [],
  },
  {
    id: "dra-luiza-uerj",
    era: "Medicina UERJ",
    title: "Ver você realizar o seu sonho",
    description:
      "Foram noites acordadas, madrugadas estudando e dias difíceis até passar no vestibular. Você nunca desistiu, porque sempre soube o que queria. E você conquistou, meu amor! Viver isso ao seu lado foi uma das maiores realizações da minha vida. Eu te amo.",
    images: [
      photo(
        "/media/luiza-jaleco-uerj.jpg",
        "Luiza de jaleco da Medicina UERJ",
        "Futura Dra. Luiza, com brilho nos olhos.",
      ),
      photo(
        "/media/casal-jaleco-uerj.jpg",
        "Pedro e Luiza juntos com o jaleco da UERJ",
        "Celebrando juntos cada degrau dessa conquista.",
      ),
      photo(
        "/media/luiza-uerj-campus.jpg",
        "Luiza no campus da UERJ",
        "A UERJ, onde o seu sonho começou a virar realidade.",
      ),
    ],
  },
  {
    id: "nossos-dias-14",
    title: "Nossos dias 14",
    description:
      "Desde 2018, 14 de abril é o nosso dia. Já são oito anos juntos, e aqui está um pouquinho de cada dia 14, do primeiro ao mais recente.",
    images: [],
  },
];

/** Fotos do projeto fora dos capítulos: ficam em "Guardadas" no painel. */
export const STORED_PHOTOS: StoryMedia[] = [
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
];

export interface TimeCapsule {
  id: string;
  /** Título e motivo nas duas linhas em que aparecem na carta. */
  title: [string, string];
  /** Para qual momento a carta foi escrita: aparece antes de abrir. */
  purpose: [string, string];
  unlockDateIso: string;
  message: string;
}

export interface YearGoal {
  id: string;
  title: string;
}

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
    "Amor, antes de o ano virar, eu queria parar um pouco o tempo para dizer o quanto sou grato por cada um desses oito anos ao seu lado. Já são quase nove, e eu tenho certeza no meu coração de que a melhor escolha que eu poderia ter feito foi crescer junto com você.",
    "Eu me tornei um homem, você se tornou uma mulher, e a gente viu os nossos sonhos se realizarem. Quando você terminou a escola, eu estava lá. Quando eu terminei, você estava. Na primeira habilitação de cada um, também estávamos juntos. A nossa história é tão linda, e eu sou muito grato por tudo o que construímos juntos, como um casal.",
    "Eu tenho um orgulho imenso da mulher que você se tornou e da médica que você vai se tornar.",
    "Esse é o nosso último Réveillon como noivos. Em 09.08.2027, vamos concretizar aquilo que já estava escrito, aquilo que para Deus já aconteceu, no lugar que escolhemos e com as pessoas que escolhemos. Vai ser o fim de um ciclo e o começo da nossa vida de casados. Obrigado por ser o meu lugar favorito no mundo, meu amor.",
  ],
  signature: "Com todo o meu amor, Pedro",
  audioSrc: null,
};

export const INITIAL_TIME_CAPSULES: TimeCapsule[] = [
  {
    id: "virada-2027",
    title: ["Virada", "do ano"],
    purpose: ["para começar o ano", "do nosso casamento"],
    unlockDateIso: "2027-01-01T00:00:00-03:00",
    message:
      "Feliz ano do nosso casamento, meu amor! Que 2027 seja leve, cheio de saúde, conquistas na UERJ, muitos momentos com o Bento e a certeza de que o melhor ainda está por vir.",
  },
  {
    id: "nove-anos",
    title: ["9 anos", "de nós dois"],
    purpose: ["para o nosso", "aniversário de namoro"],
    unlockDateIso: "2027-04-14T00:00:00-03:00",
    message:
      "Nove anos desde 14.04.2018 — e parece que cada ano ficou ainda melhor. Obrigado por escolher caminhar comigo por tanto tempo e por transformar cada fase em casa.",
  },
  {
    id: "um-mes",
    title: ["Falta", "1 mês"],
    purpose: ["para a reta final", "até o altar"],
    unlockDateIso: "2027-07-09T00:00:00-03:00",
    message:
      "Um mês! Respira fundo: cada detalhe vai sair lindo, mas o que mais importa já está pronto há 9 anos — nós dois. Aproveita cada segundo dessa reta final.",
  },
  {
    id: "grande-dia",
    title: ["O nosso", "sim"],
    purpose: ["para a manhã", "do nosso casamento"],
    unlockDateIso: "2027-08-09T00:00:00-03:00",
    message:
      "Chegou o dia, Luiza. 09.08.2027. Te encontro lá na frente, com o coração acelerado e a mesma certeza de sempre: você é o amor da minha vida.",
  },
];

export const INITIAL_YEAR_GOALS: YearGoal[] = [
  {
    id: "goal-detalhes-casamento",
    title: "Fechar cada detalhe do casamento sem perder a leveza",
  },
  {
    id: "goal-nove-anos",
    title: "Comemorar nossos 9 anos juntos em 14/04 com um jantar especial",
  },
  {
    id: "goal-medicina-uerj",
    title: "Celebrar cada conquista da Luiza na Medicina UERJ",
  },
  {
    id: "goal-passeio-bento",
    title: "Fazer um passeio de domingo inesquecível com o Bento",
  },
  {
    id: "goal-viagem-noivos",
    title: "Fazer nossa última viagem como noivos antes de 09.08.2027",
  },
];
