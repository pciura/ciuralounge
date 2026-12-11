import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { PageTitle, Wordmark } from "@/components/page-header";
import { INSPIRE_CHIPS, WEB_KEY_VAR, webLookupEnabled } from "@/server/web-lookup";
import { Inspire } from "./inspire";

export const metadata: Metadata = { title: "Inspire Me · The Ciura's Cocktail Lounge" };
export const dynamic = "force-dynamic";

export default function InspirePage() {
  const ready = webLookupEnabled();
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <Link href="/recipes" className="-my-1 flex h-9 items-center gap-1 self-start text-[15px] text-lounge-muted">
        <Icon name="back" size={16} />
        Cocktails
      </Link>
      <PageTitle title="Inspire Me" />
      <p className="-mt-2 text-[15px] leading-relaxed text-balance text-lounge-muted">New ideas from around the web, matched to what&apos;s in our bar.</p>
      {ready ? null : (
        <section className="flex flex-col gap-2 rounded-[14px] border border-lounge-amber bg-lounge-surface p-4">
          <h2 className="eyebrow !text-lounge-amber">Not Set Up Yet</h2>
          <p className="text-[15px] leading-relaxed text-lounge-muted">
            Inspire Me and Fill It In need their own Claude key on the server. Add this line to the <span className="font-mono text-[14px] text-lounge-text">.env</span> file, then restart the app:
          </p>
          <code className="truncate rounded-[8px] border border-lounge-line bg-lounge-bg px-3 py-2 font-mono text-[13px] text-lounge-text">{WEB_KEY_VAR}=sk-ant-…</code>
        </section>
      )}
      <Inspire ready={ready} chips={Object.entries(INSPIRE_CHIPS).map(([key, label]) => ({ key, label }))} />
    </div>
  );
}
