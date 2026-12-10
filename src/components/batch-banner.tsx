import Link from "next/link";
import { freshness } from "@/lib/freshness";
import { dueBatches } from "@/server/prep";
import { today } from "@/server/today";

/** "Fresh batch due": syrups and juices that are expired or expire within two days. */
export function BatchBanner() {
  const t = today();
  const due = dueBatches(t);
  if (due.length === 0) return null;
  return (
    <section aria-label="Fresh batch due" className="flex flex-col gap-1 rounded-[14px] border border-lounge-amber bg-lounge-surface px-4 pt-3 pb-1.5">
      <h2 className="eyebrow text-lounge-amber!">Fresh batch due</h2>
      <ul>
        {due.map((p) => {
          const f = freshness(p, t)!;
          return (
            <li key={p.slug} className="border-b border-lounge-line last:border-b-0">
              <Link href={`/recipes/prep/${p.slug}`} className="flex min-h-11 items-center gap-3">
                <span className="min-w-0 flex-1 truncate text-[16px] font-semibold text-lounge-text">{p.name}</span>
                <span className={`flex-none text-[14px] whitespace-nowrap ${f.state === "expired" ? "text-lounge-amber" : "text-lounge-muted"}`}>
                  {f.phrase}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
