import Link from "next/link";
import { serverI18n } from "@/lib/locale";

export default async function NotFound() {
  const { t } = await serverI18n();
  return (
    <div className="page">
      <h1>{t("That page doesn’t exist")}</h1>
      <p>{t("The link may be old or mistyped.")}</p>
      <Link className="button" href="/dashboard">
        {t("Go to your dashboard")}
      </Link>
    </div>
  );
}
