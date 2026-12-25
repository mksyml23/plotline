import type { TutorProvider, TutorRequest } from "./types";

/**
 * Not AI. Returns material written by the lesson author, chosen by button and
 * simple keyword matching, and says so whenever it cannot answer.
 */
export function demoReply(req: TutorRequest): string {
  const { lesson, section, level } = req;
  const notes = lesson.tutorNotes;
  const inCheck = section?.kind === "check";

  if (inCheck && req.action !== "explain") return notes.sectionHints.check;

  if (req.action === "explain") {
    const previous = req.messages.findLast((m) => m.role === "assistant")?.content;
    return previous === notes.explanations[level].trim() ? notes.analogy : notes.explanations[level];
  }

  if (req.action === "hint") {
    if (section?.kind === "practice") {
      const question = section.questions.find((q) => q.id === req.questionId);
      if (question?.hints[0]) return `${question.hints[0]}\n\nTry that, then use the hint button under the question if you need more.`;
    }
    return (section && notes.sectionHints[section.id]) || notes.sectionHints.formula;
  }

  if (req.action === "check") {
    const found = req.misconceptions.map((id) => lesson.misconceptions[id]).filter(Boolean);
    if (!found.length) {
      return "Your answers so far don't show a known mix-up. Try the practice questions, and I'll have more to go on.";
    }
    return `From your exercise answers, this is worth another look:\n\n${found
      .map((m) => `- **${m.label}.** ${m.remedy}`)
      .join("\n")}`;
  }

  const text = req.messages.at(-1)?.content.toLowerCase() ?? "";
  const match = notes.faq
    .map((f) => ({ f, score: f.keywords.filter((k) => text.includes(k)).length }))
    .sort((a, b) => b.score - a.score)[0];
  if (match && match.score > 0) return match.f.answer;
  return "Demo mode can't answer that. It only has prewritten notes on: linear versus exponential growth, growth factors, decay, doubling time and powers. The buttons above the message box also work.";
}

export const demoProvider: TutorProvider = {
  id: "demo",
  mode: "demo",
  async *stream(request) {
    yield demoReply(request);
  },
};
