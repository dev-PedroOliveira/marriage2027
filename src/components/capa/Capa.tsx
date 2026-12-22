"use client";

import {
  Fragment,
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
import { criarCena, type Cena } from "./cena";
import type { FotoDaFlor } from "./fotos";
import { VISIVEL } from "./hortensia";
import { lugares, medir } from "./lugares";
import styles from "./capa.module.css";

const FINAL = ["Oito anos plantados.", "O resto a gente colhe junto."];

export function Capa({ fotos }: { fotos: FotoDaFlor[] }) {
  const total = fotos.length;
  const liberado = useSyncExternalStore(subscribeUnlock, isUnlocked, () => false);
  const parado = useReducedMotion() ?? false;
  const cenaRef = useRef<HTMLElement>(null);
  const telaRef = useRef<HTMLCanvasElement>(null);
  const paisagemRef = useRef<HTMLDivElement>(null);
  const ceuRef = useRef<HTMLDivElement>(null);
  const botoesRef = useRef<(HTMLButtonElement | null)[]>([]);
  const cena = useRef<Cena | null>(null);
  const abertasRef = useRef<number[]>([]);
  const [abertas, setAbertas] = useState<number[]>([]);
  const [pronta, setPronta] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [vendo, setVendo] = useState<number | null>(null);

  useEffect(() => {
    if (!liberado || falhou) return;
    const caixa = cenaRef.current;
    const tela = telaRef.current;
    const paisagem = paisagemRef.current;
    const botoes = botoesRef.current.filter((b) => b !== null);
    const texto = ceuRef.current;
    if (!caixa || !tela || !paisagem || !texto) return;

    let desistiu = false;
    const atlas = new window.Image();
    atlas.src = "/convite/flores.webp";
    atlas
      .decode()
      .then(() => {
        if (desistiu) return;
        cena.current = criarCena({
          caixa,
          tela,
          paisagem,
          texto,
          botoes,
          atlas,
          parado,
          abertas: abertasRef.current,
          fotos: fotos.map(({ foco }, i) => {
            const imagem = botoes[i].querySelector("img");
            if (!imagem) throw new Error("foto fora do lugar");
            return { imagem, foco };
          }),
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
      const texto = ceuRef.current?.offsetHeight;
      if (!caixa || !texto) return;
      const { w, h } = medir(caixa);
      const { coroa, flores } = lugares(w, h, texto);
      botoesRef.current.forEach((botao, i) => {
        if (!botao) return;
        botao.style.left = `${flores[i].x}px`;
        botao.style.top = `${flores[i].y}px`;
        botao.style.width = `${coroa}px`;
      });
    };
    arrumar();
    window.addEventListener("resize", arrumar);
    return () => window.removeEventListener("resize", arrumar);
  }, [falhou]);

  useEffect(() => {
    cena.current?.pausar(vendo !== null);
  }, [vendo]);

  const tocarFlor = (i: number) => {
    if (falhou || abertas.includes(i)) {
      setVendo(i);
      return;
    }
    cena.current?.abrir(i);
    abertasRef.current = [...abertas, i];
    setAbertas(abertasRef.current);
  };

  const noBotao = (event: PointerEvent) =>
    event.target instanceof Element && event.target.closest("button, a") !== null;

  const quantas = abertas.length;
  const convite =
    quantas === 0
      ? "Toque nas flores"
      : quantas < total
        ? `${quantas} de ${total}`
        : FINAL.join(" ");

  return (
    <section
      ref={cenaRef}
      id="inicio"
      className={styles.cena}
      data-liberado={liberado || undefined}
      data-pronta={pronta || falhou || undefined}
      data-falhou={falhou || undefined}
      data-fim={quantas === total || undefined}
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

      <div ref={ceuRef} className={styles.ceu}>
        <p className={styles.presente}>Um presente do Pedro</p>
        <h1 className={styles.titulo}>
          <span>Para Luiza</span>
        </h1>
        <p className={styles.verso}>o ano em que tudo vira nós.</p>
        <div className={styles.contagem}>
          <Countdown />
        </div>
        <p className={styles.convite} aria-live="polite">
          {(pronta || falhou) && (
            <span key={convite}>
              {quantas < total
                ? convite
                : // Se quebrar a linha, quebra entre as duas frases
                  FINAL.map((frase) => (
                    <Fragment key={frase}>
                      <b>{frase}</b>{" "}
                    </Fragment>
                  ))}
            </span>
          )}
        </p>
      </div>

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
            falhou || abertas.includes(i)
              ? `Flor ${i + 1} de ${total}: ver a foto maior. ${alt}`
              : `Flor ${i + 1} de ${total}: abrir foto`
          }
          className={styles.flor}
        >
          {/* O canvas desenha a partir desta imagem; ela só aparece se ele falhar */}
          <Image
            src={src}
            alt=""
            width={width}
            height={height}
            // A foto inteira, na escala do recorte: a coroa tem até 31,3vw no celular e 224px no resto
            sizes={`(max-width: 599px) ${Math.ceil((31.3 * VISIVEL) / foco.raio)}vw, ${Math.ceil((224 * VISIVEL) / foco.raio)}px`}
            loading="eager"
            style={{ objectPosition: `${foco.x * 100}% ${foco.y * 100}%` }}
          />
        </button>
      ))}

      <div aria-hidden className={styles.dissolve} />

      <a href="#historia" aria-label="Continuar" className={styles.seta}>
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
