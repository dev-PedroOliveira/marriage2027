import type { Viewport } from "next";
import { unstable_cache } from "next/cache";
import { Capa } from "@/components/capa/Capa";
import { Finale } from "@/components/finale/Finale";
import { LetterSection } from "@/components/LetterSection";
import { Navbar } from "@/components/Navbar";
import { Petals } from "@/components/petals/Petals";
import { PrivacyGate } from "@/components/PrivacyGate";
import { StorySection } from "@/components/StorySection";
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
        <Petals />
        <Capa fotos={buildCover(cover)} />
        <StorySection chapters={buildChapters(album)} />
        <LetterSection />
        <Finale plans={plans} />
      </main>
    </>
  );
}
