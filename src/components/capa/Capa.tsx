"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
} from "react";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { Countdown } from "../Countdown";
import { Lightbox } from "../Lightbox";
import { isUnlocked, subscribeUnlock } from "../PrivacyGate";
import { PlanFlower } from "../finale/PlanFlower";
import { criarCena, type Cena } from "./cena";
import { esperarFoto, type Chegada } from "./chegada";
import type { FotoDaFlor } from "./fotos";
import { VISIVEL, type FotoNaFlor } from "./hortensia";
import { lugares, medir } from "./lugares";
import styles from "./capa.module.css";

export function Capa({ fotos }: { fotos: FotoDaFlor[] }) {
  const total = fotos.length;
  const liberado = useSyncExternalStore(subscribeUnlock, isUnlocked, () => false);
  const parado = useReducedMotion() ?? false;
  const cenaRef = useRef<HTMLElement>(null);
  const telaRef = useRef<HTMLCanvasElement>(null);
  const paisagemRef = useRef<HTMLDivElement>(null);
  const botoesRef = useRef<(HTMLButtonElement | null)[]>([]);
  const cena = useRef<Cena | null>(null);
  const abertasRef = useRef<number[]>([]);
  const naFlor = useRef<FotoNaFlor[]>([]);
  const chegadas = useRef<(Chegada | null)[]>([]);
  /** Tocadas antes de a foto chegar: abrem sozinhas quando ela fica pronta. */
  const tocadas = useRef(new Set<number>());
  const [abertas, setAbertas] = useState<number[]>([]);
  const [pronta, setPronta] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [vendo, setVendo] = useState<number | null>(null);
  /** Endereços das fotos já prontas. */
  const [prontas, setProntas] = useState<string[]>([]);

  const abrir = useCallback((i: number) => {
    tocadas.current.delete(i);
    cena.current?.abrir(i);
    if (abertasRef.current.includes(i)) return;
    abertasRef.current = [...abertasRef.current, i];
    setAbertas(abertasRef.current);
  }, []);

  // Vem antes da cena, que já nasce sabendo quais fotos chegaram
  useEffect(() => {
    const lista = fotos.map(({ foco }): FotoNaFlor => ({ foco, pronta: null }));
    naFlor.current = lista;
    const esperas = fotos.map(({ src }, i) => {
      const imagem = botoesRef.current[i]?.querySelector("img");
      if (!imagem) return null;
      return esperarFoto(imagem, {
        aoChegar(foto) {
          lista[i].pronta = foto;
          cena.current?.fotoChegou(i);
          setProntas((antes) => (antes.includes(src) ? antes : [...antes, src]));
          if (tocadas.current.has(i) || abertasRef.current.includes(i)) abrir(i);
        },
        aoDesistir: () => cena.current?.esperar(i, false),
      });
    });
    chegadas.current = esperas;
    return () => {
      for (const espera of esperas) espera?.parar();
    };
  }, [fotos, abrir]);

  useEffect(() => {
    if (!liberado || falhou) return;
    const caixa = cenaRef.current;
    const tela = telaRef.current;
    const paisagem = paisagemRef.current;
    const botoes = botoesRef.current.filter((b) => b !== null);
    if (!caixa || !tela || !paisagem) return;

    let desistiu = false;
    const atlas = new window.Image();
    atlas.src = "/convite/flores.webp";
    // As flores se encaixam no texto: ele precisa estar com a letra certa
    Promise.all([atlas.decode(), document.fonts.ready])
      .then(() => {
        if (desistiu) return;
        cena.current = criarCena({
          caixa,
          tela,
          paisagem,
          botoes,
          atlas,
          parado,
          abertas: abertasRef.current,
          fotos: naFlor.current,
          aoFicarPronta: () => setPronta(true),
          aoFalhar: () => setFalhou(true),
        });
      })
      .catch(() => {
        if (!desistiu) setFalhou(true);
      });
    return () => {
      desistiu = true;
      cena.current?.destruir();
      cena.current = null;
    };
  }, [liberado, parado, falhou, fotos]);

  // Sem o canvas, as fotos redondas ficam nos mesmos lugares das flores
  useEffect(() => {
    if (!falhou) return;
    const arrumar = () => {
      const caixa = cenaRef.current;
      if (!caixa) return;
      const { coroa, flores } = lugares(medir(caixa));
      botoesRef.current.forEach((botao, i) => {
        if (!botao) return;
        botao.style.left = `${flores[i].x}px`;
        botao.style.top = `${flores[i].y}px`;
        botao.style.width = `${coroa}px`;
        botao.style.fontSize = `${coroa}px`;
      });
    };
    arrumar();
    window.addEventListener("resize", arrumar);
    return () => window.removeEventListener("resize", arrumar);
  }, [falhou]);

  useEffect(() => {
    cena.current?.pausar(vendo !== null);
  }, [vendo]);

  /** A foto está à vista na flor. */
  const temFoto = (i: number) =>
    falhou ? prontas.includes(fotos[i].src) : abertas.includes(i);

  const tocarFlor = (i: number) => {
    if (temFoto(i)) {
      setVendo(i);
      return;
    }
    if (!falhou) {
      if (naFlor.current[i].pronta) {
        abrir(i);
        return;
      }
      tocadas.current.add(i);
      cena.current?.esperar(i, true);
    }
    chegadas.current[i]?.tentar();
  };

  const noBotao = (event: PointerEvent) =>
    event.target instanceof Element && event.target.closest("button, a") !== null;

  const quantas = abertas.length;
  const convite =
    quantas === 0 ? "Toque nas flores" : `${quantas} de ${total}`;

  return (
    <section
      ref={cenaRef}
      id="inicio"
      className={styles.cena}
      data-liberado={liberado || undefined}
      data-pronta={pronta || falhou || undefined}
      data-falhou={falhou || undefined}
      onPointerMove={(event) => cena.current?.mover(event.clientX, event.clientY)}
      onPointerDown={(event) => {
        if (!noBotao(event)) cena.current?.tocar(event.clientX, event.clientY);
      }}
      onPointerLeave={() => cena.current?.sair()}
      onPointerCancel={() => cena.current?.sair()}
      onPointerUp={(event) => {
        if (event.pointerType !== "mouse") cena.current?.sair();
      }}
    >
      <div ref={paisagemRef} className={styles.paisagem} />

      <div className={styles.ceu}>
        <p data-texto className={styles.presente}>Um presente do Pedro</p>
        <h1 className={styles.titulo}>
          <span data-texto>Para Luiza</span>
        </h1>
        <p data-texto className={styles.verso}>o ano em que tudo vira nós.</p>
        <div data-texto className={styles.contagem}>
          <Countdown />
        </div>
        <p data-texto className={styles.convite} aria-live="polite">
          {(pronta || falhou) && (
            <span key={convite} data-completa={quantas === total || undefined}>
              {convite}
            </span>
          )}
        </p>
      </div>
      <div aria-hidden className={styles.campo} />

      <canvas ref={telaRef} aria-hidden className={styles.tela} />

      {fotos.map(({ src, alt, width, height, foco }, i) => (
        <button
          key={src}
          ref={(botao) => {
            botoesRef.current[i] = botao;
          }}
          type="button"
          onClick={() => tocarFlor(i)}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") cena.current?.destacar(i, true);
          }}
          onPointerLeave={() => cena.current?.destacar(i, false)}
          onFocus={() => cena.current?.destacar(i, true)}
          onBlur={() => cena.current?.destacar(i, false)}
          aria-label={
            temFoto(i)
              ? `Flor ${i + 1} de ${total}: ver a foto maior. ${alt}`
              : `Flor ${i + 1} de ${total}: abrir foto`
          }
          data-foto={temFoto(i) || undefined}
          className={styles.flor}
        >
          {/* O canvas desenha a partir desta imagem; ela só aparece se ele falhar */}
          <Image
            src={src}
            alt=""
            width={width}
            height={height}
            // A foto inteira, na escala do recorte: a coroa tem até 31vw no celular e 224px no resto
            sizes={`(max-width: 599px) ${Math.ceil((31 * VISIVEL) / foco.raio)}vw, ${Math.ceil((224 * VISIVEL) / foco.raio)}px`}
            loading="eager"
            style={{ objectPosition: `${foco.x * 100}% ${foco.y * 100}%` }}
          />
          {falhou && !temFoto(i) && (
            <span className={styles.fechada}>
              <PlanFlower open />
            </span>
          )}
        </button>
      ))}

      <div aria-hidden className={styles.dissolve} />

      <a data-texto href="#historia" aria-label="Continuar" className={styles.seta}>
        <ChevronDown aria-hidden className="h-6 w-6" />
      </a>

      {vendo !== null && (
        <Lightbox
          title="Luiza e Pedro"
          items={fotos}
          index={vendo}
          onChange={setVendo}
          onClose={() => setVendo(null)}
        />
      )}
    </section>
  );
}
