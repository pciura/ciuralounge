import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A stand-in for Claude: the first call is the web research, the second tidies it into a recipe.
const calls: Record<string, unknown>[] = [];
let answers: unknown[] = [];
vi.mock("@anthropic-ai/sdk", () => {
  class APIError extends Error {}
  class Anthropic {
    static APIError = APIError;
    static AuthenticationError = class extends APIError {};
    static RateLimitError = class extends APIError {};
    static APIConnectionTimeoutError = class extends APIError {};
    constructor(public opts: { apiKey?: string } = {}) {}
    models = {
      list: async () => {
        if (this.opts.apiKey !== "sk-ant-good-key-0123456789abcdef") throw new Anthropic.AuthenticationError("no");
        return { data: [] };
      },
    };
    messages = {
      create: async (req: Record<string, unknown>) => {
        calls.push({ ...req, key: this.opts.apiKey });
        return answers.shift();
      },
    };
  }
  return { default: Anthropic };
});

import { openDb, type Db } from "@/server/db";
import { setInStock } from "@/server/bar";
import { cleanRecipe, saveRecipe } from "@/server/recipes";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanDrink, cleanSources, fillItIn, foundToForm, inspireMe, looksLikeKey, removeWebKey, saveWebKey, siteName, webKeyStatus, webLookupEnabled, WEB_KEY_VAR } from "@/server/web-lookup";

let db: Db;
beforeEach(() => {
  db = openDb(":memory:").db;
  calls.length = 0;
  answers = [];
});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lounge-key-"));
process.env.DATA_DIR = tmp;
afterEach(() => {
  delete process.env[WEB_KEY_VAR];
  removeWebKey();
});

const research = (text: string, urls: string[]) => ({
  stop_reason: "end_turn",
  content: [
    { type: "server_tool_use", id: "s1", name: "web_search", input: { query: "x" } },
    { type: "web_search_tool_result", tool_use_id: "s1", content: urls.map((url) => ({ type: "web_search_result", url, title: "Page" })) },
    { type: "text", text, citations: [{ type: "web_search_result_location", url: urls[0], title: "Page", cited_text: "" }] },
  ],
});
const json = (o: unknown) => ({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(o) }] });
const paperPlane = {
  name: "paper plane",
  byline: "Sam Ross · 2008 · Equal-parts sour",
  about: "Created by Sam Ross.",
  glass: "coupe",
  method: "shaken",
  ice: "none",
  rim: "none",
  rimNote: "",
  garnish: "",
  family: "Sour",
  tastes: ["bitter", "sour", "nonsense"],
  steps: ["Shake with ice.", "Strain into a chilled coupe."],
  lines: [
    { name: "bourbon", amount: 0.75, unit: "oz", optional: false, category: "spirit", abv: 45 },
    { name: "Aperol", amount: 0.75, unit: "oz", optional: false, category: "liqueur", abv: 11 },
    { name: "Amaro Nonino", amount: 0.75, unit: "oz", optional: false, category: "liqueur", abv: 35 },
    { name: "Lemon Juice", amount: 0.75, unit: "oz", optional: false, category: "juice", abv: 0 },
  ],
};

