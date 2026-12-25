"use client";

import { localize } from "@/content/localize";
import Link from "next/link";
import { lessons } from "@/content/catalog";
import { lessonStatus } from "@/lib/progress";
import { useI18n } from "@/lib/i18n";
import { useProgress } from "@/lib/useProgress";

export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div className="progress" role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Dashboard() {
  const { progress } = useProgress();
  const { t, locale } = useI18n();
  if (!progress) return <p className="loading">{t("Loading your progress…")}</p>;

  return (
    <>
      {Object.values(localize(lessons, locale)).map((lesson) => {
        const lp = progress.lessons[lesson.id];
        const s = lessonStatus(lesson, lp);
        const resume = lesson.sections.find((x) => x.id === lp?.lastSection) ?? lesson.sections[0];
        const mistakes = Object.keys(lp?.misconceptions ?? {}).filter((id) => lesson.misconceptions[id]);
        return (
          <div key={lesson.id}>
            <section className="continue">
              <div>
                <h2>{s.started ? t("Continue {title}", { title: lesson.title }) : t("Start with {title}", { title: lesson.title })}</h2>
                <p>{s.started ? t("You were on “{title}”.", { title: resume.title }) : `${lesson.summary} ${t("About {n} minutes.", { n: lesson.minutes })}`}</p>
              </div>
              <Link className="button" href={`/lessons/${lesson.id}#${resume.id}`}>
                {s.started ? t("Continue lesson") : t("Start lesson")}
              </Link>
              <ProgressBar percent={s.percent} label={t("{title} progress", { title: lesson.title })} />
              <p className="note">{t("{n}% complete", { n: s.percent })}</p>
            </section>

            <dl className="stats">
              <div>
                <dt>{t("Steps completed")}</dt>
                <dd>
                  {t("{done} of {total}", { done: s.done.length, total: lesson.sections.length })}
                </dd>
              </div>
              <div>
                <dt>{t("Practice solved")}</dt>
                <dd>
                  {t("{done} of {total}", { done: s.solved, total: s.practiceTotal })}
                </dd>
              </div>
              <div>
                <dt>{t("Best knowledge check")}</dt>
                <dd>{lp?.check ? t("{done} of {total}", { done: lp.check.best, total: lp.check.total }) : t("Not taken")}</dd>
              </div>
            </dl>

            {mistakes.length > 0 && (
              <section>
                <h2>{t("Worth another look")}</h2>
                <ul className="ruled">
                  {mistakes.map((id) => (
                    <li key={id}>
                      <strong>{lesson.misconceptions[id].label}</strong>
                      <p>{lesson.misconceptions[id].remedy}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        );
      })}
    </>
  );
}
