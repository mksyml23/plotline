import { exponentialGrowth } from "./lessons/exponential-growth";
import type { Lesson, Subject, Topic } from "./types";

export const subjects: Subject[] = [
  {
    id: "mathematics",
    title: "Mathematics",
    summary: "Build the picture first, then the rule.",
    topics: [
      {
        id: "linear-equations",
        title: "Linear equations",
        summary: "Keep both sides balanced and solve for the unknown.",
        glyph: "line",
        outcomes: [
          "Solve equations such as 3x + 4 = 19",
          "Read slope and intercept from a line",
          "Turn a word problem into an equation",
        ],
      },
      {
        id: "functions-and-graphs",
        title: "Functions and graphs",
        summary: "One input, one output, and the shape the pairs make.",
        glyph: "curve",
        outcomes: [
          "Use function notation",
          "Move between a table, a formula and a graph",
          "Find where two graphs meet",
        ],
      },
      {
        id: "exponential-growth",
        title: "Exponential growth",
        summary: "What happens when a quantity is multiplied again and again.",
        glyph: "exponential",
        outcomes: [
          "Tell adding apart from multiplying",
          "Turn a percentage change into a growth factor",
          "Use y = a · bˣ for growth and decay",
          "Estimate how long it takes to double",
        ],
        lessonId: "exponential-growth",
      },
      {
        id: "percentages",
        title: "Percentages",
        summary: "Parts of a hundred, increases, decreases and reversing them.",
        glyph: "percent",
        outcomes: [
          "Calculate a percentage of an amount",
          "Apply repeated increases and decreases",
          "Work backwards to the original value",
        ],
      },
      {
        id: "algebra",
        title: "Algebra",
        summary: "Simplify, expand and factorise expressions with confidence.",
        glyph: "algebra",
        outcomes: ["Collect like terms", "Expand brackets", "Factorise simple quadratics"],
      },
    ],
  },
];

export const lessons: Record<string, Lesson> = {
  [exponentialGrowth.id]: exponentialGrowth,
};

export function getSubject(id: string): Subject | undefined {
  return subjects.find((s) => s.id === id);
}

export function getTopic(subjectId: string, topicId: string): Topic | undefined {
  return getSubject(subjectId)?.topics.find((t) => t.id === topicId);
}

export function getLesson(id: string): Lesson | undefined {
  return Object.hasOwn(lessons, id) ? lessons[id] : undefined;
}
