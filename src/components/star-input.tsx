"use client";

import { Icon } from "./icons";

const WORDS = ["", "Not for us", "It's OK", "Good", "Really good", "Perfect"];

/** Tap 1 to 5 stars. Large enough to hit with a wet thumb. */
export function StarInput({ value, onChange, size = 40 }: { value: number; onChange: (n: number) => void; size?: number }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => onChange(n)}
            className={`flex items-center justify-center ${n <= value ? "text-lounge-gold" : "text-lounge-line"}`}
            style={{ width: size + 8, height: size + 8 }}
          >
            <Icon name="star" size={size} filled={n <= value} />
          </button>
        ))}
      </div>
      <p className="h-5 text-[14px] text-lounge-muted">{WORDS[value] ?? ""}</p>
    </div>
  );
}
