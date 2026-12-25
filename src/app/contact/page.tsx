import type { Metadata } from "next";
import { serverI18n } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await serverI18n();
  return { title: t("Contact status"), robots: { index: false, follow: false } };
}

export default async function ContactPage() {
  const { t } = await serverI18n();
  return (
    <article className="page info-page">
      <p className="eyebrow">{t("Product transparency")}</p>
      <h1>{t("Contact")}</h1>
      <p className="policy-notice">{t("A monitored public support address has not been configured yet. We will publish a contact channel before public launch.")}</p>
      <section className="info-section">
        <h2>{t("For now")}</h2>
        <p>{t("This build is an early product preview. Please do not submit private account details or sensitive information through an unconfigured contact channel.")}</p>
      </section>
    </article>
  );
}
