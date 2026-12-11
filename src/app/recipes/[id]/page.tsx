import type { Metadata } from "next";
import Link from "next/link";
import { GarnishGuide } from "@/components/garnish-guide";
import { garnishGuides } from "@/lib/garnish";
import { notFound } from "next/navigation";
import { glassIcon, Icon, type IconName } from "@/components/icons";
import { Ornament, Wordmark } from "@/components/page-header";
import { StrengthBadge } from "@/components/strength-badge";
import { ICE_ICON, ICE_LABEL, METHOD_LABEL, rimText, standardDrinksText } from "@/lib/drink";
import { applySwaps, getRecipe } from "@/server/recipes";
import { availability, parseSwapParam, swapParam, swapPickList, swapTable } from "@/server/makeable";
import { averages, lastMade, tastingLog } from "@/server/tastings";
import { DrinkList, DrinkRow } from "@/components/drink-row";
import { TasteChip } from "@/components/tastes";
import { similarTo } from "@/server/suggest";
import { bartenderView, currentPerson, listPeople } from "@/server/people";
import { myRequest } from "@/server/requests";
import { today } from "@/server/today";
import { daysAgo } from "@/lib/when";
import { RequestButton } from "./request-button";
import type { SourceType } from "@/lib/source";
import { LastCall } from "@/components/last-call";
import { atLimit, roundsTonight } from "@/server/rounds";
import { DrinkHero } from "./drink-hero";
import { readCrop } from "@/server/photos";
import { TastingLog } from "./tasting-log";
import { FavoriteButton } from "./favorite-button";
import { RecipeMeasures } from "./recipe-measures";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ swap?: string; surprise?: string; made?: string }> };

const load = async (params: Props["params"]) => {
  const id = Number((await params).id);
  return Number.isInteger(id) && id > 0 ? getRecipe(id) : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load(params);
  return { title: `${r?.name ?? "Recipe"} · The Ciura's Cocktail Lounge` };
}

