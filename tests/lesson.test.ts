import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LessonPlayer } from "../src/components/LessonPlayer";
import { lessons } from "../src/content/catalog";
import { checkAnswer } from "../src/lib/answers";
import { LocaleProvider } from "../src/lib/i18n";
import { MESSAGES } from "../src/lib/messages";
import { applyEvent, emptyProgress, lessonStatus, mergeProgress } from "../src/lib/progress";

const lesson = lessons["exponential-growth"];
const render = (locale: string) => renderToStaticMarkup(h(LocaleProvider, { locale, children: h(LessonPlayer, { lesson }) }));

describe("lesson", () => {
  it("renders in both languages", () => {
    expect(render("en")).toContain("Ask the tutor");
    expect(render("nl")).toContain("Vraag de tutor");
  });
  it("has Dutch for the built-in answer feedback", () => {
    for (const input of ["", "abc", "1,125", "-987654"]) {
      const q = { id: "q", kind: "number" as const, answer: 2, prompt: "", skill: "", hints: [], solution: [] };
      expect(MESSAGES.nl[checkAnswer(q as never, input).feedback]).toBeDefined();
    }
  });
  it("completes, syncs without losing work, and stays erased", () => {
    let p = emptyProgress;
    for (const s of lesson.sections) {
      p = applyEvent(p, lesson.id, { type: "visit", section: s.id }, 10);
      if (s.kind === "practice") for (const q of s.questions) p = applyEvent(p, lesson.id, { type: "attempt", question: q.id, correct: true }, 11);
      if (s.kind === "check") p = applyEvent(p, lesson.id, { type: "check", score: s.questions.length, total: s.questions.length, misconceptions: [] }, 12);
    }
    const merged = mergeProgress(emptyProgress, p, [lesson.id]);
    expect(lessonStatus(lesson, merged.lessons[lesson.id]).percent).toBe(100);
    const erased = mergeProgress({ ...emptyProgress, resetAt: 20 }, merged, [lesson.id]);
    expect(Object.keys(erased.lessons)).toHaveLength(0);
  });
});
