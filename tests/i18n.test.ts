import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildPrompt } from "../src/lib/course";
import { buildSystemPrompt } from "../src/lib/tutor/prompt";
import { parseTutorRequest } from "../src/lib/tutor/validate";
import { MESSAGES, translate } from "../src/lib/messages";

const files = ["app/create/page.tsx", "app/account/page.tsx", "components/Chrome.tsx", "app/api/course/route.ts", "app/api/account/route.ts", "app/layout.tsx", "app/page.tsx", "app/not-found.tsx", "app/dashboard/page.tsx", "components/Dashboard.tsx", "components/SkipLink.tsx", "components/TutorChat.tsx", "components/ProgressOverview.tsx", "app/tutor/page.tsx", "app/progress/page.tsx", "app/api/tutor/route.ts", "lib/tutor/validate.ts", "components/LessonPlayer.tsx", "components/QuestionCard.tsx", "components/KnowledgeCheck.tsx", "lib/answers.ts", "viz/AddVsMultiply.tsx", "viz/DoublingTime.tsx", "viz/ExponentialExplorer.tsx", "viz/GrowthFactor.tsx", "viz/registry.tsx"];

describe("translations", () => {
  it("has Dutch for every translated string and API error", () => {
    const used = files.flatMap((f) => [...readFileSync(`src/${f}`, "utf8").matchAll(/\b(?:t\(|fail\(|return )\s*"([^"]+)"/g)].map((m) => m[1]));
    expect(used.filter((s) => !(s in MESSAGES.nl))).toEqual([]);
  });
  it("keeps the same placeholders in both languages", () => {
    const names = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    expect(Object.entries(MESSAGES.nl).filter(([en, nl]) => names(en) !== names(nl))).toEqual([]);
  });
  it("keeps the course language separate from the interface", () => {
    expect(buildPrompt({ topic: "t", level: "", audience: "", language: "Nederlands", goals: "", length: "", style: "" })).toContain("Write all content in Nederlands");
  });
  it("leaves no plain English text in translated screens", () => {
    const text = files.filter((f) => f.endsWith(".tsx")).flatMap((f) =>
      [...readFileSync(`src/${f}`, "utf8").matchAll(/(?<![=-])>\s*([A-Z][A-Za-z ,.'’]{3,}?)\s*</g)].map((m) => `${f}: ${m[1]}`));
    expect(text.filter((s) => !/: (Plotline|English|Nederlands)$/.test(s))).toEqual([]);
  });
  it("tells the tutor which language to reply in", () => {
    const parsed = parseTutorRequest({ lessonId: "exponential-growth", action: "ask", language: "Nederlands", messages: [{ role: "user", content: "hi" }] });
    expect(typeof parsed === "string" ? parsed : buildSystemPrompt(parsed)).toContain("Reply in Nederlands");
  });
  it("fills variables and falls back to English", () => {
    expect(translate("nl", "{done} of {total} complete", { done: 1, total: 4 })).toBe("1 van 4 voltooid");
    expect(translate("fr", "Log in")).toBe("Log in");
  });
});
