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
  const view = (await searchParams).view;
  const showPrep = view === "prep";
  const showMocktails = view === "mocktails";
  const all = listRecipes();
  const cocktails = all.filter((r) => !r.mocktail);
  const mocktails = all.filter((r) => r.mocktail);
  const preps = listPreps();
  const h = await headers();
  const origin = process.env.APP_URL || `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <PageTitle eyebrow={`${all.length} ${all.length === 1 ? "Drink" : "Drinks"} in Our Library`} title="Recipes" />
      <Segmented
        label="Recipe sections"
        items={[
          { href: "/recipes", text: "Cocktails", count: String(cocktails.length), active: !showPrep && !showMocktails },
          { href: "/recipes?view=mocktails", text: "Mocktails", count: String(mocktails.length), active: showMocktails },
          { href: "/recipes?view=prep", text: "Syrups", count: String(preps.length), active: showPrep },
        ]}
      />
      {showPrep ? (
        <>
          <p className="text-[15px] leading-relaxed text-balance text-lounge-muted">
            House-made syrups and juices, scaled to fill one of our bottles.
          </p>
          <BottleSize ml={getBottleMl()} />
          <PrepList preps={preps} today={today()} />
          <CalendarCard url={`${origin.replace(/\/$/, "")}/calendar/${calendarToken()}.ics`} />
        </>
      ) : showMocktails ? (
        <>
          <p className="text-[15px] leading-relaxed text-balance text-lounge-muted">
            No alcohol at all, not even a dash of bitters. Made for the kids, good for everyone.
          </p>
          <CocktailList recipes={mocktails} kind="mocktail" />
        </>
      ) : (
        <CocktailList recipes={cocktails} kind="cocktail" />
      )}
    </div>
  );
}
