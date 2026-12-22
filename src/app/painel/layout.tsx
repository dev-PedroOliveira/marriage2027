import type { ReactNode } from "react";

// Visual próprio e sempre claro: não usa as cores do site, que mudam com o tema.
// As variáveis abaixo só corrigem o foco e a seleção de texto definidos em globals.css.
export default function PainelLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-neutral-100 font-sans text-neutral-900 scheme-light [--accent-soft:#bfdbfe] [--accent-strong:#2563eb] [--text-primary:#171717]">
      <style>{"body{background-color:#f5f5f5}"}</style>
      {children}
    </div>
  );
}
