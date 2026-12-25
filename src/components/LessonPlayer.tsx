"use client";

import { localize } from "@/content/localize";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Lesson, Section, WorkedExample } from "@/content/types";
import { emptyLesson, lessonStatus } from "@/lib/progress";
import { useProgress } from "@/lib/useProgress";
import { Visual } from "@/viz/registry";
import { KnowledgeCheck } from "./KnowledgeCheck";
import { QuestionCard } from "./QuestionCard";
import { useI18n } from "@/lib/i18n";
import { inline, RichText } from "./RichText";
import { TutorChat } from "./TutorChat";

// The URL hash is the source of truth for the current step, so back/forward and deep links work.
function subscribeHash(listener: () => void) {
  window.addEventListener("hashchange", listener);
  window.addEventListener("popstate", listener);
  return () => {
    window.removeEventListener("hashchange", listener);
    window.removeEventListener("popstate", listener);
  };
}
const readHash = () => window.location.hash.slice(1);

/**
 * A plain hash link creates a history entry the Next router ignores, which breaks Back.
 * pushState is patched by Next, so the entry carries the router's state.
 */
function goToStep(e: React.MouseEvent<HTMLAnchorElement>, id: string) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (window.location.hash === `#${id}`) return;
  window.history.pushState(null, "", `#${id}`);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

function Example({ example }: { example: WorkedExample }) {
  const [shown, setShown] = useState(0);
  const { t } = useI18n();
  return (
    <article className="example">
      <h3>{example.title}</h3>
      <p>{inline(example.problem)}</p>
      <ol aria-live="polite">
        {example.steps.slice(0, shown).map((s) => (
          <li key={s.title}>
            <strong>{s.title}</strong>
            <p>{inline(s.body)}</p>
          </li>
        ))}
      </ol>
      {shown < example.steps.length ? (
        <button type="button" className="button secondary" onClick={() => setShown(shown + 1)}>
          {shown === 0 ? t("Show the first step") : t("Show the next step")}
        </button>
      ) : (
        <button type="button" className="link" onClick={() => setShown(0)}>
          {t("Hide the steps")}
        </button>
      )}
    </article>
  );
}

