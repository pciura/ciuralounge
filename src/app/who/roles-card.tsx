"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Person, Role } from "@/server/people";
import { chooseRole, seeAsGuest } from "./actions";
import { Avatar } from "./who-picker";

/** Settings: Bartender or Guest for each of us, plus "See as guest" for a bartender's own phone. */
export function RolesCard({ people, me, asGuest }: { people: Person[]; me: Person | null; asGuest: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<void>) =>
    start(async () => {
      await fn();
      router.refresh();
    });
  const roles: { role: Role; text: string }[] = [
    { role: "bartender", text: "Bartender" },
    { role: "guest", text: "Guest" },
  ];
  return (
    <section className="flex flex-col gap-3 rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
      <h2 className="eyebrow">Behind the Bar</h2>
      <p className="text-[15px] leading-relaxed text-lounge-muted">
        The bartender makes the drinks: no tab, no Request This Drink, and no three-drink limit. Guests see everything.
      </p>
      <ul className="flex flex-col gap-2.5">
        {people.map((p) => (
          <li key={p.id} className="flex items-center gap-3">
            <Avatar person={p} size={32} />
            <span className="min-w-0 flex-1 truncate text-[16px] font-semibold text-lounge-text">{p.name}</span>
            <span role="radiogroup" aria-label={`${p.name}'s role`} className="flex flex-none gap-1 rounded-full border border-lounge-line p-1">
              {roles.map((r) => (
                <button
                  key={r.role}
                  type="button"
                  role="radio"
                  aria-checked={p.role === r.role}
                  disabled={pending}
                  onClick={() => p.role !== r.role && run(() => chooseRole(p.id, r.role))}
                  className={`flex h-9 items-center rounded-full px-3.5 text-[14px] font-semibold whitespace-nowrap ${
                    p.role === r.role ? "bg-lounge-gold text-lounge-bg" : "text-lounge-muted"
                  }`}
                >
                  {r.text}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
      {me?.role === "bartender" ? (
        <button
          type="button"
          role="switch"
          aria-checked={asGuest}
          disabled={pending}
          onClick={() => run(() => seeAsGuest(!asGuest))}
          className="mt-1 flex items-center gap-3 border-t border-lounge-line pt-3.5 text-left"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-[16px] font-semibold text-lounge-text">See as Guest</span>
            <span className="text-[13px] leading-snug text-lounge-muted">
              {asGuest ? "This phone shows what guests see. Switch off to go back." : "Peek at what guests see on this phone."}
            </span>
          </span>
          <span className={`relative h-[30px] w-[50px] flex-none rounded-full transition-colors ${asGuest ? "bg-lounge-gold" : "bg-lounge-line"}`}>
            <span
              className={`absolute top-[3px] size-6 rounded-full bg-lounge-text shadow transition-[left] ${asGuest ? "left-[23px]" : "left-[3px]"}`}
            />
          </span>
        </button>
      ) : null}
    </section>
  );
}
