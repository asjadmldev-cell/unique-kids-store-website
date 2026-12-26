import { describe, expect, it } from "vitest";
import { money, sumMoney, toPaise } from "@/lib/money";

describe("exact INR amounts", () => {
  it("adds decimal amounts without binary floating-point error", () => {
    expect(sumMoney(["0.10", "0.20"])).toBe("0.30");
    expect(sumMoney(["2499.99", "799", "0.01"])).toBe("3299.00");
  });
  it("converts to exact provider paise", () => {
    expect(toPaise("12999.99")).toBe(1299999);
    expect(toPaise("999999999999.99")).toBe(99999999999999);
  });
  it.each(["-1", "NaN", "Infinity", "1e3", "1.001", "01.00", "1000000000000", "1,000", " 1"])("rejects invalid amount %s", (value) => {
    expect(() => money(value)).toThrow();
  });
  it("rejects overflowing totals", () => {
    expect(() => sumMoney(["999999999999.99", "0.01"])).toThrow("precision");
  });
});
