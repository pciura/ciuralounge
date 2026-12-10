import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle, Wordmark } from "@/components/page-header";
import { gallery } from "@/server/recipes";
import { GalleryGrid } from "./gallery-grid";

export const metadata: Metadata = { title: "Gallery · The Ciura's Cocktail Lounge" };
export const dynamic = "force-dynamic";

export default function GalleryPage() {
  const shots = gallery();
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <PageTitle title="Gallery" />
      {shots.length ? (
        <GalleryGrid shots={shots} />
      ) : (
        <p className="rounded-[14px] border border-lounge-line bg-lounge-surface p-4 text-[15px] leading-relaxed text-lounge-muted">
          No drink photos yet. Open any{" "}
          <Link href="/recipes" className="text-lounge-gold underline underline-offset-4">
            recipe
          </Link>{" "}
          and tap &ldquo;Add our photo&rdquo;. Every drink you photograph shows up here, newest first.
        </p>
      )}
    </div>
  );
}
