import { webLookupEnabled } from "@/server/web-lookup";
import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { PageTitle, Wordmark } from "@/components/page-header";
import { recipeFormOptions } from "@/server/recipes";
import { RecipeForm } from "../recipe-form";

export const metadata: Metadata = { title: "New recipe · The Ciura's Cocktail Lounge" };
export const dynamic = "force-dynamic";

export default function NewRecipePage() {
  const { glasses, ingredients } = recipeFormOptions();
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <Link href="/recipes" className="-my-1 flex h-9 items-center gap-1 self-start text-[15px] text-lounge-muted">
        <Icon name="back" size={16} />
        Cocktails
      </Link>
      <PageTitle title="New Recipe" />
      <RecipeForm
        glasses={glasses}
        bar={ingredients}
        webReady={webLookupEnabled()}
        value={{
          id: null,
          name: "",
          glassId: null,
          method: "shaken",
          ice: "cubes",
          rim: "none",
          rimNote: null,
          garnish: null,
          family: null,
          tastes: [],
          steps: [],
          about: null,
          sourceType: null,
          source: null,
          sourceUrl: null,
          notes: null,
          lines: [],
        }}
      />
    </div>
  );
}
