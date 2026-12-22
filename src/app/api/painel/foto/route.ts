import type { NextRequest } from "next/server";
import { MAX_SIDE } from "@/lib/album";
import { putPhoto } from "@/lib/album-store";
import { requirePainel } from "@/lib/painel-auth";

const MAX_BYTES = 4 * 1024 * 1024;

const fail = (status: number, error: string) =>
  Response.json({ error }, { status });

function parseSide(value: string | null): number | null {
  const side = value && /^\d{1,4}$/.test(value) ? Number(value) : 0;
  return side >= 1 && side <= MAX_SIDE ? side : null;
}

// Corpo = o JPEG puro; medidas em ?w=&h=. É rota, e não action, pelo limite de tamanho das actions.
export async function POST(request: NextRequest) {
  try {
    await requirePainel();
  } catch {
    return fail(401, "Entre no painel de novo.");
  }

  const width = parseSide(request.nextUrl.searchParams.get("w"));
  const height = parseSide(request.nextUrl.searchParams.get("h"));
  if (!width || !height) return fail(400, "Medidas inválidas.");

  if (Number(request.headers.get("content-length")) > MAX_BYTES) {
    return fail(413, "Foto grande demais.");
  }
  const data = Buffer.from(await request.arrayBuffer());
  if (data.length > MAX_BYTES) return fail(413, "Foto grande demais.");
  if (data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) {
    return fail(400, "O arquivo não é um JPEG.");
  }

  return Response.json({ src: await putPhoto(data, width, height) });
}
