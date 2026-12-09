"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, codeHash, codeMatches } from "./access";

export async function unlock(formData: FormData) {
  const input = String(formData.get("kod") ?? "");
  if (!codeMatches(input)) redirect("/stav?chyba=1");
  (await cookies()).set(COOKIE, codeHash(process.env.STAV_KOD!), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/stav",
    maxAge: 60 * 60 * 24 * 365,
  });
  redirect("/stav");
}

export async function lock() {
  (await cookies()).delete({ name: COOKIE, path: "/stav" });
  redirect("/stav");
}
