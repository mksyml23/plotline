import Link from "next/link";
import type { Metadata } from "next";
import { serverI18n } from "@/lib/locale";
import { Dashboard } from "@/components/Dashboard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await serverI18n()).t("Dashboard"), robots: { index: false, follow: false } };
}

export default async function Page() {
  const { t } = await serverI18n();
  return (
    <div className="page dashboard-page">
      <div className="dashboard-intro">
        <div>
          <p className="eyebrow">{t("Your learning, in one place")}</p>
          <h1>{t("My learning")}</h1>
          <p>{t("Pick up where you left off, or start with a new question.")}</p>
        </div>
        <Link className="button" href="/create">{t("Create a course")}</Link>
      </div>
      <Dashboard />
    </div>
  );
}
