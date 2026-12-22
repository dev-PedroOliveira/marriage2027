"use client";

import Image from "next/image";
import { MotionConfig, motion } from "framer-motion";
import { Countdown } from "./Countdown";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.9, delay, ease: EASE },
});

export function HeroSection() {
  return (
    <MotionConfig reducedMotion="user">
      <section id="inicio" className="px-5 pt-24 pb-16 sm:px-8 sm:pt-28 lg:pb-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:min-h-[calc(100svh-12rem)] lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div className="text-center lg:text-left">
            <motion.h1
              {...rise(0)}
              className="font-serif text-[3.25rem] leading-[0.98] font-normal sm:text-7xl xl:text-[5.5rem]"
            >
              Para Luiza,
              <span className="mt-1 block italic text-accent-strong">
                o ano em que tudo vira nós.
              </span>
            </motion.h1>

            <motion.p
              {...rise(0.15)}
              className="mx-auto mt-6 max-w-md text-base leading-relaxed text-text-secondary lg:mx-0"
            >
              Oito anos de história, um cachorrinho chamado Bento e uma data
              marcada: 9 de agosto de 2027.
            </motion.p>

            <motion.div {...rise(0.3)} className="mt-10">
              <Countdown />
            </motion.div>

            <motion.a
              {...rise(0.45)}
              href="#historia"
              className="mt-10 inline-block rounded-full bg-accent-strong px-7 py-3.5 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90"
            >
              Ver a nossa história
            </motion.a>
          </div>

          {/* O arco repete o espelho do lugar onde eles vão se casar */}
          <motion.div
            {...rise(0.2)}
            className="mx-auto w-full max-w-[19rem] rounded-t-full border border-accent p-2.5 sm:max-w-sm sm:p-3 lg:max-w-[25rem]"
          >
            <div className="relative aspect-[3/4] overflow-hidden rounded-t-full bg-surface">
              <Image
                src="/media/casal-beijo.jpg"
                alt="Pedro beijando o rosto de Luiza, que sorri para a câmera"
                fill
                preload
                sizes="(max-width: 640px) 19rem, 25rem"
                className="object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}
