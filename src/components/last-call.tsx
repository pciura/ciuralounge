import Link from "next/link";
import { Icon } from "./icons";
import { Ornament } from "./page-header";

/** House rules, enforced: three cocktails a night. Shown in place of Request / Make It once someone has had three. */
export function LastCall({ count }: { count: number }) {
  return (
    <section
      aria-label="Last call"
      className="flex flex-col items-center gap-2.5 rounded-[14px] border border-lounge-gold bg-lounge-surface px-4 py-4 text-center shadow-[inset_0_0_0_4px_var(--color-lounge-surface),inset_0_0_0_5px_var(--color-lounge-line)]"
    >
      <Ornament />
      <span className="eyebrow">House Rules</span>
      <h2 className="font-display text-[22px] font-semibold whitespace-nowrap text-lounge-text">That&apos;s Three Tonight</h2>
      <p className="text-[15px] leading-snug text-balance text-lounge-muted">
        {count > 3 ? `${count} on the tab already. ` : ""}The fourth round is water. Cocktails are back tomorrow night.
      </p>
      <Link
        href="/recipes?view=mocktails"
        className="mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-lounge-gold text-[15px] font-bold text-lounge-bg"
      >
        <Icon name="coupe" size={18} />
        Mocktails Are On the House
      </Link>
    </section>
  );
}
