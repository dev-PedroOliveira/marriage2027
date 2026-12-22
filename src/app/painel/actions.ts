"use server";

import { updateTag } from "next/cache";
import { deletePhoto, save } from "@/lib/album-store";
import { validateContent } from "@/lib/cover";
import {
  endSession,
  isPainelConfigured,
  isPasswordCorrect,
  requirePainel,
  startSession,
} from "@/lib/painel-auth";

export interface LoginState {
  error: string | null;
}

export type ActionResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

export async function entrar(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  if (!isPainelConfigured()) {
    return { error: "Painel ainda não configurado." };
  }
  if (!isPasswordCorrect(String(formData.get("senha") ?? ""))) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { error: "Senha incorreta." };
  }
  await startSession();
  return { error: null };
}

export async function sair(): Promise<void> {
  await requirePainel();
  await endSession();
}

export async function salvarAlbum(
  content: unknown,
  baseVersion: unknown,
): Promise<ActionResult<{ version: string }>> {
  await requirePainel();

  const valid = validateContent(content);
  if (!valid || (baseVersion !== null && typeof baseVersion !== "string")) {
    return { ok: false, error: "Não foi possível salvar: álbum inválido." };
  }
  const result = await save(valid, baseVersion);
  if (!result.ok) {
    return {
      ok: false,
      error:
        result.reason === "conflict"
          ? "O álbum foi alterado em outro aparelho. Recarregue para ver a versão atual."
          : "Uma das fotos foi apagada em outro aparelho. Recarregue para ver a versão atual.",
    };
  }
  updateTag("album");
  return { ok: true, version: result.version };
}

export async function apagarFoto(src: unknown): Promise<ActionResult> {
  await requirePainel();

  if (typeof src !== "string" || !(await deletePhoto(src))) {
    return {
      ok: false,
      error: "Esta foto não pode ser apagada: ela está no álbum publicado.",
    };
  }
  return { ok: true };
}