export function LessonPlayer({ lesson: source }: { lesson: Lesson }) {
  const { progress, record } = useProgress();
  const { t, locale } = useI18n();
  const lesson = localize(source, locale);
  const hash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const lp = progress?.lessons[lesson.id] ?? emptyLesson;
  const status = lessonStatus(lesson, lp);

  const index = Math.max(0, lesson.sections.findIndex((s) => s.id === hash));
  const section: Section = lesson.sections[index];
  const [tutorOpen, setTutorOpen] = useState(false);
  const [questionId, setQuestionId] = useState<string>();
  const [graph, setGraph] = useState<{ section: string; a: number; b: number }>();
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  const ready = progress !== null;

  useEffect(() => {
    // Without a hash we are on step 1; wait for hydration so a deep link isn't recorded as step 1.
    if (!ready || (window.location.hash && window.location.hash !== `#${section.id}`)) return;
    record(lesson.id, { type: "visit", section: section.id });
  }, [ready, section.id, lesson.id, record]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [section.id]);

  useEffect(() => {
    if (!tutorOpen) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setTutorOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [tutorOpen]);

  const onGraph = useCallback(
    (s: Record<string, number>) => setGraph({ section: section.id, a: s.a, b: s.b }),
    [section.id],
  );
  const next = lesson.sections[index + 1];
  const previous = lesson.sections[index - 1];

  return (
    <div className={`lesson${tutorOpen ? " with-tutor" : ""}`}>
      <div className="lesson-main">
        <div className="lesson-head">
          <p className="crumbs">
            <Link href={`/subjects/${lesson.subjectId}/${lesson.topicId}`}>{lesson.title}</Link>
          </p>
          <button type="button" className="button secondary" aria-expanded={tutorOpen} onClick={() => setTutorOpen(!tutorOpen)}>
            {tutorOpen ? t("Close tutor") : t("Ask the tutor")}
          </button>
        </div>

        <nav className="steps" aria-label={t("Lesson steps")}>
          <ol>
            {lesson.sections.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={(e) => goToStep(e, s.id)}
                  aria-current={s.id === section.id ? "step" : undefined}
                  className={status.done.includes(s.id) ? "done" : undefined}
                  title={s.title}
                >
                  <span className="dot">{i + 1}</span>
                  <span className="sr-only">
                    {s.title}
                    {status.done.includes(s.id) ? ` ${t("(completed)")}` : ""}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <h1 ref={heading} tabIndex={-1}>
          {section.title}
        </h1>
        <p className="step-count">
          {t("Step {n} of {total}", { n: index + 1, total: lesson.sections.length })}
        </p>

        {/* Keyed so each step starts fresh and its entrance marks the change. */}
        <div key={section.id} className="section-body">
          {section.kind === "explain" &&
            section.blocks.map((block, i) => {
              if (block.kind === "visual") return <Visual key={i} spec={block.visual} onState={onGraph} />;
              if (block.kind === "formula") {
                return (
                  <div key={i} className="formula">
                    <p className="big">{inline(block.text)}</p>
                    {block.legend && (
                      <dl>
                        {block.legend.map(([symbol, meaning]) => (
                          <div key={symbol}>
                            <dt>{inline(symbol)}</dt>
                            <dd>{meaning}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                );
              }
              return (
                <div key={i} className={block.kind === "key" ? "key" : "prose"}>
                  <RichText text={block.text} />
                </div>
              );
            })}

          {section.kind === "examples" && section.examples.map((e) => <Example key={e.id} example={e} />)}

          {section.kind === "practice" && (
            <>
              <p>
                {t("{done} of {total} solved", { done: status.solved, total: status.practiceTotal })}. {t("Take as many tries as you need.")}
              </p>
              {section.questions.map((q, i) => (
                <QuestionCard
                  key={q.id}
                  question={q}
                  number={i + 1}
                  record={lp.questions[q.id]}
                  onFocus={() => setQuestionId(q.id)}
                  onAttempt={(correct, misconception, assisted) =>
                    record(lesson.id, { type: "attempt", question: q.id, correct, misconception, assisted })
                  }
                />
              ))}
            </>
          )}

          {section.kind === "check" && (
            <KnowledgeCheck
              questions={section.questions}
              passMark={section.passMark}
              best={lp.check?.best}
              onFinish={(score, misconceptions) =>
                record(lesson.id, { type: "check", score, total: section.questions.length, misconceptions })
              }
            />
          )}
        </div>

        <div className="pager">
          {previous ? (
            <a className="button secondary" href={`#${previous.id}`} onClick={(e) => goToStep(e, previous.id)}>
              {t("Back")}
            </a>
          ) : (
            <span />
          )}
          {next ? (
            <a className="button" href={`#${next.id}`} onClick={(e) => goToStep(e, next.id)}>
              {t("Next: {title}", { title: next.title })}
            </a>
          ) : (
            <Link className="button" href="/progress">
              {t("See your progress")}
            </Link>
          )}
        </div>
      </div>

      {/* Kept mounted so the conversation survives closing the panel. */}
      <aside className="tutor-panel" aria-label={t("AI tutor")} hidden={!tutorOpen}>
        <div className="panel-head">
          <h2>{t("Tutor")}</h2>
          <button type="button" className="link" onClick={() => setTutorOpen(false)}>
            {t("Close")}
          </button>
        </div>
        <TutorChat lesson={lesson} context={{
          sectionId: section.id,
          questionId,
          graph: graph?.section === section.id ? { a: graph.a, b: graph.b } : undefined,
        }} />
      </aside>
    </div>
  );
}
