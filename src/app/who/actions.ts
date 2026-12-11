"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { currentPerson, getPerson, setRole, VIEW_COOKIE, WHO_COOKIE, type Role } from "@/server/people";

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

/** Bartender only: paste the web lookup key. It goes to the server and is never sent back. */
export async function setWebKey(key: string): Promise<{ ok: true; last4: string } | { error: string }> {
  const me = await currentPerson();
  if (me?.role !== "bartender") return { error: "Only the bartender can change the key." };
  const { saveWebKey } = await import("@/server/web-lookup");
  const res = await saveWebKey(String(key ?? ""));
  revalidatePath("/", "layout");
  return res;
}

export async function clearWebKey(): Promise<void> {
  const me = await currentPerson();
  if (me?.role !== "bartender") throw new Error("Only the bartender can change the key.");
  const { removeWebKey } = await import("@/server/web-lookup");
  removeWebKey();
  revalidatePath("/", "layout");
}

/** Sound and Lights: the Sonos and WLED addresses (bartender only). Saves, then checks each one answers. */
export async function saveMood(input: {
  sonos: string;
  lights: { name: string; host: string }[];
}): Promise<{ error: string } | { ok: true; check: { sonos: boolean | null; lights: (boolean | null)[] } }> {
  const me = await currentPerson();
  if (me?.role !== "bartender") return { error: "Only the bartender can change this." };
  const { saveMoodSetup, checkSetup, resetMoodCaches } = await import("@/server/mood");
  const res = saveMoodSetup(input);
  if ("error" in res) return res;
  resetMoodCaches();
  revalidatePath("/", "layout");
  return { ok: true, check: await checkSetup() };
}
