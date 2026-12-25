"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type Course, type CourseRequest, type Question, isCorrect, unitKeys, unitTitle } from "@/lib/course";
import { useI18n } from "@/lib/i18n";
import { STORE, account, getLocalCourses, loadCourses } from "@/lib/sync";
import { CourseCard } from "@/components/CourseCard";

const FIELDS: [keyof CourseRequest, string, string[]][] = [
  ["level", "Difficulty", ["Beginner", "Intermediate", "Advanced"]],
  ["audience", "Who it is for", ["Curious learner", "School student", "Secondary student", "University student", "Professional"]],
  ["language", "Course language", ["English", "Nederlands", "Español", "Deutsch", "Français", "Português", "العربية", "中文", "日本語"]],
  ["length", "Length", ["Short", "Medium", "Long"]],
  ["style", "Learning style", ["Balanced", "Example first", "Practice heavy", "Step by step"]],
];

async function generate(body: object) {
  const res = await fetch("/api/course", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.data) throw new Error(json.error || "Generation failed. Try again.");
  return json;
}

function Quiz({ q, onFirst }: { q: Question; onFirst: (right: boolean) => void }) {
  const [tried, setTried] = useState(false);
  const { t } = useI18n();
  const [given, setGiven] = useState("");
  const [checked, setChecked] = useState(false);
  const [hint, setHint] = useState(false);
  const pick = (value: string) => { setGiven(value); setChecked(false); };

  return (
    <fieldset className="choices generated-question" dir="auto">
      <legend>{q.prompt}</legend>
      {q.choices.length ? q.choices.map((choice) => (
        <label key={choice} className={given === choice ? "selected" : undefined}>
          <input type="radio" checked={given === choice} onChange={() => pick(choice)} />{choice}
        </label>
      )) : (
        <label className="generated-answer">
          <span className="sr-only">{t("Your answer")}</span>
          <input aria-label={t("Your answer")} value={given} onChange={(event) => pick(event.target.value)} />
        </label>
      )}
      <div className="question-actions">
        <button type="button" className="button" disabled={!given.trim()} onClick={() => {
          setChecked(true);
          if (!tried) {
            setTried(true);
            onFirst(isCorrect(q, given));
          }
        }}>{t("Check answer")}</button>
        {q.hint && <button type="button" className="button secondary" onClick={() => setHint(true)}>{t("Show hint")}</button>}
      </div>
      {hint && <p className="generated-hint">{q.hint}</p>}
      <p className="verdict" role="status">{checked && (isCorrect(q, given) ? `${t("Correct.")} ${q.why}` : t("Not quite. Try again."))}</p>
    </fieldset>
  );
}

