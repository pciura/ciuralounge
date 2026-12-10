import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { glassIcon } from "@/components/icons";
import { ICE_ICON, ICE_LABEL, rimText } from "@/lib/drink";
import { applySwaps, getRecipe } from "@/server/recipes";
import { parseSwapParam } from "@/server/makeable";
import { MakeIt } from "./make-it";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { LastCall } from "@/components/last-call";
import { Wordmark } from "@/components/page-header";
import { currentPerson } from "@/server/people";
import { addRound, roundsTonight } from "@/server/rounds";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ serves?: string; swap?: string; req?: string }> };

const load = async (params: Props["params"]) => {
  const id = Number((await params).id);
  return Number.isInteger(id) && id > 0 ? getRecipe(id) : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load(params);
  return { title: `Make: ${r?.name ?? "a drink"} · The Ciura's Cocktail Lounge` };
}

export default async function MakePage({ params, searchParams }: Props) {
  const base = await load(params);
  if (!base) notFound();
  const sp = await searchParams;
  const r = applySwaps(base, parseSwapParam(sp.swap));
  // House rules: opening Make It is one of your three cocktails tonight. A drink made from
  // someone's request was already counted for them.
  const me = await currentPerson();
  if (me && !sp.req && !addRound(me.id, r.id, "make")) {
    return (
      <div className="flex flex-col gap-5">
        <Wordmark />
        <div className="-my-1 flex h-9 items-center">
          <Link href={`/recipes/${r.id}`} className="flex h-9 items-center gap-1 text-[15px] text-lounge-muted">
            <Icon name="back" size={16} />
            {r.name}
          </Link>
        </div>
        <LastCall count={roundsTonight(me.id).length} />
      </div>
    );
  }
  const serves = Number(sp.serves);
  return (
    <MakeIt
      back={`/recipes/${r.id}${sp.swap ? `?swap=${encodeURIComponent(sp.swap)}` : ""}`}
      rate={`/recipes/${r.id}/rate${sp.swap ? `?swap=${encodeURIComponent(sp.swap)}` : ""}`}
      name={r.name}
      initialServings={[1, 2, 4, 8].includes(serves) ? serves : 1}
      prep={[
        { icon: glassIcon(r.glass?.icon), label: "Glass", value: r.glass?.name ?? "Any" },
        { icon: ICE_ICON[r.ice] ?? "cubes", label: "Ice", value: ICE_LABEL[r.ice] ?? r.ice },
        { icon: r.rim === "none" ? "norim" : "rim", label: "Rim", value: r.rim === "none" ? "None" : rimText(r.rim, r.rimNote) },
        { icon: "garnish", label: "Garnish", value: r.garnish || "None" },
      ]}
      lines={r.lines.map((l) => ({
        id: l.ingredientId,
        name: l.name,
        amount: l.amount,
        unit: l.unit,
        optional: l.optional,
        note: [l.swappedFrom ? `for ${l.swappedFrom.name}` : null, l.note].filter(Boolean).join(" · ") || null,
      }))}
      steps={r.steps}
    />
  );
}
