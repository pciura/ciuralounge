"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Person } from "@/server/people";
import { chooseWho } from "./actions";

/** Two big name cards: tap yours. This phone remembers it. */
export function WhoPicker({ people, current, then }: { people: Person[]; current: number | null; then?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <ul className="grid grid-cols-2 gap-3">
      {people.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            disabled={pending}
            aria-pressed={current === p.id}
            onClick={() =>
              start(async () => {
                await chooseWho(p.id);
                if (then) router.replace(then);
                router.refresh();
              })
            }
            className={`flex h-[156px] w-full flex-col items-center justify-center gap-3 rounded-[14px] border bg-lounge-surface ${
              current === p.id ? "border-lounge-gold" : "border-lounge-line"
            }`}
          >
            <Avatar person={p} size={64} />
            <span className="font-display text-[20px] font-semibold text-lounge-text">{p.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Avatar({ person, size = 32 }: { person: Pick<Person, "name" | "color">; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex flex-none items-center justify-center rounded-full font-display font-semibold text-lounge-bg"
      style={{ width: size, height: size, background: person.color, fontSize: Math.round(size * 0.45) }}
    >
      {person.name.slice(0, 1)}
    </span>
  );
}
