"use client";

import { useState } from "react";

/** Subscribe to the batch calendar on the iPhone, so expiry alerts arrive even with the app closed. */
export function CalendarCard({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const webcal = url.replace(/^https?:/, "webcal:");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };
  return (
    <section aria-label="Reminders" className="flex flex-col gap-3 rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
      <h2 className="eyebrow">Reminders on your iPhone</h2>
      <p className="text-[15px] leading-relaxed text-lounge-muted">
        Subscribe once to our private calendar: each batch shows on its use-by day, with an alert the evening before.
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <a href={webcal} className="flex h-11 items-center justify-center rounded-full bg-lounge-gold text-[15px] font-bold text-lounge-bg">
          Subscribe
        </a>
        <button type="button" onClick={copy} className="h-11 rounded-full border border-lounge-line text-[15px] font-semibold text-lounge-text">
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
      <details className="text-[14px] leading-relaxed text-lounge-muted">
        <summary className="cursor-pointer py-1 text-lounge-text">If Subscribe doesn&apos;t open Calendar</summary>
        <ol className="mt-1 list-decimal pl-5">
          <li>Tap Copy link.</li>
          <li>Open Settings → Apps → Calendar → Calendar Accounts → Add Account → Other → Add Subscribed Calendar.</li>
          <li>Paste the link and tap Next.</li>
          <li>Turn <span className="text-lounge-text">Remove Alerts off</span>, or the alerts won&apos;t ring. Then Save.</li>
        </ol>
        <p className="mt-2">Tailscale needs to be on for the calendar to update.</p>
      </details>
    </section>
  );
}
