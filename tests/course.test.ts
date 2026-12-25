import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "../src/app/api/course/route";
import { demoOutline, demoUnit, isCorrect, parseCourse, parseOutline, parseRequest, parseUnit, unitKeys } from "../src/lib/course";

afterEach(() => vi.unstubAllEnvs());

describe("course generation", () => {
  it("rejects a request without a topic", () => expect(parseRequest({ language: "English" })).toBe(null));
  it("keeps optional learning context within its bound", () => {
    const request = parseRequest({ topic: "  fractions ", language: "English", priorKnowledge: "I can divide whole numbers." });
    expect(request?.topic).toBe("fractions");
    expect(request?.priorKnowledge).toBe("I can divide whole numbers.");
    expect(parseRequest({ topic: "fractions", language: "English" })?.priorKnowledge).toBe("");
  });
  it("accepts the demo content", () => {
    expect(parseOutline(demoOutline)?.chapters.length).toBe(1);
    expect(parseUnit(demoUnit)?.questions.length).toBe(2);
  });
  it("validates saved courses and supports requests saved before prior knowledge was added", () => {
    const course = parseCourse({
      id: " saved-course ",
      request: { topic: "fractions", language: "English" },
      outline: demoOutline,
      units: { "0.0": demoUnit, invalid: demoUnit },
      done: ["0.0", "invalid"],
      scores: { "0.test": 80, invalid: 120 },
      demo: true,
    });
    expect(course?.id).toBe("saved-course");
    expect(course?.request.priorKnowledge).toBe("");
    expect(Object.keys(course?.units ?? {})).toEqual(["0.0"]);
    expect(course?.done).toEqual(["0.0"]);
    expect(course?.scores).toEqual({ "0.test": 80 });
    expect(parseCourse({ id: "broken" })).toBe(null);
  });
  it("drops unsolvable questions", () =>
    expect(parseUnit({ questions: [{ prompt: "p", choices: ["a"], answer: "b" }] })).toBe(null));
  it("orders lessons, chapter test, final", () => expect(unitKeys(demoOutline).join()).toBe("0.0,0.1,0.test,final"));
  it("ignores case and spaces", () => expect(isCorrect(demoUnit.questions[1], " Spaced ")).toBe(true));
  it("uses the labelled sample when the server AI kill switch is off", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    vi.stubEnv("PLOTLINE_AI_ENABLED", "false");
    const response = await POST(new Request("http://test/api/course", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ request: { topic: "fractions", language: "English" } }),
    }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ demo: true, data: demoOutline });
  });
});
