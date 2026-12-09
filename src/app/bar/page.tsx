import type { Metadata } from "next";
import { ComingSoon, PageTitle, Wordmark } from "@/components/page-header";

export const metadata: Metadata = { title: "Our bar · The Ciura's Cocktail Lounge" };

export default function OurbarPage() {
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <PageTitle title="Our bar" />
      <ComingSoon step={2}>Every bottle and glass you own, with one tap to mark something empty or running low.</ComingSoon>
    </div>
  );
}
