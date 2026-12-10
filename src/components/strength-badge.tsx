import type { StrengthLabel } from "@/lib/drink";

/** Light, Medium or Strong, as a small pill; alcohol-free drinks say Mocktail. */
export function StrengthBadge({ label }: { label: StrengthLabel }) {
  const style =
    label === "Mocktail"
      ? "border-lounge-mint/60 text-lounge-mint"
      : label === "Strong"
        ? "border-lounge-gold text-lounge-gold"
        : label === "Medium"
          ? "border-lounge-line text-lounge-text"
          : "border-lounge-line text-lounge-muted";
  return (
    <span className={`flex h-6 w-[62px] flex-none items-center justify-center rounded-full border text-[12px] font-semibold ${style}`}>
      {label}
    </span>
  );
}
