"use client";

import { localize } from "@/content/localize";
import Link from "next/link";
import { useState } from "react";
import { lessons, subjects } from "@/content/catalog";
import { lessonStatus } from "@/lib/progress";
import { useProgress } from "@/lib/useProgress";
import { useI18n } from "@/lib/i18n";
import { ProgressBar } from "./Dashboard";

export function ProgressOverview() {
  const { progress, reset, sync } = useProgress();
  const { t, locale } = useI18n();
  const [confirming, setConfirming] = useState(false);
  if (!progress) return <p className="loading">{t("Loading your progress…")}</p>;

  const any = Object.keys(progress.lessons).length > 0;

  return (
    <>
      <h2>{t("Topics")}</h2>
      <ul className="ruled">
        {localize(subjects[0], locale).topics.map((topic) => {
          const lesson = topic.lessonId ? lessons[topic.lessonId] : undefined;
          const s = lesson && lessonStatus(lesson, progress.lessons[lesson.id]);
          return (
            <li key={topic.id}>
              <div className="row">
                <Link href={`/subjects/mathematics/${topic.id}`}>{topic.title}</Link>
                <span>{s ? `${s.percent}%` : t("No lesson yet")}</span>
              </div>
              {s && <ProgressBar percent={s.percent} label={t("{title} progress", { title: topic.title })} />}
            </li>
          );
        })}
      </ul>

      {Object.values(localize(lessons, locale)).map((lesson) => {
        const lp = progress.lessons[lesson.id];
        const questions = lesson.sections.flatMap((s) => (s.kind === "practice" ? s.questions : []));
        return (
          <section key={lesson.id}>
            <h2>{t("Practice by skill")}</h2>
            <ul className="ruled">
              {Object.entries(lesson.skills).map(([skill, label]) => {
                const mine = questions.filter((q) => q.skill === skill);
                if (!mine.length) return null;
                const solved = mine.filter((q) => lp?.questions[q.id]?.solved).length;
                return (
                  <li key={skill}>
                    <div className="row">
                      <span>{label}</span>
                      <span>
                        {t("{done} of {total} solved", { done: solved, total: mine.length })}
                      </span>
                    </div>
                    <ProgressBar percent={Math.round((solved / mine.length) * 100)} label={label} />
                  </li>
                );
              })}
            </ul>

            <h2>{t("Misunderstandings spotted")}</h2>
            {Object.keys(lp?.misconceptions ?? {}).length === 0 ? (
              <p>{t("None so far. When an answer matches a common mix-up, it appears here with an explanation.")}</p>
            ) : (
              <ul className="ruled">
                {Object.entries(lp!.misconceptions).map(([id, count]) =>
                  lesson.misconceptions[id] ? (
                    <li key={id}>
                      <div className="row">
                        <strong>{lesson.misconceptions[id].label}</strong>
                        <span>{count === 1 ? t("once") : t("{n} times", { n: count })}</span>
                      </div>
                      <p>{lesson.misconceptions[id].remedy}</p>
                    </li>
                  ) : null,
                )}
              </ul>
            )}
          </section>
        );
      })}

      <section>
        <h2>{t("Your data")}</h2>
        <p>
          {sync.status === "synced" ? t("Lesson progress is saved to your account ({email}) and in this browser.", { email: sync.email! })
            : sync.status === "error" && sync.reason === "expired" ? t("Your account session expired. Progress is saved in this browser; log in again to sync.")
            : sync.status === "error" ? t("Couldn't sync with your account. Progress is saved in this browser.")
            : t("Progress is saved only in this browser. Log in to sync it across devices.")}
        </p>
        {sync.status === "error" && sync.reason === "expired" && <Link href="/account">{t("Log in")}</Link>}
        {confirming && sync.status !== "local" && <p>{t("This also erases lesson progress saved to your account.")}</p>}
        {confirming ? (
          <div className="question-actions">
            <button
              type="button"
              className="button danger"
              onClick={() => {
                reset();
                setConfirming(false);
              }}
            >
              {t("Yes, erase it")}
            </button>
            <button type="button" className="button secondary" onClick={() => setConfirming(false)}>
              {t("Keep it")}
            </button>
          </div>
        ) : (
          <button type="button" className="button secondary" disabled={!any} onClick={() => setConfirming(true)}>
            {t("Erase progress")}
          </button>
        )}
      </section>
    </>
  );
}
