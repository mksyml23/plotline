"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n, useSetLocale } from "@/lib/i18n";
import { LANGUAGES } from "@/lib/messages";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/subjects/mathematics", label: "Maths", match: ["/subjects", "/lessons"] },
  { href: "/create", label: "Create" },
  { href: "/account", label: "Account" },
  { href: "/tutor", label: "Tutor" },
  { href: "/progress", label: "Progress" },
];

export function Logo() {
  return (
    <Link href="/" className="logo">
      <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
        <path d="M3 23C13 22 20 17 24 4" />
        <path className="step" d="M11 21.500H18V16.500" />
      </svg>
      Plotline
    </Link>
  );
}

function toggleTheme() {
  const root = document.documentElement;
  const dark = root.dataset.theme
    ? root.dataset.theme === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
  try {
    localStorage.setItem("plotline.theme", root.dataset.theme);
  } catch {
    // Preference just won't persist.
  }
}

export function Header() {
  const path = usePathname();
  const setLocale = useSetLocale();
  const { locale, t } = useI18n();
  return (
    <header className="header">
      <Logo />
      <nav aria-label="Main">
        {LINKS.map((l) => {
          const current = (l.match ?? [l.href]).some((m) => path.startsWith(m));
          return (
            <Link key={l.href} href={l.href} aria-current={current ? "page" : undefined}>
              {t(l.label)}
            </Link>
          );
        })}
      </nav>
      <select aria-label={t("Interface language")} value={locale} onChange={(e) => setLocale(e.target.value)}>
        {Object.entries(LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </select>
      <button type="button" className="theme" onClick={toggleTheme} aria-label={t("Switch between light and dark")}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 4a8 8 0 0 1 0 16z" />
        </svg>
      </button>
    </header>
  );
}
