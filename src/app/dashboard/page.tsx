import type { Metadata } from "next";
import { serverI18n } from "@/lib/locale";
import { Dashboard } from "@/components/Dashboard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await serverI18n()).t("Dashboard") };
}

export default async function Page() {
  const { t } = await serverI18n();
  return (
    <div className="page">
      <h1>{t("Your dashboard")}</h1>
      <Dashboard />
    </div>
  );
}
