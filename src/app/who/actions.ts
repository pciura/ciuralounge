"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getPerson, WHO_COOKIE } from "@/server/people";

/** Remembers on this phone who's using it (for about ten years, or until switched). */
export async function chooseWho(personId: number) {
  const id = Number(personId);
  if (!Number.isInteger(id) || !getPerson(id)) throw new Error("Unknown person");
  const h = await headers();
  (await cookies()).set(WHO_COOKIE, String(id), {
    httpOnly: true,
    sameSite: "lax",
    secure: (h.get("x-forwarded-proto") ?? "").includes("https"),
    path: "/",
    maxAge: 60 * 60 * 24 * 365 * 10,
  });
  revalidatePath("/", "layout");
}

/** "Back up now" from the Our data card. */
export async function backupNow(): Promise<{ ok: boolean; error?: string }> {
  const { runBackup } = await import("@/server/backup");
  const res = await runBackup();
  revalidatePath("/", "layout");
  return res.ok ? { ok: true } : { ok: false, error: "The backup didn't finish. The details are in the server log." };
}
