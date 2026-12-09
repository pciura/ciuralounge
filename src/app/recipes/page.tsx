import type { Metadata } from "next";
import { ComingSoon, PageTitle, Wordmark } from "@/components/page-header";

export const metadata: Metadata = { title: "Recipes · The Ciura's Cocktail Lounge" };

export default function RecipesPage() {
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <PageTitle title="Recipes" />
      <ComingSoon step={3}>Your recipes and the 15 starter classics, with search, favorites and the full recipe card.</ComingSoon>
    </div>
  );
}
