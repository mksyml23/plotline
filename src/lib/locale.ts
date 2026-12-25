import { cookies } from "next/headers";
import { LANGUAGES, translate } from "./messages";

export async function serverI18n() {
  const saved = (await cookies()).get("plotline.locale")?.value ?? "";
  const locale = Object.hasOwn(LANGUAGES, saved) ? saved : "en";
  return { locale, t: (text: string, vars?: Record<string, string | number>) => translate(locale, text, vars) };
}
