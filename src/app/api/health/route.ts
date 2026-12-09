import { checkHealth } from "@/server/health";

export const dynamic = "force-dynamic";

export function GET() {
  const { ok } = checkHealth();
  return Response.json({ ok }, { status: ok ? 200 : 503 });
}
