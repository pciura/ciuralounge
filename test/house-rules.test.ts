import { describe, expect, it } from "vitest";
import { barNight, greeting, isOpen } from "@/components/house-rules";

const at = (h: number, m = 0) => new Date(2026, 11, 10, h, m);
describe("house rules doorman", () => {
  it("counts the night until 5 AM", () => {
    expect(barNight(at(21))).toBe(barNight(new Date(2026, 11, 11, 1, 30)));
    expect(barNight(at(21))).not.toBe(barNight(new Date(2026, 11, 11, 5, 1)));
  });
  it("is open 9 PM to 1 AM", () => {
    expect([at(20, 59), at(21), at(0, 30), at(1)].map(isOpen)).toEqual([false, true, true, false]);
  });
  it("greets by time of day", () => {
    expect([at(9), at(14), at(22), at(1)].map(greeting)).toEqual(["Good Morning", "Good Afternoon", "Good Evening", "Good Evening"]);
  });
});
