"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image from "next/image";
import { Eye, EyeOff, Heart } from "lucide-react";

type PedroPose = "idle" | "dragging" | "air" | "dizzy" | "proposing";
type LuizaPose = "idle" | "sassy" | "running" | "caring" | "happy";

const PEDRO_SPRITES: Record<PedroPose, string> = {
  idle: "/avatars/pedro-idle.png",
  dragging: "/avatars/pedro-air.png",
  air: "/avatars/pedro-air.png",
  dizzy: "/avatars/pedro-dizzy.png",
  proposing: "/avatars/pedro-propose.png",
};

const LUIZA_SPRITES: Record<LuizaPose, string> = {
  idle: "/avatars/luiza-idle.png",
  happy: "/avatars/luiza-idle.png",
  sassy: "/avatars/luiza-sassy.png",
  running: "/avatars/luiza-run.png",
  caring: "/avatars/luiza-care.png",
};

const ALL_SPRITES = [
  "/avatars/pedro-idle.png",
  "/avatars/pedro-air.png",
  "/avatars/pedro-dizzy.png",
  "/avatars/pedro-propose.png",
  "/avatars/luiza-idle.png",
  "/avatars/luiza-sassy.png",
  "/avatars/luiza-run.png",
  "/avatars/luiza-care.png",
] as const;

const DIZZY_LINES = [
  "Ai minha cabeça!",
  "Calma, eu caso dia 9 de agosto!",
  "Socorro, Dra. Luíza!",
] as const;

const SASSY_LINES = [
  "Ei! A médica aqui sou eu.",
  "Sem amassar o jaleco da UERJ.",
  "Em mim ninguém mexe — tenta jogar o Pedro.",
] as const;

const CARE_LINES = [
  "Diagnóstico: teimoso e apaixonado. Alta liberada!",
  "Prescrição: 1 beijo e menos voo livre até 09.08.2027.",
  "Batimentos acelerados... normal, olhando pra mim.",
] as const;

const GRAVITY = 1650;
const MAX_THROW_SPEED = 1350;
const WALL_MARGIN = 48;
const FLOOR_OFFSET = 16;

interface LedgeSegment {
  top: number;
  left: number;
  right: number;
}

interface DragSample {
  x: number;
  y: number;
  t: number;
}

function subscribeNoop(): () => void {
  return () => {};
}

function getClientMounted(): boolean {
  return true;
}

