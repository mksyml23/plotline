import { describe, expect, it } from "vitest";
import { lessons, subjects } from "../src/content/catalog";
import { localize, mapText } from "../src/content/localize";
import { contentNl } from "../src/content/nl";
import { checkAnswer, parseNumber } from "../src/lib/answers";
import { formatNumber } from "../src/lib/format";

const figures = (s: string, nl: boolean) => (nl ? s.replace(/(\d)\.(?=\d{3})/g, "$1").replace(/(\d),(?=\d)/g, "$1.") : s.replace(/(\d),(?=\d{3})/g, "$1")).match(/\d+(\.\d+)?/g)?.map(Number).sort() ?? [];

describe("Dutch content", () => {
  it("translates every lesson and catalog sentence", () => {
    const missing: string[] = [];
    mapText({ lessons, subjects }, (s) => (/[a-z]{3,} [a-z]{2,}/i.test(s) && !contentNl[s] && missing.push(s), s));
    expect(missing).toEqual([]);
  });
  it("keeps every number", () => {
    for (const [en, nl] of Object.entries(contentNl)) expect([en, figures(nl, true)]).toEqual([en, figures(en, false)]);
  });
  it("leaves answers and ids untouched", () => {
    const pick = (l: unknown) => JSON.stringify(l, (k, v) => (["id", "answer", "value", "misconception"].includes(k) ? v : typeof v === "object" ? v : undefined));
    expect(pick(localize(lessons, "nl"))).toBe(pick(lessons));
    expect(checkAnswer({ kind: "number", answer: 1000.5 } as never, "1.000,5").correct).toBe(true);
    expect(parseNumber("1,000.5")).toEqual({ ok: true, value: 1000.5 });
  });
  it("formats numbers per language", () => {
    expect(formatNumber(1000.5, 2, "en")).toBe("1,000.5");
    expect(formatNumber(1000.5, 2, "nl")).toBe("1.000,5");
  });
});
