import { APP_NAME } from "@/lib/brand";

/** Top of every screen: the lounge wordmark (the logo image replaces it once uploaded). */
export function Wordmark() {
  return (
    <div className="flex h-[52px] items-center" aria-label={APP_NAME}>
      <span aria-hidden="true" className="flex flex-col font-display leading-tight text-lounge-gold">
        <span className="text-[11px] tracking-[0.24em]">THE CIURA&apos;S</span>
        <span className="text-[15px] font-semibold tracking-[0.12em]">COCKTAIL LOUNGE</span>
      </span>
    </div>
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

export function PageTitle({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <div className="flex flex-col items-start gap-1.5">
      <Ornament />
      {eyebrow ? <p className="font-display text-[15px] text-lounge-muted">{eyebrow}</p> : null}
      <h1 className="font-display text-[30px] leading-[1.1] font-semibold">{title}</h1>
    </div>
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
