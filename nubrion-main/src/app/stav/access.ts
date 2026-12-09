import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// Automation details (mail, calendar, errors) are shown only after entering the
// code from the STAV_KOD env var. The cookie stores a hash, never the code itself.

export const COOKIE = "nubrion_stav";

export function codeHash(code: string) {
  return createHash("sha256").update(`nubrion-stav:${code}`).digest("hex");
}

export function codeMatches(input: string) {
  const code = process.env.STAV_KOD;
  if (!code) return false;
  const a = Buffer.from(codeHash(input.trim()));
  const b = Buffer.from(codeHash(code));
  return timingSafeEqual(a, b);
}

export async function hasAccess() {
  const code = process.env.STAV_KOD;
  if (!code) return false;
  const value = (await cookies()).get(COOKIE)?.value;
  return value === codeHash(code);
}
