import type { Metadata } from "next";
import { PageTitle, Wordmark } from "@/components/page-header";
import { Segmented } from "@/components/segmented";
import { headers } from "next/headers";
import { calendarToken, getBottleMl, listPreps } from "@/server/prep";
import { today } from "@/server/today";
import { listRecipes } from "@/server/recipes";
import { BottleSize } from "./bottle-size";
import { CocktailList } from "./cocktail-list";
import { CalendarCard } from "./calendar-card";
import { PrepList } from "./prep-list";

export const metadata: Metadata = { title: "Recipes · The Ciura's Cocktail Lounge" };
export const dynamic = "force-dynamic";

export default async function RecipesPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const showPrep = (await searchParams).view === "prep";
  const h = await headers();
  const origin = process.env.APP_URL || `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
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
          <CalendarCard url={`${origin.replace(/\/$/, "")}/calendar/${calendarToken()}.ics`} />
        </>
      ) : (
        <CocktailList recipes={listRecipes()} />
      )}
    </div>
  );
}
