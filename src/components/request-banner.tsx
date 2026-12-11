import Link from "next/link";
import { glassIcon, Icon } from "./icons";
import { notTonight, takeBackRequest } from "@/app/recipes/actions";
import { swapParam, type Availability } from "@/server/makeable";
import type { DrinkRequest } from "@/server/requests";

/** What the bar says about a requested drink, in a few words. */
function barNote(a: Availability | null): string {
  if (!a) return "";
  if (a.status === "ready") return "Everything's in the bar";
  if (a.status === "swap") return `With ${a.swaps.map((s) => s.toName).join(" + ")}`;
  return `Needs ${a.missing.map((m) => m.name).slice(0, 2).join(" + ")}${a.missing.length > 2 ? " + more" : ""}`;
}

/** The other person asked for a drink: top of Make Now, with Make It right there. It stays until it's served. */
export function RequestBanner({
  request: r,
  availability: a,
  limited = false,
}: {
  request: DrinkRequest;
  availability: Availability | null;
  /** They've had three cocktails tonight: house rules say no more. */
  limited?: boolean;
}) {
  const swap = a && a.status === "swap" ? swapParam(a.swaps) : "";
  return (
    <section aria-label={`${r.by.name}'s request`} className="flex flex-col gap-3 rounded-[14px] border bg-lounge-surface p-3.5" style={{ borderColor: r.by.color }}>
      <Link href={`/recipes/${r.recipeId}${swap ? `?swap=${swap}` : ""}`} className="flex items-center gap-3">
        <span className="flex size-10 flex-none items-center justify-center rounded-full font-display text-[18px] font-bold text-lounge-bg" style={{ background: r.by.color }} aria-hidden="true">
          {r.by.name.slice(0, 1)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[12px] font-bold tracking-[0.14em] uppercase" style={{ color: r.by.color }}>
            {r.by.name}&apos;s Request
          </span>
          <span className="truncate font-display text-[20px] font-semibold text-lounge-text">{r.recipeName.length <= 14 ? `${r.recipeName}, Please` : r.recipeName}</span>
          <span className="truncate text-[13px] text-lounge-muted">
            {limited ? `${r.by.name} has had three tonight · Water next` : `${r.at} · ${barNote(a)}`}
          </span>
        </span>
        <span className="flex-none text-lounge-gold">
          <Icon name={glassIcon(a?.recipe.glassIcon ?? null)} size={30} />
        </span>
      </Link>
      <div className="grid grid-cols-2 gap-2.5">
        {limited ? (
          <span className="flex h-11 items-center justify-center rounded-full border border-dashed border-lounge-line px-2 text-[14px] font-semibold whitespace-nowrap text-lounge-muted">
            Three Tonight
          </span>
        ) : (
          <Link
            href={`/recipes/${r.recipeId}/make?req=${r.id}${swap ? `&swap=${swap}` : ""}`}
            className="flex h-11 w-full items-center justify-center rounded-full bg-lounge-gold text-[15px] font-bold text-lounge-bg"
          >
            Make It
          </Link>
        )}
        <form action={notTonight.bind(null, r.id)}>
          <button type="submit" className="h-11 w-full rounded-full border border-lounge-line text-[15px] font-bold text-lounge-muted">
            Not Tonight
          </button>
        </form>
      </div>
    </section>
  );
}

/** For the one who asked: where their request stands tonight. */
export function MyRequestNote({ request: r }: { request: DrinkRequest }) {
  const text =
    r.status === "open"
      ? `You asked for the ${r.recipeName}`
      : r.status === "made"
        ? `${r.answeredBy ?? "Someone"} served your ${r.recipeName}. Cheers!`
        : `${r.answeredBy ?? "They"} said not tonight for the ${r.recipeName}`;
  return (
    <div className="flex min-h-12 items-center gap-3 rounded-[14px] border border-lounge-line bg-lounge-surface py-1.5 pr-1.5 pl-3.5">
      <span className="flex-none" style={{ color: r.by.color }}>
        <Icon name="send" size={18} />
      </span>
      <span className="min-w-0 flex-1 truncate text-[15px] text-lounge-text">{text}</span>
      {r.status === "open" ? (
        <form action={takeBackRequest}>
          <button type="submit" className="h-9 rounded-full border border-lounge-line px-3.5 text-[14px] font-semibold text-lounge-muted">
            Take Back
          </button>
        </form>
      ) : null}
    </div>
  );
}
