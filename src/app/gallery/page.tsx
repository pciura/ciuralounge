import type { Metadata } from "next";
import { ComingSoon, PageTitle, Wordmark } from "@/components/page-header";

export const metadata: Metadata = { title: "Gallery · The Ciura's Cocktail Lounge" };

export default function GalleryPage() {
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <PageTitle title="Gallery" />
      <ComingSoon step={5}>A square grid of every drink photo, newest first. Tap one to see it full screen.</ComingSoon>
    </div>
  );
}
