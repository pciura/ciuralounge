import { Icon } from "./icons";

/** Read-only stars, e.g. 4 of 5 filled. Half stars round to the nearest whole. */
export function Stars({ value, size = 15 }: { value: number; size?: number }) {
  const full = Math.round(value);
  return (
    <span className="flex flex-none items-center gap-px text-lounge-gold" role="img" aria-label={`${Math.round(value * 10) / 10} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= full ? "" : "text-lounge-line"}>
          <Icon name="star" size={size} filled={n <= full} />
        </span>
      ))}
    </span>
  );
}
