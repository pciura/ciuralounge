import Link from "next/link";
import { backupNeedsAttention, backupStatus } from "@/server/backup";

/** Shown on Make now only when backups have stopped working, so it never fails silently. */
export function BackupBanner() {
  const s = backupStatus();
  if (!backupNeedsAttention(s)) return null;
  return (
    <Link href="/who" className="flex items-center gap-3 rounded-[14px] border border-lounge-amber px-4 py-3 text-[15px] text-lounge-amber">
      <span className="min-w-0 flex-1">{s.error ? "The last backup didn't finish." : "No backup for a few days."} Tap to check.</span>
    </Link>
  );
}
