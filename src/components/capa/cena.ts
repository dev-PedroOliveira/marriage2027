import { assenta, entre, limitar, passa, sorteio } from "./movimento";
import { lugares, medir, type Caixa, type Lugares } from "./lugares";
import {
  assarCurva,
  assarFlor,
  assarHaste,
  assarHasteComFolhas,
  assarTufo,
  COM_FOLHAS,
  CURVA_MAIOR,
  CURVAS,
  juntar,
  PENDE,
  pintar,
  type Desenho,
} from "./pecas";
import {
  ABERTURA,
  assarCacho,
  cacho,
  desenharCacho,
  type FotoNaFlor,
} from "./hortensia";
import { desenharPlanta, MURCHA, type Desenhos, type Planta, type Tipo } from "./planta";

// Segundos no relógio da cena: ver PRESSA
const CAMPO = 0.9;
const HORTENSIAS = 2.2;
const PRONTO = 3.7;
const DEPOIS_DA_OITAVA = 0.75;
const VENTANIA = 4.2;
/** Na entrada o relógio da cena anda mais depressa: 3,7 s passam em 2,35 s. */
const PRESSA = 3.7 / 2.35;

/** Pontos por pixel: o que a capa procura ter e o mínimo se o aparelho não der conta. */
const NITIDEZ = { celular: { cheia: 3, minima: 2 }, computador: { cheia: 2, minima: 1.5 } };
/** Intervalo mediano, em ms, que conta como lento. A 30 quadros por segundo, que é economia de energia, são 33. */
const LENTO = 45;
const AMOSTRA = 90;
/** Quadros fora da conta depois de uma pausa: os primeiros são irregulares. */
const RETOMADA = 12;

const VERDES = ["#93aa86", "#a8b98f", "#7e9a83", "#bcc99c"];

interface Tufo {
  x: number;
  y: number;
  altura: number;
  inclina: number;
  fase: number;
  nasce: number;
  qual: number;
}

interface Hortensia {
  x: number;
  y: number;
  pe: number;
  peX: number;
  /** Até onde ela pende, em radianos. */
  pende: number;
  nasce: number;
  aberta: boolean;
  /** Já foi tocada, mas a foto ainda não chegou. */
  espera: boolean;
  /** Momento do toque; muito antigo se já estava aberta. */
  tocou: number;
  solta: number;
  destaque: boolean;
  empurra: number;
  veloz: number;
  fase: number;
  parada: { desenho: Desenho; aberta: boolean } | null;
}

interface Petala {
  x: number;
  y: number;
  vx: number;
  vy: number;
  giro: number;
  gira: number;
  vira: number;
  tam: number;
  qual: number;
  nasce: number;
  dura: number;
}

export interface OpcoesDaCena {
  caixa: HTMLElement;
  tela: HTMLCanvasElement;
  paisagem: HTMLElement;
  botoes: HTMLElement[];
  atlas: HTMLImageElement;
  fotos: FotoNaFlor[];
  /** Movimento reduzido: campo já florido, sem animação. */
  parado: boolean;
  /** Flores que já estavam abertas. */
  abertas: number[];
  aoFicarPronta: () => void;
  aoFalhar: () => void;
}

export interface Cena {
  /** Só com a foto pronta: uma flor aberta nunca fica vazia. */
  abrir: (i: number) => void;
  esperar: (i: number, sim: boolean) => void;
  fotoChegou: (i: number) => void;
  destacar: (i: number, sim: boolean) => void;
  mover: (clientX: number, clientY: number) => void;
  tocar: (clientX: number, clientY: number) => void;
  sair: () => void;
  pausar: (sim: boolean) => void;
  destruir: () => void;
}

