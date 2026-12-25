import type { Question } from "@/content/types";

export type ParsedNumber =
  | { ok: true; value: number }
  | { ok: false; reason: "empty" | "invalid" | "ambiguous" };

/**
 * Accepts "1.5", "1,5", "€ 927.42", "1,234.50" and "70%".
 * "1,125" is rejected as ambiguous: it means different numbers in different countries.
 */
export function parseNumber(input: string): ParsedNumber {
  let s = input.trim().replace(/[€$£\s]/g, "").replace(/−/g, "-");
  // "70%" means 0.7.
  const percent = s.endsWith("%");
  if (percent) s = s.slice(0, -1);
  if (!s) return { ok: false, reason: "empty" };

  if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s)) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (s.includes(",") && s.includes(".")) {
    if (!/^-?\d{1,3}(,\d{3})+\.\d+$/.test(s)) return { ok: false, reason: "invalid" };
    s = s.replace(/,/g, "");
  } else if (s.includes(",")) {
    if (/^-?[1-9]\d{0,2},\d{3}$/.test(s)) return { ok: false, reason: "ambiguous" };
    if (/^-?[1-9]\d{0,2}(,\d{3}){2,}$/.test(s)) s = s.replace(/,/g, "");
    else s = s.replace(",", ".");
  }

  if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(s)) return { ok: false, reason: "invalid" };
  return { ok: true, value: percent ? Number(s) / 100 : Number(s) };
}

export interface Verdict {
  correct: boolean;
  feedback: string;
  /** Set when the wrong answer matches a known misunderstanding. */
  misconception?: string;
}

const close = (a: number, b: number, tolerance: number) => Math.abs(a - b) <= tolerance + 1e-9;

export function checkAnswer(question: Question, response: string): Verdict {
  if (question.kind === "choice") {
    const option = question.options.find((o) => o.id === response);
    if (!option) return { correct: false, feedback: "Choose one of the options." };
    if (option.id === question.answer) return { correct: true, feedback: "Correct." };
    return {
      correct: false,
      feedback: option.feedback ?? "Not quite.",
      misconception: option.misconception,
    };
  }

  const parsed = parseNumber(response);
  if (!parsed.ok) {
    const feedback = {
      empty: "Type a number first.",
      invalid: "That isn't a number I can read. Try something like 12.5.",
      ambiguous: "Is that comma a decimal point? Type 1.125 or 1125 to make it clear.",
    }[parsed.reason];
    return { correct: false, feedback };
  }

  const tolerance = question.tolerance ?? 0;
  if (close(parsed.value, question.answer, tolerance)) {
    return { correct: true, feedback: "Correct." };
  }
  const slip = question.slips?.find((s) => close(parsed.value, s.value, s.tolerance ?? 0.001));
  return slip
    ? { correct: false, feedback: slip.feedback, misconception: slip.misconception }
    : { correct: false, feedback: "Not quite. Check your working, or take a hint." };
}

/** True when the input could be read at all, so it should count as an attempt. */
export function isAttempt(question: Question, response: string): boolean {
  return question.kind === "choice"
    ? question.options.some((o) => o.id === response)
    : parseNumber(response).ok;
}
