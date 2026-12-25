import { describe, expect, it } from "vitest";
import { demoOutline, demoUnit, isCorrect, parseOutline, parseRequest, parseUnit, unitKeys } from "../src/lib/course";

describe("course generation", () => {
  it("rejects a request without a topic", () => expect(parseRequest({ language: "English" })).toBe(null));
  it("accepts the demo content", () => {
    expect(parseOutline(demoOutline)?.chapters.length).toBe(1);
    expect(parseUnit(demoUnit)?.questions.length).toBe(2);
  });
  it("drops unsolvable questions", () =>
    expect(parseUnit({ questions: [{ prompt: "p", choices: ["a"], answer: "b" }] })).toBe(null));
  it("orders lessons, chapter test, final", () => expect(unitKeys(demoOutline).join()).toBe("0.0,0.1,0.test,final"));
  it("ignores case and spaces", () => expect(isCorrect(demoUnit.questions[1], " Spaced ")).toBe(true));
});
