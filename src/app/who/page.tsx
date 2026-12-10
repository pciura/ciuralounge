import type { Metadata } from "next";
import { PageTitle, Wordmark } from "@/components/page-header";
import { currentPerson, listPeople } from "@/server/people";
import { WhoPicker } from "./who-picker";

export const metadata: Metadata = { title: "Who's mixing? · The Ciura's Cocktail Lounge" };
export const dynamic = "force-dynamic";

export default async function WhoPage() {
  const me = await currentPerson();
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <PageTitle title="Who's mixing?" />
      <p className="text-[15px] leading-relaxed text-lounge-muted">
        This phone remembers who you are, so your ratings and notes go under your name. Tap the other name to switch.
      </p>
      <WhoPicker people={listPeople()} current={me?.id ?? null} then="/" />
    </div>
  );
}
