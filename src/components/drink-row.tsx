import Link from "next/link";
import { glassIcon, Icon } from "./icons";
import { StrengthBadge } from "./strength-badge";
import { TasteDots } from "./tastes";
import type { TasteKey } from "@/lib/tastes";
import { photoSrc } from "@/lib/photo-upload";
import type { StrengthLabel } from "@/lib/drink";

const sep = (s: string) => (s.includes(" · ") ? " · " : s.includes(" + ") ? " + " : null);

/** One drink in a list: glass icon or photo, name, a short line under it, and its strength. */
export function DrinkRow({
  href,
  name,
  glass,
  photo,
  favorite,
  sub,
  subTone = "muted",
  strength,
  tastes = [],
}: {
  href: string;
  name: string;
  glass: string | null;
  photo: string | null;
  favorite: boolean;
  sub: string;
  subTone?: "muted" | "gold";
  strength: StrengthLabel;
  tastes?: TasteKey[];
}) {
  return (
    <li className="border-b border-lounge-line last:border-b-0">
      <Link href={href} className="flex min-h-[72px] items-center gap-3 py-2.5 pr-3 pl-3">
        <span className="relative flex size-12 flex-none items-center justify-center overflow-hidden rounded-full border border-lounge-line text-lounge-gold">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- pre-sized thumbnails
            <img src={photoSrc(photo, "th")} alt="" width={48} height={48} className="size-full object-cover" />
          ) : (
            <Icon name={glassIcon(glass)} size={26} />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-1.5">
            <span className="truncate font-display text-[17px] font-semibold text-lounge-text">{name}</span>
            {favorite ? (
              <span className="flex-none text-lounge-gold" aria-label="Favorite">
                <Icon name="star" size={13} filled />
              </span>
            ) : null}
          </span>
          {sep(sub) ? (
            // A list of names ("Gin · Campari", "With Lime Juice + Agave Syrup"): whole names only.
            // One that doesn't fit drops to a hidden second line instead of being cut.
            <span className={`flex h-[1lh] flex-wrap overflow-hidden text-[13px] ${subTone === "gold" ? "text-lounge-gold" : "text-lounge-muted"}`}>
              {sub.split(sep(sub)!).map((part, i) => (
                <span key={i} className={i ? "whitespace-nowrap" : "max-w-full truncate"}>
                  {i ? <>&nbsp;{sep(sub)!.trim()}&nbsp;</> : null}
                  {part}
                </span>
              ))}
            </span>
          ) : (
            <span className={`truncate text-[13px] ${subTone === "gold" ? "text-lounge-gold" : "text-lounge-muted"}`}>{sub}</span>
          )}
        </span>
        <span className="flex flex-none flex-col items-center gap-1.5">
          <StrengthBadge label={strength} />
          {tastes.length ? <TasteDots tastes={tastes} /> : null}
        </span>
      </Link>
    </li>
  );
}

export function DrinkList({ children }: { children: React.ReactNode }) {
  return <ul className="overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface">{children}</ul>;
}
