import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import { listBar } from "@/server/bar";
import { DEFAULT_BOTTLE_ML, getBottleMl, getPrep, listPreps, markMade, setBottleMl } from "@/server/prep";
import { STARTER_PREPS } from "@/server/db/prep-data";
import { fraction, kitchenVolume } from "@/lib/measure";
import { scaleItem } from "@/lib/prep-scale";

let db: Db;
beforeEach(() => {
  db = openDb(":memory:").db;
});

describe("house recipes", () => {
  it("seeds the syrups and juices, each linked to a bar ingredient", () => {
    expect(listPreps(db).map((p) => p.slug)).toEqual(STARTER_PREPS.map((p) => p.slug));
    const lime = getPrep("pseudo-lime-juice", db)!;
    expect(lime.makes).toBe("Lime juice");
    expect(lime.items.map((i) => [i.label, i.amount])).toEqual([
      ["Lime peel", 30],
      ["White sugar", 30],
      ["Citric acid", 24],
      ["Malic acid", 12],
      ["Sea salt", 1],
      ["Water", 500],
    ]);
    expect(getPrep("saline-solution", db)!.fillsBottle).toBe(false);
  });

  it("remembers our bottle size (2½ cups to start)", () => {
    expect(getBottleMl(db)).toBe(DEFAULT_BOTTLE_ML);
    setBottleMl(750, db);
    expect(getBottleMl(db)).toBe(750);
    expect(() => setBottleMl(5, db)).toThrow();
  });

  it("making a batch dates it and puts it in stock", () => {
    expect(markMade("honey-syrup", "2026-12-09", db)).toBe(true);
    expect(getPrep("honey-syrup", db)!.madeOn).toBe("2026-12-09");
    const honey = listBar(db).flatMap((g) => g.items).find((i) => i.name === "Honey syrup")!;
    expect(honey.inStock).toBe(true);
    expect(markMade("nope", "2026-12-09", db)).toBe(false);
  });
});

describe("scaling", () => {
  it("reads like a kitchen measure", () => {
    expect(fraction(1.52)).toBe("1½");
    expect(fraction(0.98)).toBe("1");
    expect(kitchenVolume(591)).toBe("2½ cups");
    expect(kitchenVolume(15)).toBe("1 tbsp");
    expect(kitchenVolume(5)).toBe("1 tsp");
  });

  it("fills a 2½ cup bottle with simple syrup", () => {
    const simple = getPrep("simple-syrup", db)!;
    const factor = 591 / simple.yieldMl;
    const [sugar, water] = simple.items.map((i) => scaleItem(i, factor));
    expect(sugar).toEqual({ amount: "363 g", kitchen: "1¾ cups" });
    expect(water).toEqual({ amount: "363 ml", kitchen: "1½ cups" });
  });

  it("keeps small weights precise and skips cups for acids", () => {
    const lime = getPrep("pseudo-lime-juice", db)!;
    const salt = lime.items.find((i) => i.label === "Sea salt")!;
    expect(scaleItem(salt, 591 / lime.yieldMl)).toEqual({ amount: "1.1 g", kitchen: null });
  });
});
