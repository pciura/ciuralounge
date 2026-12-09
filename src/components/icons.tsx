/** Thin line icons in one style (24px grid, 1.6 stroke). Decorative unless labelled. */
const PATHS = {
  coupe: ["M4 5h16c0 4-3.6 7-8 7s-8-3-8-7z", "M12 12v7", "M8 20h8"],
  book: ["M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2z", "M5 18a2 2 0 012-2h12"],
  gallery: ["M4 4h7v7H4z", "M13 4h7v7h-7z", "M4 13h7v7H4z", "M13 13h7v7h-7z"],
  bottle: ["M10 2h4v4l2 3v13H8V9l2-3z", "M8 13h8"],
  cart: ["M3 4h2l2.5 11h10L20 7H6.5", "M9 19.5h.01", "M17 19.5h.01"],
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
