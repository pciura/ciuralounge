/** Runs once when the server starts: begins the nightly backup schedule. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startBackupSchedule } = await import("./server/backup");
  startBackupSchedule();
}
