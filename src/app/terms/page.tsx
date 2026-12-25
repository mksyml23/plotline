import type { Metadata } from "next";
import { serverI18n } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await serverI18n();
  return { title: t("Terms status"), robots: { index: false, follow: false } };
}

export default async function TermsPage() {
  const { t } = await serverI18n();
  return (
    <article className="page info-page">
      <p className="eyebrow">{t("Product transparency")}</p>
      <h1>{t("Terms status")}</h1>
      <p className="policy-notice">{t("Formal terms of service have not been published or legally reviewed. This page is a status notice, not a contract.")}</p>
      <section className="info-section">
        <h2>{t("Learning content")}</h2>
        <p>{t("AI-generated explanations, examples and assessments may contain errors. Check important information against reliable sources. Plotline should not be used for formal grading or as a substitute for professional advice.")}</p>
      </section>
      <section className="info-section">
        <h2>{t("Before public launch")}</h2>
        <p>{t("A reviewed terms document, privacy notice, child-safety requirements, reliable data storage and support contact must be configured before opening Plotline to the public.")}</p>
      </section>
    </article>
  );
}
