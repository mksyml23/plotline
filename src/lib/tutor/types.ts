import type { Lesson, Section, StudentLevel } from "@/content/types";

export type TutorAction = "ask" | "explain" | "hint" | "check";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface TutorRequest {
  action: TutorAction;
  level: StudentLevel;
  language?: "English" | "Nederlands";
  lesson: Lesson;
  section?: Section;
  questionId?: string;
  /** Current values of the graph sliders. */
  graph?: { a: number; b: number };
  /** Ids of misunderstandings detected by the exercises. */
  misconceptions: string[];
  messages: ChatMessage[];
}

/** Implement this to add another model vendor. */
export interface TutorProvider {
  id: string;
  mode: "live" | "demo";
  stream(request: TutorRequest, signal: AbortSignal): AsyncIterable<string>;
}

/** Wire format between the API route and the browser, one JSON object per line. */
export type TutorEvent = { type: "text"; text: string } | { type: "error"; message: string } | { type: "done" };
