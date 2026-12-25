import type { Metadata } from "next";
import { serverI18n } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await serverI18n();
  return { title: t("Privacy overview"), robots: { index: false, follow: false } };
}

export default async function PrivacyPage() {
  const { t } = await serverI18n();
  return (
    <article className="page info-page">
      <p className="eyebrow">{t("Product transparency")}</p>
      <h1>{t("Privacy overview")}</h1>
      <p className="policy-notice">{t("This is an early-stage product summary, not a complete or legally reviewed privacy notice. A privacy and safeguarding review is required before public launch. Please do not enter sensitive personal information.")}</p>

      <section className="info-section">
        <h2>{t("Account information")}</h2>
        <p>{t("An account uses an email address and a password hash. Generated courses and synced lesson progress are associated with that account. Session cookies are protected from JavaScript; only a hash of each session token is stored, and sessions expire after 30 days.")}</p>
      </section>
      <section className="info-section">
        <h2>{t("This browser")}</h2>
        <p>{t("Courses and lesson progress can be saved in this browser without an account. The interface-language preference is stored in a cookie; theme and tutor-reply-language preferences use browser storage.")}</p>
      </section>
      <section className="info-section">
        <h2>{t("AI processing")}</h2>
        <p>{t("When live AI is configured, course requests and tutor messages with relevant lesson context are sent from the server to Anthropic for processing. The demo uses fixed sample content instead. AI-generated explanations can be inaccurate; verify important information and avoid sharing personal or sensitive details.")}</p>
      </section>
      <section className="info-section">
        <h2>{t("Deletion and availability")}</h2>
        <p>{t("You can request account deletion from the account page by confirming your password. It removes the account and associated server data and clears this browser's Plotline course and progress copy. The current Render configuration does not include durable storage, so account data may be lost after a restart or deployment.")}</p>
      </section>
      <section className="info-section">
        <h2>{t("Children and public use")}</h2>
        <p>{t("Age checks, parental consent and a complete privacy program are not implemented. Plotline is not ready for unsupervised use by minors or as a public production service.")}</p>
      </section>
    </article>
  );
}
