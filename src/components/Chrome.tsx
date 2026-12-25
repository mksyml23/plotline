"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { useI18n, useSetLocale } from "@/lib/i18n";
import { LANGUAGES } from "@/lib/messages";

const LINKS = [
  { href: "/dashboard", label: "My learning" },
  { href: "/subjects/mathematics", label: "Explore", match: ["/subjects", "/lessons"] },
  { href: "/create", label: "Create a course" },
  { href: "/progress", label: "Progress" },
  { href: "/account", label: "Account" },
];

export function Logo() {
  return (
    <Link href="/" className="logo">
      <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
        <path d="M3 23C13 22 20 17 24 4" />
        <path className="step" d="M11 21.500H18V16.500" />
      </svg>
      {BRAND.name}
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
  const links = (className?: string) => (
    <nav className={className} aria-label={t("Main navigation")}>
      {LINKS.map((link) => {
        const current = (link.match ?? [link.href]).some((match) => path.startsWith(match));
        return (
          <Link key={link.href} href={link.href} aria-current={current ? "page" : undefined}>
            {t(link.label)}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <header className="header">
      <Logo />
      {links("desktop-nav")}
      <details className="mobile-navigation">
        <summary className="button secondary nav-toggle">
          <span>{t("Menu")}</span>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </summary>
        <div className="mobile-nav-panel" onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a")) event.currentTarget.closest("details")?.removeAttribute("open");
        }}>
          {links()}
        </div>
      </details>
      <div className="header-tools">
        <label className="sr-only" htmlFor="interface-language">{t("Interface language")}</label>
        <select id="interface-language" aria-label={t("Interface language")} value={locale} onChange={(e) => setLocale(e.target.value)}>
          {Object.entries(LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
        <button type="button" className="theme" onClick={toggleTheme} aria-label={t("Switch between light and dark")}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle cx="12" cy="12" r="8" />
            <path d="M12 4a8 8 0 0 1 0 16z" />
          </svg>
        </button>
      </div>
    </header>
  );
}
