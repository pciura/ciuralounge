import type { Drinker } from "@/server/rounds";

/** Make Now's "Tonight's Tab": everyone's drinks tonight, three each. Guests and the bartender appear after their first drink. */
export function TonightsTab({ tab }: { tab: Drinker[] }) {
  const rows = tab.filter((p) => (p.key.startsWith("u") && !p.bartender) || p.count > 0);
  return (
    <section aria-label="Tonight's tab" className="flex flex-col gap-2.5">
      <h2 className="eyebrow">Tonight&apos;s Tab</h2>
      <ul className="overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface">
        {rows.map((p) => (
          <li key={p.key} className="flex min-h-[58px] items-center gap-3 border-b border-lounge-line px-3.5 py-2 last:border-b-0">
            <span
              aria-hidden="true"
              className="flex size-8 flex-none items-center justify-center rounded-full font-display text-[14px] font-bold text-lounge-bg"
              style={{ background: p.color }}
            >
              {p.letter}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-[15px] font-semibold text-lounge-text">{p.name}</span>
              <span className="truncate text-[13px] text-lounge-muted">
                {p.drinks.length ? [...p.drinks, ...(p.full ? ["Water next"] : [])].join(" · ") : "Nothing yet"}
              </span>
            </span>
            {p.bartender ? null : (
              <span className="flex flex-none gap-1" role="img" aria-label={`${p.count} of 3 tonight`}>
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`size-2 rounded-full ${i < p.count ? "bg-lounge-gold" : "border-[1.5px] border-lounge-line"}`} />
                ))}
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="-mt-0.5 text-center text-[13px] text-lounge-muted">Pick who each drink is for on Make It. The tab clears at 5 AM.</p>
    </section>
  );
}
