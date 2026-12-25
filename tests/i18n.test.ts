import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildPrompt } from "../src/lib/course";
import { buildSystemPrompt } from "../src/lib/tutor/prompt";
import { parseTutorRequest } from "../src/lib/tutor/validate";
import { MESSAGES, translate } from "../src/lib/messages";
import { BRAND } from "../src/lib/brand";

const files = [
  "app/create/page.tsx", "app/account/page.tsx", "app/account/layout.tsx", "app/create/layout.tsx",
  "components/Chrome.tsx", "components/Footer.tsx", "components/CourseCard.tsx",
  "app/api/course/route.ts", "app/api/account/route.ts", "app/layout.tsx", "app/page.tsx", "app/not-found.tsx",
  "app/dashboard/page.tsx", "app/progress/page.tsx", "app/tutor/page.tsx", "app/contact/page.tsx", "app/privacy/page.tsx", "app/terms/page.tsx",
  "components/Dashboard.tsx", "components/SkipLink.tsx", "components/TutorChat.tsx", "components/ProgressOverview.tsx",
  "app/api/tutor/route.ts", "lib/tutor/validate.ts", "components/LessonPlayer.tsx", "components/QuestionCard.tsx",
  "components/KnowledgeCheck.tsx", "lib/answers.ts", "viz/AddVsMultiply.tsx", "viz/DoublingTime.tsx",
  "viz/ExponentialExplorer.tsx", "viz/GrowthFactor.tsx", "viz/registry.tsx",
];
const dynamicStrings = [
  BRAND.tagline, "Interactive lessons and AI-assisted courses, built around how you learn.", "My learning", "Explore", "Create a course", "Progress", "Account", "Dashboard", "Maths",
  "A more personal way to learn",
  "Choose a question", "Start with a topic you care about and choose the level and language that suit you.",
  "Build a learning path", "Get a structured outline with clear objectives, short lessons, examples and checks.",
  "Learn by doing", "Read, explore, practise and ask for another explanation when you need one.",
  "See what stuck", "Keep your lesson progress here or sync it to an account across your devices.",
  "Courses shaped around you", "Choose a topic, audience, difficulty, course language and learning style before creating a course.", "Explore course creation",
  "Lessons that invite you in", "Try a live graph, reveal worked examples step by step and practise with feedback in the built-in lesson.", "Try an interactive lesson",
  "A tutor with lesson context", "Ask for a hint or a different explanation, with the current lesson and your recent mix-ups in context.", "Meet the tutor",
  "Progress that stays yours", "Review completed lesson steps, practice and knowledge checks. Progress stays in this browser unless you sign in.", "See progress tracking",
  "Continue course", "Open course", "Review", "Open", "Your courses could not be loaded. Try again.",
  "Your courses could not be synced. Reload to try again.", "Saved courses could not be read.",
  "Saved in this browser, but not to your account.", "Create your course", "Course language", "Difficulty",
  "Who it is for", "Learning style", "Length", "Learning goals", "What you already know",
  "Beginner", "Intermediate", "Advanced", "Curious learner", "School student", "Secondary student",
  "University student", "Professional", "Balanced", "Example first", "Practice heavy", "Step by step",
  "AI-generated. Check important facts.", "Demo sample",
  "AI-generated material can be wrong. Check important facts. When live AI is unavailable, Plotline shows a labelled sample course instead.",
];

describe("translations", () => {
  it("has Dutch for every translated string and API error", () => {
    const used = files.flatMap((f) => [...readFileSync(`src/${f}`, "utf8").matchAll(/\b(?:t\(|fail\(|return )\s*"([^"]+)"/g)].map((m) => m[1]));
    expect([...used, ...dynamicStrings].filter((s) => !(s in MESSAGES.nl))).toEqual([]);
  });
  it("keeps the same placeholders in both languages", () => {
    const names = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    expect(Object.entries(MESSAGES.nl).filter(([en, nl]) => names(en) !== names(nl))).toEqual([]);
  });
  it("keeps the course language separate from the interface", () => {
    const prompt = buildPrompt({ topic: "t", level: "", audience: "", language: "Nederlands", goals: "", priorKnowledge: "basis", length: "", style: "" });
    expect(prompt).toContain("Write all content in Nederlands");
    expect(prompt).toContain('"priorKnowledge":"basis"');
  });
  it("leaves no plain English text in translated screens", () => {
    const text = files.filter((f) => f.endsWith(".tsx")).flatMap((f) =>
      [...readFileSync(`src/${f}`, "utf8").matchAll(/(?<![=-])>\s*([A-Z][A-Za-z ,.'’]{3,}?)\s*</g)].map((m) => `${f}: ${m[1]}`));
    expect(text.filter((s) => !/: (Plotline|English|Nederlands)$/.test(s))).toEqual([]);
  });
  it("tells the tutor which language to reply in", () => {
    const parsed = parseTutorRequest({ lessonId: "exponential-growth", action: "ask", language: "Nederlands", messages: [{ role: "user", content: "hi" }] });
    expect(typeof parsed === "string" ? parsed : buildSystemPrompt(parsed)).toContain("Reply in Nederlands");
  });
  it("fills variables and falls back to English", () => {
    expect(translate("nl", "{done} of {total} complete", { done: 1, total: 4 })).toBe("1 van 4 voltooid");
    expect(translate("fr", "Log in")).toBe("Log in");
  });
});
