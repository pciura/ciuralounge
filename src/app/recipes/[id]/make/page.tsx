import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { glassIcon } from "@/components/icons";
import { ICE_ICON, ICE_LABEL, rimText } from "@/lib/drink";
import { getRecipe } from "@/server/recipes";
import { MakeIt } from "./make-it";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ serves?: string }> };

const load = async (params: Props["params"]) => {
  const id = Number((await params).id);
  return Number.isInteger(id) && id > 0 ? getRecipe(id) : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load(params);
  return { title: `Make: ${r?.name ?? "a drink"} · The Ciura's Cocktail Lounge` };
}

export default async function MakePage({ params, searchParams }: Props) {
  const r = await load(params);
  if (!r) notFound();
  const serves = Number((await searchParams).serves);
  return (
    <MakeIt
      id={r.id}
      name={r.name}
      initialServings={[1, 2, 4, 8].includes(serves) ? serves : 1}
      prep={[
        { icon: glassIcon(r.glass?.icon), label: "Glass", value: r.glass?.name ?? "Any" },
        { icon: ICE_ICON[r.ice] ?? "cubes", label: "Ice", value: ICE_LABEL[r.ice] ?? r.ice },
        { icon: r.rim === "none" ? "norim" : "rim", label: "Rim", value: r.rim === "none" ? "None" : rimText(r.rim, r.rimNote) },
        { icon: "garnish", label: "Garnish", value: r.garnish || "None" },
      ]}
      lines={r.lines.map((l) => ({ id: l.ingredientId, name: l.name, amount: l.amount, unit: l.unit, optional: l.optional, note: l.note }))}
      steps={r.steps}
    />
  );
}
