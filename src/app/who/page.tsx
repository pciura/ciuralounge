import type { Metadata } from "next";
import { PageTitle, Wordmark } from "@/components/page-header";
import { currentPerson, listPeople, seeingAsGuest } from "@/server/people";
import { backupStatus } from "@/server/backup";
import { BackupCard } from "./backup-card";
import { RolesCard } from "./roles-card";
import { WebKeyCard } from "./web-key-card";
import { webKeyStatus } from "@/server/web-lookup";
import { WhoPicker } from "./who-picker";
import { MoodCard } from "./mood-card";
import { getMoodSetup } from "@/server/mood";

export const metadata: Metadata = { title: "Who's mixing? · The Ciura's Cocktail Lounge" };
export const dynamic = "force-dynamic";

export default async function WhoPage() {
  const me = await currentPerson();
  const b = backupStatus();
  const tz = process.env.TZ || "America/New_York";
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <PageTitle title="Who's Mixing?" />
      <p className="text-[15px] leading-relaxed text-lounge-muted">
        This phone remembers who you are, so your ratings and notes go under your name. Tap the other name to switch.
      </p>
      <WhoPicker people={listPeople()} current={me?.id ?? null} then="/" />
      <RolesCard people={listPeople()} me={me} asGuest={await seeingAsGuest()} />
      {me?.role === "bartender" ? <WebKeyCard status={webKeyStatus()} /> : null}
      {me?.role === "bartender" ? <MoodCard setup={getMoodSetup()} /> : null}
      <section className="flex flex-col gap-2.5 rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
        <h2 className="eyebrow">Our data</h2>
        <p className="text-[15px] leading-relaxed text-lounge-muted">
          Download everything in the app (bar, recipes, tastings and ratings) as one file. Photos stay on the server and in the backups.
        </p>
        <BackupCard
          when={b.lastAt ? new Date(b.lastAt).toLocaleString("en-US", { timeZone: tz, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : null}
          size={b.lastBytes ? `${Math.max(1, Math.round(b.lastBytes / 1024))} KB` : null}
          places={b.targets}
          failed={Boolean(b.error)}
        />
        <a href="/api/export" download className="flex h-11 items-center justify-center rounded-full border border-lounge-gold text-[15px] font-semibold text-lounge-gold">
          Download Everything (JSON)
        </a>
      </section>
    </div>
  );
}
