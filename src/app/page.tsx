import { HeroSection } from "@/components/HeroSection";
import { LetterSection } from "@/components/LetterSection";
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
        <LetterSection />
        <Year2027Section />
      </main>

      <footer className="px-5 pt-8 pb-16 text-center font-serif text-xl italic text-text-secondary">
        Feito por {COUPLE.groom.name} para {COUPLE.bride.name}, com amor.
      </footer>
    </>
  );
}
