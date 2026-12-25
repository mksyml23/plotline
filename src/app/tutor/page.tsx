import { localize } from "@/content/localize";
import type { Metadata } from "next";
import { serverI18n } from "@/lib/locale";
import Link from "next/link";
import { TutorChat } from "@/components/TutorChat";
import { lessons } from "@/content/catalog";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await serverI18n()).t("Tutor"), robots: { index: false, follow: false } };
}

export default async function Page() {
  const { t, locale } = await serverI18n();
  const lesson = localize(lessons["exponential-growth"], locale);
  return (
    <div className="page">
      <h1>{t("Tutor")}</h1>
      <p>
        {t("Questions about {title}. For help with a particular step, open the tutor from inside the lesson.", { title: lesson.title })}{" "}
        <Link href={`/lessons/${lesson.id}`}>{t("Open the lesson")}</Link>
      </p>
      <div className="tutor-page">
        <TutorChat lesson={lesson} />
      </div>
    </div>
  );
}
