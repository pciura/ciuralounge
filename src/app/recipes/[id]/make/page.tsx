import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { glassIcon } from "@/components/icons";
import { ICE_ICON, ICE_LABEL, rimText } from "@/lib/drink";
import { applySwaps, getRecipe } from "@/server/recipes";
import { parseSwapParam } from "@/server/makeable";
import { MakeIt } from "./make-it";
import { WhoFor, type WhoForState } from "./who-for";
import { currentPerson } from "@/server/people";
import { addRound, defaultDrinker, isDrinkerKey, tonightsTab } from "@/server/rounds";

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
  // House rules: each cocktail counts for whoever drinks it (picked on "Who's It For?").
  // A drink made from someone's request was already counted for them.
  const me = await currentPerson();
  let whoFor: { initial: WhoForState; locked: boolean } | null = null;
  if (me && !r.mocktail) {
    if (sp.req && isDrinkerKey(sp.req)) {
      whoFor = { initial: { roundId: null, selected: sp.req, tab: tonightsTab() }, locked: true };
    } else {
      const res = addRound(me.id, r.id, "make", defaultDrinker(me.id));
      whoFor = { initial: { roundId: res?.id ?? null, selected: res?.drinker ?? null, tab: tonightsTab() }, locked: false };
    }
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
      whoFor={whoFor ? <WhoFor recipeId={r.id} initial={whoFor.initial} locked={whoFor.locked} /> : null}
    />
  );
}
