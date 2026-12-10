import Link from "next/link";

/** Two or three pill tabs that switch views on one screen (as links, so Back works). */
export function Segmented({
  label,
  items,
}: {
  label: string;
  items: { href: string; text: string; count?: string; active: boolean }[];
}) {
  return (
    <nav aria-label={label} className="flex gap-1 rounded-full border border-lounge-line p-1">
      {items.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          replace
          aria-current={it.active ? "page" : undefined}
          className={`flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full text-[15px] font-semibold whitespace-nowrap ${
            it.active ? "bg-lounge-gold text-lounge-bg" : "text-lounge-muted"
          }`}
        >
          {it.text}
          {it.count ? <span className="text-[13px] font-normal opacity-80">{it.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
