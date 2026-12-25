import "server-only";
import { anthropicProvider } from "./anthropic";
import { demoProvider } from "./demo";
import type { TutorProvider } from "./types";

export function isAiEnabled() {
  return process.env.PLOTLINE_AI_ENABLED?.toLowerCase() !== "false";
}

export function getTutorProvider(): TutorProvider {
  const choice = process.env.TUTOR_PROVIDER;
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (isAiEnabled() && choice !== "demo" && key) return anthropicProvider(key);
  return demoProvider;
}
