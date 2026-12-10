import Link from "next/link";
import { BackupBanner } from "@/components/backup-banner";
import { BatchBanner } from "@/components/batch-banner";
import { DrinkList, DrinkRow } from "@/components/drink-row";
import { Logo, PageTitle } from "@/components/page-header";
import { availability, oneBottleAway, swapParam } from "@/server/makeable";
import { becauseYouLiked } from "@/server/suggest";

export const dynamic = "force-dynamic";

export default function MakeNowPage() {
  const everything = availability();
  // Mocktails get their own section at the end, so the cocktail lists stay grown-up.
  const all = everything.filter((a) => !a.recipe.mocktail);
  const mocktails = everything.filter((a) => a.recipe.mocktail && (a.status === "ready" || a.status === "swap"));
  const ready = all.filter((a) => a.status === "ready");
  const withSwap = all.filter((a) => a.status === "swap");
  const away = oneBottleAway(all).slice(0, 6);
  const liked = becauseYouLiked().filter((s) => !s.a.recipe.mocktail);

  return (
    <div className="flex flex-col gap-5">
      <Logo />
      <PageTitle center eyebrow="Good evening. The bar is open." title="What can we make tonight?" />
      <BatchBanner />
      <BackupBanner />

      {ready.length + withSwap.length === 0 ? (
        <div className="rounded-[14px] border border-lounge-line bg-lounge-surface p-4 text-[15px] leading-relaxed text-lounge-muted">
          Nothing is ready yet. Tick what you have in the{" "}
          <Link href="/bar" className="text-lounge-gold underline underline-offset-4">
            Bar
          </Link>{" "}
          and the drinks you can make show up here.
        </div>
      ) : null}

      {ready.length ? (
        <Section title="Ready now" count={ready.length}>
          <DrinkList>
            {ready.map(({ recipe: r }) => (
              <DrinkRow key={r.id} href={`/recipes/${r.id}`} name={r.name} glass={r.glassIcon} photo={r.photo} favorite={r.favorite} sub={r.lineup} strength={r.strength.label}
                tastes={r.tastes} />
            ))}
          </DrinkList>
        </Section>
      ) : null}

      {liked.length ? (
        <Section title="You might like">
          <DrinkList>
            {liked.map(({ a, reason }) => (
              <DrinkRow
                key={a.recipe.id}
                href={`/recipes/${a.recipe.id}${a.swaps.length ? `?swap=${swapParam(a.swaps)}` : ""}`}
                name={a.recipe.name}
                glass={a.recipe.glassIcon}
                photo={a.recipe.photo}
                favorite={a.recipe.favorite}
                sub={reason}
                subTone="gold"
                strength={a.recipe.strength.label}
            tastes={a.recipe.tastes}
              />
            ))}
          </DrinkList>
        </Section>
      ) : null}

      {withSwap.length ? (
        <Section title="With a swap" count={withSwap.length}>
          <DrinkList>
            {withSwap.map(({ recipe: r, swaps }) => (
              <DrinkRow
                key={r.id}
                href={`/recipes/${r.id}?swap=${swapParam(swaps)}`}
                name={r.name}
                glass={r.glassIcon}
                photo={r.photo}
                favorite={r.favorite}
                sub={`With ${swaps.map((s) => s.toName).join(" + ")}`}
                subTone="gold"
                strength={r.strength.label}
                tastes={r.tastes}
              />
            ))}
          </DrinkList>
        </Section>
      ) : null}

      {away.length ? (
        <Section title="One bottle away">
          {away.map((g) => (
            <div key={g.id} className="flex flex-col gap-2">
              <p className="flex items-baseline justify-between gap-3 px-1">
                <span className="min-w-0 truncate text-[16px] font-semibold text-lounge-text">Get {g.name.toLowerCase()}</span>
                <span className="flex-none text-[13px] text-lounge-muted">
                  {g.recipes.length === 1 ? "unlocks 1 drink" : `unlocks ${g.recipes.length} drinks`}
                </span>
              </p>
              <DrinkList>
                {g.recipes.map(({ recipe: r, swaps }) => (
                  <DrinkRow
                    key={r.id}
                    href={`/recipes/${r.id}${swaps.length ? `?swap=${swapParam(swaps)}` : ""}`}
                    name={r.name}
                    glass={r.glassIcon}
                    photo={r.photo}
                    favorite={r.favorite}
                    sub={r.lineup}
                    strength={r.strength.label}
                tastes={r.tastes}
                  />
                ))}
              </DrinkList>
            </div>
          ))}
        </Section>
      ) : null}

      {mocktails.length ? (
        <Section title="Mocktails ready" count={mocktails.length}>
          <DrinkList>
            {mocktails.map(({ recipe: r, swaps }) => (
              <DrinkRow
                key={r.id}
                href={`/recipes/${r.id}${swaps.length ? `?swap=${swapParam(swaps)}` : ""}`}
                name={r.name}
                glass={r.glassIcon}
                photo={r.photo}
                favorite={r.favorite}
                sub={swaps.length ? `With ${swaps.map((s) => s.toName).join(" + ")}` : r.lineup}
                subTone={swaps.length ? "gold" : "muted"}
                strength={r.strength.label}
                tastes={r.tastes}
              />
            ))}
          </DrinkList>
        </Section>
      ) : null}
    </div>
  );
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="eyebrow flex items-baseline gap-2">
        {title}
        {count != null ? <span className="text-lounge-muted">{count}</span> : null}
      </h2>
      {children}
    </section>
  );
}