export function criarCena(o: OpcoesDaCena): Cena {
  const contexto = o.tela.getContext("2d");
  if (!contexto) throw new Error("canvas indisponível");
  const ctx = contexto;

  const cachos = o.fotos.map((_, i) => cacho(41 + i * 17));
  const rnd = sorteio(2018);
  let w = 0;
  let h = 0;
  let fundo = 0; // a tela passa da janela: ver medir()
  let dpr = 1;
  let economiza = false; // o aparelho não deu conta da nitidez cheia
  let onde: Lugares;
  let textos: Caixa[] = [];
  let d!: Desenhos;
  let tons: Desenho[] = [];
  let petalas: Desenho[] = [];
  let plantas: Planta[] = [];
  let grama: Tufo[] = [];
  let tufos: Desenho[] = [];
  let hortensias: Hortensia[] = [];
  let soltas: Petala[] = [];

  let t = o.parado ? 100 : 0;
  let brisa = 0; // relógio do vento, sempre no passo normal
  let avisou = false;
  let ventania = -99;
  let florada: { em: number; x: number } | null = null;
  let florido = o.abertas.length === o.fotos.length;
  const mouse = { x: -999, y: -999, vx: 0, ultimoX: 0, ultimoY: 0, dentro: false };
  let olhaX = 0;
  let sobe = 0;

  /* ---------- Montagem ---------- */

  const escalaEm = (y: number) =>
    entre(0.42, 1.2, limitar((y - onde.chao) / (h - onde.chao), 0, 1.12));
  function nitidez() {
    const { cheia, minima } = NITIDEZ[w < 600 ? "celular" : "computador"];
    return Math.min(economiza ? minima : cheia, window.devicePixelRatio || 1);
  }
  const unidade = () => limitar(h / 900, 0.66, 1.1) * (w < 600 ? 0.86 : 1);

  function assarTudo() {
    const px = dpr * unidade() * 1.12;
    const par = (peca: Parameters<typeof assarFlor>[1], lado: number) => ({
      grande: assarFlor(o.atlas, peca, lado * px, { petalas: true, sombra: 0.28 }),
      pequena: assarFlor(o.atlas, peca, Math.min(44, lado * px), { petalas: true, sombra: 0.28 }),
    });
    const folhaLisa = assarHaste(o.atlas, "folhaLisa", 60 * px, "rgba(150,176,122,0.5)");
    const alturaDaHaste = 120 * px;
    const crescida = (folhas: number) =>
      Array.from({ length: COM_FOLHAS }, (_, i) =>
        assarHasteComFolhas(alturaDaHaste, ((i / (COM_FOLHAS - 1)) * 2 - 1) * PENDE, folhas, folhaLisa),
      );
    d = {
      flores: {
        branca: par("branca", 36),
        margarida: par("margarida", 50),
        azul: par("azulMedia", 38),
        clara: par("azulClara", 40),
      },
      botao: assarHaste(o.atlas, "botao", 58 * px),
      folhaLisa,
      folhaSerrilhada: assarHaste(o.atlas, "folhaSerrilhada", onde.coroa * 0.5 * dpr, "rgba(128,158,116,0.3)"),
      capimAlto: assarHaste(o.atlas, "capimAlto", Math.min(260, 170 * px)),
      capimBaixo: assarHaste(o.atlas, "capimBaixo", Math.min(260, 140 * px)),
      hastes: Array.from({ length: CURVAS }, (_, i) =>
        assarCurva(alturaDaHaste, (i / (CURVAS - 1)) * CURVA_MAIOR),
      ),
      comFolhas: [crescida(1), crescida(2)],
      alturaDaHaste,
    };
    const feitio = sorteio(77);
    tufos = VERDES.flatMap((cor) =>
      [0, 1, 2].map(() => assarTufo(78 * px, cor, feitio)),
    );
    // Nove tons, do claro iluminado ao azul de sombra
    const lado = onde.coroa * 0.2 * dpr;
    const tom = (peca: "azulBebe" | "azulClara" | "azulMedia", luz: number) =>
      assarFlor(o.atlas, peca, lado, { sombra: 0.5, luz }).inteira;
    tons = [
      tom("azulBebe", 0.12),
      tom("azulClara", 0.1),
      tom("azulBebe", 0),
      tom("azulClara", 0),
      tom("azulBebe", -0.1),
      tom("azulMedia", 0.2),
      tom("azulMedia", 0.08),
      tom("azulMedia", 0),
      tom("azulMedia", -0.14),
    ];
    petalas = [
      ...assarFlor(o.atlas, "azulBebe", 34 * dpr, { petalas: true }).petalas,
      ...assarFlor(o.atlas, "azulMedia", 34 * dpr, { petalas: true }).petalas.slice(0, 2),
      ...assarFlor(o.atlas, "branca", 32 * dpr, { petalas: true }).petalas.slice(0, 3),
    ].map((p) => p.desenho);
    juntar([
      ...Object.values(d.flores).flatMap((f) =>
        [f.grande, f.pequena].flatMap((v) => [
          v.inteira,
          ...v.petalas.map((p) => p.desenho),
          ...(v.miolo ? [v.miolo] : []),
        ]),
      ),
      d.botao,
      d.folhaLisa,
      d.folhaSerrilhada,
      d.capimAlto,
      d.capimBaixo,
      ...d.hastes,
      ...d.comFolhas.flat(),
      ...tufos,
      ...tons,
      ...petalas,
    ]);
  }

  /** Altura até onde uma planta pode ir sem tampar o texto ou uma hortênsia que está atrás. */
  function alturaLivre(x: number, y: number, meia: number): number {
    let livre = Infinity;
    for (const { esquerda, direita, base } of textos) {
      if (y <= base || x < esquerda - meia || x > direita + meia) continue;
      livre = Math.min(livre, y - base - meia);
    }
    for (const f of hortensias) {
      if (y <= f.pe - onde.coroa * 0.3) continue;
      const folga = onde.coroa * 0.54 + meia;
      if (Math.abs(x - f.x) < folga && y > f.y) {
        livre = Math.min(livre, y - (f.y + onde.coroa * 0.53 + meia));
      }
    }
    return livre;
  }

  function novaPlanta(tipo: Tipo, x: number, y: number, nasce: number): Planta | null {
    const e = escalaEm(y) * unidade();
    const flor =
      { branca: 30, margarida: 42, azul: 31, clara: 33, botao: 27, capimAlto: 0, capimBaixo: 0 }[tipo] *
      e *
      entre(0.82, 1.15, rnd());
    const pedida =
      { branca: 92, margarida: 108, azul: 78, clara: 84, botao: 88, capimAlto: 158, capimBaixo: 122 }[tipo] *
      e *
      entre(0.62, 1.22, rnd());
    const altura = Math.min(
      pedida,
      alturaLivre(x, y, flor / 2 + 4) * entre(0.55, 1, rnd()),
    );
    if (altura < pedida * 0.38) return null;
    const lado = rnd() < 0.5 ? -1 : 1;
    return {
      tipo,
      x,
      y,
      altura,
      flor,
      inclina: (rnd() - 0.5) * 0.36,
      lado,
      perfil: entre(0.72, 1, rnd()),
      giro: (rnd() - 0.5) * 0.9,
      folhas: tipo.startsWith("capim") ? 0 : rnd() < 0.3 ? 1 : 2,
      fase: rnd() * 6.28,
      flexivel: entre(0.75, 1.3, rnd()) * (tipo.startsWith("capim") ? 1.35 : 1),
      nasce,
      dura: entre(1.15, 1.75, rnd()),
      morre: null,
      empurra: 0,
      veloz: 0,
      salta: 99999,
      criada: false,
    };
  }

  const sorteiaFlor = (): Tipo => {
    const s = rnd();
    if (s < 0.27) return "branca";
    if (s < 0.47) return "margarida";
    if (s < 0.68) return "azul";
    if (s < 0.9) return "clara";
    return "botao";
  };

  /** Do centro para os lados, na abertura. */
  const vezDe = (x: number) =>
    CAMPO + (Math.abs(x - w / 2) / (w / 2)) * 1.25 + rnd() * 0.5;

  function semear(quantas: number, quando: (x: number, y: number) => number) {
    const novas: Planta[] = [];
    for (let i = 0; i < quantas; i++) {
      // Espalha por colunas, para não juntar tudo de um lado
      const x = ((i + rnd()) / quantas) * (w + 40) - 20;
      const y = onde.chao + Math.pow(((i * 0.618034) % 1) * 0.92 + rnd() * 0.08, 0.72) * (fundo + 14 - onde.chao);
      const tipo = rnd() < 0.2 ? (rnd() < 0.5 ? "capimAlto" : "capimBaixo") : sorteiaFlor();
      const p = novaPlanta(tipo, x, y, quando(x, y));
      if (p) novas.push(p);
    }
    plantas = [...plantas, ...novas].sort((a, b) => a.y - b.y);
  }

  function dimensionar() {
    dpr = nitidez();
    o.tela.width = Math.round(w * dpr);
    o.tela.height = Math.round(fundo * dpr);
  }

  function montar() {
    const medidas = medir(o.caixa);
    ({ w, h, fundo, textos } = medidas);
    if (!w || !h) return;
    dimensionar();
    onde = lugares(medidas);
    const primeira = hortensias.length === 0;

    hortensias = onde.flores.map((lugar, i) => {
      const antes = hortensias[i];
      const aberta = antes ? antes.aberta : o.abertas.includes(i) && o.fotos[i].pronta !== null;
      const pe = Math.min(h + 24, lugar.y + onde.coroa * 1.22);
      return {
        x: lugar.x,
        y: lugar.y,
        pe,
        peX: lugar.x + (i % 2 ? -1 : 1) * onde.coroa * 0.12,
        pende: Math.max(0.01, lugar.folga / (onde.coroa * 1.22)),
        nasce: primeira && !o.parado ? HORTENSIAS + ((i * 5) % 8) * 0.12 : -99,
        aberta,
        espera: antes?.espera ?? false,
        tocou: -99,
        solta: 0,
        destaque: false,
        empurra: 0,
        veloz: 0,
        fase: i * 1.7,
        parada: null,
      };
    });
    o.botoes.forEach((botao, i) => {
      botao.style.left = `${onde.flores[i].x}px`;
      botao.style.top = `${onde.flores[i].y}px`;
      botao.style.width = `${onde.coroa}px`;
    });
    assarTudo();

    const jaFoi = !primeira || o.parado;
    const area = w * (h - onde.chao);
    plantas = [];
    soltas = [];
    const quantas = Math.round(limitar(area / 2700, 74, 280));
    semear(quantas, (x) => (jaFoi ? -99 : vezDe(x)));
    if (florido) semear(Math.round(quantas * 0.5), () => -99);

    grama = [];
    const quantos = Math.round(limitar(area / 2700, 70, 270));
    for (let i = 0; i < quantos; i++) {
      const x = ((i + rnd()) / quantos) * (w + 20) - 10;
      const v = Math.pow((i * 0.618034) % 1, 0.8);
      const y = onde.chao + v * (fundo + 14 - onde.chao);
      const altura = Math.min(
        entre(36, 80, rnd()) * escalaEm(y) * unidade(),
        alturaLivre(x, y, 14),
      );
      if (altura < 8) continue;
      grama.push({
        x,
        y,
        altura,
        inclina: (rnd() - 0.5) * 0.3,
        fase: rnd() * 6.28,
        nasce: jaFoi ? -99 : vezDe(x) - 0.35,
        qual: Math.floor(rnd() * tufos.length),
      });
    }
    grama.sort((a, b) => a.y - b.y);
  }

  /* ---------- Vento ---------- */

  function ventoEm(x: number, fase: number): number {
    const calmo =
      Math.sin(brisa * 1.25 - x * 0.0046 + fase * 0.35) * 0.055 +
      Math.sin(brisa * 2.3 + fase) * 0.018;
    // Rajada que atravessa o campo da esquerda para a direita
    const ciclo = (brisa % 8.5) / 3.4;
    const centro = entre(-0.35, 1.45, ciclo) * w;
    const longe = (x - centro) / (Math.max(w, 700) * 0.2);
    const rajada = Math.exp(-longe * longe) * 0.17;
    const v = t - ventania;
    const forte =
      v > 0 && v < VENTANIA
        ? Math.sin((v / VENTANIA) * Math.PI) * (0.3 + Math.sin(t * 5 + x * 0.006) * 0.07)
        : 0;
    return calmo + rajada + forte;
  }

  /* ---------- Desenho ---------- */

  function desenharTufo(f: Tufo) {
    const idade = limitar((t - f.nasce) / 1.1);
    if (idade <= 0) return;
    const e = (f.altura * passa(assenta(idade), 1.2) * dpr) / tufos[f.qual].ay;
    const ang = f.inclina + (o.parado ? 0 : ventoEm(f.x, f.fase) * 1.5);
    ctx.globalAlpha = entre(0.6, 0.95, limitar((f.y - onde.chao) / (h - onde.chao)));
    // Só a ponta se mexe: o pé fica no chão
    ctx.setTransform(e, 0, -ang * e, (1 - ang * ang * 0.3) * e, f.x * dpr, f.y * dpr);
    pintar(ctx, tufos[f.qual]);
    ctx.globalAlpha = 1;
  }

  function desenharHortensia(f: Hortensia, i: number) {
    const idade = t - f.nasce;
    if (idade <= 0) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cresce = limitar(idade / 0.9);
    const estica = passa(assenta(cresce), 1.1);
    const vento = o.parado ? 0 : ventoEm(f.x, f.fase);
    const tt = f.aberta ? t - f.tocou : null;
    const abrindo = tt !== null && tt < ABERTURA + 0.1;
    // As fechadas balançam mais, pedindo o toque
    const chama =
      f.aberta || o.parado ? 0 : Math.sin(t * 2.1 + f.fase) * 0.03 * limitar(idade - 1);
    // Cede ao vento sem encostar na vizinha nem sair da tela
    const cede = Math.tanh((vento * 0.42) / f.pende) * f.pende;
    const angulo = cede + chama + f.empurra + (1 - assenta(cresce)) * 0.5 * (i % 2 ? 1 : -1);
    const haste = f.pe - f.y;
    const altura = haste * estica;
    const x = f.peX + Math.sin(angulo) * altura + (f.x - f.peX) * estica;
    const y = f.pe - Math.cos(angulo) * altura;

    ctx.beginPath();
    ctx.moveTo(f.peX, f.pe);
    ctx.quadraticCurveTo(f.peX + (x - f.peX) * 0.25, f.pe - altura * 0.6, x, y);
    ctx.lineWidth = onde.coroa * 0.025;
    ctx.strokeStyle = "#6f8a68";
    ctx.stroke();
    // Um fio de luz deixa a haste redonda
    ctx.translate(-onde.coroa * 0.006, 0);
    ctx.lineWidth = onde.coroa * 0.009;
    ctx.strokeStyle = "rgba(196,214,170,0.75)";
    ctx.stroke();
    ctx.translate(onde.coroa * 0.006, 0);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angulo * 1.1);
    let pulsa = 1;
    if (tt !== null && tt < 1.1) pulsa += Math.sin((tt / 1.1) * Math.PI) * 0.05 - (tt < 0.12 ? Math.sin((tt / 0.12) * Math.PI) * 0.06 : 0);
    if (f.espera && !o.parado) {
      // Tocada, espera a foto respirando sem parar
      pulsa += Math.sin(t * 3.2) * 0.035;
    } else if (!f.aberta && !o.parado) {
      // De vez em quando uma delas respira
      const vez = (t * 0.55 + i * 0.37) % 3;
      if (vez < 0.6 && idade > 2.5) pulsa += Math.sin((vez / 0.6) * Math.PI) * 0.055;
    }

    // Folhas largas por baixo do cacho
    const abreFolha = passa(limitar((idade - 0.35) / 0.6));
    if (abreFolha > 0) {
      const longe = f.aberta ? entre(0.18, 0.34, passa(limitar((tt ?? 9) / 0.7))) : 0.18;
      for (const [g, tam] of [[2.05, 1], [-2.1, 0.96], [2.85, 0.8], [-2.75, 0.84]] as const) {
        ctx.save();
        ctx.rotate(g + vento * 0.3);
        ctx.translate(0, -onde.coroa * longe);
        const e = (onde.coroa * 0.34 * tam * abreFolha) / d.folhaSerrilhada.ay;
        ctx.scale(g > 0 ? e : -e, e);
        pintar(ctx, d.folhaSerrilhada);
        ctx.restore();
      }
    }

    ctx.scale(pulsa / dpr, pulsa / dpr);
    const D = onde.coroa * dpr;
    const quieta = idade > 1.9 && !abrindo && f.solta < 0.01;
    if (quieta) {
      if (!f.parada || f.parada.aberta !== f.aberta) {
        f.parada = {
          desenho: assarCacho(cachos[i], tons, D, f.aberta, o.fotos[i]),
          aberta: f.aberta,
        };
      }
      pintar(ctx, f.parada.desenho);
    } else {
      desenharCacho(
        ctx,
        cachos[i],
        tons,
        D,
        { brotou: limitar((idade - 0.4) / 1.3) * 1.2, abrindo: tt, solta: f.solta },
        o.fotos[i],
      );
    }
    ctx.restore();
  }

  function desenhar() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, fundo);
    ctx.lineCap = "round";
    const fila = hortensias
      .map((f, i) => ({ f, i }))
      .sort((a, b) => a.f.pe - b.f.pe);
    let tufo = 0;
    let proxima = 0;
    const ate = (y: number) => {
      while (tufo < grama.length && grama[tufo].y <= y) desenharTufo(grama[tufo++]);
      while (proxima < fila.length && fila[proxima].f.pe <= y) {
        desenharHortensia(fila[proxima].f, fila[proxima].i);
        proxima++;
      }
    };
    for (const p of plantas) {
      ate(p.y);
      desenharPlanta(ctx, p, d, t, o.parado ? 0 : ventoEm(p.x, p.fase), dpr);
    }
    ate(Infinity);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const q of soltas) {
      const idade = t - q.nasce;
      if (idade < 0) continue;
      const some = limitar((q.dura - idade) / 0.5) * limitar(idade / 0.15);
      const desenho = petalas[q.qual];
      const e = (q.tam / (34 * dpr)) * some;
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.rotate(q.giro);
      ctx.scale(e, e * Math.cos(q.vira));
      // A pétala fica fora do centro da peça: traz para o meio
      ctx.translate(0, 8 * dpr);
      pintar(ctx, desenho);
      ctx.restore();
    }
  }

  /* ---------- Passo ---------- */

  function soltarPetalas(quantas: number, x: number, y: number) {
    for (let i = 0; i < quantas; i++) {
      const a = rnd() * 6.28;
      const forca = entre(40, 130, rnd());
      soltas.push({
        x: x + Math.cos(a) * onde.coroa * 0.4,
        y: y + Math.sin(a) * onde.coroa * 0.4,
        vx: Math.cos(a) * forca + 25,
        vy: Math.sin(a) * forca - 50,
        giro: rnd() * 6.28,
        gira: (rnd() - 0.5) * 5,
        vira: rnd() * 6.28,
        tam: entre(22, 40, rnd()),
        qual: Math.floor(rnd() * 6),
        nasce: t + 0.12 + rnd() * 0.3,
        dura: entre(1.5, 2.6, rnd()),
      });
    }
  }

  function comecarFinal(x: number, y: number) {
    florido = true;
    ventania = t + 0.35;
    const maior = Math.hypot(w, h);
    const vez = (px: number, py: number) => t + (Math.hypot(px - x, py - y) / maior) * 2.1;
    for (const p of plantas) p.salta = vez(p.x, p.y);
    semear(Math.round(limitar((w * (h - onde.chao)) / 6200, 34, 125)), (px, py) => vez(px, py) + rnd() * 0.3);
    const quantas = w < 600 ? 90 : 230;
    for (let i = 0; i < quantas; i++) {
      soltas.push({
        x: entre(-0.35, 0.8, rnd()) * w,
        y: entre(0.3, 1.05, rnd()) * h,
        vx: entre(110, 260, rnd()),
        vy: entre(-75, 15, rnd()),
        giro: rnd() * 6.28,
        gira: (rnd() - 0.5) * 6,
        vira: rnd() * 6.28,
        tam: entre(32, 66, rnd()) * (w < 600 ? 0.72 : 1),
        qual: Math.floor(rnd() * petalas.length),
        nasce: t + 0.3 + rnd() * 2.4,
        dura: entre(1.9, 3.1, rnd()),
      });
    }
  }

  function passo(dt: number) {
    t += avisou ? dt : dt * PRESSA;
    brisa += dt;
    if (!avisou && t > PRONTO) {
      avisou = true;
      o.aoFicarPronta();
    }
    if (florada && t > florada.em) {
      const { x } = florada;
      florada = null;
      comecarFinal(x, h * 0.75);
    }

    const raio = w < 600 ? 74 : 118;
    const mexe = mouse.dentro ? limitar(Math.abs(mouse.vx) / 900) : 0;
    const sinal = Math.sign(mouse.vx);
    const mola = (alvo: { empurra: number; veloz: number }, x: number, y: number, peso: number) => {
      if (mexe > 0.02) {
        const longe = Math.hypot(x - mouse.x, (y - mouse.y) * 0.8);
        if (longe < raio) alvo.veloz += sinal * mexe * (1 - longe / raio) * 42 * peso * dt;
      }
      alvo.veloz += (-alvo.empurra * 62 - alvo.veloz * 6.4) * dt;
      alvo.empurra = limitar(alvo.empurra + alvo.veloz * dt, -0.95, 0.95);
    };
    for (const p of plantas) mola(p, p.x, p.y - p.altura, 1);
    for (const f of hortensias) {
      mola(f, f.x, f.y, 0.2);
      f.solta += ((f.destaque && !f.aberta ? 1 : 0) - f.solta) * Math.min(1, dt * 9);
    }
    mouse.vx *= Math.pow(0.02, dt);
    plantas = plantas.filter((p) => p.morre === null || t - p.morre < MURCHA);

    for (const q of soltas) {
      if (t < q.nasce) continue;
      const v = t - ventania;
      const sopro = v > 0 && v < VENTANIA ? 210 : 26;
      q.vx += (sopro - q.vx) * dt * 0.7;
      q.vy += (14 + Math.sin(t * 2.6 + q.vira) * 46 - q.vy) * dt * 1.6;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.giro += q.gira * dt;
      q.vira += dt * 3.4;
    }
    soltas = soltas.filter((q) => t - q.nasce < q.dura);

    // A paisagem anda um pouco menos que o resto
    const alvoX = mouse.dentro ? (mouse.x / w - 0.5) * -16 : 0;
    olhaX += (alvoX - olhaX) * Math.min(1, dt * 2.5);
    sobe = limitar(-o.tela.getBoundingClientRect().top / h) * 16;
    o.paisagem.style.transform = `translate3d(${olhaX.toFixed(2)}px, ${sobe.toFixed(2)}px, 0)`;
  }

  /* ---------- Laço ---------- */

  let quadro = 0;
  let ultimo = 0;
  let visivel = true;
  let pausada = false;
  let acabou = false;
  let intervalos: number[] = [];
  let ignorar = RETOMADA;

  function falhar() {
    parar();
    acabou = true;
    o.aoFalhar();
  }

  function laco(agora: number) {
    quadro = requestAnimationFrame(laco);
    const real = ultimo ? (agora - ultimo) / 1000 : 0.016;
    ultimo = agora;
    try {
      // Os primeiros quadros são os mais pesados: na entrada, sem perder tempo
      passo(Math.min(avisou ? 0.05 : 0.15, real));
      desenhar();
    } catch {
      falhar();
      return;
    }
    if (avisou && !economiza) medirRitmo(real * 1000);
  }

  /** Aparelho lento: menos pontos na tela em vez de menos quadros. Uma vez só. */
  function medirRitmo(intervalo: number) {
    if (ignorar > 0) {
      ignorar--;
      return;
    }
    intervalos.push(intervalo);
    if (intervalos.length < AMOSTRA) return;
    const mediano = intervalos.sort((a, b) => a - b)[AMOSTRA / 2];
    intervalos = [];
    if (mediano <= LENTO) return;
    economiza = true;
    if (nitidez() === dpr) return;
    dimensionar();
    for (const f of hortensias) f.parada = null;
    assarTudo();
  }

  function parar() {
    cancelAnimationFrame(quadro);
    quadro = 0;
    ultimo = 0;
    intervalos = [];
    ignorar = RETOMADA;
  }

  function acertar() {
    if (acabou) return;
    if (o.parado) {
      try {
        desenhar();
      } catch {
        falhar();
      }
      return;
    }
    const deve = visivel && !pausada && !document.hidden;
    if (deve && !quadro) quadro = requestAnimationFrame(laco);
    if (!deve && quadro) parar();
  }

  /* ---------- Toque ---------- */

  function plantarEm(x: number, y: number) {
    if (y < onde.chao - 30 || t < CAMPO) return;
    // A flor nasce debaixo do dedo: o pé fica um pouco mais para baixo
    const e = escalaEm(Math.max(y, onde.chao)) * unidade();
    const pe = Math.min(fundo + 14, Math.max(onde.chao + 6, y + entre(34, 78, rnd()) * e));
    const p = novaPlanta(sorteiaFlor(), limitar(x, 4, w - 4), pe, t);
    if (!p) return;
    p.altura = Math.min(p.altura, Math.max(26 * e, pe - y));
    p.dura = entre(0.85, 1.15, rnd());
    p.criada = true;
    const lugar = plantas.findIndex((q) => q.y > p.y);
    plantas.splice(lugar < 0 ? plantas.length : lugar, 0, p);
    const vivas = plantas.filter((q) => q.criada && q.morre === null);
    const limite = w < 600 ? 32 : 80;
    if (vivas.length > limite) {
      const velha = vivas.reduce((a, b) => (a.nasce < b.nasce ? a : b));
      velha.morre = t;
    }
  }

  function ponto(clientX: number, clientY: number) {
    const caixa = o.tela.getBoundingClientRect();
    return { x: clientX - caixa.left, y: clientY - caixa.top };
  }

  const olho = new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    acertar();
  });
  const regua = new ResizeObserver(() => {
    const caixa = o.tela.getBoundingClientRect();
    if (acabou || (Math.abs(caixa.width - w) < 1 && Math.abs(caixa.height - fundo) < 1)) return;
    try {
      montar();
    } catch {
      falhar();
      return;
    }
    acertar();
  });

  montar();
  olho.observe(o.tela);
  regua.observe(o.tela);
  document.addEventListener("visibilitychange", acertar);
  acertar();
  if (o.parado) o.aoFicarPronta();

  return {
    abrir(i) {
      const f = hortensias[i];
      if (!f || f.aberta || !o.fotos[i].pronta) return;
      f.aberta = true;
      f.espera = false;
      f.tocou = o.parado ? -99 : t;
      f.destaque = false;
      f.nasce = Math.min(f.nasce, t - 2);
      const todas = hortensias.every((q) => q.aberta);
      if (o.parado) {
        if (todas && !florido) {
          florido = true;
          semear(60, () => -99);
        }
        acertar();
        return;
      }
      soltarPetalas(w < 600 ? 6 : 10, f.x, f.y);
      if (todas && !florido) florada = { em: t + DEPOIS_DA_OITAVA, x: f.x };
    },
    esperar(i, sim) {
      const f = hortensias[i];
      if (f) f.espera = sim && !f.aberta;
    },
    fotoChegou(i) {
      const f = hortensias[i];
      if (!f) return;
      f.parada = null;
      if (o.parado) acertar();
    },
    destacar(i, sim) {
      const f = hortensias[i];
      if (f && !o.parado) f.destaque = sim;
    },
    mover(clientX, clientY) {
      if (o.parado || acabou) return;
      const { x, y } = ponto(clientX, clientY);
      if (!mouse.dentro) {
        mouse.dentro = true;
        mouse.x = x;
        mouse.y = y;
        mouse.ultimoX = x;
        mouse.ultimoY = y;
        return;
      }
      mouse.vx = entre(mouse.vx, (x - mouse.x) * 60, 0.45);
      mouse.x = x;
      mouse.y = y;
      const andou = Math.hypot(x - mouse.ultimoX, y - mouse.ultimoY);
      const cada = w < 600 ? 26 : 38;
      const vezes = Math.min(6, Math.floor(andou / cada));
      for (let i = 1; i <= vezes; i++) {
        const k = i / vezes;
        plantarEm(
          entre(mouse.ultimoX, x, k) + (rnd() - 0.5) * 34,
          entre(mouse.ultimoY, y, k) + (rnd() - 0.3) * 30,
        );
      }
      if (vezes) {
        mouse.ultimoX = x;
        mouse.ultimoY = y;
      }
    },
    tocar(clientX, clientY) {
      if (o.parado || acabou) return;
      const { x, y } = ponto(clientX, clientY);
      for (let i = 0; i < 4; i++) {
        plantarEm(x + (i ? (rnd() - 0.5) * 78 : 0), y + (i ? (rnd() - 0.4) * 42 : 0));
      }
    },
    sair() {
      mouse.dentro = false;
    },
    pausar(sim) {
      pausada = sim;
      acertar();
    },
    destruir() {
      acabou = true;
      parar();
      olho.disconnect();
      regua.disconnect();
      document.removeEventListener("visibilitychange", acertar);
    },
  };
}
