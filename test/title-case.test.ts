import { describe, expect, it } from "vitest";
import { titleCase } from "@/lib/title-case";

describe("titleCase", () => {
  it("capitalizes each word of a name", () => {
    expect(titleCase("blanco tequila")).toBe("Blanco Tequila");
    expect(titleCase("Super Juice (Pseudo Lime)")).toBe("Super Juice (Pseudo Lime)");
    expect(titleCase("Nick & Nora")).toBe("Nick & Nora");
    expect(titleCase("½ bottle")).toBe("½ Bottle");
  });
  it("keeps little words small, except at the start", () => {
    expect(titleCase("Sex in Tokyo")).toBe("Sex in Tokyo");
    expect(titleCase("crème de cassis")).toBe("Crème de Cassis");
    expect(titleCase("the mexican firing squad")).toBe("The Mexican Firing Squad");
    expect(titleCase("salt (or not)")).toBe("Salt (Or Not)");
  });
  it("never lowers a capital that was typed", () => {
    expect(titleCase("DeKuyper triple sec")).toBe("DeKuyper Triple Sec");
    expect(titleCase("Piña Colada (Anders Erickson)")).toBe("Piña Colada (Anders Erickson)");
    expect(titleCase("Coco López")).toBe("Coco López");
  });
});
