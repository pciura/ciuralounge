/** Thin line icons in one style (24px grid, 1.6 stroke). Decorative unless labelled. */
const PATHS = {
  coupe: ["M4 5h16c0 4-3.6 7-8 7s-8-3-8-7z", "M12 12v7", "M8 20h8"],
  book: ["M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2z", "M5 18a2 2 0 012-2h12"],
  gallery: ["M4 4h7v7H4z", "M13 4h7v7h-7z", "M4 13h7v7H4z", "M13 13h7v7h-7z"],
  bottle: ["M10 2h4v4l2 3v13H8V9l2-3z", "M8 13h8"],
  cart: ["M3 4h2l2.5 11h10L20 7H6.5", "M9 19.5h.01", "M17 19.5h.01"],
  check: ["M5 12.5l4.5 4.5L19 7.5"],
  link: ["M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1", "M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"],
  plus: ["M12 5v14", "M5 12h14"],
  dice: ["M7.5 4h9A3.5 3.5 0 0120 7.5v9a3.5 3.5 0 01-3.5 3.5h-9A3.5 3.5 0 014 16.5v-9A3.5 3.5 0 017.5 4z", "M8.5 8.5h.01", "M15.5 8.5h.01", "M12 12h.01", "M8.5 15.5h.01", "M15.5 15.5h.01"],
  send: ["M4 12l16-7-6 15-2.5-6.5z", "M11.5 13.5L20 5"],
  car: ["M4 16v-4l2-5h12l2 5v4z", "M4 16v2.5", "M20 16v2.5", "M8 13.5h.01", "M16 13.5h.01"],
  crop: ["M6 2.5V18h15.5", "M2.5 6H18v15.5"],
  play: ["M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17z", "M10 8.5v7l5.5-3.5z"],
  globe: ["M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17z", "M3.5 12h17", "M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z"],
  person: ["M12 12a4 4 0 100-8 4 4 0 000 8z", "M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"],
  clock: ["M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17z", "M12 7.5V12l3 2"],
  camera: ["M4 8h3l1.5-2h7L17 8h3v11H4z", "M12 16.5a3 3 0 100-6 3 3 0 000 6z"],
  expand: ["M4 9V4h5", "M20 9V4h-5", "M4 15v5h5", "M20 15v5h-5"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  trash: ["M5 7h14", "M10 7V5h4v2", "M7 7l1 13h8l1-13"],
  sparkle: ["M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z", "M19 16l.7 1.8L21.5 18.5l-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z"],
  rocks: ["M5 6h14l-1.5 13h-11z", "M6 11h12"],
  highball: ["M7 3h10l-1 18H8z", "M7.5 9h9"],
  collins: ["M8 2h8l-.5 20h-7z", "M8.3 8h7.4"],
  martini: ["M3 4h18l-9 9z", "M12 13v7", "M8 21h8"],
  nicknora: ["M6 4h12c0 5-2.7 8-6 8s-6-3-6-8z", "M12 12v8", "M8.5 20h7"],
  margarita: ["M3 4h18c0 3-3 4.5-6 4.5H9C6 8.5 3 7 3 4z", "M9 8.5c0 2 1.3 3.5 3 3.5s3-1.5 3-3.5", "M12 12v8", "M8.5 20h7"],
  wine: ["M7 3h10c0 5-2.2 8-5 8s-5-3-5-8z", "M12 11v9", "M8.5 20h7"],
  flute: ["M9 2h6l-.6 10c-.2 1.7-1.2 2.5-2.4 2.5s-2.2-.8-2.4-2.5z", "M12 14.5V20", "M9 20h6"],
  mug: ["M5 5h11v14H5z", "M16 9h2.5a1.5 1.5 0 011.5 1.5v3a1.5 1.5 0 01-1.5 1.5H16"],
  hurricane: ["M8 3h8c0 3-2 4-2 7s3 4 3 8H7c0-4 3-5 3-8S8 6 8 3z", "M12 18v2", "M9 21h6"],
  tiki: ["M6 3h12l-1 18H7z", "M9 8h2", "M13 8h2", "M9 13h6", "M10 16h4"],
  // Methods
  shaken: ["M8 9h8l-1 12H9z", "M8.5 9V7.5A3.5 3.5 0 0112 4a3.5 3.5 0 013.5 3.5V9", "M11 2.5h2"],
  stirred: ["M6 9h12l-1.5 11h-9z", "M15 3l-4 13", "M13.6 7.5l1.8.6"],
  built: ["M6 6h12l-1.5 14h-9z", "M12 2v8", "M9.5 7.5L12 10l2.5-2.5"],
  muddled: ["M6 10h12l-1.5 10h-9z", "M10.5 2h3v8h-3z", "M9 16.5h6"],
  blended: ["M7 3h10l-1.5 11h-7z", "M8 14h8v3H8z", "M7 17h10v4H7z", "M10 8l4 2"],
  // Ice
  cubes: ["M4 11h7v7H4z", "M13 6h7v7h-7z", "M9 4h4"],
  crushed: ["M5 14l3-2 2 3-3 2z", "M11 9l3-1 1 3-3 1z", "M15 15l3-2 2 3-3 1z", "M8 6l2-1 1 2-2 1z", "M12 18l2-1 1 2-2 1z"],
  bigcube: ["M5 5h14v14H5z", "M5 5l3 3h8l3-3", "M8 8v8"],
  sphere: ["M12 20a8 8 0 100-16 8 8 0 000 16z", "M7 9.5a6 6 0 013-3"],
  up: ["M12 19V6", "M7 11l5-5 5 5"],
  // Rims and extras
  rim: ["M4 6h16l-2 14H6z", "M4 6l1 3", "M7.5 6l.5 2", "M11 6v2", "M14.5 6l-.5 2", "M20 6l-1 3"],
  norim: ["M5 6h14l-1.7 14H6.7z"],
  garnish: ["M5 19c0-7 5-12 14-14-1 9-6 14-14 14z", "M5 19l7-7"],
  star: ["M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"],
  search: ["M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13z", "M15.5 15.5L20 20"],
  back: ["M15 6l-6 6 6 6"],
  next: ["M9 6l6 6-6 6"],
  note: ["M9 18V6l10-2v12", "M6.5 20.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z", "M16.5 18.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z"],
  bulb: ["M9 18h6", "M10 21h4", "M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2v.1h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z"],
  sun: ["M12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z", "M12 3v2", "M12 19v2", "M3 12h2", "M19 12h2", "M5.6 5.6L7 7", "M17 17l1.4 1.4", "M5.6 18.4L7 17", "M17 7l1.4-1.4"],
  sundim: ["M12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z"],
  volume: ["M4 10h3l4-3.5v11L7 14H4z"],
  volumehigh: ["M4 10h3l4-3.5v11L7 14H4z", "M15 9.5a3.5 3.5 0 010 5", "M17.5 7a7 7 0 010 10"],
  speaker: ["M8.5 3h7A2.5 2.5 0 0118 5.5v13a2.5 2.5 0 01-2.5 2.5h-7A2.5 2.5 0 016 18.5v-13A2.5 2.5 0 018.5 3z", "M12 17.2a3.2 3.2 0 100-6.4 3.2 3.2 0 000 6.4z", "M12 7.5h.01"],
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, filled = false }: { name: IconName; size?: number; filled?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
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

const GLASS_ICONS = new Set<string>([
  "rocks", "highball", "collins", "coupe", "martini", "nicknora", "margarita",
  "wine", "flute", "mug", "hurricane", "tiki",
]);

/** A glass's stored icon name, or the coupe if it isn't one we draw. */
export function glassIcon(name: string | null | undefined): IconName {
  return name && GLASS_ICONS.has(name) ? (name as IconName) : "coupe";
}
