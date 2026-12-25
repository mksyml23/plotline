"use client";

import { useEffect, useState } from "react";
import { type Course, type CourseRequest, type Question, isCorrect, unitKeys, unitTitle } from "@/lib/course";
import { useI18n } from "@/lib/i18n";
import { STORE, account, loadCourses } from "@/lib/sync";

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
  const pick = (v: string) => { setGiven(v); setChecked(false); };
  return (
    <fieldset className="choices">
      <legend dir="auto">{q.prompt}</legend>
      {q.choices.length ? q.choices.map((c) => (
        <label key={c} dir="auto" className={given === c ? "selected" : undefined}>
          <input type="radio" checked={given === c} onChange={() => pick(c)} />{c}
        </label>
      )) : <input aria-label={t("Your answer")} dir="auto" value={given} onChange={(e) => pick(e.target.value)} />}
      <p>
        <button type="button" className="button" disabled={!given.trim()} onClick={() => { setChecked(true); if (!tried) { setTried(true); onFirst(isCorrect(q, given)); } }}>{t("Check answer")}</button>{" "}
        {q.hint && <button type="button" className="button secondary" onClick={() => setHint(true)}>{t("Show hint")}</button>}
      </p>
      {hint && <p dir="auto">{q.hint}</p>}
      <p role="status" dir="auto">{checked && (isCorrect(q, given) ? `${t("Correct.")} ${q.why}` : t("Not quite. Try again."))}</p>
    </fieldset>
  );
}

