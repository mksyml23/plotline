"use client";

import { createContext, createElement, useContext } from "react";
import { useRouter } from "next/navigation";
import { translate } from "./messages";

const Locale = createContext("en");

export const LocaleProvider = ({ locale, children }: { locale: string; children: React.ReactNode }) =>
  createElement(Locale.Provider, { value: locale }, children);

export function useI18n() {
  const locale = useContext(Locale);
  return { locale, t: (text: string, vars?: Record<string, string | number>) => translate(locale, text, vars) };
}

/** The cookie lets the server render the right language first, so nothing flickers. */
export function useSetLocale() {
  const router = useRouter();
  return (next: string) => {
    document.cookie = `plotline.locale=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    router.refresh();
  };
}
