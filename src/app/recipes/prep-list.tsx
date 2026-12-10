import Link from "next/link";
import { freshness } from "@/lib/freshness";
import type { PrepSummary } from "@/server/prep";

export function PrepList({ preps, today }: { preps: PrepSummary[]; today: string }) {
  return (
    <ul className="overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface">
      {preps.map((p) => {
        const f = freshness(p, today);
        return (
          <li key={p.slug} className="border-b border-lounge-line last:border-b-0">
            <Link href={`/recipes/prep/${p.slug}`} className="flex min-h-[64px] items-center gap-3 py-2.5 pr-3 pl-4">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[16px] font-semibold text-lounge-text">{p.name}</span>
                <span className="truncate text-[13px] text-lounge-muted">{p.summary}</span>
              </span>
              {f ? (
                <span
                  className={`flex-none rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap ${
                    f.state === "expired"
                      ? "bg-lounge-amber text-lounge-bg"
                      : f.state === "soon"
                        ? "border border-lounge-amber text-lounge-amber"
                        : "border border-lounge-line text-lounge-muted"
                  }`}
                >
                  {f.chip}
                </span>
              ) : null}
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="flex-none text-lounge-muted">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
