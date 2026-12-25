"use client";

import { useEffect, useRef, useState } from "react";
import type { Lesson, StudentLevel } from "@/content/types";
import type { ChatMessage, TutorAction, TutorEvent } from "@/lib/tutor/types";
import { useProgress } from "@/lib/useProgress";
import { useI18n } from "@/lib/i18n";
import { RichText } from "./RichText";

export interface TutorContext {
  sectionId?: string;
  questionId?: string;
  graph?: { a: number; b: number };
}

interface Message extends ChatMessage {
  failed?: boolean;
}

export function TutorChat({ lesson, context }: { lesson: Lesson; context?: TutorContext }) {
  const { progress } = useProgress();
  const { t } = useI18n();
  // Language of the tutor's replies. It follows the course, not the interface.
  const [language, setLanguage] = useState("English");
  const ACTIONS: { action: TutorAction; label: string; prompt: string }[] = [
    { action: "explain", label: t("Explain it another way"), prompt: t("Can you explain this another way?") },
    { action: "hint", label: t("Give me a hint"), prompt: t("Can I have a hint?") },
    { action: "check", label: t("What should I revisit?"), prompt: t("Which ideas should I look at again?") },
  ];
  useEffect(() => {
    try { if (localStorage.getItem("plotline.tutorLanguage") === "Nederlands") setLanguage("Nederlands"); } catch { /* storage blocked */ }
  }, []);
  const [mode, setMode] = useState<"live" | "demo" | "unknown">("unknown");
  const [level, setLevel] = useState<StudentLevel>("some");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    fetch("/api/tutor")
      .then((r) => r.json())
      .then((d) => setMode(d.mode === "live" ? "live" : "demo"))
      .catch(() => setMode("unknown"));
    return () => abort.current?.abort();
  }, []);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages]);

  async function send(action: TutorAction, text: string) {
    if (busy || !text.trim()) return;
    const history: Message[] = [...messages.filter((m) => !m.failed), { role: "user", content: text.trim() }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setDraft("");
    setBusy(true);
    const controller = new AbortController();
    abort.current = controller;

    let reply = "";
    const show = (content: string, failed = false) =>
      setMessages([...history, { role: "assistant", content, failed }]);

    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          lessonId: lesson.id,
          action,
          level,
          language,
          ...context,
          misconceptions: Object.keys(progress?.lessons[lesson.id]?.misconceptions ?? {}),
          messages: history.slice(-12).map(({ role, content }) => ({ role, content })),
        }),
      });
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "The tutor couldn't reply just now. Please try again.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finished = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const event = JSON.parse(line) as TutorEvent;
          if (event.type === "text") show((reply += event.text));
          else if (event.type === "error") throw new Error(event.message);
          else finished = true;
        }
      }
      if (!finished) throw new Error("The reply was cut off. Please try again.");
    } catch (error) {
      if (controller.signal.aborted) {
        show(reply || "Stopped.", !reply);
      } else {
        const message =
          error instanceof TypeError
            ? "Can't reach the tutor. Check your connection and try again."
            : (error as Error).message;
        show(message, true);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tutor">
      <div className="tutor-bar">
        <p className={`mode ${mode}`} role="status">
          {mode === "live" && t("AI tutor (Claude). It can make mistakes.")}
          {mode === "demo" && t("Demo mode: no AI is connected. Replies are prewritten lesson notes.")}
          {mode === "unknown" && t("Checking the tutor connection…")}
        </p>
        <label className="level">
          {t("Reply language")}
          <select value={language} onChange={(e) => {
            setLanguage(e.target.value);
            try { localStorage.setItem("plotline.tutorLanguage", e.target.value); } catch { /* not persisted */ }
          }}>
            <option value="English">English</option>
            <option value="Nederlands">Nederlands</option>
          </select>
        </label>
        <label className="level">
          {t("Explain for")}
          <select value={level} onChange={(e) => setLevel(e.target.value as StudentLevel)}>
            <option value="new">{t("someone new to this")}</option>
            <option value="some">{t("someone who has seen it")}</option>
            <option value="confident">{t("someone confident")}</option>
          </select>
        </label>
      </div>

      <div className="tutor-log" ref={log} aria-live="polite" aria-busy={busy}>
        {messages.length === 0 && (
          <p className="empty">
            {t("Ask about {title}, or start with one of the buttons below.", { title: lesson.title })}
            {mode === "live" && ` ${t("Don't share your name or other personal details.")}`}
          </p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}${m.failed ? " failed" : ""}`}>
            <span className="sr-only">{m.role === "user" ? t("You:") : t("Tutor:")}</span>
            {m.content ? <RichText text={m.failed ? t(m.content) : m.content} /> : <p className="thinking">{t("Thinking…")}</p>}
          </div>
        ))}
      </div>

      <div className="tutor-actions">
        {ACTIONS.map((a) => (
          <button key={a.action} type="button" disabled={busy} onClick={() => send(a.action, a.prompt)}>
            {a.label}
          </button>
        ))}
      </div>

      <form
        className="tutor-form"
        onSubmit={(e) => {
          e.preventDefault();
          send("ask", draft);
        }}
      >
        <textarea
          aria-label={t("Your question")}
          placeholder={t("Type a question")}
          rows={2}
          maxLength={1000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send("ask", draft);
            }
          }}
        />
        {busy ? (
          <button type="button" className="button secondary" onClick={() => abort.current?.abort()}>
            {t("Stop")}
          </button>
        ) : (
          <button type="submit" className="button" disabled={!draft.trim()}>
            {t("Send")}
          </button>
        )}
      </form>
    </div>
  );
}
