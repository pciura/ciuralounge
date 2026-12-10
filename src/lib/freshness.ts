import { addDays, daysBetween, shortDate } from "./prep-scale";

export type Freshness = {
  madeLabel: string;
  /** Last good day (YYYY-MM-DD), or null if it keeps indefinitely. */
  useBy: string | null;
  useByLabel: string | null;
  /** Days left including today's: 0 = today is the last day, negative = expired. */
  daysLeft: number | null;
  /** Share of its life used, 0 to 1. */
  used: number;
  state: "ok" | "soon" | "expired";
  /** Short text for chips: "5 days left", "Last day", "Expired". */
  chip: string;
  /** For banners: "expires tomorrow", "expired Dec 16". */
  phrase: string;
};

export function freshness(p: { madeOn: string | null; keepsDays: number | null }, today: string): Freshness | null {
  if (!p.madeOn) return null;
  const age = Math.max(0, daysBetween(p.madeOn, today));
  const madeLabel = age === 0 ? "Made today" : age === 1 ? "Made yesterday" : `Made ${shortDate(p.madeOn)}`;
  if (!p.keepsDays) {
    return { madeLabel, useBy: null, useByLabel: null, daysLeft: null, used: 0, state: "ok", chip: madeLabel, phrase: "" };
  }
  const useBy = addDays(p.madeOn, p.keepsDays);
  const daysLeft = daysBetween(today, useBy);
  const state = daysLeft < 0 ? "expired" : daysLeft <= 2 ? "soon" : "ok";
  const chip = daysLeft < 0 ? "Expired" : daysLeft === 0 ? "Last day" : daysLeft === 1 ? "1 day left" : `${daysLeft} days left`;
  const phrase =
    daysLeft < 0
      ? `expired ${shortDate(useBy)}`
      : daysLeft === 0
        ? "use it up today"
        : daysLeft === 1
          ? "expires tomorrow"
          : `expires ${shortDate(useBy)}`;
  return {
    madeLabel,
    useBy,
    useByLabel: shortDate(useBy),
    daysLeft,
    used: Math.min(1, Math.max(0, age / p.keepsDays)),
    state,
    chip,
    phrase,
  };
}
