import { NextResponse } from "next/server";
import { getGuide } from "@/server/guide";

export const dynamic = "force-dynamic";

/** The buying guide for one bar ingredient. POST asks Claude again for fresh picks. */
async function handle(params: Promise<{ id: string }>, refresh: boolean) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  const guide = await getGuide(id, { refresh });
  return NextResponse.json(guide, { status: "error" in guide ? 422 : 200, headers: { "Cache-Control": "no-store" } });
}

export const GET = (_req: Request, ctx: { params: Promise<{ id: string }> }) => handle(ctx.params, false);
export const POST = (_req: Request, ctx: { params: Promise<{ id: string }> }) => handle(ctx.params, true);
