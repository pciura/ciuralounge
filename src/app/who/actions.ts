"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getPerson, setRole, VIEW_COOKIE, WHO_COOKIE, type Role } from "@/server/people";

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

/** Settings: who's the bartender (no tab, no requests, no three-drink limit) and who's a guest. */
export async function chooseRole(personId: number, role: Role) {
  if (!setRole(Number(personId), role)) throw new Error("Couldn't change that");
  revalidatePath("/", "layout");
}

/** "See as guest": this phone shows the guest view until switched back. */
export async function seeAsGuest(on: boolean) {
  const h = await headers();
  const jar = await cookies();
  if (on)
    jar.set(VIEW_COOKIE, "guest", {
      httpOnly: true,
      sameSite: "lax",
      secure: (h.get("x-forwarded-proto") ?? "").includes("https"),
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  else jar.delete(VIEW_COOKIE);
  revalidatePath("/", "layout");
}