export default function CreatePage() {
  const { t, locale } = useI18n();
  const [courses, setCourses] = useState<Course[]>([]);
  const coursesRef = useRef<Course[]>([]);
  const [coursesReady, setCoursesReady] = useState(false);
  const [id, setId] = useState("");
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [generationStage, setGenerationStage] = useState<"outline" | "lesson">("outline");
  const [error, setError] = useState("");
  const [firsts, setFirsts] = useState<Record<number, boolean>>({});
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [languageFilter, setLanguageFilter] = useState("");

  const publishCourses = useCallback((next: Course[]) => {
    coursesRef.current = next;
    setCourses(next);
  }, []);

  useEffect(() => {
    let active = true;
    const requestedCourse = new URLSearchParams(window.location.search).get("course");
    loadCourses().then((saved) => {
      if (!active) return;
      publishCourses(saved);
      setCoursesReady(true);
      if (requestedCourse && saved.some((course) => course.id === requestedCourse)) setId(requestedCourse);
    }).catch(() => {
      if (!active) return;
      try {
        const saved = getLocalCourses();
        publishCourses(saved);
        if (requestedCourse && saved.some((course) => course.id === requestedCourse)) setId(requestedCourse);
      } catch {
        publishCourses([]);
        setError("Saved courses could not be read.");
      }
      setCoursesReady(true);
      setError((current) => current || "Your courses could not be synced. Reload to try again.");
    });
    return () => { active = false; };
  }, [publishCourses]);

  function persist(next: Course[]) {
    publishCourses(next);
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      setError("This browser could not save the course. Keep this tab open.");
    }
  }

  function save(change: (all: Course[]) => Course[]) {
    persist(change(coursesRef.current));
  }

  const patch = (courseId: string, update: (course: Course) => Course) => {
    const current = coursesRef.current;
    let changed: Course | undefined;
    const next = current.map((course) => {
      if (course.id !== courseId) return course;
      changed = update(course);
      return changed;
    });
    persist(next);
    if (changed) void push(changed);
  };

  async function push(course: Course) {
    try {
      await account({ action: "save", course });
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "";
      if (!message.startsWith("Log in")) setError("Saved in this browser, but not to your account.");
    }
  }

  async function run(task: () => Promise<void>, stage: "outline" | "lesson" = "outline") {
    if (busyRef.current) return;
    busyRef.current = true;
    setGenerationStage(stage);
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function create(form: FormData) {
    const request: CourseRequest = {
      topic: String(form.get("topic") ?? ""),
      goals: String(form.get("goals") ?? ""),
      priorKnowledge: String(form.get("priorKnowledge") ?? ""),
      level: String(form.get("level") ?? ""),
      audience: String(form.get("audience") ?? ""),
      language: String(form.get("language") ?? ""),
      length: String(form.get("length") ?? ""),
      style: String(form.get("style") ?? ""),
    };
    const { data, demo } = await generate({ request });
    const course: Course = { id: crypto.randomUUID(), request, outline: data, units: {}, done: [], demo };
    save((all) => [course, ...all]);
    void push(course);
    setId(course.id);
    setKey("");
  }

  const title = (outline: Course["outline"], unitKey: string) =>
    unitKey === "final" ? t("Final assessment") : unitKey.endsWith(".test")
      ? t("Chapter test: {title}", { title: outline.chapters[+unitKey.split(".")[0]].title })
      : unitTitle(outline, unitKey);

  const course = courses.find((saved) => saved.id === id);
  const open = (saved: Course, unitKey: string) => {
    setKey(unitKey);
    setError("");
    setFirsts({});
    if (saved.units[unitKey]) return;
    void run(async () => {
      const { data } = await generate({ request: saved.request, outline: saved.outline, key: unitKey });
      patch(saved.id, (current) => ({ ...current, units: { ...current.units, [unitKey]: data } }));
    }, "lesson");
  };

  const levels = [...new Set(courses.map((saved) => saved.request.level).filter(Boolean))].sort();
  const languages = [...new Set(courses.map((saved) => saved.request.language).filter(Boolean))].sort();
  const query = search.trim().toLocaleLowerCase(locale);
  const filtered = courses.filter((saved) => {
    const matchesText = !query || [saved.outline.title, saved.request.topic, saved.outline.intro]
      .some((value) => value.toLocaleLowerCase(locale).includes(query));
    return matchesText && (!levelFilter || saved.request.level === levelFilter) && (!languageFilter || saved.request.language === languageFilter);
  });

  const status = (
    <>
      {busy && (
        <p className="generation-status" role="status" aria-busy="true">
          <span className="spinner" aria-hidden="true" />
          {generationStage === "outline" ? t("Building your course outline…") : t("Preparing this lesson and its practice…")}
        </p>
      )}
      {error && <p className="inline-error" role="alert">{t(error)}</p>}
    </>
  );

  if (course && key) {
    const unit = course.units[key];
    const keys = unitKeys(course.outline);
    const next = keys[keys.indexOf(key) + 1];
    return (
      <div className="page generator-page course-unit">
        <button type="button" className="button secondary" disabled={busy} onClick={() => setKey("")}>← {t("Back to course")}</button>
        <p className="eyebrow">{course.outline.title}</p>
        <h1 dir="auto">{title(course.outline, key)}</h1>
        {status}
        {unit ? (
          <div className="course-unit-body" key={key} aria-busy={busy}>
            <p className="generated-explanation" dir="auto">{unit.explanation}</p>
            {unit.example && <><h2>{t("Example")}</h2><p dir="auto">{unit.example}</p></>}
            {unit.steps.length > 0 && <ol dir="auto">{unit.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>}
            {unit.questions.map((question, index) => <Quiz key={`${key}-${index}`} q={question} onFirst={(right) => {
              const all = { ...firsts, [index]: right };
              setFirsts(all);
              if (Object.keys(all).length < unit.questions.length) return;
              const score = Math.round((100 * Object.values(all).filter(Boolean).length) / unit.questions.length);
              patch(course.id, (current) => ({ ...current, scores: { ...current.scores, [key]: Math.max(score, current.scores?.[key] ?? 0) } }));
            }} />)}
            {course.scores?.[key] !== undefined && <p className="score" role="status">{t("Best first-try score: {score}%", { score: course.scores[key] })}</p>}
            <div className="pager">
              <button type="button" className="button" onClick={() => {
                patch(course.id, (current) => ({ ...current, done: [...new Set([...current.done, key])] }));
                if (next) open(course, next); else setKey("");
              }} disabled={busy}>{next ? t("Mark complete and continue") : t("Mark complete and finish")}</button>
            </div>
          </div>
        ) : !busy && <button type="button" className="button" onClick={() => open(course, key)}>{t("Try again")}</button>}
      </div>
    );
  }

  if (course) {
    const keys = unitKeys(course.outline);
    const completed = new Set(course.done.filter((doneKey) => keys.includes(doneKey))).size;
    const nextKey = keys.find((unitKey) => !course.done.includes(unitKey));
    return (
      <div className="page generator-page course-detail">
        <button type="button" className="button secondary" onClick={() => setId("")}>← {t("All my courses")}</button>
        <div className="course-detail-heading">
          <p className="eyebrow">{course.demo ? t("Demo sample") : t("AI-generated. Check important facts.")}</p>
          <h1 dir="auto">{course.outline.title}</h1>
          <p className="course-lead" dir="auto">{course.outline.intro}</p>
          <p className="note">{t("Course language")}: <span dir="auto">{course.request.language}</span> · {t("Difficulty")}: {t(course.request.level)}</p>
        </div>
        <div className="course-detail-progress">
          <div className="course-card-meta"><strong>{t("{done} of {total} complete", { done: completed, total: keys.length })}</strong><span>{new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(keys.length ? completed / keys.length : 0)}</span></div>
          <progress value={completed} max={keys.length} aria-label={t("{done} of {total} complete", { done: completed, total: keys.length })} />
        </div>
        {nextKey && <button type="button" className="button" disabled={busy} onClick={() => open(course, nextKey)}>{t("Continue learning")}<span aria-hidden="true">→</span></button>}
        {status}
        <section>
          <h2>{t("Course outline")}</h2>
          <ol className="course-outline">
            {keys.map((unitKey, index) => (
              <li key={unitKey}>
                <span className="outline-number">{String(index + 1).padStart(2, "0")}</span>
                <span dir="auto">{title(course.outline, unitKey)}{course.done.includes(unitKey) ? ` · ${t("Completed")}` : ""}</span>
                <button type="button" className="button secondary" disabled={busy} onClick={() => open(course, unitKey)}>{course.units[unitKey] ? t("Review") : t("Open")}</button>
              </li>
            ))}
          </ol>
        </section>
        <section className="section-card">
          <h2>{t("Summary")}</h2>
          <p dir="auto">{course.outline.summary}</p>
          <h3>{t("Learning objectives")}</h3>
          <ul dir="auto">{course.outline.objectives.map((objective) => <li key={objective}>{objective}</li>)}</ul>
        </section>
      </div>
    );
  }

  return (
    <div className="page generator-page">
      <div className="generator-heading">
        <p className="eyebrow">{t("Your curiosity is a good starting point")}</p>
        <h1>{t("Create a course")}</h1>
        <p>{t("Choose what you want to learn and how you want to approach it. Plotline builds a structured outline you can work through one lesson at a time.")}</p>
      </div>

      <div className="generator-layout">
        <section className="section-card">
          <form className="generator-form" aria-busy={busy} onSubmit={(event) => {
            event.preventDefault();
            if (!event.currentTarget.reportValidity()) return;
            const form = new FormData(event.currentTarget);
            void run(() => create(form));
          }}>
            <label>{t("Topic")}
              <input name="topic" required maxLength={200} placeholder={t("How vaccines work")} />
              <span>{t("Be as broad or as specific as you like.")}</span>
            </label>
            <div className="form-row">
              <label>{t("Learning objectives")}
                <input name="goals" maxLength={500} placeholder={t("Optional")} />
              </label>
              <label>{t("What you already know")}
                <input name="priorKnowledge" maxLength={500} placeholder={t("Optional")} />
              </label>
            </div>
            <div className="form-row">
              {FIELDS.slice(0, 2).map(([name, label, options]) => (
                <label key={name}>{t(label)}<select name={name}>{options.map((option) => <option key={option} value={option}>{t(option)}</option>)}</select></label>
              ))}
            </div>
            <label>{t("Course language")}
              <select name="language">{FIELDS[2][2].map((option) => <option key={option} value={option}>{t(option)}</option>)}</select>
              <span>{t("This sets the language of course content, not the interface.")}</span>
            </label>
            <div className="form-row">
              {FIELDS.slice(3).map(([name, label, options]) => (
                <label key={name}>{t(label)}<select name={name}>{options.map((option) => <option key={option} value={option}>{t(option)}</option>)}</select></label>
              ))}
            </div>
            <button type="submit" className="button" disabled={busy}>{busy ? t("Working…") : t("Create course")}<span aria-hidden="true">→</span></button>
          </form>
          {status}
        </section>

        <aside className="generator-aside">
          <section className="section-card">
            <p className="eyebrow">{t("A thoughtful starting point")}</p>
            <h2>{t("Built around your goals")}</h2>
            <ul className="generator-checklist">
              <li>{t("Start with a clear topic and learning goal.")}</li>
              <li>{t("Choose a level, audience and course language.")}</li>
              <li>{t("Move from an outline into lessons and practice.")}</li>
            </ul>
          </section>
          <p className="generator-note">{t("AI-generated material can be wrong. Check important facts. When live AI is unavailable, Plotline shows a labelled sample course instead.")}</p>
        </aside>
      </div>

      <section className="library-section">
        <div className="section-card-heading">
          <div>
            <p className="eyebrow">{t("Your learning, saved")}</p>
            <h2>{t("My courses")}</h2>
          </div>
          {coursesReady && <span className="course-count">{t("{n} courses", { n: new Intl.NumberFormat(locale).format(courses.length) })}</span>}
        </div>
        {coursesReady && courses.length > 0 && (
          <div className="course-filters">
            <label>{t("Search courses")}
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("Search titles and topics")} />
            </label>
            <label>{t("Difficulty")}
              <select value={levelFilter} onChange={(event) => setLevelFilter(event.target.value)}>
                <option value="">{t("All levels")}</option>
                {levels.map((level) => <option key={level} value={level}>{t(level)}</option>)}
              </select>
            </label>
            <label>{t("Course language")}
              <select value={languageFilter} onChange={(event) => setLanguageFilter(event.target.value)}>
                <option value="">{t("All languages")}</option>
                {languages.map((language) => <option key={language} value={language}>{t(language)}</option>)}
              </select>
            </label>
          </div>
        )}
        {coursesReady ? courses.length === 0 ? (
          <div className="empty-state">
            <h3>{t("Your first course starts with a question.")}</h3>
            <p>{t("There are no saved courses yet. Use the form above to create a learning path around a topic you care about.")}</p>
          </div>
        ) : filtered.length ? (
          <ul className="course-list">
            {filtered.map((saved) => <CourseCard key={saved.id} course={saved} actionLabel="Open course" onOpen={() => { setId(saved.id); setKey(""); setError(""); }} />)}
          </ul>
        ) : (
          <div className="empty-state">
            <h3>{t("No courses match these filters.")}</h3>
            <button type="button" className="button secondary" onClick={() => { setSearch(""); setLevelFilter(""); setLanguageFilter(""); }}>{t("Clear filters")}</button>
          </div>
        ) : <p className="loading" role="status">{t("Loading your courses…")}</p>}
      </section>
    </div>
  );
}
