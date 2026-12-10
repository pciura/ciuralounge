"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { glassIcon, Icon } from "@/components/icons";
import type { ShoppingList, ShopItem } from "@/server/shopping";
import { gotGlass, gotIt } from "./actions";
import { GuideButton } from "./guide-sheet";

/** Bottles where the brand matters get a Buying Guide (same list as the server). */
const GUIDED = new Set(["spirit", "liqueur", "wine", "bitters"]);
const guide = (i: ShopItem) => (GUIDED.has(i.category) ? <GuideButton id={i.id} name={i.name} /> : undefined);

const drinks = (n: number) => (n === 1 ? "1 drink" : `${n} drinks`);

function why(i: ShopItem): string {
  if (i.unlocks.length > 2) return `Unlocks ${drinks(i.unlocks.length)}`;
  if (i.unlocks.length) return `Unlocks the ${i.unlocks.join(" and ")}`;
  return [`In ${drinks(i.usedIn)}`, i.coveredBy ? `or use ${i.coveredBy}` : null].filter(Boolean).join(" · ");
}

/** The list, with a tap-to-tick circle on each line. Ticked lines go into the bar and drop off the list. */
export function ShopList({ list }: { list: ShoppingList }) {
  const [, start] = useTransition();
  const [done, mark] = useOptimistic(new Set<string>(), (s: Set<string>, key: string) => new Set(s).add(key));
  const tick = (key: string, fn: () => Promise<void>) =>
    start(async () => {
      mark(key);
      await fn();
    });

  const buy = list.buy.filter((i) => !done.has(`i${i.id}`));
  const low = list.low.filter((i) => !done.has(`i${i.id}`));
  const glasses = list.glasses.filter((g) => !done.has(`g${g.id}`));
  const nothing = !buy.length && !low.length && !glasses.length && !list.make.length;

  return (
    <div className="flex flex-col gap-5">
      {nothing ? (
        <p className="rounded-[14px] border border-lounge-line bg-lounge-surface p-4 text-[15px] text-lounge-muted">Nothing to buy. The bar has everything our drinks need.</p>
      ) : null}
      {buy.length ? (
        <Section title="To buy" count={buy.length}>
          {buy.map((i) => (
            <Row key={i.id} name={i.name} sub={why(i)} gold={i.unlocks.length > 0} extra={guide(i)} onTick={() => tick(`i${i.id}`, () => gotIt(i.id))} tickLabel={`Got ${i.name}`} />
          ))}
        </Section>
      ) : null}
      {list.make.length ? (
        <Section title="Make a batch" count={list.make.length}>
          {list.make.map((i) => (
            <li key={i.id} className="border-b border-lounge-line last:border-b-0">
              <Link href={`/recipes/prep/${i.prepSlug}`} className="flex min-h-[64px] items-center gap-3 py-2.5 pr-3 pl-3.5">
                <span className="flex size-8 flex-none items-center justify-center text-lounge-gold">
                  <Icon name="bottle" size={22} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[16px] font-semibold text-lounge-text">{i.name}</span>
                  <span className={`truncate text-[13px] ${i.unlocks.length ? "text-lounge-gold" : "text-lounge-muted"}`}>{why(i)}</span>
                </span>
                <span className="flex-none text-lounge-muted">
                  <Icon name="next" size={16} />
                </span>
              </Link>
            </li>
          ))}
        </Section>
      ) : null}
      {low.length ? (
        <Section title="Running low" count={low.length}>
          {low.map((i) => (
            <Row key={i.id} name={i.name} sub={`In ${drinks(i.usedIn)}`} extra={guide(i)} onTick={() => tick(`i${i.id}`, () => gotIt(i.id))} tickLabel={`Got a new ${i.name}`} />
          ))}
        </Section>
      ) : null}
      {glasses.length ? (
        <Section title="Glasses worth getting" count={glasses.length}>
          {glasses.map((g) => (
            <Row
              key={g.id}
              name={g.name}
              icon={glassIcon(g.icon)}
              sub={g.drinks.length > 2 ? `For ${drinks(g.drinks.length)}` : `For the ${g.drinks.join(" and ")}`}
              onTick={() => tick(`g${g.id}`, () => gotGlass(g.id))}
              tickLabel={`Got the ${g.name} glass`}
            />
          ))}
        </Section>
      ) : null}
    </div>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="eyebrow flex items-baseline gap-2">
        {title}
        <span className="text-lounge-muted">{count}</span>
      </h2>
      <ul className="overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface">{children}</ul>
    </section>
  );
}

function Row({
  name,
  sub,
  gold = false,
  icon,
  extra,
  onTick,
  tickLabel,
}: {
  name: string;
  sub: string;
  gold?: boolean;
  icon?: Parameters<typeof Icon>[0]["name"];
  extra?: React.ReactNode;
  onTick: () => void;
  tickLabel: string;
}) {
  return (
    <li className="flex min-h-[64px] items-center gap-3 border-b border-lounge-line py-2 pr-3.5 pl-2 last:border-b-0">
      <button type="button" onClick={onTick} aria-label={tickLabel} className="flex size-11 flex-none items-center justify-center">
        <span className="flex size-7 items-center justify-center rounded-full border-[1.5px] border-lounge-line text-transparent">
          <Icon name="check" size={16} />
        </span>
      </button>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[16px] font-semibold text-lounge-text">{name}</span>
        <span className={`truncate text-[13px] ${gold ? "text-lounge-gold" : "text-lounge-muted"}`}>{sub}</span>
      </span>
      {icon ? (
        <span className="flex-none text-lounge-gold">
          <Icon name={icon} size={24} />
        </span>
      ) : null}
      {extra}
    </li>
  );
}
