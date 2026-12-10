import { availability, swapParam } from "@/server/makeable";

export const dynamic = "force-dynamic";

/** "Surprise Me": a random cocktail we can make right now (swaps allowed), never the one just shown. */
export function GET(req: Request) {
  const url = new URL(req.url);
  const not = Number(url.searchParams.get("not"));
  const pool = availability().filter((a) => !a.recipe.mocktail && (a.status === "ready" || a.status === "swap"));
  const choices = pool.length > 1 ? pool.filter((a) => a.recipe.id !== not) : pool;
  const pick = choices[Math.floor(Math.random() * choices.length)];
  const params = new URLSearchParams();
  if (pick?.swaps.length) params.set("swap", swapParam(pick.swaps));
  if (pick) params.set("surprise", "1");
  const path = pick ? `/recipes/${pick.recipe.id}${params.size ? `?${params}` : ""}` : "/";
  // A relative Location works behind tailscale serve without knowing our own address.
  return new Response(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store" } });
}
