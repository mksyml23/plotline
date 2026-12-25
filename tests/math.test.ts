import { describe, expect, it } from "vitest";
import { checkAnswer, parseNumber } from "@/lib/answers";
import { doublingTime, exponential, growthFactorFromPercent, halvingTime, niceCeil } from "@/lib/exponential";
import { approx, formatNumber, roundTo } from "@/lib/format";

describe("exponential maths", () => {
  it("evaluates y = a·b^x", () => {
    expect(exponential(40, 3, 4)).toBe(3240);
    expect(exponential(200, 1.05, 3)).toBeCloseTo(231.525, 10);
    expect(exponential(800, 1.03, 5)).toBeCloseTo(927.4192595, 5);
    expect(exponential(20000, 0.85, 2)).toBeCloseTo(14450, 8);
    expect(exponential(50, 1, 9)).toBe(50);
  });

  it("converts percentages and finds doubling and halving times", () => {
    expect(growthFactorFromPercent(-30)).toBeCloseTo(0.7, 12);
    expect(exponential(1, 1.25, doublingTime(1.25)!)).toBeCloseTo(2, 12);
    expect(exponential(1, 0.8, halvingTime(0.8)!)).toBeCloseTo(0.5, 12);
    expect(doublingTime(1)).toBeNull();
    expect(halvingTime(1)).toBeNull();
  });

  it("picks axis limits at or above the data", () => {
    for (const v of [0.3, 1, 7, 99, 100, 101, 2600, 512000]) expect(niceCeil(v)).toBeGreaterThanOrEqual(v);
    expect(niceCeil(100)).toBe(100);
  });

  it("rounds halves correctly and flags rounded values", () => {
    expect(roundTo(1.005, 2)).toBe(1.01);
    expect(roundTo(231.525, 2)).toBe(231.53);
    expect(formatNumber(8000)).toBe("8,000");
    expect(approx(227.8125, 1)).toBe("≈ ");
    expect(approx(150, 1)).toBe("");
  });
});

describe("answer checking", () => {
  it("reads common number formats and refuses ambiguous ones", () => {
    const value = (s: string) => {
      const p = parseNumber(s);
      return p.ok ? p.value : p.reason;
    };
    expect(value("1,5")).toBe(1.5);
    expect(value("€ 927.42")).toBe(927.42);
    expect(value("1,234.50")).toBe(1234.5);
    expect(value("70%")).toBeCloseTo(0.7, 12);
    expect(value("0,125")).toBe(0.125);
    expect(value("1,125")).toBe("ambiguous");
    expect(value("abc")).toBe("invalid");
    expect(value("1e5")).toBe("invalid");
    expect(value(" ")).toBe("empty");
  });
});
