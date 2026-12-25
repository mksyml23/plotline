import type { Lesson, Section } from "@/content/types";
import { lessons } from "@/content/catalog";

export interface QuestionRecord {
  attempts: number;
  solved: boolean;
}

export interface LessonProgress {
  visited: string[];
  questions: Record<string, QuestionRecord>;
  misconceptions: Record<string, number>;
  check?: { last: number; best: number; total: number };
  lastSection?: string;
  updatedAt: number;
}

export interface Progress {
  version: 1;
  /** When progress was last erased; older records are dropped on every device. */
  resetAt?: number;
  lessons: Record<string, LessonProgress>;
}

export const emptyProgress: Progress = { version: 1, lessons: {} };

export const emptyLesson: LessonProgress = {
  visited: [],
  questions: {},
  misconceptions: {},
  updatedAt: 0,
};

export type ProgressEvent =
  | { type: "visit"; section: string }
  | { type: "attempt"; question: string; correct: boolean; misconception?: string; assisted?: boolean }
  | { type: "check"; score: number; total: number; misconceptions: string[] };

/** Pure reducer: a server-backed store can reuse it unchanged once accounts exist. */
export function applyEvent(
  progress: Progress,
  lessonId: string,
  event: ProgressEvent,
  now = Date.now(),
): Progress {
  const current = progress.lessons[lessonId] ?? emptyLesson;
  const next: LessonProgress = { ...current, updatedAt: now };
  const record = (id: string): QuestionRecord =>
    current.questions[id] ?? { attempts: 0, solved: false };
  const count = (tags: string[]) => {
    next.misconceptions = { ...current.misconceptions };
    for (const tag of tags) next.misconceptions[tag] = (next.misconceptions[tag] ?? 0) + 1;
  };

  switch (event.type) {
    case "visit":
      next.lastSection = event.section;
      if (!current.visited.includes(event.section)) {
        next.visited = [...current.visited, event.section];
      }
      break;
    case "attempt": {
      const q = record(event.question);
      next.questions = {
        ...current.questions,
        [event.question]: {
          ...q,
          attempts: q.attempts + 1,
          solved: q.solved || (event.correct && !event.assisted),
        },
      };
      if (event.misconception) count([event.misconception]);
      break;
    }
    case "check":
      next.check = {
        last: event.score,
        best: Math.max(event.score, current.check?.best ?? 0),
        total: event.total,
      };
      count(event.misconceptions);
      break;
  }

  return { ...progress, lessons: { ...progress.lessons, [lessonId]: next } };
}

function sectionComplete(section: Section, p: LessonProgress): boolean {
  switch (section.kind) {
    case "practice":
      return section.questions.every((q) => p.questions[q.id]?.solved);
    case "check":
      return (p.check?.best ?? 0) >= section.passMark;
    default:
      return p.visited.includes(section.id);
  }
}

export function lessonStatus(lesson: Lesson, p: LessonProgress = emptyLesson) {
  const done = lesson.sections.filter((s) => sectionComplete(s, p)).map((s) => s.id);
  const questions = lesson.sections.flatMap((s) => (s.kind === "practice" ? s.questions : []));
  const solved = questions.filter((q) => p.questions[q.id]?.solved).length;
  // Each section counts once; partly finished practice earns a matching share.
  const units = lesson.sections.reduce((sum, s) => {
    if (s.kind === "practice") return sum + solved / Math.max(1, questions.length);
    return sum + (done.includes(s.id) ? 1 : 0);
  }, 0);
  const percent = Math.round((units / lesson.sections.length) * 100);
  return { done, percent, solved, practiceTotal: questions.length, started: p.updatedAt > 0 };
}

export function isProgress(value: unknown): value is Progress {
  if (!isRecord(value)) return false;
  const v = value;
  return (
    v.version === 1 &&
    (v.resetAt === undefined || nonNegative(v.resetAt)) &&
    isRecord(v.lessons) &&
    Object.values(v.lessons).every((lesson) =>
      isRecord(lesson) &&
      Array.isArray(lesson.visited) &&
      lesson.visited.length <= 200 &&
      lesson.visited.every((section) => typeof section === "string" && section.length <= 200) &&
      isRecord(lesson.questions) &&
      Object.keys(lesson.questions).length <= 500 &&
      Object.values(lesson.questions).every((question) =>
        isRecord(question) &&
        Number.isSafeInteger(question.attempts) &&
        (question.attempts as number) >= 0 &&
        typeof question.solved === "boolean",
      ) &&
      isRecord(lesson.misconceptions) &&
      Object.keys(lesson.misconceptions).length <= 500 &&
      Object.values(lesson.misconceptions).every((count) => Number.isSafeInteger(count) && (count as number) >= 0) &&
      nonNegative(lesson.updatedAt) &&
      (lesson.lastSection === undefined || (typeof lesson.lastSection === "string" && lesson.lastSection.length <= 200)) &&
      (lesson.check === undefined ||
        (isRecord(lesson.check) &&
          Number.isSafeInteger(lesson.check.last) &&
          Number.isSafeInteger(lesson.check.best) &&
          Number.isSafeInteger(lesson.check.total) &&
          (lesson.check.last as number) >= 0 &&
          (lesson.check.best as number) >= (lesson.check.last as number) &&
          (lesson.check.total as number) >= (lesson.check.best as number)))
    )
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function nonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

/** Combines two copies without losing work. Also rebuilds every field, so it sanitises untrusted input. */
export function mergeProgress(a: Progress, b: Progress, lessonIds: string[]): Progress {
  const num = (v: unknown) => (typeof v === "number" && v > 0 && Number.isFinite(v) ? v : 0);
  const now = Date.now();
  const timestamp = (v: unknown) => (num(v) <= now + 86_400_000 ? num(v) : 0);
  const resetAt = Math.max(timestamp(a.resetAt), timestamp(b.resetAt));
  const out: Progress = { version: 1, resetAt, lessons: {} };
  for (const id of lessonIds) {
    const definition = lessons[id];
    if (!definition) continue;
    const sections = new Set(definition.sections.map((section) => section.id));
    const questions = new Set(definition.sections.flatMap((section) => ("questions" in section ? section.questions.map((q) => q.id) : [])));
    const misconceptions = new Set(Object.keys(definition.misconceptions));
    const copies = [a.lessons[id], b.lessons[id]].filter((l) => l && timestamp(l.updatedAt) > resetAt) as LessonProgress[];
    if (!copies.length) continue;
    copies.sort((x, y) => x.updatedAt - y.updatedAt);
    const next: LessonProgress = { visited: [], questions: {}, misconceptions: {}, updatedAt: 0 };
    for (const c of copies) {
      next.updatedAt = c.updatedAt;
      next.visited = [...new Set([...next.visited, ...c.visited.filter((v) => sections.has(v))])];
      if (typeof c.lastSection === "string" && sections.has(c.lastSection)) next.lastSection = c.lastSection;
      for (const [q, r] of Object.entries(c.questions)) {
        if (!questions.has(q)) continue;
        const old = next.questions[q];
        next.questions[q] = { attempts: Math.max(num(r?.attempts), old?.attempts ?? 0), solved: r?.solved === true || !!old?.solved };
      }
      for (const [m, n] of Object.entries(c.misconceptions)) {
        if (misconceptions.has(m)) next.misconceptions[m] = Math.max(num(n), next.misconceptions[m] ?? 0);
      }
      if (c.check) next.check = { last: num(c.check.last), best: Math.max(num(c.check.best), next.check?.best ?? 0), total: num(c.check.total) };
    }
    out.lessons[id] = next;
  }
  return out;
}
