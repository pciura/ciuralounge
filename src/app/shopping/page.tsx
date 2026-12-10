import type { Metadata } from "next";
import { PageTitle, Wordmark } from "@/components/page-header";
import { shoppingList } from "@/server/shopping";
import { ShopList } from "./shop-list";

export const metadata: Metadata = { title: "Shopping · The Ciura's Cocktail Lounge" };
export const dynamic = "force-dynamic";

export default function ShoppingPage() {
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <PageTitle title="Shopping" />
      <p className="text-[15px] leading-relaxed text-balance text-lounge-muted">
        What our drinks need, the bottles that unlock the most first. Tick one when you buy it and it goes into the bar.
      </p>
      <ShopList list={shoppingList()} />
    </div>
  );
}
