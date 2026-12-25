"use client";

import Link from "next/link";
import type { Course } from "@/lib/course";
import { unitKeys } from "@/lib/course";
import { useI18n } from "@/lib/i18n";

type Props = {
  course: Course;
  actionLabel: string;
} & ({ href: string; onOpen?: never } | { onOpen: () => void; href?: never });

export function CourseCard({ course, actionLabel, href, onOpen }: Props) {
  const { t, locale } = useI18n();
  const total = unitKeys(course.outline).length;
  const validKeys = new Set(unitKeys(course.outline));
  const completed = new Set(course.done.filter((key) => validKeys.has(key))).size;
  const ratio = total ? completed / total : 0;
  const percentage = new Intl.NumberFormat(locale === "nl" ? "nl-NL" : "en", {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(ratio);

  return (
    <li className="course-card">
      <div className="course-card-top">
        <div>
          <p className="eyebrow">{course.demo ? t("Demo sample") : t("AI-generated. Check important facts.")}</p>
          <h3 dir="auto">{course.outline.title}</h3>
        </div>
        <span className="course-card-mark" aria-hidden="true">↗</span>
      </div>
      <p className="course-card-description" dir="auto">{course.outline.intro || course.request.topic}</p>
      <progress value={completed} max={total} aria-label={t("{percent} complete", { percent: percentage })} />
      <div className="course-card-meta">
        <span>{t("{done} of {total} complete", { done: new Intl.NumberFormat(locale).format(completed), total: new Intl.NumberFormat(locale).format(total) })}</span>
        <span dir="auto">{course.request.language}</span>
      </div>
      {href ? (
        <Link className="course-card-action" href={href}>{t(actionLabel)}<span aria-hidden="true">→</span></Link>
      ) : (
        <button type="button" className="course-card-action" onClick={onOpen}>{t(actionLabel)}<span aria-hidden="true">→</span></button>
      )}
    </li>
  );
}
