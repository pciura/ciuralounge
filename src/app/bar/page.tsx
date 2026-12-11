import type { Metadata } from "next";
import { BatchBanner } from "@/components/batch-banner";
import { HouseRules } from "@/components/house-rules";
import { PageTitle, Wordmark } from "@/components/page-header";
import { Segmented } from "@/components/segmented";
import { listBar, listGlasses } from "@/server/bar";
import { labelReadingEnabled } from "@/server/label";
import { getStory, listStoryPhotos, STORY_MAX } from "@/server/story";
import { bartenderView } from "@/server/people";
import { AddBottle } from "./add-bottle";
import { AddByPhoto } from "./add-by-photo";
import { Bottles } from "./bottles";
import { Glassware } from "./glassware";
import { OurStory } from "./story";

export const metadata: Metadata = { title: "Our bar · The Ciura's Cocktail Lounge" };
export const dynamic = "force-dynamic";

export default async function BarPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const view = (await searchParams).view;
  const showGlasses = view === "glasses";
  const showStory = view === "story";
  const groups = listBar();
  const glasses = listGlasses();
  const bottles = groups.flatMap((g) => g.items);
  const inStock = bottles.filter((b) => b.inStock).length;
  const owned = glasses.filter((g) => g.owned).length;
  const readLabels = labelReadingEnabled();

  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <PageTitle title="Our Bar" />
      <BatchBanner />
      <Segmented
        label="Bar sections"
        items={[
          { href: "/bar", text: "Bottles", count: `${inStock}/${bottles.length}`, active: !showGlasses && !showStory },
          { href: "/bar?view=glasses", text: "Glassware", count: `${owned}/${glasses.length}`, active: showGlasses },
          { href: "/bar?view=story", text: "Story", active: showStory },
        ]}
      />
      {showStory ? (
        <OurStory story={getStory()} photos={listStoryPhotos()} max={STORY_MAX} canArrange={await bartenderView()} />
      ) : showGlasses ? (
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
          <HouseRules />
        </>
      )}
    </div>
  );
}
