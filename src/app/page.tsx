import { unstable_cache } from "next/cache";
import { Capa } from "@/components/capa/Capa";
import { LetterSection } from "@/components/LetterSection";
import { Navbar } from "@/components/Navbar";
import { PrivacyGate } from "@/components/PrivacyGate";
import { StorySection } from "@/components/StorySection";
import { Year2027Section } from "@/components/Year2027Section";
import { COUPLE } from "@/data/couple";
import { buildChapters } from "@/lib/album";
import { listPhotos, readLatest } from "@/lib/album-store";
import { buildCover, dropMissing } from "@/lib/cover";

// O painel renova este cache ao salvar (updateTag); a rota continua estática
const readSite = unstable_cache(
  async () => {
    const [{ album, cover }, uploaded] = await Promise.all([
      readLatest(),
      listPhotos(),
    ]);
    return { album, cover: dropMissing(cover, uploaded) };
  },
  // Trocar a chave se o formato mudar: este cache passa de um deploy para o outro
  ["album-e-capa"],
  { tags: ["album"], revalidate: 86400 },
);

export default async function HomePage() {
  const { album, cover } = await readSite();

  return (
    <>
      <PrivacyGate />
      <Navbar />

      <main>
        <Capa fotos={buildCover(cover)} />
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
