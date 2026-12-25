"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { localize } from "@/content/localize";
import { lessons } from "@/content/catalog";
import { lessonStatus } from "@/lib/progress";
import { useI18n } from "@/lib/i18n";
import { useProgress } from "@/lib/useProgress";
import { getLocalCourses, loadCourses } from "@/lib/sync";
import type { Course } from "@/lib/course";
import { CourseCard } from "./CourseCard";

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
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [courseError, setCourseError] = useState("");

  const refreshCourses = useCallback(async () => {
    setCourseError("");
    let browserCourses: Course[] = [];
    try {
      browserCourses = getLocalCourses();
      setCourses(browserCourses);
    } catch {
      setCourses([]);
      setCourseError("Saved courses could not be read.");
    }
    try {
      setCourses(await loadCourses());
      setCourseError("");
    } catch {
      setCourses(browserCourses);
      setCourseError(browserCourses.length ? "Couldn't refresh your courses; showing this browser's saved copy." : "Your courses could not be synced. Reload to try again.");
    }
  }, []);

  useEffect(() => { void refreshCourses(); }, [refreshCourses]);

  const lesson = Object.values(localize(lessons, locale))[0];
  const lessonProgress = progress?.lessons[lesson.id];
  const status = lessonStatus(lesson, lessonProgress);
  const completedSections = status.done.length;
  const solved = Object.values(lessonProgress?.questions ?? {}).filter((question) => question.solved).length;

  return (
    <div className="dashboard-grid">
      <div className="dashboard-main">
        <section className="section-card">
          <div className="section-card-heading">
            <div>
              <p className="eyebrow">{t("Your library")}</p>
              <h2>{t("Your courses")}</h2>
            </div>
            <Link className="text-link" href="/create">{t("View course library")}</Link>
          </div>
          {courses === null ? (
            <p className="loading" role="status">{t("Loading your courses…")}</p>
          ) : courseError ? (
            <div className="inline-error" role="alert">{t(courseError)} <button type="button" className="button secondary" onClick={() => void refreshCourses()}>{t("Try again")}</button></div>
          ) : null}
          {courses !== null && courses.length > 0 && (
            <ul className="course-list">
              {courses.slice(0, 3).map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  href={`/create?course=${encodeURIComponent(course.id)}`}
                  actionLabel={course.done.length ? "Continue course" : "Open course"}
                />
              ))}
            </ul>
          )}
          {courses !== null && courses.length === 0 && (
            <div className="empty-state">
              <h3>{t(courseError ? "No course copy is available right now." : "Your next idea can be a course.")}</h3>
              <p>{t(courseError ? "Try again when your account is reachable, or start a new course from a topic you care about." : "There are no saved courses yet. Pick a topic and Plotline will keep your course here in this browser or in your account.")}</p>
              <Link className="button" href="/create">{t("Create your first course")}<span aria-hidden="true">→</span></Link>
            </div>
          )}
        </section>

        <section className="section-card featured-lesson">
          <div className="section-card-heading">
            <div>
              <p className="eyebrow">{t("Built-in lesson")}</p>
              <h2>{t("Continue learning")}</h2>
            </div>
            <span className="preview-index" aria-label={t("One complete lesson")}>01</span>
          </div>
          <p dir="auto">{lesson.summary}</p>
          {progress ? (
            <>
              <ProgressBar percent={status.percent} label={t("{title} progress", { title: lesson.title })} />
              <div className="course-card-meta">
                <span>{t("{n}% complete", { n: new Intl.NumberFormat(locale).format(status.percent) })}</span>
                <span>{t("{done} of {total} steps", { done: completedSections, total: lesson.sections.length })}</span>
              </div>
            </>
          ) : <p className="loading" role="status">{t("Loading your progress…")}</p>}
          <Link className="course-card-action" href={`/lessons/${lesson.id}${lessonProgress?.lastSection ? `#${lessonProgress.lastSection}` : ""}`}>
            {status.started ? t("Continue lesson") : t("Start lesson")}<span aria-hidden="true">→</span>
          </Link>
        </section>
      </div>

      <aside className="dashboard-aside">
        <section className="section-card">
          <p className="eyebrow">{t("A small check-in")}</p>
          <h2>{t("Your learning so far")}</h2>
          {progress ? (
            <dl className="dashboard-stats">
              <div><dt>{t("Lesson steps completed")}</dt><dd>{completedSections}<span> / {lesson.sections.length}</span></dd></div>
              <div><dt>{t("Practice questions solved")}</dt><dd>{solved}</dd></div>
              <div><dt>{t("Best knowledge check")}</dt><dd>{lessonProgress?.check ? `${lessonProgress.check.best} / ${lessonProgress.check.total}` : t("Not taken")}</dd></div>
            </dl>
          ) : <p className="loading" role="status">{t("Loading your progress…")}</p>}
          <p className="note">{t("Progress updates when you finish a step, practise or take the knowledge check.")}</p>
        </section>

        <section className="section-card">
          <p className="eyebrow">{t("Keep moving")}</p>
          <h2>{t("Quick links")}</h2>
          <nav className="dashboard-quick-links" aria-label={t("Learning shortcuts")}>
            <Link href="/create">{t("Create a course")}<span aria-hidden="true">→</span></Link>
            <Link href="/subjects/mathematics">{t("Explore mathematics")}<span aria-hidden="true">→</span></Link>
            <Link href="/progress">{t("See your progress")}<span aria-hidden="true">→</span></Link>
          </nav>
        </section>
      </aside>
    </div>
  );
}
