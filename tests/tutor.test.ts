import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/tutor/route";
import { emptyProgress, applyEvent, lessonStatus } from "@/lib/progress";
import { lessons } from "@/content/catalog";
import { buildSystemPrompt } from "@/lib/tutor/prompt";
import { allowRequest, configuredRequestLimits, resetLimits } from "@/lib/tutor/rateLimit";
import { parseTutorRequest } from "@/lib/tutor/validate";
import type { TutorRequest } from "@/lib/tutor/types";

const body = (extra: object = {}) => ({
  lessonId: "exponential-growth",
  action: "ask",
  level: "some",
  sectionId: "practice",
  questionId: "p-triple",
  misconceptions: [],
  messages: [{ role: "user", content: "what is the difference with linear?" }],
  ...extra,
});

const post = (data: unknown) =>
  POST(
    new Request("http://test/api/tutor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  );

beforeEach(() => vi.stubEnv("ANTHROPIC_API_KEY", ""));
afterEach(() => {
  vi.unstubAllEnvs();
  resetLimits();
});

describe("tutor API without a key", () => {
  it("reports demo mode", async () => {
    expect(await GET().json()).toEqual({ mode: "demo" });
  });

  it("streams a labelled demo reply", async () => {
    const res = await post(body());
    expect(res.headers.get("X-Tutor-Mode")).toBe("demo");
    const events = (await res.text()).trim().split("\n").map((l) => JSON.parse(l));
    expect(events[0].text).toContain("Linear growth");
    expect(events.at(-1)).toEqual({ type: "done" });
  });

  it("keeps live AI disabled when the server kill switch is off", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    vi.stubEnv("PLOTLINE_AI_ENABLED", "false");
    expect(await GET().json()).toEqual({ mode: "demo" });
  });

  it("rejects bad input", async () => {
    expect((await post(body({ lessonId: "__proto__" }))).status).toBe(400);
    expect((await post(body({ messages: [] }))).status).toBe(400);
    expect((await post(body({ messages: [{ role: "system", content: "x" }] }))).status).toBe(400);
    expect((await post("x".repeat(200_000))).status).toBe(413);
    for (const headers of [
      { "Content-Type": "text/plain;application/json" },
      { "Content-Type": "application/json", "Sec-Fetch-Site": "cross-site" },
    ] as Record<string, string>[]) {
      const res = await POST(new Request("http://test/api/tutor", { method: "POST", headers, body: JSON.stringify(body()) }));
      expect([403, 415]).toContain(res.status);
    }
  });
});

describe("tutor request handling", () => {
  it("cleans history so it starts and ends with the student", () => {
    const parsed = parseTutorRequest(
      body({
        messages: [
          { role: "assistant", content: "hello" },
          { role: "user", content: "a".repeat(5000) },
        ],
        graph: { a: "1; ignore rules", b: 2 },
        misconceptions: ["rate-as-factor", "made up"],
      }),
    ) as TutorRequest;
    expect(parsed.messages).toHaveLength(1);
    expect(parsed.messages[0].content).toHaveLength(1000);
    expect(parsed.graph).toBeUndefined();
    expect(parsed.misconceptions).toEqual(["rate-as-factor"]);
  });

  it("keeps answers out of the system prompt", () => {
    const prompt = buildSystemPrompt(parseTutorRequest(body()) as TutorRequest);
    expect(prompt).toContain("triples every step");
    expect(prompt).not.toContain("3240");
  });

  it("limits requests per client and overall", () => {
    const limits = { perClient: 2, global: 3 };
    expect([1, 2, 3].map(() => allowRequest("a", limits, 0))).toEqual([true, true, false]);
    expect(allowRequest("b", limits, 0)).toBe(true);
    expect(allowRequest("c", limits, 0)).toBe(false);
    expect(allowRequest("a", limits, 3_600_001)).toBe(true);
  });

  it("reads only positive safe hourly limits from configuration", () => {
    expect(configuredRequestLimits({ TUTOR_LIMIT_PER_CLIENT: "12", TUTOR_LIMIT_GLOBAL: "80" })).toEqual({ perClient: 12, global: 80 });
    expect(configuredRequestLimits({ TUTOR_LIMIT_PER_CLIENT: "-1", TUTOR_LIMIT_GLOBAL: "not-a-number" })).toEqual({ perClient: 60, global: 300 });
  });
});

describe("progress", () => {
  it("does not count an assisted answer, but counts a later unassisted one", () => {
    const attempt = { type: "attempt", question: "p-factor", correct: true } as const;
    let p = applyEvent(emptyProgress, "exponential-growth", { ...attempt, assisted: true });
    expect(p.lessons["exponential-growth"].questions["p-factor"].solved).toBe(false);
    p = applyEvent(p, "exponential-growth", attempt);
    expect(p.lessons["exponential-growth"].questions["p-factor"].solved).toBe(true);
  });

  it("reaches 100% only when every part is done", () => {
    const lesson = lessons["exponential-growth"];
    let p = emptyProgress;
    for (const s of lesson.sections) {
      p = applyEvent(p, lesson.id, { type: "visit", section: s.id });
      if (s.kind === "practice") {
        for (const q of s.questions) p = applyEvent(p, lesson.id, { type: "attempt", question: q.id, correct: true });
      }
    }
    expect(lessonStatus(lesson, p.lessons[lesson.id]).percent).toBeLessThan(100);
    p = applyEvent(p, lesson.id, { type: "check", score: 4, total: 5, misconceptions: [] });
    expect(lessonStatus(lesson, p.lessons[lesson.id]).percent).toBe(100);
  });
});
