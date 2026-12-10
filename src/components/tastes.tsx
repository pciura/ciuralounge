import { tasteInfo, type TasteKey } from "@/lib/tastes";

/** Small colored dots, one per taste, for lists. */
export function TasteDots({ tastes }: { tastes: TasteKey[] }) {
  if (!tastes.length) return null;
  return (
    <span className="flex flex-none items-center gap-[3px]" role="img" aria-label={tastes.map((t) => tasteInfo(t).label).join(", ")}>
      {tastes.map((t) => (
        <span key={t} className="size-[7px] rounded-full" style={{ background: tasteInfo(t).color }} />
      ))}
    </span>
  );
}

/** A taste with its name: a dot and a word in a pill. */
export function TasteChip({ taste, active, small = false, tight = false }: { taste: TasteKey; active?: boolean; small?: boolean; tight?: boolean }) {
  const t = tasteInfo(taste);
  return (
    <span
      className={`flex flex-none items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${small ? "h-6 px-2.5 text-[12px]" : tight ? "h-10 gap-1 px-1.5 text-[13px]" : "h-9 px-3.5 text-[14px]"} ${
        active ? "text-lounge-bg" : "border-lounge-line text-lounge-text"
      }`}
      style={active ? { background: t.color, borderColor: t.color } : undefined}
    >
      {active ? null : <span className="size-2 flex-none rounded-full" style={{ background: t.color }} />}
      {t.label}
    </span>
  );
}
