import type { Metadata } from "next";
import { isStorageReady, listPhotos, readLatest } from "@/lib/album-store";
import { dropMissing } from "@/lib/cover";
import { hasSession } from "@/lib/painel-auth";
import { AlbumEditor } from "./AlbumEditor";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Fotos do site" };

export default async function PainelPage() {
  if (!(await hasSession())) return <LoginForm />;

  const [snapshot, uploaded] = await Promise.all([readLatest(), listPhotos()]);
  return (
    <AlbumEditor
      snapshot={{ ...snapshot, cover: dropMissing(snapshot.cover, uploaded) }}
      uploaded={uploaded}
      storageReady={isStorageReady()}
    />
  );
}
