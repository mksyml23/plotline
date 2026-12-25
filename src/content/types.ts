/**
 * Content is plain serialisable data, so it can later move to a CMS or database,
 * be translated per locale, or be generated per student.
 *
 * Text supports **bold** and $inline maths$ with ^{superscripts} and _{subscripts}.
 */

export type SubjectId = "mathematics";
export type Level = "lower-secondary" | "upper-secondary";

export interface Subject {
  id: SubjectId;
  title: string;
  summary: string;
  topics: Topic[];
}

export interface Topic {
  id: string;
  title: string;
  summary: string;
  glyph: "line" | "curve" | "exponential" | "percent" | "algebra";
  outcomes: string[];
  /** Absent until a lesson has actually been written. */
  lessonId?: string;
}

export interface Choice {
  id: string;
  label: string;
  feedback?: string;
  misconception?: string;
}

interface QuestionBase {
  id: string;
  prompt: string;
  skill: string;
  hints: string[];
  solution: string[];
}

export type Question =
  | (QuestionBase & { kind: "choice"; options: Choice[]; answer: string })
  | (QuestionBase & {
      kind: "number";
      answer: number;
      tolerance?: number;
      unit?: string;
      slips?: { value: number; tolerance?: number; feedback: string; misconception: string }[];
    });

export interface VisualSpec {
  /** Key into the visualisation registry (src/viz/registry.tsx). */
  type: string;
  caption?: string;
}

export type Block =
  | { kind: "text"; text: string }
  | { kind: "key"; text: string }
  | { kind: "formula"; text: string; legend?: [string, string][] }
  | { kind: "visual"; visual: VisualSpec };

export interface WorkedExample {
  id: string;
  title: string;
  problem: string;
  steps: { title: string; body: string }[];
}

export type Section = { id: string; title: string } & (
  | { kind: "explain"; blocks: Block[] }
  | { kind: "examples"; examples: WorkedExample[] }
  | { kind: "practice"; questions: Question[] }
  | { kind: "check"; passMark: number; questions: Question[] }
);

export interface Lesson {
  id: string;
  subjectId: SubjectId;
  topicId: string;
  locale: "en";
  level: Level;
  title: string;
  summary: string;
  minutes: number;
  sections: Section[];
  skills: Record<string, string>;
  misconceptions: Record<string, { label: string; remedy: string }>;
  /** Prewritten material used by the demo tutor, and as grounding for the AI tutor. */
  tutorNotes: {
    explanations: Record<StudentLevel, string>;
    analogy: string;
    sectionHints: Record<string, string>;
    faq: { keywords: string[]; answer: string }[];
  };
}

export type StudentLevel = "new" | "some" | "confident";
