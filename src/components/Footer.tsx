"use client";

import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { useI18n } from "@/lib/i18n";
import { Logo } from "./Chrome";

export function Footer() {
  const { t } = useI18n();

  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Logo />
          <p className="footer-tagline">{t(BRAND.tagline)}</p>
          <p className="note">{t("Interactive lessons and AI-assisted courses, built around how you learn.")}</p>
        </div>
        <nav className="footer-links" aria-label={t("Explore Plotline")}>
          <h2>{t("Explore")}</h2>
          <Link href="/#how-it-works">{t("How it works")}</Link>
          <Link href="/subjects/mathematics">{t("Mathematics")}</Link>
          <Link href="/create">{t("Create a course")}</Link>
          <Link href="/dashboard">{t("My learning")}</Link>
        </nav>
        <nav className="footer-links" aria-label={t("About and support")}>
          <h2>{t("About and support")}</h2>
          <Link href="/#about">{t("About Plotline")}</Link>
          <Link href="/contact">{t("Contact")}</Link>
          <Link href="/privacy">{t("Privacy")}</Link>
          <Link href="/terms">{t("Terms")}</Link>
          <Link href="/account">{t("Your account")}</Link>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} {BRAND.name}</span>
        <span>{t("An early-stage learning product. Privacy and terms are not yet legally reviewed.")}</span>
      </div>
    </footer>
  );
}
