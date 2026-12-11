import { describe, expect, it } from "vitest";
import { garnishArt } from "@/components/garnish-art";
import { FRUITS, GARNISH_KINDS, garnishGuides } from "@/lib/garnish";
import { STARTER_RECIPES } from "@/server/db/recipe-data";
import { STARTER_MOCKTAILS } from "@/server/db/mocktail-data";

const kinds = (t: string) => garnishGuides(t).map((g) => `${g.kind}:${g.fruit}:${g.label}`);

describe("garnish guides", () => {
  it("matches each part of the garnish", () => {
    expect(kinds("Orange slice, cherry")).toEqual(["slice:orange:Orange Slice", "cherry:orange:Cherry"]);
    expect(kinds("Lemon twist")).toEqual(["twist:lemon:Lemon Twist"]);
    expect(kinds("Mint sprig, spent lime shell")).toEqual(["mint:lime:Mint Sprig", "shell:lime:Spent Lime Shell"]);
    expect(kinds("3 coffee beans")).toEqual(["beans:orange:Coffee Beans"]);
    expect(kinds("Strawberry on the rim")).toEqual(["strawberry:orange:Strawberry"]);
    expect(kinds("Dehydrated lime wheel")).toEqual(["dried:lime:Dehydrated Lime Wheel"]);
    expect(kinds("Pineapple wedge, cherry")[0]).toBe("pineapple:orange:Pineapple Wedge");
    expect(kinds("Grated nutmeg")).toEqual(["dust:orange:Grated Nutmeg"]);
    expect(kinds("")).toEqual([]);
    expect(kinds("Edible flower")).toEqual([]);
  });

  it("gives every starter recipe with a garnish at least one guide", () => {
    for (const r of [...STARTER_RECIPES, ...STARTER_MOCKTAILS]) {
      if (r.garnish) expect(garnishGuides(r.garnish).length, r.garnish).toBeGreaterThan(0);
    }
  });

  it("draws every kind in every fruit, three steps each", () => {
    for (const k of GARNISH_KINDS)
      for (const f of FRUITS) {
        const svg = garnishArt(k, f);
        expect(svg).toContain("gg-ph1");
        expect(svg).toContain("gg-ph3");
        expect(svg).not.toContain("undefined");
        expect(svg).not.toContain("NaN");
      }
  });
});

describe("garnish guides for picks", () => {
  it("covers grapes and cranberries with the pick guide", () => {
    const g = garnishGuides("Green grapes on a pick");
    expect(g.map((x) => x.kind)).toEqual(["cherry"]);
    expect(g[0]!.steps[0]).toContain("grapes");
    expect(garnishGuides("Lemon twist or a few cranberries").map((x) => x.kind)).toEqual(["twist", "cherry"]);
  });
});
