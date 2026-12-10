import { BatchBanner } from "@/components/batch-banner";
import { ComingSoon, Logo, PageTitle } from "@/components/page-header";

export const dynamic = "force-dynamic";

export default function MakeNowPage() {
  return (
    <div className="flex flex-col gap-5">
      <Logo />
      <PageTitle center eyebrow="Good evening. The bar is open." title="What can we make tonight?" />
      <BatchBanner />
      <ComingSoon step={4}>
        This screen will list every drink you can make with what&apos;s in the bar, then the ones that are
        one bottle away.
      </ComingSoon>
    </div>
  );
}
