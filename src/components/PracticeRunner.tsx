"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { CHAPTERS_BY_ID, subjectName } from "@/data/index";
import { formatClock } from "@/lib/dates";
import { gradeQuestion, numericAnswerValid, scorePractice } from "@/lib/scoring";
import type { AnswerValue, Question } from "@/lib/types";

function answerText(question: Question, value: AnswerValue | undefined): string {
  if (value === undefined || value === "") return "Not answered";
  if (question.type === "mcq") return question.options?.[Number(value)] ?? "—";
  return String(value);
}

function correctAnswerText(question: Question): string {
  if (question.type === "mcq") return question.options?.[question.correctIndex ?? 0] ?? "—";
  return String(question.correctValue);
}

export function PracticeRunner({ chapterId, questions }: { chapterId: string; questions: Question[] }) {
  const { recordPractice } = useApp();
  const chapter = CHAPTERS_BY_ID[chapterId];
  const [phase, setPhase] = useState<"quiz" | "summary">("quiz");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [draft, setDraft] = useState("");
  const [checked, setChecked] = useState(false);
  const [inputError, setInputError] = useState<string | null>(null);
  const [result, setResult] = useState<{ score: number; total: number; durationSec: number } | null>(null);
  const startedAt = useRef(Date.now());
  const saved = useRef(false);

  if (!chapter) {
    return (
      <div className="error-state card">
        <BookOpen size={30} aria-hidden="true" />
        <h2>This chapter could not be found</h2>
        <p>The practice set is missing. Head back to the shelf and pick a chapter.</p>
        <Link href="/learn" className="btn btn-primary">
          Browse chapters
        </Link>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="empty-state card">
        <BookOpen size={30} aria-hidden="true" />
        <h2>No practice questions here yet</h2>
        <p>This chapter has no practice set in this version. Read the lesson and log a focus session instead.</p>
        <Link href={`/learn/${chapter.id}`} className="btn btn-primary">
          Open the lesson
        </Link>
      </div>
    );
  }

  const question = questions[index];
  const selected = answers[question.id];
  const isLast = index === questions.length - 1;
  const outcome = checked ? gradeQuestion(question, selected) : null;

  function chooseMcq(optionIndex: number) {
    if (checked) return;
    setAnswers((previous) => ({ ...previous, [question.id]: optionIndex }));
  }

  function updateDraft(value: string) {
    if (checked) return;
    setDraft(value);
    if (inputError) setInputError(null);
  }

  function checkAnswer() {
    if (checked) return;
    if (question.type === "mcq") {
      if (answers[question.id] === undefined) {
        setInputError("Choose one option before checking.");
        return;
      }
      setInputError(null);
      setChecked(true);
      return;
    }
    if (!numericAnswerValid(draft)) {
      setInputError("Enter a number, for example 12, -3.5 or 0.25.");
      return;
    }
    setInputError(null);
    setAnswers((previous) => ({ ...previous, [question.id]: Number(draft.trim()) }));
    setChecked(true);
  }

  function nextQuestion() {
    if (isLast) {
      if (saved.current) return;
      saved.current = true;
      const score = scorePractice(questions, answers);
      const durationSec = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
      recordPractice({
        id: createId("practice"),
        kind: "practice",
        chapterId: chapter.id,
        subject: chapter.subject,
        answers,
        score: score.correct,
        total: score.total,
        durationSec,
        completedAt: new Date().toISOString(),
      });
      setResult({ score: score.correct, total: score.total, durationSec });
      setPhase("summary");
      return;
    }
    const nextIndex = index + 1;
    setIndex(nextIndex);
    setChecked(false);
    setInputError(null);
    const nextQuestion = questions[nextIndex];
    const existing = answers[nextQuestion.id];
    setDraft(nextQuestion.type === "numerical" && existing !== undefined ? String(existing) : "");
  }

  function restart() {
    saved.current = false;
    startedAt.current = Date.now();
    setPhase("quiz");
    setIndex(0);
    setAnswers({});
    setDraft("");
    setChecked(false);
    setInputError(null);
    setResult(null);
  }

  if (phase === "summary" && result) {
    const percent = Math.round((result.score / result.total) * 100);
    return (
      <div className="page-stack">
        <div className="result-banner card card-pad">
          <div>
            <p className="eyebrow eyebrow-accent">Practice complete</p>
            <h1 className="display display-lg">
              {result.score} of {result.total} correct
            </h1>
            <p className="lede">
              {chapter.title} · {subjectName(chapter.subject)} · {formatClock(result.durationSec)} · {percent}% accuracy
            </p>
            <p className="body-soft">
              {percent === 100
                ? "Clean sweep. Revisit this chapter in a few days to make sure it stuck."
                : percent >= 67
                  ? "Solid. Read the solution for the one you missed, then retry the set tomorrow."
                  : "This one needs a second pass. Re-read the lesson, then retake the set while it is fresh."}
            </p>
          </div>
          <div className="result-banner-actions">
            <button type="button" className="btn btn-secondary" onClick={restart}>
              <RotateCcw size={17} aria-hidden="true" />
              Retake the set
            </button>
            <Link href={`/learn/${chapter.id}`} className="btn btn-secondary">
              <BookOpen size={17} aria-hidden="true" />
              Re-read lesson
            </Link>
            <Link href="/" className="btn btn-primary">
              Back to Today
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <section aria-labelledby="review-title" className="page-stack">
          <h2 className="section-title" id="review-title">
            Review all three
          </h2>
          {questions.map((item, itemIndex) => {
            const itemOutcome = gradeQuestion(item, answers[item.id]);
            return (
              <article key={item.id} className={`review-card card card-pad${itemOutcome === "correct" ? " is-correct" : " is-wrong"}`}>
                <div className="review-head">
                  <span className="review-number num">Q{itemIndex + 1}</span>
                  <span className="badge badge-neutral">{item.concept}</span>
                  <span className={`badge ${itemOutcome === "correct" ? "badge-success" : "badge-danger"}`}>
                    {itemOutcome === "correct" ? <Check size={13} aria-hidden="true" /> : <X size={13} aria-hidden="true" />}
                    {itemOutcome === "correct" ? "Correct" : "Incorrect"}
                  </span>
                </div>
                <p className="review-prompt">{item.prompt}</p>
                {item.type === "mcq" ? (
                  <ul className="option-review">
                    {item.options?.map((option, optionIndex) => {
                      const isCorrectOption = optionIndex === item.correctIndex;
                      const isPicked = Number(answers[item.id]) === optionIndex;
                      return (
                        <li
                          key={option}
                          className={`${isCorrectOption ? "is-correct" : ""}${isPicked && !isCorrectOption ? " is-wrong" : ""}`}
                        >
                          <span className="option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                          <span>{option}</span>
                          {isCorrectOption && <span className="option-tag">Correct answer</span>}
                          {isPicked && !isCorrectOption && <span className="option-tag">Your answer</span>}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="answer-compare">
                    <span>
                      Your answer: <strong className="num">{answerText(item, answers[item.id])}</strong>
                    </span>
                    <span>
                      Correct answer: <strong className="num">{correctAnswerText(item)}</strong>
                    </span>
                  </div>
                )}
                <div className="solution-box">
                  <strong>Worked solution</strong>
                  <p>{item.solution}</p>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="quiz-topbar">
        <Link href={`/learn/${chapter.id}`} className="btn btn-quiet btn-compact">
          <ArrowLeft size={16} aria-hidden="true" />
          Lesson
        </Link>
        <div className="quiz-progress" aria-label={`Question ${index + 1} of ${questions.length}`}>
          {questions.map((item, itemIndex) => (
            <span
              key={item.id}
              className={`quiz-dot${itemIndex === index ? " is-current" : ""}${itemIndex < index ? " is-done" : ""}`}
            />
          ))}
        </div>
        <span className="badge badge-neutral num">
          {index + 1} / {questions.length}
        </span>
      </div>

      <header className="quiz-head">
        <p className="eyebrow eyebrow-accent">
          {subjectName(chapter.subject)} · {chapter.title}
        </p>
        <h1 className="section-title">Practice set · {question.concept}</h1>
      </header>

      <section className="question-card card card-pad" aria-labelledby="question-prompt">
        <div className="question-meta">
          <span className="badge badge-neutral">Question {index + 1}</span>
          <span className="badge badge-neutral">{question.type === "mcq" ? "Single correct option" : "Numerical value"}</span>
        </div>
        <p className="question-prompt" id="question-prompt">
          {question.prompt}
        </p>

        {question.type === "mcq" ? (
          <div className="option-list" role="group" aria-labelledby="question-prompt">
            {question.options?.map((option, optionIndex) => {
              const isPicked = selected === optionIndex;
              const isRight = optionIndex === question.correctIndex;
              const stateClass = checked
                ? isRight
                  ? " is-correct"
                  : isPicked
                    ? " is-wrong"
                    : ""
                : isPicked
                  ? " is-picked"
                  : "";
              return (
                <button
                  key={option}
                  type="button"
                  className={`option-button${stateClass}`}
                  aria-pressed={isPicked}
                  disabled={checked}
                  onClick={() => chooseMcq(optionIndex)}
                >
                  <span className="option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                  <span className="option-text">{option}</span>
                  {checked && isRight && <CheckCircle2 size={19} aria-hidden="true" />}
                  {checked && isPicked && !isRight && <XCircle size={19} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="field numerical-field">
            <label className="label" htmlFor="numerical-answer">
              Your answer
            </label>
            <input
              id="numerical-answer"
              className="input num"
              inputMode="decimal"
              autoComplete="off"
              value={draft}
              disabled={checked}
              onChange={(event) => updateDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                }
              }}
              placeholder="e.g. 12.5"
              aria-invalid={inputError ? true : undefined}
              aria-describedby={inputError ? "numerical-error" : "numerical-hint"}
            />
            <p className="form-hint" id="numerical-hint">
              Give the value only. Answers within ±0.05 of the exact value are accepted.
            </p>
          </div>
        )}

        {inputError && (
          <p className="field-error" id="numerical-error" role="alert">
            {inputError}
          </p>
        )}

        {checked && outcome && (
          <div className={`feedback-box ${outcome === "correct" ? "is-correct" : "is-wrong"}`} role="status">
            <div className="feedback-head">
              {outcome === "correct" ? <CheckCircle2 size={20} aria-hidden="true" /> : <XCircle size={20} aria-hidden="true" />}
              <strong>{outcome === "correct" ? "Correct." : "Not quite."}</strong>
              {question.type === "mcq" && outcome === "incorrect" && (
                <span>
                  Correct option: {String.fromCharCode(65 + (question.correctIndex ?? 0))} — {correctAnswerText(question)}
                </span>
              )}
              {question.type === "numerical" && outcome === "incorrect" && (
                <span>Correct value: {correctAnswerText(question)}</span>
              )}
            </div>
            <div className="solution-box">
              <strong>Worked solution</strong>
              <p>{question.solution}</p>
            </div>
          </div>
        )}

        <div className="question-actions">
          {!checked ? (
            <button type="button" className="btn btn-primary btn-lg" onClick={checkAnswer}>
              Check answer
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-lg" onClick={nextQuestion}>
              {isLast ? "See results" : "Next question"}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
