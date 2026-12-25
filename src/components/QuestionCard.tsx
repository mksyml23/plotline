"use client";

import { useState } from "react";
import type { Question } from "@/content/types";
import { checkAnswer, isAttempt, type Verdict } from "@/lib/answers";
import type { QuestionRecord } from "@/lib/progress";
import { useI18n } from "@/lib/i18n";
import { inline } from "./RichText";

export function AnswerInput({
  question,
  value,
  onChange,
  disabled,
}: {
  question: Question;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  if (question.kind === "choice") {
    return (
      <fieldset className="choices" disabled={disabled}>
        <legend className="sr-only">{t("Choose one answer")}</legend>
        {question.options.map((o) => (
          <label key={o.id} className={value === o.id ? "selected" : undefined}>
            <input type="radio" name={question.id} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} />
            <span>{inline(o.label)}</span>
          </label>
        ))}
      </fieldset>
    );
  }
  return (
    <label className="number-answer">
      <span className="sr-only">{t("Your answer")}</span>
      {question.unit && <span aria-hidden="true">{question.unit}</span>}
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        placeholder={t("Your answer")}
        maxLength={30}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function QuestionCard({
  question,
  number,
  record,
  onAttempt,
  onFocus,
}: {
  question: Question;
  number: number;
  record?: QuestionRecord;
  onAttempt: (correct: boolean, misconception: string | undefined, assisted: boolean) => void;
  onFocus: () => void;
}) {
  const { t } = useI18n();
  const [value, setValue] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [tries, setTries] = useState(0);
  const done = verdict?.correct === true;

  return (
    <article className={`question${done ? " correct" : ""}`} onFocusCapture={onFocus} onPointerDownCapture={onFocus}>
      <h3>
        <span className="number">{t("Question {n}", { n: number })}</span>
        {record?.solved && <span className="solved">{t("Solved")}</span>}
      </h3>
      <p className="prompt">{inline(question.prompt)}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const result = checkAnswer(question, value);
          setVerdict(result);
          if (isAttempt(question, value)) {
            setTries((n) => n + 1);
            onAttempt(result.correct, result.misconception, showSolution);
          }
        }}
      >
        <AnswerInput
          question={question}
          value={value}
          disabled={done}
          onChange={(v) => {
            setValue(v);
            setVerdict(null);
          }}
        />
        <div className="question-actions">
          {!done && (
            <button type="submit" className="button">
              {t("Check answer")}
            </button>
          )}
          {!done && hints < question.hints.length && (
            <button type="button" className="button secondary" onClick={() => setHints(hints + 1)}>
              {hints ? t("Another hint") : t("Hint")}
            </button>
          )}
          {!done && !showSolution && tries >= 2 && (
            <button type="button" className="link" onClick={() => setShowSolution(true)}>
              {t("Show the solution")}
            </button>
          )}
          {done && (
            <button
              type="button"
              className="link"
              onClick={() => {
                setValue("");
                setVerdict(null);
                setHints(0);
                setShowSolution(false);
                setTries(0);
              }}
            >
              {t("Try again")}
            </button>
          )}
        </div>
      </form>

      <div aria-live="polite">
        {hints > 0 && !done && (
          <ol className="hints">
            {question.hints.slice(0, hints).map((h) => (
              <li key={h}>{inline(h)}</li>
            ))}
          </ol>
        )}
        {verdict && <p className={`verdict ${verdict.correct ? "good" : "bad"}`}>{t(verdict.feedback)}</p>}
        {done && showSolution && !record?.solved && (
          <p className="note">{t("You had the solution open. Choose “Try again” and solve it yourself to count it.")}</p>
        )}
        {(done || showSolution) && (
          <div className="solution">
            {question.solution.map((line) => (
              <p key={line}>{inline(line)}</p>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
