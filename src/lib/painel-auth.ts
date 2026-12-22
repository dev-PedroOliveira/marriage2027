import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "noiva2026-painel";
const SESSION_SECONDS = 60 * 60 * 24 * 30;

const onlyDigits = (value: string) => value.replace(/\D/g, "");

function getPassword(): string | null {
  const digits = onlyDigits(process.env.PAINEL_SENHA ?? "");
  return digits.length === 8 ? digits : null;
}

export function isPainelConfigured(): boolean {
  return getPassword() !== null;
}

const sign = (password: string, value: string) =>
  createHmac("sha256", password).update(value).digest();

export function isPasswordCorrect(typed: string): boolean {
  const password = getPassword();
  if (!password) return false;
  return timingSafeEqual(
    sign(password, onlyDigits(typed)),
    sign(password, password),
  );
}

export async function startSession(): Promise<void> {
  const password = getPassword();
  if (!password) throw new Error("PAINEL_SENHA ausente ou inválida.");
  const expiresAt = String(Date.now() + SESSION_SECONDS * 1000);
  const signature = sign(password, expiresAt).toString("hex");
  (await cookies()).set(COOKIE, `${expiresAt}.${signature}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function hasSession(): Promise<boolean> {
  const password = getPassword();
  const value = (await cookies()).get(COOKIE)?.value;
  const parts = value && /^(\d{1,15})\.([0-9a-f]{64})$/.exec(value);
  if (!password || !parts) return false;
  const [, expiresAt, signature] = parts;
  return (
    timingSafeEqual(Buffer.from(signature, "hex"), sign(password, expiresAt)) &&
    Number(expiresAt) > Date.now()
  );
}

/** Primeira linha de toda action do painel: lança erro se não houver sessão. */
export async function requirePainel(): Promise<void> {
  if (!(await hasSession())) throw new Error("Sessão do painel ausente.");
}