function getServerMounted(): boolean {
  return false;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getVisibleLedges(): LedgeSegment[] {
  const nodes = document.querySelectorAll<HTMLElement>("[data-ledge]");
  const ledges: LedgeSegment[] = [];
  const vh = window.innerHeight;

  nodes.forEach((node) => {
    const rect = node.getBoundingClientRect();
    if (rect.width > 40 && rect.top >= 76 && rect.top <= vh - 24) {
      ledges.push({
        top: rect.top,
        left: rect.left,
        right: rect.right,
      });
    }
  });

  return ledges;
}

function computeBubbleShift(x: number): number {
  if (typeof window === "undefined") return 0;
  const vw = window.innerWidth;
  const halfBubble = 112;
  if (x < halfBubble) return halfBubble - x;
  if (x > vw - halfBubble) return vw - halfBubble - x;
  return 0;
}

export function MascotPlayground() {
  const mounted = useSyncExternalStore(
    subscribeNoop,
    getClientMounted,
    getServerMounted,
  );

  const [visible, setVisible] = useState(true);
  const [pedroPose, setPedroPose] = useState<PedroPose>("idle");
  const [luizaPose, setLuizaPose] = useState<LuizaPose>("idle");
  const [pedroBubble, setPedroBubble] = useState<string | null>(null);
  const [luizaBubble, setLuizaBubble] = useState<string | null>(
    "Oi! Pode testar jogar o Pedro... em mim ninguém encosta 😉",
  );
  const [luizaFacingLeft, setLuizaFacingLeft] = useState(false);
  const [pedroFacingLeft, setPedroFacingLeft] = useState(false);
  const [luizaShake, setLuizaShake] = useState(false);
  const [showProposalHearts, setShowProposalHearts] = useState(false);
  const [pedroBubbleShift, setPedroBubbleShift] = useState(0);
  const [luizaBubbleShift, setLuizaBubbleShift] = useState(0);

  const pedroElRef = useRef<HTMLDivElement | null>(null);
  const luizaElRef = useRef<HTMLDivElement | null>(null);

  // Estado mutável de física (60fps sem re-renders desnecessários)
  const physicsRef = useRef({
    pedroX: 160,
    pedroY: 600,
    pedroVx: 0,
    pedroVy: 0,
    pedroPose: "idle" as PedroPose,
    airStartY: 600,
    hadAirImpact: false,
    bounces: 0,
    dragOffsetX: 0,
    dragOffsetY: 0,
    dragSamples: [] as DragSample[],
    luizaX: 252,
    luizaY: 600,
    luizaPose: "idle" as LuizaPose,
    luizaTargetX: 252,
    luizaTargetY: 600,
    pedroTargetX: 160,
    pedroTargetY: 600,
    pedroMovingToProposal: false,
    dizzyIndex: 0,
    sassyIndex: 0,
    careIndex: 0,
  });

  const timersRef = useRef<number[]>([]);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const applyTransforms = useCallback(() => {
    const p = physicsRef.current;
    if (pedroElRef.current) {
      pedroElRef.current.style.transform = `translate3d(${Math.round(p.pedroX)}px, ${Math.round(p.pedroY)}px, 0)`;
    }
    if (luizaElRef.current) {
      luizaElRef.current.style.transform = `translate3d(${Math.round(p.luizaX)}px, ${Math.round(p.luizaY)}px, 0)`;
    }
  }, []);

  const updatePedroPose = useCallback((next: PedroPose) => {
    physicsRef.current.pedroPose = next;
    setPedroPose(next);
  }, []);

  const updateLuizaPose = useCallback((next: LuizaPose) => {
    physicsRef.current.luizaPose = next;
    setLuizaPose(next);
  }, []);

  const startRescueRoutine = useCallback(() => {
    const p = physicsRef.current;
    const vw = window.innerWidth;
    const targetX = clamp(
      p.pedroX > vw / 2 ? p.pedroX - 68 : p.pedroX + 68,
      WALL_MARGIN,
      vw - WALL_MARGIN,
    );
    p.luizaTargetX = targetX;
    p.luizaTargetY = p.pedroY;

    updateLuizaPose("running");
    setLuizaFacingLeft(targetX < p.luizaX);
    setLuizaBubble("Ai meu Deus, o que você tá fazendo?! Deixa eu cuidar dele...");
    setLuizaBubbleShift(computeBubbleShift(p.luizaX));
  }, [updateLuizaPose]);

  const triggerProposal = useCallback(() => {
    if (!visible) return;
    clearAllTimers();
    const p = physicsRef.current;
    const vw = window.innerWidth;
    const floorY = window.innerHeight - FLOOR_OFFSET;

    // Mantém a Luíza firme onde está (ou no chão se fora da tela)
    p.luizaY = clamp(p.luizaY, 130, floorY);
    p.luizaX = clamp(p.luizaX, WALL_MARGIN + 24, vw - WALL_MARGIN - 24);

    const pedroSpotX = clamp(
      p.luizaX > vw * 0.45 ? p.luizaX - 78 : p.luizaX + 78,
      WALL_MARGIN,
      vw - WALL_MARGIN,
    );

    p.pedroVx = 0;
    p.pedroVy = 0;
    p.pedroTargetX = pedroSpotX;
    p.pedroTargetY = p.luizaY;
    p.pedroMovingToProposal = true;

    updatePedroPose("proposing");
    updateLuizaPose("happy");
    setPedroFacingLeft(pedroSpotX > p.luizaX);
    setLuizaFacingLeft(p.luizaX > pedroSpotX);
    setPedroBubble("Casa comigo dia 09.08.2027?");
    setLuizaBubble("Mil vezes sim!! 💙");
    setPedroBubbleShift(computeBubbleShift(pedroSpotX));
    setLuizaBubbleShift(computeBubbleShift(p.luizaX));
    setShowProposalHearts(true);

    scheduleTimeout(() => {
      p.pedroMovingToProposal = false;
      updatePedroPose("idle");
      updateLuizaPose("idle");
      setPedroBubble(null);
      setLuizaBubble(null);
      setShowProposalHearts(false);
    }, 4200);
  }, [clearAllTimers, scheduleTimeout, updateLuizaPose, updatePedroPose, visible]);

  // Pré-carregar sprites e posicionar inicialmente
  useEffect(() => {
    if (!mounted) return;

    ALL_SPRITES.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });

    const vw = window.innerWidth;
    const floorY = window.innerHeight - FLOOR_OFFSET;
    const heroTitle = document.querySelector<HTMLElement>('[data-ledge="hero-title"]');
    const p = physicsRef.current;

    if (heroTitle) {
      const rect = heroTitle.getBoundingClientRect();
      if (rect.top >= 230 && rect.top < window.innerHeight - 60) {
        const centerX = rect.left + rect.width / 2;
        p.pedroX = clamp(centerX - 56, WALL_MARGIN, vw - WALL_MARGIN);
        p.pedroY = rect.top;
        p.luizaX = clamp(centerX + 56, WALL_MARGIN, vw - WALL_MARGIN);
        p.luizaY = rect.top;
      } else {
        p.pedroX = clamp(vw * 0.14, WALL_MARGIN, vw - 160);
        p.pedroY = floorY;
        p.luizaX = clamp(p.pedroX + 86, WALL_MARGIN + 70, vw - WALL_MARGIN);
        p.luizaY = floorY;
      }
    } else {
      p.pedroX = clamp(vw * 0.14, WALL_MARGIN, vw - 160);
      p.pedroY = floorY;
      p.luizaX = clamp(p.pedroX + 86, WALL_MARGIN + 70, vw - WALL_MARGIN);
      p.luizaY = floorY;
    }

    applyTransforms();
    const greetingId = scheduleTimeout(() => {
      setLuizaBubble((prev) =>
        prev === "Oi! Pode testar jogar o Pedro... em mim ninguém encosta 😉"
          ? null
          : prev,
      );
    }, 5500);

    const handleResize = () => {
      const nextVw = window.innerWidth;
      const nextFloor = window.innerHeight - FLOOR_OFFSET;
      p.pedroX = clamp(p.pedroX, WALL_MARGIN, nextVw - WALL_MARGIN);
      p.pedroY = clamp(p.pedroY, 110, nextFloor);
      p.luizaX = clamp(p.luizaX, WALL_MARGIN, nextVw - WALL_MARGIN);
      p.luizaY = clamp(p.luizaY, 110, nextFloor);
      applyTransforms();
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.clearTimeout(greetingId);
      window.removeEventListener("resize", handleResize);
      clearAllTimers();
    };
  }, [applyTransforms, clearAllTimers, mounted, scheduleTimeout]);

  // Loop principal de física 2D (requestAnimationFrame)
  useEffect(() => {
    if (!mounted || !visible) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.032);
      lastTime = now;

      const p = physicsRef.current;
      const vw = window.innerWidth;
      const floorY = window.innerHeight - FLOOR_OFFSET;

      // 1. Física do Pedro no ar
      if (p.pedroPose === "air") {
        p.pedroVy += GRAVITY * dt;
        const prevY = p.pedroY;
        p.pedroX += p.pedroVx * dt;
        p.pedroY += p.pedroVy * dt;

        // Rebate nas paredes laterais
        if (p.pedroX < WALL_MARGIN) {
          p.pedroX = WALL_MARGIN;
          p.pedroVx = Math.abs(p.pedroVx) * 0.55;
        } else if (p.pedroX > vw - WALL_MARGIN) {
          p.pedroX = vw - WALL_MARGIN;
          p.pedroVx = -Math.abs(p.pedroVx) * 0.55;
        }

        // Teto da viewport
        if (p.pedroY < 108) {
          p.pedroY = 108;
          if (p.pedroVy < 0) p.pedroVy = -p.pedroVy * 0.35;
        }

        // Checar pouso em [data-ledge] ou no chão
        let landedY: number | null = null;
        if (p.pedroVy > 0) {
          const ledges = getVisibleLedges();
          for (const ledge of ledges) {
            if (
              p.pedroX >= ledge.left + 10 &&
              p.pedroX <= ledge.right - 10 &&
              prevY <= ledge.top + 10 &&
              p.pedroY >= ledge.top
            ) {
              landedY = ledge.top;
              break;
            }
          }
          if (landedY === null && p.pedroY >= floorY) {
            landedY = floorY;
          }
        }

        if (landedY !== null) {
          p.pedroY = landedY;
          const impactSpeed = p.pedroVy;
          const dropHeight = landedY - p.airStartY;

          if (impactSpeed > 320 && p.bounces === 0) {
            p.hadAirImpact = true;
            p.bounces = 1;
            p.pedroVy = -impactSpeed * 0.32;
            p.pedroVx *= 0.68;
          } else {
            p.pedroVy = 0;
            p.pedroVx = 0;
            if (p.hadAirImpact || impactSpeed > 260 || dropHeight > 85) {
              updatePedroPose("dizzy");
              const line = DIZZY_LINES[p.dizzyIndex % DIZZY_LINES.length];
              p.dizzyIndex += 1;
              setPedroBubble(line);
              setPedroBubbleShift(computeBubbleShift(p.pedroX));
              startRescueRoutine();
            } else {
              updatePedroPose("idle");
            }
          }
        }
      }

      // 2. Movimento suave do Pedro para a cena do pedido
      if (p.pedroMovingToProposal) {
        const dx = p.pedroTargetX - p.pedroX;
        const dy = p.pedroTargetY - p.pedroY;
        const dist = Math.hypot(dx, dy);
        if (dist <= 4) {
          p.pedroX = p.pedroTargetX;
          p.pedroY = p.pedroTargetY;
          p.pedroMovingToProposal = false;
        } else {
          const speed = Math.min(dist / Math.max(dt, 0.008), 520);
          p.pedroX += (dx / dist) * speed * dt;
          p.pedroY += (dy / dist) * speed * dt;
        }
      }

      // 3. Movimento da Dra. Luíza correndo para cuidar do Pedro
      if (p.luizaPose === "running") {
        const dx = p.luizaTargetX - p.luizaX;
        const dy = p.luizaTargetY - p.luizaY;
        const dist = Math.hypot(dx, dy);

        if (dist <= 6) {
          p.luizaX = p.luizaTargetX;
          p.luizaY = p.luizaTargetY;
          updateLuizaPose("caring");
          setLuizaFacingLeft(p.pedroX < p.luizaX);

          const diag = CARE_LINES[p.careIndex % CARE_LINES.length];
          p.careIndex += 1;
          setLuizaBubble(diag);
          setLuizaBubbleShift(computeBubbleShift(p.luizaX));

          scheduleTimeout(() => {
            if (physicsRef.current.pedroPose === "dizzy") {
              updatePedroPose("idle");
              setPedroBubble("Obrigado, Dra. Luíza 💙");
              setPedroBubbleShift(computeBubbleShift(physicsRef.current.pedroX));
              scheduleTimeout(() => {
                setPedroBubble((prev) =>
                  prev === "Obrigado, Dra. Luíza 💙" ? null : prev,
                );
              }, 2600);
            }
            if (physicsRef.current.luizaPose === "caring") {
              updateLuizaPose("idle");
              setLuizaBubble(null);
            }
          }, 3000);
        } else {
          const runSpeed = 360;
          p.luizaX += (dx / dist) * runSpeed * dt;
          p.luizaY += (dy / dist) * runSpeed * dt;
        }
      }

      applyTransforms();
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    applyTransforms,
    mounted,
    scheduleTimeout,
    startRescueRoutine,
    updateLuizaPose,
    updatePedroPose,
    visible,
  ]);

  // Handlers de arraste e arremesso do Pedro
  const handlePedroPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    clearAllTimers();

    const p = physicsRef.current;
    p.pedroMovingToProposal = false;
    setShowProposalHearts(false);
    setPedroBubble(null);
    if (p.luizaPose === "running" || p.luizaPose === "caring" || p.luizaPose === "happy") {
      updateLuizaPose("idle");
      setLuizaBubble(null);
    }

    p.dragOffsetX = p.pedroX - event.clientX;
    p.dragOffsetY = p.pedroY - event.clientY;
    p.pedroVx = 0;
    p.pedroVy = 0;
    p.dragSamples = [{ x: event.clientX, y: event.clientY, t: performance.now() }];
    updatePedroPose("dragging");
  };

  const handlePedroPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (p.pedroPose !== "dragging") return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    p.pedroX = clamp(event.clientX + p.dragOffsetX, WALL_MARGIN, vw - WALL_MARGIN);
    p.pedroY = clamp(event.clientY + p.dragOffsetY, 108, vh - FLOOR_OFFSET);

    const now = performance.now();
    p.dragSamples.push({ x: event.clientX, y: event.clientY, t: now });
    while (p.dragSamples.length > 6 || (p.dragSamples.length > 2 && now - p.dragSamples[0].t > 140)) {
      p.dragSamples.shift();
    }

    if (p.dragSamples.length >= 2) {
      const dx =
        p.dragSamples[p.dragSamples.length - 1].x - p.dragSamples[0].x;
      if (Math.abs(dx) > 4) {
        setPedroFacingLeft(dx < 0);
      }
    }

    applyTransforms();
  };

  const releasePedro = (event: ReactPointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (p.pedroPose !== "dragging") return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    let vx = 0;
    let vy = 0;
    if (p.dragSamples.length >= 2) {
      const first = p.dragSamples[0];
      const last = p.dragSamples[p.dragSamples.length - 1];
      const dtSec = Math.max((last.t - first.t) / 1000, 0.016);
      vx = clamp((last.x - first.x) / dtSec, -MAX_THROW_SPEED, MAX_THROW_SPEED);
      vy = clamp((last.y - first.y) / dtSec, -MAX_THROW_SPEED, MAX_THROW_SPEED);
    }

    p.pedroVx = vx;
    p.pedroVy = vy;
    p.airStartY = p.pedroY;
    p.hadAirImpact = Math.hypot(vx, vy) > 220;
    p.bounces = 0;
    p.dragSamples = [];
    updatePedroPose("air");
  };

  const handlePedroDoubleClick = () => {
    if (physicsRef.current.pedroPose === "idle") {
      triggerProposal();
    }
  };

  // Trava intocável da Dra. Luíza
  const handleLuizaPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    const p = physicsRef.current;
    if (p.luizaPose === "running" || p.luizaPose === "caring") return;

    const line = SASSY_LINES[p.sassyIndex % SASSY_LINES.length];
    p.sassyIndex += 1;

    updateLuizaPose("sassy");
    setLuizaBubble(line);
    setLuizaBubbleShift(computeBubbleShift(p.luizaX));
    setLuizaShake(true);

    scheduleTimeout(() => setLuizaShake(false), 380);
    scheduleTimeout(() => {
      if (physicsRef.current.luizaPose === "sassy") {
        updateLuizaPose("idle");
        setLuizaBubble(null);
      }
    }, 2400);
  };

  if (!mounted) {
    return null;
  }

  return (
    <>
      {/* Camada interativa dos bonequinhos */}
      {visible && (
        <div
          aria-label="Bonequinhos interativos do Pedro e da Dra. Luíza"
          className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
        >
          {/* Pedro — arrastável e arremessável */}
          <div
            ref={pedroElRef}
            data-testid="mascot-pedro"
            data-pose={pedroPose}
            onPointerDown={handlePedroPointerDown}
            onPointerMove={handlePedroPointerMove}
            onPointerUp={releasePedro}
            onPointerCancel={releasePedro}
            onDoubleClick={handlePedroDoubleClick}
            role="button"
            tabIndex={0}
            aria-label="Pedro — arraste para jogar ou dê duplo clique para a cena do pedido"
            style={{ touchAction: "none" }}
            className="pointer-events-auto absolute left-0 top-0 select-none cursor-grab active:cursor-grabbing"
          >
            <div className="relative flex flex-col items-center -translate-x-1/2 -translate-y-full">
              {showProposalHearts && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-14 flex gap-2"
                >
                  {[0, 1, 2].map((i) => (
                    <Heart
                      key={i}
                      className="h-4 w-4 animate-bounce fill-[var(--accent)] text-[var(--accent-strong)]"
                      style={{ animationDelay: `${i * 140}ms` }}
                    />
                  ))}
                </div>
              )}

              {pedroBubble && (
                <div
                  style={{ transform: `translateX(${pedroBubbleShift}px)` }}
                  className="pointer-events-none mb-2 w-max max-w-[210px] rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-center text-xs font-medium text-[var(--text-primary)] shadow-md"
                >
                  {pedroBubble}
                </div>
              )}

              <Image
                src={PEDRO_SPRITES[pedroPose]}
                alt="Bonequinho do Pedro"
                width={280}
                height={280}
                unoptimized
                draggable={false}
                className={`h-[82px] w-auto drop-shadow-[0_6px_12px_rgba(19,37,62,0.16)] transition-transform duration-150 sm:h-[104px] ${
                  pedroFacingLeft ? "-scale-x-100" : ""
                }`}
              />
            </div>
          </div>

          {/* Dra. Luíza — intocável e protetora */}
          <div
            ref={luizaElRef}
            data-testid="mascot-luiza"
            data-pose={luizaPose}
            onPointerDown={handleLuizaPointerDown}
            role="button"
            tabIndex={0}
            aria-label="Dra. Luíza — intocável e protetora"
            className="pointer-events-auto absolute left-0 top-0 select-none cursor-not-allowed"
          >
            <div
              className={`relative flex flex-col items-center -translate-x-1/2 -translate-y-full transition-transform duration-150 ${
                luizaShake ? "translate-x-[-44%]" : ""
              }`}
            >
              {showProposalHearts && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-14 flex gap-2"
                >
                  {[0, 1].map((i) => (
                    <Heart
                      key={i}
                      className="h-4 w-4 animate-bounce fill-[var(--accent)] text-[var(--accent-strong)]"
                      style={{ animationDelay: `${(i + 1) * 160}ms` }}
                    />
                  ))}
                </div>
              )}

              {luizaBubble && (
                <div
                  style={{ transform: `translateX(${luizaBubbleShift}px)` }}
                  className="pointer-events-none mb-2 w-max max-w-[210px] rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-center text-xs font-medium text-[var(--text-primary)] shadow-md"
                >
                  {luizaBubble}
                </div>
              )}

              <Image
                src={LUIZA_SPRITES[luizaPose]}
                alt="Bonequinha da Dra. Luíza"
                width={280}
                height={280}
                unoptimized
                draggable={false}
                className={`h-[82px] w-auto drop-shadow-[0_6px_12px_rgba(19,37,62,0.16)] transition-transform duration-150 sm:h-[104px] ${
                  luizaFacingLeft ? "-scale-x-100" : ""
                }`}
              />
            </div>
          </div>
        </div>
      )}

      {/* Controles discretos no canto inferior direito */}
      <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2">
        {visible && (
          <button
            type="button"
            onClick={triggerProposal}
            aria-label="Cena do pedido"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]/90 px-3.5 text-xs font-medium text-[var(--accent-strong)] shadow-sm backdrop-blur-md transition-colors hover:border-[var(--accent-strong)] hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)]"
          >
            <Heart className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Pedido
          </button>
        )}

        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "Esconder bonequinhos" : "Mostrar bonequinhos"}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]/90 px-3.5 text-xs font-medium text-[var(--text-secondary)] shadow-sm backdrop-blur-md transition-colors hover:border-[var(--accent-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)]"
        >
          {visible ? (
            <>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Esconder</span>
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mostrar bonequinhos</span>
            </>
          )}
        </button>
      </div>
    </>
  );
}
