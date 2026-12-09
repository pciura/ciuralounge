import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle, Wordmark } from "@/components/page-header";
import { listBar, listGlasses } from "@/server/bar";
import { labelReadingEnabled } from "@/server/label";
import { AddBottle } from "./add-bottle";
import { AddByPhoto } from "./add-by-photo";
import { Bottles } from "./bottles";
import { Glassware } from "./glassware";

export const metadata: Metadata = { title: "Our bar · The Ciura's Cocktail Lounge" };
export const dynamic = "force-dynamic";

export default async function BarPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const showGlasses = (await searchParams).view === "glasses";
  const groups = listBar();
  const glasses = listGlasses();
  const bottles = groups.flatMap((g) => g.items);
  const inStock = bottles.filter((b) => b.inStock).length;
  const owned = glasses.filter((g) => g.owned).length;
  const readLabels = labelReadingEnabled();

  const tab = (active: boolean) =>
    `flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full text-[15px] font-semibold ${
      active ? "bg-lounge-gold text-lounge-bg" : "text-lounge-muted"
    }`;

  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <PageTitle title="Our bar" />
      <nav aria-label="Bar sections" className="flex gap-1 rounded-full border border-lounge-line p-1">
        <Link href="/bar" replace aria-current={!showGlasses ? "page" : undefined} className={tab(!showGlasses)}>
          Bottles <span className="text-[13px] font-normal opacity-80">{inStock}/{bottles.length}</span>
        </Link>
        <Link href="/bar?view=glasses" replace aria-current={showGlasses ? "page" : undefined} className={tab(showGlasses)}>
          Glassware <span className="text-[13px] font-normal opacity-80">{owned}/{glasses.length}</span>
        </Link>
      </nav>
      {showGlasses ? (
        <>
          <p className="text-[15px] leading-relaxed text-balance text-lounge-muted">
            Tap the glasses you own. Recipes will tell you if one is missing.
          </p>
          <AddByPhoto kind="glass" readLabels={readLabels} glasses={glasses.map(({ id, name }) => ({ id, name }))} />
          <Glassware glasses={glasses} />
        </>
      ) : (
        <>
          <p className="text-[15px] leading-relaxed text-balance text-lounge-muted">
            Tap the bottles you have. Mark one Low when it&apos;s running out.
          </p>
          <AddByPhoto kind="bottle" readLabels={readLabels} />
          <Bottles groups={groups} />
          <AddBottle />
        </>
      )}
    </div>
  );
}
