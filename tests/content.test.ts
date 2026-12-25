import { describe, expect, it } from "vitest";
import { lessons, subjects } from "@/content/catalog";
import type { Question } from "@/content/types";
import { checkAnswer } from "@/lib/answers";
import { visuals } from "@/viz/registry";

/** Independent recalculation of every numeric answer in the lesson. */
const EXPECTED: Record<string, number> = {
  "p-factor": 1 + 4 / 100,
  "p-triple": 40 * 3 * 3 * 3 * 3,
  "p-interest": Math.round(800 * 1.03 * 1.03 * 1.03 * 1.03 * 1.03 * 100) / 100,
  "p-find-factor": 300 / 250,
  "p-decay": 600 * 0.75 * 0.75,
  "k-decrease": 1 - 0.3,
  "k-formula": 200 * 1.5 * 1.5 * 1.5,
  "k-periods": 50 * 2 * 2 * 2,
};

for (const lesson of Object.values(lessons)) {
  const questions: Question[] = lesson.sections.flatMap((s) => ("questions" in s ? s.questions : []));

  describe(`lesson: ${lesson.id}`, () => {
    it("has unique ids", () => {
      for (const list of [questions.map((q) => q.id), lesson.sections.map((s) => s.id)]) {
        expect(new Set(list).size).toBe(list.length);
      }
    });

    it("accepts every correct answer and flags every listed slip", () => {
      for (const q of questions) {
        expect(lesson.skills[q.skill], q.id).toBeDefined();
        if (q.kind === "number") {
          expect(q.answer, q.id).toBeCloseTo(EXPECTED[q.id], 8);
          expect(checkAnswer(q, String(q.answer)).correct, q.id).toBe(true);
          for (const slip of q.slips ?? []) {
            const verdict = checkAnswer(q, String(slip.value));
            expect(verdict.correct, q.id).toBe(false);
            expect(verdict.misconception, q.id).toBe(slip.misconception);
            expect(lesson.misconceptions[slip.misconception], q.id).toBeDefined();
          }
        } else {
          expect(checkAnswer(q, q.answer).correct, q.id).toBe(true);
          for (const o of q.options.filter((o) => o.id !== q.answer)) {
            expect(checkAnswer(q, o.id).correct, q.id).toBe(false);
            if (o.misconception) expect(lesson.misconceptions[o.misconception], q.id).toBeDefined();
          }
        }
      }
    });

    it("only refers to registered visuals", () => {
      for (const s of lesson.sections) {
        if (s.kind !== "explain") continue;
        for (const b of s.blocks) if (b.kind === "visual") expect(visuals[b.visual.type]).toBeDefined();
      }
    });
  });
}

it("every topic lesson link resolves", () => {
  for (const t of subjects.flatMap((s) => s.topics)) if (t.lessonId) expect(lessons[t.lessonId]).toBeDefined();
});
