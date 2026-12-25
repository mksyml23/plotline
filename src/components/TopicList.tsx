"use client";

import { useI18n } from "@/lib/i18n";
import { localize } from "@/content/localize";
import Link from "next/link";
import type { Subject, Topic } from "@/content/types";

const GLYPHS: Record<Topic["glyph"], string> = {
  line: "M6 38L42 10",
  curve: "M6 36C16 4 30 4 42 30",
  exponential: "M6 40C26 39 36 30 40 8",
  percent: "M10 38L38 10M15 10a5 5 0 100 10a5 5 0 100-10M33 28a5 5 0 100 10a5 5 0 100-10",
  algebra: "M8 12L26 36M26 12L8 36M32 20h12M32 28h12",
};

export function Glyph({ name }: { name: Topic["glyph"] }) {
  return (
    <svg className="glyph" viewBox="0 0 48 48" aria-hidden="true">
      <path d={GLYPHS[name]} />
    </svg>
  );
}

export function TopicList({ subject: source }: { subject: Subject }) {
  const { t: tr, locale } = useI18n();
  const subject = localize(source, locale);
  return (
    <ul className="topics">
      {subject.topics.map((t) => (
        <li key={t.id} className={t.lessonId ? "ready" : "planned"}>
          <Link href={`/subjects/${subject.id}/${t.id}`}>
            <Glyph name={t.glyph} />
            <span className="topic-text">
              <span className="topic-title">{t.title}</span>
              <span className="topic-summary">{t.summary}</span>
            </span>
            <span className="status">{t.lessonId ? tr("Lesson ready") : tr("Not written yet")}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
