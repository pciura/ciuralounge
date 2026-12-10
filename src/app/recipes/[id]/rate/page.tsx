import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Ornament, Wordmark } from "@/components/page-header";
import { parseSwapParam } from "@/server/makeable";
import { currentPerson, listPeople } from "@/server/people";
import { applySwaps, getRecipe } from "@/server/recipes";
import { RateForm } from "./rate-form";

export const metadata: Metadata = { title: "How was it? · The Ciura's Cocktail Lounge" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ swap?: string }> };

export default async function RatePage({ params, searchParams }: Props) {
  const id = Number((await params).id);
  const base = Number.isInteger(id) && id > 0 ? getRecipe(id) : null;
  if (!base) notFound();
  const r = applySwaps(base, parseSwapParam((await searchParams).swap));
  const used = r.lines.filter((l) => l.swappedFrom).map((l) => l.name);
  const me = await currentPerson();
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <Link href={`/recipes/${r.id}`} className="-my-1 flex h-9 items-center gap-1 self-start text-[15px] text-lounge-muted">
        <Icon name="back" size={16} />
        {r.name}
      </Link>
      <div className="flex flex-col gap-1.5">
        <Ornament />
        <h1 className="font-display text-[28px] leading-[1.15] font-semibold text-balance">How was the {r.name}?</h1>
      </div>
      <RateForm recipeId={r.id} people={listPeople()} me={me?.id ?? null} startNote={used.length ? `With ${used.join(" and ")}.` : ""} />
    </div>
  );
}
