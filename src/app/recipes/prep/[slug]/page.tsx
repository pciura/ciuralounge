import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Ornament, Wordmark } from "@/components/page-header";
import { getBottleMl, getPrep } from "@/server/prep";
import { today } from "@/server/today";
import { freshness } from "../../prep-list";
import { MadeBatch } from "./made-batch";
import { Scaler } from "./scaler";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getPrep((await params).slug);
  return { title: `${p?.name ?? "Recipe"} · The Ciura's Cocktail Lounge` };
}

export default async function PrepPage({ params }: Props) {
  const p = getPrep((await params).slug);
  if (!p) notFound();
  const f = freshness(p, today());

  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <Link href="/recipes?view=prep" className="-my-1 flex h-9 items-center gap-1 self-start text-[15px] text-lounge-muted">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M15 6l-6 6 6 6" />
        </svg>
        Syrups &amp; juices
      </Link>
      <div className="flex flex-col gap-1.5">
        <Ornament />
        <h1 className="font-display text-[26px] leading-[1.15] font-semibold text-balance">{p.name}</h1>
        {p.summary ? <p className="text-[15px] text-lounge-muted">{p.summary}</p> : null}
      </div>

      <Scaler
        items={p.items}
        yieldMl={p.yieldMl}
        bottleMl={getBottleMl()}
        fillsBottle={p.fillsBottle}
      />

      <section aria-label="Method" className="flex flex-col gap-2.5">
        <h2 className="eyebrow">Method</h2>
        <ol className="flex flex-col gap-3">
          {p.method.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex size-7 flex-none items-center justify-center rounded-full border border-lounge-gold font-display text-[14px] text-lounge-gold">
                {i + 1}
              </span>
              <p className="min-w-0 pt-0.5 text-[16px] leading-snug text-lounge-text">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      {p.notes || p.keepsDays || p.source ? (
        <section aria-label="Notes" className="flex flex-col gap-2 rounded-[14px] border border-lounge-line bg-lounge-surface p-4 text-[15px] leading-relaxed text-lounge-muted">
          {p.notes ? <p>{p.notes}</p> : null}
          {p.keepsDays ? (
            <p>
              Keeps about <span className="text-lounge-text">{keeps(p.keepsDays)}</span> in the fridge.
            </p>
          ) : null}
          {p.source ? (
            <p>
              From{" "}
              {p.sourceUrl ? (
                <a href={p.sourceUrl} target="_blank" rel="noreferrer" className="text-lounge-gold underline underline-offset-4">
                  {p.source}
                </a>
              ) : (
                p.source
              )}
            </p>
          ) : null}
        </section>
      ) : null}

      <MadeBatch slug={p.slug} makes={p.makes} status={f ? `${f.made}${f.until ? ` · keeps until ${f.until}` : ""}` : null} state={f?.state ?? null} />
    </div>
  );
}

function keeps(days: number) {
  if (days % 30 === 0) return days === 30 ? "1 month" : `${days / 30} months`;
  if (days % 7 === 0) return days === 7 ? "1 week" : `${days / 7} weeks`;
  return `${days} days`;
}
