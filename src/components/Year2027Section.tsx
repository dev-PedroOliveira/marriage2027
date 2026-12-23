"use client";

import { useState, useSyncExternalStore } from "react";
import { Lock } from "lucide-react";
import { INITIAL_TIME_CAPSULES } from "@/data/couple";
import type { Plan } from "@/lib/plans";
import { PlanList } from "./PlanList";
import { WeddingPlace } from "./WeddingPlace";

// Timestamp estável no cliente para checagem de desbloqueio sem divergência SSR/CSR
let clientSnapshotNow: number | null = null;
function subscribeNoop(): () => void {
  return () => {};
}
function getClientNowSnapshot(): number {
  if (clientSnapshotNow === null) {
    clientSnapshotNow = Date.now();
  }
  return clientSnapshotNow;
}
function getServerNowSnapshot(): null {
  return null;
}

function formatUnlockDate(iso: string): string {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return iso;
  return `${match[3]}.${match[2]}.${match[1]}`;
}

export function Year2027Section({ plans }: { plans: Plan[] }) {
  const now = useSyncExternalStore(
    subscribeNoop,
    getClientNowSnapshot,
    getServerNowSnapshot,
  );

  const [previewUnlocked, setPreviewUnlocked] = useState(false);
  const [openCapsules, setOpenCapsules] = useState<Record<string, boolean>>({});

  const toggleCapsuleOpen = (id: string) => {
    setOpenCapsules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section id="2027" className="scroll-mt-16 pb-12 sm:pb-16">
      <WeddingPlace />
      <div className="mx-auto mt-10 max-w-3xl px-5 sm:mt-14 sm:px-8 md:px-0">
        <header className="text-center">
          <h2 className="font-title text-[2.5rem] leading-[1.05] font-normal text-accent-strong sm:text-6xl">
            2027, o nosso ano
          </h2>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-text-secondary sm:text-lg">
            Quatro mensagens guardadas para você abrir no dia certo, até o nosso
            9 de agosto.
          </p>
          {/* Só no computador do Pedro: em produção, abriria as surpresas antes da hora */}
          {process.env.NODE_ENV === "development" && (
            <button
              type="button"
              onClick={() => setPreviewUnlocked((prev) => !prev)}
              aria-pressed={previewUnlocked}
              className="mt-4 cursor-pointer py-2 text-sm text-accent-strong underline underline-offset-4"
            >
              {previewUnlocked ? "Sair da prévia" : "Prévia do Pedro"}
            </button>
          )}
        </header>

        {/* Cápsulas do tempo */}
        <ul className="mt-10 border-t border-border">
          {INITIAL_TIME_CAPSULES.map((capsule) => {
            const unlockMs = new Date(capsule.unlockDateIso).getTime();
            const isUnlocked =
              previewUnlocked || (now !== null && now >= unlockMs);
            const isOpen = isUnlocked && Boolean(openCapsules[capsule.id]);

            return (
              <li key={capsule.id} className="border-b border-border py-7">
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
                  <div className="min-w-0 flex-1 basis-64">
                    <h3 className="font-title text-[1.625rem] leading-tight font-normal">
                      {capsule.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                      {capsule.previewHint}
                    </p>
                  </div>

                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => toggleCapsuleOpen(capsule.id)}
                      aria-expanded={isOpen}
                      aria-label={`${isOpen ? "Fechar" : "Abrir"}: ${capsule.title}`}
                      className="cursor-pointer rounded-full bg-accent-strong px-5 py-2.5 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90"
                    >
                      {isOpen ? "Fechar" : "Abrir"}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-sm text-text-secondary">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Abre em {formatUnlockDate(capsule.unlockDateIso)}
                    </span>
                  )}
                </div>

                {isOpen && (
                  <p className="mt-5 rounded-xl bg-surface px-6 py-6 font-serif text-xl leading-relaxed sm:px-8 sm:text-2xl sm:leading-relaxed">
                    {capsule.message}
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        <PlanList plans={plans} />
      </div>
    </section>
  );
}
