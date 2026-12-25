import type { Metadata } from "next";
import { serverI18n } from "@/lib/locale";
import { ProgressOverview } from "@/components/ProgressOverview";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await serverI18n()).t("Progress"), robots: { index: false, follow: false } };
}

export default async function Page() {
  const { t } = await serverI18n();
  return (
    <div className="page">
      <h1>{t("Your progress")}</h1>
      <ProgressOverview />
    </div>
  );
}
