import { webLookupEnabled } from "@/server/web-lookup";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { PageTitle, Wordmark } from "@/components/page-header";
import { recipeForEdit, recipeFormOptions } from "@/server/recipes";
import { RecipeForm } from "../../recipe-form";

export const metadata: Metadata = { title: "Edit recipe · The Ciura's Cocktail Lounge" };
export const dynamic = "force-dynamic";

export default async function EditRecipePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const r = Number.isInteger(id) && id > 0 ? recipeForEdit(id) : null;
  if (!r) notFound();
  const { glasses, ingredients } = recipeFormOptions();
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <Link href={`/recipes/${r.id}`} className="-my-1 flex h-9 items-center gap-1 self-start text-[15px] text-lounge-muted">
        <Icon name="back" size={16} />
        {r.name}
      </Link>
      <PageTitle title="Edit Recipe" />
      <RecipeForm glasses={glasses} bar={ingredients} value={r} webReady={webLookupEnabled()} />
    </div>
  );
}
