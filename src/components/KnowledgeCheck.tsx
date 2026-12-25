"use client";

import { useState } from "react";
import type { Question } from "@/content/types";
import { checkAnswer, isAttempt } from "@/lib/answers";
import { useI18n } from "@/lib/i18n";
import { AnswerInput } from "./QuestionCard";
import { inline } from "./RichText";

export function KnowledgeCheck({
  questions,
  passMark,
  best,
  onFinish,
}: {
  questions: Question[];
  passMark: number;
  best?: number;
  onFinish: (score: number, misconceptions: string[]) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [problem, setProblem] = useState<{ n: number; reason: string }>();
  const { t } = useI18n();

  const results = questions.map((q) => checkAnswer(q, values[q.id] ?? ""));
  const score = results.filter((r) => r.correct).length;

  return (
    <form
      className="check"
      onSubmit={(e) => {
        e.preventDefault();
        const unreadable = questions.findIndex((q) => !isAttempt(q, values[q.id] ?? ""));
        if (unreadable >= 0) {
          const q = questions[unreadable];
          const reason = q.kind === "number" && values[q.id]?.trim() ? results[unreadable].feedback : "Answer it first.";
          setProblem({ n: unreadable + 1, reason });
          return;
        }
        setProblem(undefined);
        setSubmitted(true);
        onFinish(score, results.flatMap((r) => r.misconception ?? []));
      }}
    >
      <p>
        {t("{total} questions, one attempt each. Get {pass} right to complete the lesson.", { total: questions.length, pass: passMark })}
        {best !== undefined && ` ${t("Your best so far: {score} out of {total}.", { score: best, total: questions.length })}`}
      </p>

      {questions.map((q, i) => (
        <article key={q.id} className={`question${submitted ? (results[i].correct ? " correct" : " wrong") : ""}`}>
          <h3>
            <span className="number">{t("Question {n}", { n: i + 1 })}</span>
          </h3>
          <p className="prompt">{inline(q.prompt)}</p>
          <AnswerInput
            question={q}
            value={values[q.id] ?? ""}
            disabled={submitted}
            onChange={(v) => {
              setValues({ ...values, [q.id]: v });
              setProblem(undefined);
            }}
          />
          {submitted && (
            <>
              <p className={`verdict ${results[i].correct ? "good" : "bad"}`}>{t(results[i].feedback.replace(" Check your working, or take a hint.", ""))}</p>
              <div className="solution">
                {q.solution.map((line) => (
                  <p key={line}>{inline(line)}</p>
                ))}
              </div>
            </>
          )}
        </article>
      ))}

      <div aria-live="polite">
        {problem && <p className="verdict bad">{t("Question {n}", { n: problem.n })}: {t(problem.reason)}</p>}
        {submitted && (
          <p className="score">
            {t("You got {score} out of {total}.", { score, total: questions.length })}{" "}
            {score >= passMark ? t("You've passed this check.") : t("Read the solutions, revisit the graph, then try again.")}
          </p>
        )}
      </div>

      {submitted ? (
        <button
          type="button"
          className="button secondary"
          onClick={() => {
            setValues({});
            setSubmitted(false);
          }}
        >
          {t("Take the check again")}
        </button>
      ) : (
        <button type="submit" className="button">
          {t("Submit answers")}
        </button>
      )}
    </form>
  );
}
