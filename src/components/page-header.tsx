import Link from "next/link";
import { APP_NAME } from "@/lib/brand";

/** Tapping the logo or wordmark opens Our Story. */
export const STORY_HREF = "/bar?view=story";

/** Top of every screen: the lounge wordmark (the logo image replaces it once uploaded). */
export function Wordmark() {
  return (
    <Link href={STORY_HREF} className="flex h-[52px] items-center self-start" aria-label={`${APP_NAME}: Our Story`}>
      <span aria-hidden="true" className="flex flex-col font-display leading-tight text-lounge-gold">
        <span className="text-[11px] tracking-[0.24em]">THE CIURA&apos;S</span>
        <span className="text-[15px] font-semibold tracking-[0.12em]">COCKTAIL LOUNGE</span>
      </span>
    </Link>
  );
}

export function Ornament() {
  return (
    <svg width="120" height="14" viewBox="0 0 120 14" fill="none" stroke="#D1AE68" strokeWidth="1" aria-hidden="true">
      <path d="M0 7h48" />
      <path d="M72 7h48" />
      <path d="M60 1l6 6-6 6-6-6z" />
    </svg>
  );
}

export function PageTitle({
  eyebrow,
  title,
  center = false,
}: {
  eyebrow?: string;
  title: string;
  center?: boolean;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${center ? "items-center text-center" : "items-start"}`}>
      <Ornament />
      {eyebrow ? <p className="font-display text-[15px] text-lounge-muted">{eyebrow}</p> : null}
      <h1 className="font-display text-[30px] leading-[1.1] font-semibold">{title}</h1>
    </div>
  );
}

/** Our logo, cut out from the framed canvas (assets/brand). Used as the home screen masthead. */
export function Logo() {
  return (
    <Link href={STORY_HREF} aria-label={`${APP_NAME}: Our Story`} className="mx-auto block w-[220px]">
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-optimized asset */}
      <img src="/brand/logo.webp" alt={APP_NAME} width={600} height={570} fetchPriority="high" className="block h-auto w-[220px]" />
    </Link>
  );
}

/** A card saying what arrives in which build step. */
export function ComingSoon({ step, children }: { step: number; children: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
      <p className="eyebrow">Coming in step {step}</p>
      <p className="mt-2 text-[15px] leading-relaxed text-lounge-muted">{children}</p>
    </div>
  );
}
