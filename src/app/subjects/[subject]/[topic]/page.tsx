import { serverI18n } from "@/lib/locale";
import { localize } from "@/content/localize";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Glyph } from "@/components/TopicList";
import { getLesson, getTopic, subjects } from "@/content/catalog";

type Props = { params: Promise<{ subject: string; topic: string }> };

export const dynamicParams = false;
export const generateStaticParams = () =>
  subjects.flatMap((s) => s.topics.map((t) => ({ subject: s.id, topic: t.id })));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subject, topic } = await params;
  return { title: localize(getTopic(subject, topic), (await serverI18n()).locale)?.title };
}

export default async function Page({ params }: Props) {
  const { subject, topic: topicId } = await params;
  const source = getTopic(subject, topicId);
  if (!source) notFound();
  const { t, locale } = await serverI18n();
  const topic = localize(source, locale);
  const lesson = localize(topic.lessonId ? getLesson(topic.lessonId) : undefined, locale);

  return (
    <div className="page">
      <p className="crumbs">
        <Link href={`/subjects/${subject}`}>{t("All mathematics topics")}</Link>
      </p>
      <div className="topic-head">
        <Glyph name={topic.glyph} />
        <div>
          <h1>{topic.title}</h1>
          <p>{topic.summary}</p>
        </div>
      </div>

      <h2>{lesson ? t("What you'll be able to do") : t("Planned for this topic")}</h2>
      <ul className="ruled">
        {topic.outcomes.map((o) => (
          <li key={o}>{o}</li>
        ))}
      </ul>

      {lesson ? (
        <>
          <h2>{t("Lesson steps")}</h2>
          <ol className="ruled numbered">
            {lesson.sections.map((s) => (
              <li key={s.id}>
                <Link href={`/lessons/${lesson.id}#${s.id}`}>{s.title}</Link>
              </li>
            ))}
          </ol>
          <Link className="button" href={`/lessons/${lesson.id}`}>
            {t("Start lesson ({n} minutes)", { n: lesson.minutes })}
          </Link>
        </>
      ) : (
        <div className="key">
          <p>{t("This lesson hasn’t been written yet, so there is nothing to practise here.")}</p>
          <Link className="button" href="/subjects/mathematics/exponential-growth">
            {t("Go to exponential growth")}
          </Link>
        </div>
      )}
    </div>
  );
}
