import { unstable_cache } from "next/cache";
import { Capa } from "@/components/capa/Capa";
import { FOTOS } from "@/components/capa/fotos";
import { LetterSection } from "@/components/LetterSection";
import { Navbar } from "@/components/Navbar";
import { PrivacyGate } from "@/components/PrivacyGate";
import { StorySection } from "@/components/StorySection";
import { Year2027Section } from "@/components/Year2027Section";
import { COUPLE } from "@/data/couple";
import { buildChapters } from "@/lib/album";
import { readLatest } from "@/lib/album-store";

// O painel renova este cache ao salvar (updateTag); a rota continua estática
const readAlbum = unstable_cache(readLatest, ["album"], {
  tags: ["album"],
  revalidate: 86400,
});

export default async function HomePage() {
  const { album } = await readAlbum();

  return (
    <>
      <PrivacyGate />
      <Navbar />

      <main>
        <Capa fotos={FOTOS} />
        <StorySection chapters={buildChapters(album)} />
        <LetterSection />
        <Year2027Section />
      </main>

      <footer className="px-5 pt-4 pb-12 text-center font-serif text-xl italic text-text-secondary">
        Feito por {COUPLE.groom.name} para {COUPLE.bride.name}, com amor.
      </footer>
    </>
  );
}
