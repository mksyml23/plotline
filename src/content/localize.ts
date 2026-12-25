import { contentNl } from "./nl";

/** Fields that hold identifiers or logic, never text a learner reads. */
const SKIP = new Set(["id", "kind", "type", "answer", "misconception", "skill", "subjectId", "topicId", "lessonId", "status", "unit", "glyph", "icon", "slug"]);

/** Returns a copy of the content with every readable string passed through `f`. */
export function mapText<T>(value: T, f: (s: string) => string, key = ""): T {
  if (typeof value === "string") return (SKIP.has(key) ? value : f(value)) as T;
  if (Array.isArray(value)) return value.map((v) => mapText(v, f, key)) as T;
  if (value && typeof value === "object")
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapText(v, f, k)])) as T;
  return value;
}

/** Built-in content only. Generated courses are never passed through here. */
export const localize = <T>(content: T, locale: string): T =>
  locale === "nl" ? mapText(content, (s) => contentNl[s] ?? s) : content;