describe("web lookup", () => {
  it("is off until its own key is set, and says so", async () => {
    expect(webLookupEnabled()).toBe(false);
    expect(await fillItIn("Paper Plane", db)).toEqual({ error: "Web lookup isn't set up yet." });
    expect(await inspireMe("smoky", null, db)).toEqual({ error: "Web lookup isn't set up yet." });
    expect(calls).toHaveLength(0);
  });

  it("names sites short and keeps one page per site, links only", () => {
    expect(siteName("diffordsguide.com")).toBe("Difford's");
    expect(siteName("tuxedono2.com")).toBe("Tuxedono2");
    expect(
      cleanSources([
        { title: "a", url: "https://www.diffordsguide.com/a" },
        { title: "b", url: "https://diffordsguide.com/b" },
        { title: "c", url: "javascript:alert(1)" },
        { title: "d", url: "https://punchdrink.com/x" },
      ]),
    ).toEqual([
      { title: "Difford's", url: "https://www.diffordsguide.com/a" },
      { title: "Punch", url: "https://punchdrink.com/x" },
    ]);
  });

  it("tidies a drink and marks what's in our bar", () => {
    const d = cleanDrink(paperPlane, [{ name: "Bourbon", inStock: true }, { name: "Aperol", inStock: false }], ["Coupe", "Rocks"], [])!;
    expect(d.name).toBe("Paper Plane");
    expect(d.glass).toBe("Coupe");
    expect(d.tastes).toEqual(["bitter", "sour"]);
    expect(d.lines.map((l) => [l.name, l.inBar])).toEqual([
      ["Bourbon", true],
      ["Aperol", false],
      ["Amaro Nonino", false],
      ["Lemon Juice", false],
    ]);
    expect(cleanDrink({ ...paperPlane, lines: [] }, [], [], [])).toBeNull();
  });

  it("Fill It In: searches, then fills the recipe, with the cited page as its source", async () => {
    process.env[WEB_KEY_VAR] = "test";
    setInStock(1, true, db);
    answers = [research("Paper Plane: ¾ oz each...", ["https://punchdrink.com/pp", "https://www.diffordsguide.com/pp"]), json(paperPlane)];
    const res = await fillItIn("paper plane", db);
    if ("error" in res) throw new Error(res.error);
    expect(res.drink.name).toBe("Paper Plane");
    expect(res.drink.sources.map((s) => s.title)).toEqual(["Punch", "Difford's"]);
    expect(calls[0]!.tools).toEqual([{ type: "web_search_20260318", name: "web_search", max_uses: 4 }]);
    expect(JSON.stringify(calls[1])).toContain("Paper Plane: ¾ oz each");
    // It saves like a hand-typed recipe.
    const form = cleanRecipe(foundToForm(res.drink, db));
    if (!form.ok) throw new Error(form.error);
    expect(form.recipe.sourceType).toBe("website");
    expect(form.recipe.glassId).not.toBeNull();
    expect(saveRecipe(null, form.recipe, form.lines, 1, db).ok).toBe(true);
  });

  it("keeps going when the search pauses", async () => {
    process.env[WEB_KEY_VAR] = "test";
    answers = [{ stop_reason: "pause_turn", content: [{ type: "text", text: "Part one. " }] }, research("Part two.", ["https://liquor.com/x"]), json(paperPlane)];
    const res = await fillItIn("Paper Plane", db);
    expect("drink" in res).toBe(true);
    expect(calls).toHaveLength(3);
    expect(JSON.stringify(calls[2])).toContain("Part one. Part two.");
  });

  it("Inspire Me: three ideas at most, none we already have", async () => {
    process.env[WEB_KEY_VAR] = "test";
    answers = [
      research("Ideas...", ["https://punchdrink.com/a", "https://imbibemagazine.com/b"]),
      json({ ideas: [{ ...paperPlane, source: 1 }, { ...paperPlane, name: "Negroni", source: 0 }, { ...paperPlane, name: "Naked and Famous", source: 9 }] }),
    ];
    const res = await inspireMe("bitter and bright", "have", db);
    if ("error" in res) throw new Error(res.error);
    expect(res.ideas.map((i) => [i.name, i.sources.map((s) => s.title)])).toEqual([
      ["Paper Plane", ["Imbibe"]],
      ["Naked and Famous", []],
    ]);
    expect(JSON.stringify(calls[0])).toContain("only what's in their bar");
  });
});

describe("the key pasted in the app", () => {
  const good = "sk-ant-good-key-0123456789abcdef";
  it("checks it, keeps it outside the database, and only ever shows the last four", async () => {
    expect(looksLikeKey("hello")).toBe(false);
    expect(await saveWebKey("not a key")).toEqual({ error: expect.stringContaining("start with sk-ant-") });
    expect(await saveWebKey("sk-ant-wrong-key-0123456789abcdef")).toEqual({ error: expect.stringContaining("didn't accept") });
    expect(webLookupEnabled()).toBe(false);
    expect(await saveWebKey(`  ${good}\n`)).toEqual({ ok: true, last4: "cdef" });
    expect(webKeyStatus()).toEqual({ set: true, from: "app", last4: "cdef" });
    const file = path.join(tmp, "secrets", "web-api-key");
    expect(fs.statSync(file).mode & 0o777).toBe(0o600);
    expect(JSON.stringify(webKeyStatus())).not.toContain(good);
  });

  it("is used straight away, no restart, and wins over the server's .env", async () => {
    process.env[WEB_KEY_VAR] = "sk-ant-from-env";
    expect(webKeyStatus()).toEqual({ set: true, from: "server", last4: "-env" });
    await saveWebKey(good);
    answers = [research("notes", ["https://punchdrink.com/x"]), json(paperPlane)];
    await fillItIn("Paper Plane", db);
    expect(calls.every((c) => c.key === good)).toBe(true);
    removeWebKey();
    expect(webKeyStatus().from).toBe("server");
  });
});
