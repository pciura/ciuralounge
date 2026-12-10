import type { Metadata } from "next";
import { ComingSoon, PageTitle, Wordmark } from "@/components/page-header";
import { Segmented } from "@/components/segmented";
import { getBottleMl, listPreps } from "@/server/prep";
import { today } from "@/server/today";
import { BottleSize } from "./bottle-size";
import { PrepList } from "./prep-list";

export const metadata: Metadata = { title: "Recipes · The Ciura's Cocktail Lounge" };
export const dynamic = "force-dynamic";

export default async function RecipesPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const showPrep = (await searchParams).view === "prep";
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <PageTitle title="Recipes" />
      <Segmented
        label="Recipe sections"
        items={[
          { href: "/recipes", text: "Cocktails", active: !showPrep },
          { href: "/recipes?view=prep", text: "Syrups & juices", active: showPrep },
        ]}
      />
      {showPrep ? (
        <>
          <p className="text-[15px] leading-relaxed text-balance text-lounge-muted">
            House-made syrups and juices, scaled to fill one of our bottles.
          </p>
          <BottleSize ml={getBottleMl()} />
          <PrepList preps={listPreps()} today={today()} />
        </>
      ) : (
        <ComingSoon step={3}>Your recipes and the 15 starter classics, with search, favorites and the full recipe card.</ComingSoon>
      )}
    </div>
  );
}
