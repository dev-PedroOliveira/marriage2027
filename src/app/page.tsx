import type { Viewport } from "next";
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

// No iPhone, a faixa do relógio fica da cor do menu (--sky)
export const viewport: Viewport = { themeColor: "#d6e7f4" };

// O painel renova este cache ao salvar (updateTag); a rota continua estática
const readSite = unstable_cache(
  async () => {
    const [{ album, cover, plans }, uploaded] = await Promise.all([
      readLatest(),
      listPhotos(),
    ]);
    return { album, cover: dropMissing(cover, uploaded), plans };
  },
  // Trocar a chave se o formato mudar: este cache passa de um deploy para o outro
  ["album-capa-e-planos"],
  { tags: ["album"], revalidate: 86400 },
);

export default async function HomePage() {
  const { album, cover, plans } = await readSite();

  return (
    <>
      <PrivacyGate />
      <Navbar />

      <main className="bg-bg">
        <Capa fotos={buildCover(cover)} />
        <StorySection chapters={buildChapters(album)} />
        <LetterSection />
        <Year2027Section plans={plans} />
      </main>

      <footer className="bg-bg px-5 pt-4 pb-12 text-center font-serif text-xl italic text-text-secondary">
        Feito por {COUPLE.groom.name} para {COUPLE.bride.name}, com amor.
      </footer>
    </>
  );
}
