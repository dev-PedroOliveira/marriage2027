import { GallerySection } from "@/components/GallerySection";
import { HeroSection } from "@/components/HeroSection";
import { LetterSection } from "@/components/LetterSection";
import { MascotPlayground } from "@/components/MascotPlayground";
import { Navbar } from "@/components/Navbar";
import { PrivacyGate } from "@/components/PrivacyGate";
import { StorySection } from "@/components/StorySection";
import { Year2027Section } from "@/components/Year2027Section";
import { COUPLE } from "@/data/couple";

export default function HomePage() {
  return (
    <>
      <PrivacyGate />
      <Navbar />

      <main>
        <HeroSection />
        <StorySection />
        <GallerySection />
        <LetterSection />
        <Year2027Section />
      </main>

      <footer className="border-t border-[var(--border)] px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-center text-center font-mono text-xs tracking-[0.14em] text-[var(--text-secondary)]">
          Feito por {COUPLE.groom.name} para {COUPLE.bride.name} ·{" "}
          {COUPLE.weddingDateDisplay}
        </div>
      </footer>

      <MascotPlayground />
    </>
  );
}
