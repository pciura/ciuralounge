import type { Metadata } from "next";
import { ComingSoon, PageTitle, Wordmark } from "@/components/page-header";

export const metadata: Metadata = { title: "Shopping · The Ciura's Cocktail Lounge" };

export default function ShoppingPage() {
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <PageTitle title="Shopping" />
      <ComingSoon step={6}>Missing and low bottles, sorted by how many drinks each one unlocks, plus glasses worth buying.</ComingSoon>
    </div>
  );
}
