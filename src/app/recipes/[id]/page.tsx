import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { glassIcon, Icon, type IconName } from "@/components/icons";
import { Ornament, Wordmark } from "@/components/page-header";
import { StrengthBadge } from "@/components/strength-badge";
import { ICE_ICON, ICE_LABEL, METHOD_LABEL, rimText, standardDrinksText } from "@/lib/drink";
import { photoSrc } from "@/lib/photo-upload";
import { getRecipe } from "@/server/recipes";
import { FavoriteButton } from "./favorite-button";
import { RecipeMeasures } from "./recipe-measures";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

const load = async (params: Props["params"]) => {
  const id = Number((await params).id);
  return Number.isInteger(id) && id > 0 ? getRecipe(id) : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load(params);
  return { title: `${r?.name ?? "Recipe"} · The Ciura's Cocktail Lounge` };
}

export default async function RecipePage({ params }: Props) {
  const r = await load(params);
  if (!r) notFound();

  const facts: { icon: IconName; label: string; value: string }[] = [
    { icon: glassIcon(r.glass?.icon), label: "Glass", value: r.glass?.name ?? "Any" },
    { icon: r.method, label: "Method", value: METHOD_LABEL[r.method] },
    { icon: ICE_ICON[r.ice] ?? "cubes", label: "Ice", value: ICE_LABEL[r.ice] ?? r.ice },
    { icon: r.rim === "none" ? "norim" : "rim", label: "Rim", value: r.rim === "none" ? "None" : rimText(r.rim, null) },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <div className="-my-1 flex h-9 items-center justify-between">
        <Link href="/recipes" className="flex h-9 items-center gap-1 text-[15px] text-lounge-muted">
          <Icon name="back" size={16} />
          Cocktails
        </Link>
        <Link href={`/recipes/${r.id}/edit`} className="flex h-9 items-center px-1 text-[15px] font-semibold text-lounge-gold">
          Edit
        </Link>
      </div>

      <div className="relative flex h-[188px] items-center justify-center overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface text-lounge-gold">
        {r.photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP
          <img src={photoSrc(r.photo, "full")} alt={r.name} className="size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-2">
            <Icon name={glassIcon(r.glass?.icon)} size={84} />
          </span>
        )}
        <FavoriteButton id={r.id} favorite={r.favorite} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Ornament />
        <h1 className="font-display text-[28px] leading-[1.15] font-semibold text-balance">{r.name}</h1>
        <div className="flex items-center gap-2.5">
          <StrengthBadge label={r.strength.label} />
          <p className="min-w-0 truncate text-[14px] text-lounge-muted">
            about {Math.round(r.strength.abv)}% ABV · {standardDrinksText(r.strength.standardDrinks)}
          </p>
        </div>
      </div>

      <ul className="grid grid-cols-4 overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface" aria-label="How it's served">
        {facts.map((f) => (
          <li key={f.label} className="flex min-w-0 flex-col items-center gap-1 border-r border-lounge-line px-1 py-3 last:border-r-0">
            <span className="text-lounge-gold">
              <Icon name={f.icon} size={26} />
            </span>
            <span className="text-[11px] font-bold tracking-[0.1em] text-lounge-muted uppercase">{f.label}</span>
            <span className="w-full truncate text-center text-[14px] font-semibold text-lounge-text">{f.value}</span>
          </li>
        ))}
      </ul>

      <RecipeMeasures
        id={r.id}
        method={r.method}
        lines={r.lines.map((l) => ({
          id: l.ingredientId,
          name: l.name,
          amount: l.amount,
          unit: l.unit,
          optional: l.optional,
          note: l.note,
          inStock: l.inStock,
        }))}
      >
        {r.garnish || r.rim !== "none" || (r.glass && !r.glass.owned) ? (
          <section aria-label="Finishing touches" className="flex flex-col gap-2 rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
            {r.rim !== "none" ? <Touch icon="rim" label="Rim" text={rimText(r.rim, r.rimNote)} /> : null}
            {r.garnish ? <Touch icon="garnish" label="Garnish" text={r.garnish} /> : null}
            {r.glass && !r.glass.owned ? (
              <Touch icon={glassIcon(r.glass.icon)} label="Glass" text="Not in our glassware yet" />
            ) : null}
          </section>
        ) : null}
      </RecipeMeasures>

      <section aria-label="Method" className="flex flex-col gap-2.5">
        <h2 className="eyebrow">Method</h2>
        <ol className="flex flex-col gap-3">
          {r.steps.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex size-7 flex-none items-center justify-center rounded-full border border-lounge-gold font-display text-[14px] text-lounge-gold">
                {i + 1}
              </span>
              <p className="min-w-0 pt-0.5 text-[16px] leading-snug text-lounge-text">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      {r.notes ? (
        <section aria-label="Notes" className="rounded-[14px] border border-lounge-line bg-lounge-surface p-4 text-[15px] leading-relaxed text-lounge-muted">
          {r.notes}
        </section>
      ) : null}

      {r.about ? (
        <section aria-label="About this drink" className="flex flex-col gap-2 rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
          <h2 className="eyebrow">About this drink</h2>
          <p className="text-[15px] leading-relaxed text-lounge-text">{r.about}</p>
          {r.family ? <p className="text-[13px] text-lounge-muted">{r.family}</p> : null}
        </section>
      ) : null}
    </div>
  );
}

function Touch({ icon, label, text }: { icon: IconName; label: string; text: string }) {
  return (
    <p className="flex items-center gap-3">
      <span className="flex-none text-lounge-gold">
        <Icon name={icon} size={22} />
      </span>
      <span className="w-[62px] flex-none text-[12px] font-bold tracking-[0.1em] text-lounge-muted uppercase">{label}</span>
      <span className="min-w-0 flex-1 truncate text-[15px] text-lounge-text">{text}</span>
    </p>
  );
}
