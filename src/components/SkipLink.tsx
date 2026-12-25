"use client";

import { useI18n } from "@/lib/i18n";

/** Moves focus without touching the URL hash, which lessons use for the current step. */
export function SkipLink() {
  const { t } = useI18n();
  return (
    <a
      className="skip"
      href="#main"
      onClick={(e) => {
        e.preventDefault();
        document.getElementById("main")?.focus();
      }}
    >
      {t("Skip to content")}
    </a>
  );
}
