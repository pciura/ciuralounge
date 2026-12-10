"use client";

import { useState, useSyncExternalStore } from "react";
import { Icon } from "./icons";
import { Ornament } from "./page-header";

const RULES = [
  { icon: "clock", title: "Open 9 PM to 1 AM", sub: "Last call at 12:45. The bartender has the final say." },
  { icon: "highball", title: "Three Drinks a Guest", sub: "The fourth round is on the house: water." },
  { icon: "car", title: "Nobody Drives Home", sub: "Take a cab, call a friend, or claim the couch." },
] as const;

/** The framed House Rules sign. */
export function HouseRules() {
  return (
    <section
      aria-label="House rules"
      className="rounded-[14px] border border-lounge-gold bg-lounge-surface px-4 py-3.5 shadow-[inset_0_0_0_4px_var(--color-lounge-surface),inset_0_0_0_5px_var(--color-lounge-line)]"
    >
      <div className="flex flex-col items-center gap-1.5 pb-1">
        <Ornament />
        <h2 className="font-display text-[20px] font-semibold tracking-[0.08em] text-lounge-text">House Rules</h2>
      </div>
      <ul>
        {RULES.map((r) => (
          <li key={r.title} className="flex items-start gap-3 border-b border-lounge-line py-3 last:border-b-0">
            <span className="flex flex-none pt-0.5 text-lounge-gold">
              <Icon name={r.icon} size={22} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
              <span className="font-display text-[16px] font-semibold whitespace-nowrap text-lounge-text">{r.title}</span>
              <span className="text-[13px] leading-snug text-lounge-muted">{r.sub}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-center text-[12px] text-lounge-muted italic">Management may cut off anyone, even management.</p>
    </section>
  );
}

const KEY = "lounge_doorman";
/** The bar night this moment belongs to: a night runs until 5 AM. */
export function barNight(now: Date): string {
  const d = new Date(now.getTime() - 5 * 3_600_000);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
export function greeting(now: Date): string {
  const h = now.getHours();
  return h >= 17 || h < 5 ? "Good Evening" : h >= 12 ? "Good Afternoon" : "Good Morning";
}
/** Open 9 PM to 1 AM. */
export const isOpen = (now: Date) => now.getHours() >= 21 || now.getHours() < 1;

const noop = () => () => {};
const seenTonight = () => {
  try {
    return localStorage.getItem(KEY) === barNight(new Date());
  } catch {
    return true;
  }
};

/** The doorman: greets you with the house rules the first time the app opens each night, on this phone. */
export function Doorman({ name }: { name: string }) {
  const seen = useSyncExternalStore(noop, seenTonight, () => true);
  const [closed, setClosed] = useState(false);
  if (seen || closed) return null;
  const now = new Date();
  const enter = () => {
    try {
      localStorage.setItem(KEY, barNight(new Date()));
    } catch {}
    setClosed(true);
  };
  return (
    <div role="dialog" aria-modal="true" aria-label="House rules" className="fixed inset-0 z-50 overflow-y-auto bg-[rgb(12_9_7/0.97)]">
      <div className="mx-auto flex min-h-full w-full max-w-xl flex-col justify-center gap-3.5 px-5 pt-[calc(env(safe-area-inset-top)+24px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
        <div className="flex flex-col items-center gap-1 text-center">
          <span className="eyebrow truncate">
            {greeting(now)}, {name}
          </span>
          <h1 className="font-display text-[24px] font-semibold whitespace-nowrap text-lounge-text">
            {isOpen(now) ? "The Lounge Is Open" : "Welcome to the Lounge"}
          </h1>
        </div>
        <HouseRules />
        <button type="button" onClick={enter} className="h-12 rounded-full bg-lounge-gold text-[16px] font-bold text-lounge-bg">
          Come On In
        </button>
        <p className="text-center text-[13px] text-lounge-muted">Shows once a night. The rules stay under Our Bar.</p>
      </div>
    </div>
  );
}
