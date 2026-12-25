import { getLesson } from "@/content/catalog";
import type { ChatMessage, TutorAction, TutorRequest } from "./types";

const ACTIONS: TutorAction[] = ["ask", "explain", "hint", "check"];
export const MAX_MESSAGE = 1000;
const MAX_HISTORY = 12;

/** Turns an untrusted request body into a TutorRequest, or an error message. */
export function parseTutorRequest(body: unknown): TutorRequest | string {
  if (!body || typeof body !== "object") return "Invalid request.";
  const data = body as Record<string, unknown>;

  const lesson = typeof data.lessonId === "string" ? getLesson(data.lessonId) : undefined;
  if (!lesson) return "Unknown lesson.";
  const action = ACTIONS.find((a) => a === data.action);
  if (!action) return "Unknown action.";
  const level = data.level === "new" || data.level === "confident" ? data.level : "some";

  const language = data.language === "Nederlands" ? "Nederlands" : "English";

  if (!Array.isArray(data.messages)) return "Messages are missing.";
  const messages: ChatMessage[] = [];
  for (const raw of data.messages.slice(-MAX_HISTORY)) {
    const m = raw as Partial<ChatMessage> | null;
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return "Invalid message.";
    const limit = m.role === "user" ? MAX_MESSAGE : 6000;
    const content = m.content.trim().slice(0, limit);
    if (!content) continue;
    const previous = messages.at(-1);
    if (previous?.role === m.role) previous.content = `${previous.content}\n\n${content}`.slice(-6000);
    else messages.push({ role: m.role, content });
  }
  while (messages[0]?.role === "assistant") messages.shift();
  if (messages.at(-1)?.role !== "user") return "Write a message first.";

  const section = lesson.sections.find((s) => s.id === data.sectionId);
  const questionId =
    section && "questions" in section ? section.questions.find((q) => q.id === data.questionId)?.id : undefined;

  const g = data.graph as { a?: unknown; b?: unknown } | undefined;
  const graph =
    g && typeof g.a === "number" && typeof g.b === "number" && g.a > 0 && g.a <= 1000 && g.b > 0 && g.b <= 10
      ? { a: g.a, b: g.b }
      : undefined;

  const misconceptions = Array.isArray(data.misconceptions)
    ? Object.keys(lesson.misconceptions).filter((id) => (data.misconceptions as unknown[]).includes(id))
    : [];

  return { action, level, language, lesson, section, questionId, graph, misconceptions, messages };
}