export default async function RecipePage({ params, searchParams }: Props) {
  const base = await load(params);
  if (!base) notFound();
  const sp = await searchParams;
  const r = applySwaps(base, parseSwapParam(sp.swap));
  const me = await currentPerson();
  const others = listPeople().filter((p) => p.id !== me?.id);
  // The bartender doesn't ask for drinks: no Request This Drink on their phone.
  const behindTheBar = await bartenderView(me);
  const mine = me ? myRequest(me.id) : null;
  const myOpen = mine?.status === "open" ? mine : null;
  const last = lastMade().get(r.id);
  const pairs = r.lines.filter((l) => l.swappedFrom).map((l) => ({ fromId: l.swappedFrom!.id, toId: l.ingredientId }));
  const swaps = swapTable();
  const inDrink = new Set(r.lines.map((l) => l.ingredientId));
  const elsewhere = availability()
    .filter((a) => a.recipe.id !== r.id && (a.status === "ready" || a.status === "swap"))
    .sort((a, b) => Number(b.recipe.family === r.family) - Number(a.recipe.family === r.family) || Number(a.status === "swap") - Number(b.status === "swap"))
    .slice(0, 4)
    .map((a) => ({
      id: a.recipe.id,
      name: a.recipe.name,
      href: `/recipes/${a.recipe.id}${a.swaps.length ? `?swap=${swapParam(a.swaps)}` : ""}`,
      sub: a.swaps.length ? `With ${a.swaps.map((s) => s.toName).join(" + ")}` : a.recipe.lineup,
    }));

  const facts: { icon: IconName; label: string; value: string }[] = [
    { icon: glassIcon(r.glass?.icon), label: "Glass", value: r.glass?.name ?? "Any" },
    { icon: r.method, label: "Method", value: METHOD_LABEL[r.method] },
    { icon: ICE_ICON[r.ice] ?? "cubes", label: "Ice", value: ICE_LABEL[r.ice] ?? r.ice },
    { icon: r.rim === "none" ? "norim" : "rim", label: "Rim", value: r.rim === "none" ? "None" : rimText(r.rim, null) },
  ];

  const guides = garnishGuides(r.garnish);
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <div className="-my-1 flex h-9 items-center justify-between">
        <Link href={r.mocktail ? "/recipes?view=mocktails" : "/recipes"} className="flex h-9 items-center gap-1 text-[15px] text-lounge-muted">
          <Icon name="back" size={16} />
          {r.mocktail ? "Mocktails" : "Cocktails"}
        </Link>
        <Link href={`/recipes/${r.id}/edit`} className="flex h-9 items-center px-1 text-[15px] font-semibold text-lounge-gold">
          Edit
        </Link>
      </div>

      <DrinkHero id={r.id} name={r.name} photo={r.photo} crop={await readCrop(r.photo)} glass={r.glass?.icon ?? null}>
        <FavoriteButton id={r.id} favorite={r.favorite} />
      </DrinkHero>

      <div className="flex flex-col gap-1.5">
        <Ornament />
        <h1 className="font-display text-[28px] leading-[1.15] font-semibold text-balance">{r.name}</h1>
        <div className="flex items-center gap-2.5">
          <StrengthBadge label={r.strength.label} />
          <p className="min-w-0 truncate text-[14px] text-lounge-muted">
            {r.mocktail
              ? "No alcohol · fine for the kids"
              : `about ${Math.round(r.strength.abv)}% ABV · ${standardDrinksText(r.strength.standardDrinks)}`}
          </p>
        </div>
        {last ? (
          <p className="flex items-center gap-2 text-[14px] text-lounge-muted">
            <span className="flex-none text-lounge-gold">
              <Icon name="clock" size={16} />
            </span>
            <span className="min-w-0 truncate">
              Last made {daysAgo(last.madeOn, today())} by {last.by}
            </span>
          </p>
        ) : null}
        {r.source || r.sourceUrl ? <SourceLine type={r.sourceType} name={r.source} url={r.sourceUrl} /> : null}
        {r.tastes.length ? (
          <div className="flex gap-1.5 pt-1" aria-label="Tastes">
            {r.tastes.map((t) => (
              <TasteChip key={t} taste={t} small />
            ))}
          </div>
        ) : null}
      </div>

      {sp.surprise ? (
        <Link
          href={`/surprise?not=${r.id}`}
          prefetch={false}
          className="-mt-1 flex h-11 items-center justify-center gap-2 rounded-full border border-dashed border-lounge-line text-[15px] font-semibold text-lounge-gold"
        >
          <Icon name="dice" size={18} />
          Not This One? Surprise Me Again
        </Link>
      ) : null}

      {!me || behindTheBar ? null : !r.mocktail && atLimit(me.id) ? (
        <LastCall count={roundsTonight(me.id).length} />
      ) : others.length ? (
        <RequestButton
          requested={myOpen?.recipeId === r.id}
          othersNames={others.map((p) => p.name).join(" and ")}
          replaces={myOpen && myOpen.recipeId !== r.id ? myOpen.recipeName : null}
          recipeId={r.id}
        />
      ) : null}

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
        pairs={pairs}
        elsewhere={elsewhere}
        pickList={swapPickList()}
        lines={r.lines.map((l) => ({
          id: l.ingredientId,
          name: l.name,
          amount: l.amount,
          unit: l.unit,
          optional: l.optional,
          note: l.note,
          inStock: l.inStock,
          bottles: l.bottles,
          swappedFrom: l.swappedFrom,
          swaps: (swaps.get(l.swappedFrom?.id ?? l.ingredientId) ?? []).filter((s) => s.id === l.ingredientId || !inDrink.has(s.id)),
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

      {guides.length ? <GarnishGuide guides={guides} /> : null}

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

      <TastingLog recipeId={r.id} log={tastingLog(r.id)} avgs={averages().get(r.id) ?? []} me={(await currentPerson())?.id ?? null} fresh={Number(sp.made) || null} />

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
      <AlsoLike recipeId={r.id} />
    </div>
  );
}

function AlsoLike({ recipeId }: { recipeId: number }) {
  const list = similarTo(recipeId);
  if (!list.length) return null;
  return (
    <section aria-label="You might also like" className="flex flex-col gap-2.5">
      <h2 className="eyebrow">You might also like</h2>
      <DrinkList>
        {list.map(({ a, reason }) => (
          <DrinkRow
            key={a.recipe.id}
            href={`/recipes/${a.recipe.id}${a.swaps.length ? `?swap=${swapParam(a.swaps)}` : ""}`}
            name={a.recipe.name}
            glass={a.recipe.glassIcon}
            photo={a.recipe.photo}
            favorite={a.recipe.favorite}
            sub={reason}
            subTone={a.status === "ready" || a.status === "swap" ? "gold" : "muted"}
            strength={a.recipe.strength.label}
            tastes={a.recipe.tastes}
          />
        ))}
      </DrinkList>
    </section>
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

const SOURCE_ICON: Record<SourceType, IconName> = { video: "play", book: "book", website: "globe", person: "person" };

/** "Video by Anders Erickson", "From Death & Co": where the recipe came from, a link when there is one. */
function SourceLine({ type, name, url }: { type: SourceType | null; name: string | null; url: string | null }) {
  const host = url ? new URL(url).hostname.replace(/^www\./, "") : null;
  const label =
    type === "video"
      ? name
        ? `Video by ${name}`
        : "Watch the video"
      : type === "website"
        ? (name ?? host ?? "")
        : name
          ? `From ${name}`
          : (host ?? "");
  const inner = (
    <>
      <span className="flex-none text-lounge-gold">
        <Icon name={type ? SOURCE_ICON[type] : "book"} size={16} />
      </span>
      <span className="min-w-0 truncate">{label}</span>
      {url ? (
        <span className="flex-none text-lounge-gold">
          <Icon name="next" size={14} />
        </span>
      ) : null}
    </>
  );
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[14px] font-semibold text-lounge-gold">
      {inner}
    </a>
  ) : (
    <p className="flex items-center gap-2 text-[14px] text-lounge-muted">{inner}</p>
  );
}
