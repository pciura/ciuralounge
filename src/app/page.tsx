import { ComingSoon, PageTitle, Wordmark } from "@/components/page-header";

export default function MakeNowPage() {
  return (
    <div className="flex flex-col gap-5">
      <Wordmark />
      <PageTitle eyebrow="Good evening. The bar is open." title="What can we make tonight?" />
      <ComingSoon step={4}>
        This screen will list every drink you can make with what&apos;s in the bar, then the ones that are
        one bottle away.
      </ComingSoon>
    </div>
  );
}