export default function CreatePage() {
  const { t } = useI18n();
  const [courses, setCourses] = useState<Course[]>([]);
  const [id, setId] = useState("");
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [firsts, setFirsts] = useState<Record<number, boolean>>({});

  useEffect(() => {
    // Show the browser copy first, so a failed sync never hides or overwrites it.
    try { setCourses(JSON.parse(localStorage.getItem(STORE) || "[]")); } catch { setError("Saved courses could not be read."); }
    loadCourses().then(setCourses).catch(() => setError("Your courses could not be synced. Reload to try again."));
  }, []);

  function save(change: (all: Course[]) => Course[]) {
    setCourses((all) => {
      const next = change(all);
      try { localStorage.setItem(STORE, JSON.stringify(next)); }
      catch { setError("This browser could not save the course. Keep this tab open."); }
      return next;
    });
  }
  const patch = (cid: string, f: (c: Course) => Course) => save((all) => all.map((c) => {
    if (c.id !== cid) return c;
    const next = f(c);
    push(next);
    return next;
  }));
  // A 401 only means nobody is signed in; the browser copy is already saved.
  const push = (course: Course) => account({ action: "save", course })
    .catch((e: Error) => { if (!e.message.startsWith("Log in")) setError("Saved in this browser, but not to your account."); });

  async function run(task: () => Promise<void>) {
    setBusy(true); setError("");
    try { await task(); } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong."); }
    setBusy(false);
  }

  const create = (form: FormData) => run(async () => {
    const request = Object.fromEntries(form) as unknown as CourseRequest;
    const { data, demo } = await generate({ request });
    const course: Course = { id: crypto.randomUUID(), request, outline: data, units: {}, done: [], demo };
    save((all) => [course, ...all]);
    push(course);
    setId(course.id); setKey("");
  });

  const title = (o: Course["outline"], k: string) =>
    k === "final" ? t("Final assessment") : k.endsWith(".test") ? t("Chapter test: {title}", { title: o.chapters[+k.split(".")[0]].title }) : unitTitle(o, k);
  const course = courses.find((c) => c.id === id);
  const open = (c: Course, k: string) => {
    setKey(k); setError(""); setFirsts({});
    if (c.units[k]) return;
    run(async () => {
      const { data } = await generate({ request: c.request, outline: c.outline, key: k });
      patch(c.id, (x) => ({ ...x, units: { ...x.units, [k]: data } }));
    });
  };
  const status = (
    <>
      {busy && <p role="status">{t("Writing… this can take a minute.")}</p>}
      {error && <p role="alert">{t(error)}</p>}
    </>
  );

  if (course && key) {
    const unit = course.units[key];
    const keys = unitKeys(course.outline);
    const next = keys[keys.indexOf(key) + 1];
    return (
      <div className="page">
        <button type="button" className="button secondary" onClick={() => setKey("")}>{t("Back to course")}</button>
        <h1 dir="auto">{title(course.outline, key)}</h1>
        {status}
        {unit ? (
          <div key={key}>
            <p dir="auto" style={{ whiteSpace: "pre-wrap" }}>{unit.explanation}</p>
            {unit.example && <><h2>{t("Example")}</h2><p dir="auto" style={{ whiteSpace: "pre-wrap" }}>{unit.example}</p></>}
            {unit.steps.length > 0 && <ol dir="auto">{unit.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>}
            {unit.questions.map((q, i) => <Quiz key={i} q={q} onFirst={(right) => {
              const all = { ...firsts, [i]: right };
              setFirsts(all);
              if (Object.keys(all).length < unit.questions.length) return;
              const score = Math.round((100 * Object.values(all).filter(Boolean).length) / unit.questions.length);
              patch(course.id, (c) => ({ ...c, scores: { ...c.scores, [key]: Math.max(score, c.scores?.[key] ?? 0) } }));
            }} />)}
            {course.scores?.[key] !== undefined && <p role="status">{t("Best first-try score: {score}%", { score: course.scores[key] })}</p>}
            <div className="pager">
              <button type="button" className="button" onClick={() => {
                patch(course.id, (c) => ({ ...c, done: [...new Set([...c.done, key])] }));
                if (next) open(course, next); else setKey("");
              }} disabled={busy}>{t("Mark complete and continue")}</button>
            </div>
          </div>
        ) : !busy && <button type="button" className="button" onClick={() => open(course, key)}>{t("Try again")}</button>}
      </div>
    );
  }

  if (course) {
    const keys = unitKeys(course.outline);
    return (
      <div className="page">
        <button type="button" className="button secondary" onClick={() => setId("")}>{t("All my courses")}</button>
        <h1 dir="auto">{course.outline.title}</h1>
        <p>{t(course.demo ? "Demo sample" : "AI-generated. Check important facts.")}</p>
        <p dir="auto">{course.outline.intro}</p>
        <ul dir="auto">{course.outline.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
        <p><progress max={keys.length} value={course.done.length} /> {t("{done} of {total} complete", { done: course.done.length, total: keys.length })}</p>
        {keys.some((k) => !course.done.includes(k)) && (
          <button type="button" className="button" disabled={busy} onClick={() => open(course, keys.find((k) => !course.done.includes(k))!)}>{t("Continue learning")}</button>
        )}
        <ol>{keys.map((k) => (
          <li key={k}><button type="button" className="button secondary" disabled={busy} onClick={() => open(course, k)}>
            {title(course.outline, k)}{course.done.includes(k) ? " ✓" : ""}{course.scores?.[k] !== undefined ? ` ${course.scores[k]}%` : ""}
          </button></li>
        ))}</ol>
        <h2>{t("Summary")}</h2>
        <p dir="auto">{course.outline.summary}</p>
      </div>
    );
  }

  return (
    <div className="page">
      <h1>{t("Create a course")}</h1>
      <form className="choices" onSubmit={(e) => { e.preventDefault(); create(new FormData(e.currentTarget)); }}>
        <label>{t("Topic")}<input name="topic" required maxLength={200} placeholder={t("How vaccines work")} /></label>
        <label>{t("Learning goals")}<input name="goals" maxLength={500} placeholder={t("Optional")} /></label>
        {FIELDS.map(([name, label, options]) => (
          <label key={name}>{t(label)}<select name={name}>{options.map((o) => <option key={o} value={o}>{t(o)}</option>)}</select></label>
        ))}
        <button className="button" disabled={busy}>{t("Create course")}</button>
      </form>
      {status}
      <h2>{t("My courses")}</h2>
      {courses.length === 0 && <p>{t("No courses yet. Enter a topic above to make your first.")}</p>}
      <ul>{courses.map((c) => (
        <li key={c.id}><button type="button" className="button secondary" onClick={() => { setId(c.id); setError(""); }}>{c.outline.title}</button></li>
      ))}</ul>
    </div>
  );
}
