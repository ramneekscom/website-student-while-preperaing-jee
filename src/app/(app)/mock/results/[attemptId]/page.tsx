"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Clock3,
  RotateCcw,
  Target,
  Timer,
  TriangleAlert,
  X,
  XCircle,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { CHAPTERS_BY_ID, subjectName } from "@/data/index";
import { MOCK_PAPER, MOCK_QUESTIONS_BY_ID } from "@/data/mock";
import { SUBJECTS, SUBJECT_ORDER } from "@/data/subjects";
import { formatClock, formatLongDate } from "@/lib/dates";
import { accuracyPercent, gradeQuestion, isAnswered, type QuestionOutcome } from "@/lib/scoring";
import type { AnswerValue, Chapter, ChapterStat, Question, SubjectId } from "@/lib/types";

type StatusFilter = "all" | QuestionOutcome;
type SubjectFilter = "all" | SubjectId;

interface ChapterRow {
  chapter: Chapter;
  stat: ChapterStat;
}

function answerLabel(question: Question, value: AnswerValue | undefined): string {
  if (!isAnswered(value)) return "Not answered";
  if (question.type === "mcq") return question.options?.[Number(value)] ?? "—";
  return String(value);
}

function correctLabel(question: Question): string {
  if (question.type === "mcq") return question.options?.[question.correctIndex ?? 0] ?? "—";
  return String(question.correctValue);
}

export default function MockResultsPage() {
  const params = useParams<{ attemptId: string }>();
  const attemptId = typeof params?.attemptId === "string" ? params.attemptId : "";
  const { data, hydrated } = useApp();
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const attempt = hydrated ? data.mockAttempts.find((item) => item.id === attemptId) : undefined;

  const review = useMemo(() => {
    if (!attempt) return [];
    return MOCK_PAPER.questions.map((question) => ({
      question,
      outcome: gradeQuestion(question, attempt.answers[question.id]),
      time: attempt.timeByQuestion[question.id] ?? 0,
    }));
  }, [attempt]);

  const grouped = useMemo(() => {
    const rows: ChapterRow[] = [];
    if (!attempt) return { good: rows, improving: [] as ChapterRow[], weak: [] as ChapterRow[] };
    for (const stat of Object.values(attempt.chapterStats)) {
      const chapter = CHAPTERS_BY_ID[stat.chapterId];
      if (!chapter || stat.correct + stat.incorrect === 0) continue;
      rows.push({ chapter, stat });
    }
    const sort = (a: ChapterRow, b: ChapterRow) => a.stat.accuracy - b.stat.accuracy || b.stat.incorrect - a.stat.incorrect;
    return {
      good: rows.filter((row) => row.stat.accuracy >= 75).sort((a, b) => b.stat.accuracy - a.stat.accuracy),
      improving: rows.filter((row) => row.stat.accuracy >= 50 && row.stat.accuracy < 75).sort(sort),
      weak: rows.filter((row) => row.stat.accuracy < 50).sort(sort),
    };
  }, [attempt]);

  const slowest = useMemo(() => {
    if (!attempt) return [];
    return Object.entries(attempt.timeByQuestion)
      .map(([id, sec]) => ({ question: MOCK_QUESTIONS_BY_ID[id], sec }))
      .filter((item): item is { question: Question; sec: number } => Boolean(item.question))
      .sort((a, b) => b.sec - a.sec)
      .slice(0, 5);
  }, [attempt]);

  if (!hydrated) {
    return (
      <div className="page-stack" aria-busy="true" aria-label="Loading your result">
        <div className="skeleton skeleton-hero" />
        <div className="stat-band">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="skeleton skeleton-stat" />
          ))}
        </div>
        <div className="skeleton skeleton-block" />
      </div>
    );
  }

  if (!attempt || !attemptId) {
    return (
      <div className="error-state card">
        <TriangleAlert size={32} aria-hidden="true" />
        <h1>That mock attempt is not on this device</h1>
        <p>
          Results are stored in this browser only. If you cleared site data, used another phone or imported an older backup, this
          attempt will not be here.
        </p>
        <div className="button-row">
          <button type="button" className="btn btn-secondary" onClick={() => window.location.reload()}>
            <RotateCcw size={17} aria-hidden="true" />
            Retry loading
          </button>
          <Link href="/mock" className="btn btn-primary">
            Go to Mock
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  const accuracy = accuracyPercent(attempt.correct, attempt.incorrect);
  const attempted = attempt.correct + attempt.incorrect;
  const reviewFiltered = review.filter((item) => {
    if (subjectFilter !== "all" && item.question.subject !== subjectFilter) return false;
    if (statusFilter !== "all" && item.outcome !== statusFilter) return false;
    return true;
  });
  const countedForFilter = review.filter((item) => subjectFilter === "all" || item.question.subject === subjectFilter);
  const statusCounts: Record<StatusFilter, number> = {
    all: countedForFilter.length,
    correct: countedForFilter.filter((item) => item.outcome === "correct").length,
    incorrect: countedForFilter.filter((item) => item.outcome === "incorrect").length,
    unattempted: countedForFilter.filter((item) => item.outcome === "unattempted").length,
  };
  const nextActions = grouped.weak.slice(0, 3);

  function resetFilters() {
    setSubjectFilter("all");
    setStatusFilter("all");
  }

  return (
    <div className="page-stack results-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/mock">Mock</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Result</span>
      </nav>

      <section className="score-hero" aria-labelledby="score-title">
        <div className="score-hero-main">
          <p className="eyebrow score-eyebrow">Mock result · {formatLongDate(attempt.completedAt)}</p>
          <h1 className="display display-xl" id="score-title">
            {attempt.score}
            <span className="score-denominator"> / {attempt.maxScore}</span>
          </h1>
          <p className="score-verdict">
            {attempt.correct === 0 && attempted === 0
              ? "You submitted without answering. Sit the paper once more and attempt the questions you recognise first."
              : attempt.score >= 200
                ? "Strong paper. Protect this with timed practice and squeeze the weak chapters below."
                : attempt.score >= 120
                  ? "A working base. The next jump comes from turning missed easy questions into marks."
                  : attempt.score >= 0
                    ? "Useful diagnostic. Pick two weak chapters, re-read the lessons, then retry them in practice."
                    : "Negative marking bit hard. Skip questions you cannot start within 20 seconds and return later."}
          </p>
          <div className="button-row">
            <Link href="/mock" className="btn btn-on-ink">
              <ArrowLeft size={17} aria-hidden="true" />
              Mock page
            </Link>
            <Link href="/" className="btn btn-accent">
              Back to Today
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="score-hero-side">
          <div className="score-stat">
            <span>Accuracy</span>
            <strong className="num">{attempted > 0 ? `${Math.round(accuracy)}%` : "—"}</strong>
            <small>{attempted > 0 ? `${attempt.correct} of ${attempted} attempted` : "Nothing attempted"}</small>
          </div>
          <div className="score-stat">
            <span>Time used</span>
            <strong className="num">{formatClock(attempt.durationSec)}</strong>
            <small>of 180 minutes</small>
          </div>
          <div className="score-stat">
            <span>Marking</span>
            <strong className="num">
              +{attempt.correct * 4} / −{attempt.incorrect}
            </strong>
            <small>correct / wrong</small>
          </div>
        </div>
      </section>

      <section className="stat-band" aria-label="Answer summary">
        <div className="stat-cell">
          <span className="stat-label">Correct</span>
          <strong className="stat-value num stat-good">{attempt.correct}</strong>
          <span className="stat-note">+{attempt.correct * 4} marks</span>
        </div>
        <div className="stat-cell">
          <span className="stat-label">Incorrect</span>
          <strong className="stat-value num stat-bad">{attempt.incorrect}</strong>
          <span className="stat-note">−{attempt.incorrect} marks</span>
        </div>
        <div className="stat-cell">
          <span className="stat-label">Unattempted</span>
          <strong className="stat-value num">{attempt.unattempted}</strong>
          <span className="stat-note">0 marks each</span>
        </div>
        <div className="stat-cell">
          <span className="stat-label">Attempt rate</span>
          <strong className="stat-value num">{Math.round((attempted / 75) * 100)}%</strong>
          <span className="stat-note">{attempted} of 75 attempted</span>
        </div>
      </section>

      <section className="card card-pad" aria-labelledby="subject-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">Subject split</p>
            <h2 className="section-title" id="subject-title">
              Where the 300 marks came from
            </h2>
          </div>
          <BarChart3 size={22} className="section-icon" aria-hidden="true" />
        </div>
        <div className="subject-result-grid">
          {SUBJECT_ORDER.map((subjectId) => {
            const stat = attempt.subjectStats[subjectId];
            const subAccuracy = accuracyPercent(stat.correct, stat.incorrect);
            return (
              <article key={subjectId} className="subject-result" style={{ ["--subject" as string]: SUBJECTS[subjectId].color }}>
                <div className="subject-result-head">
                  <h3>{SUBJECTS[subjectId].name}</h3>
                  <strong className="num">
                    {stat.score}
                    <span> / {stat.maxScore}</span>
                  </strong>
                </div>
                <div className="score-track" aria-hidden="true">
                  <span style={{ width: `${Math.max(0, Math.min(100, (stat.score / Math.max(1, stat.maxScore)) * 100))}%` }} />
                </div>
                <dl className="subject-result-facts">
                  <div>
                    <dt>Correct</dt>
                    <dd className="num">{stat.correct}</dd>
                  </div>
                  <div>
                    <dt>Wrong</dt>
                    <dd className="num">{stat.incorrect}</dd>
                  </div>
                  <div>
                    <dt>Skipped</dt>
                    <dd className="num">{stat.unattempted}</dd>
                  </div>
                  <div>
                    <dt>Accuracy</dt>
                    <dd className="num">{stat.correct + stat.incorrect > 0 ? `${Math.round(subAccuracy)}%` : "—"}</dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      </section>

      <div className="desk-grid desk-grid-even">
        <section className="card card-pad" aria-labelledby="chapters-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">Chapter diagnosis</p>
              <h2 className="section-title" id="chapters-title">
                Attempted chapters by accuracy
              </h2>
            </div>
            <Target size={22} className="section-icon" aria-hidden="true" />
          </div>
          <p className="form-hint">Accuracy counts only attempted questions in each chapter. Untouched chapters are left out here, not counted as weak.</p>
          {grouped.good.length + grouped.improving.length + grouped.weak.length === 0 ? (
            <div className="empty-state empty-state-inline">
              <Target size={26} aria-hidden="true" />
              <h3>No attempted chapters to grade yet</h3>
              <p>Once you attempt at least one question, its chapter is graded here as Good, Needs improvement or Weak.</p>
              <Link href="/mock" className="btn btn-secondary btn-compact">
                Try another mock
              </Link>
            </div>
          ) : (
            <div className="chapter-groups">
              <ChapterGroup title="Good" tone="good" caption="75% accuracy or higher" rows={grouped.good} />
              <ChapterGroup title="Needs improvement" tone="improve" caption="50% to under 75%" rows={grouped.improving} />
              <ChapterGroup title="Weak" tone="weak" caption="Under 50%" rows={grouped.weak} />
            </div>
          )}
        </section>

        <div className="results-side-stack">
          <section className="card card-pad" aria-labelledby="next-title">
            <div className="section-head">
              <div>
                <p className="eyebrow">Do this next</p>
                <h2 className="section-title" id="next-title">
                  Three chapters to repair
                </h2>
              </div>
              <Target size={22} className="section-icon" aria-hidden="true" />
            </div>
            {nextActions.length === 0 ? (
              <div className="empty-state empty-state-inline">
                <CheckCircle2 size={26} aria-hidden="true" />
                <h3>No weak chapter on this paper</h3>
                <p>
                  {attempted === 0
                    ? "Attempt the paper first; the review can only point at chapters you tried."
                    : "Every chapter you attempted was at 50% or better. Re-read the lesson for anything in “Needs improvement”, then take another mock."}
                </p>
                <Link href="/learn" className="btn btn-secondary btn-compact">
                  <BookOpen size={15} aria-hidden="true" />
                  Open the shelf
                </Link>
              </div>
            ) : (
              <ol className="action-list">
                {nextActions.map(({ chapter, stat }, index) => (
                  <li key={chapter.id}>
                    <span className="action-rank num">{index + 1}</span>
                    <div className="action-copy">
                      <span className="weak-subject">{subjectName(chapter.subject)}</span>
                      <strong>{chapter.title}</strong>
                      <span className="weak-meta">
                        {stat.correct}/{stat.correct + stat.incorrect} correct · {Math.round(stat.accuracy)}% accuracy
                      </span>
                    </div>
                    <div className="weak-actions">
                      <Link href={`/learn/${chapter.id}`} className="btn btn-secondary btn-compact">
                        Re-read
                      </Link>
                      <Link href={`/practice/${chapter.id}`} className="btn btn-primary btn-compact">
                        Practise
                      </Link>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="card card-pad" aria-labelledby="slow-title">
            <div className="section-head">
              <div>
                <p className="eyebrow">Time audit</p>
                <h2 className="section-title" id="slow-title">
                  Slowest questions
                </h2>
              </div>
              <Timer size={22} className="section-icon" aria-hidden="true" />
            </div>
            {slowest.length === 0 ? (
              <p className="body-soft">No per-question timing was recorded for this attempt.</p>
            ) : (
              <ul className="slow-list">
                {slowest.map(({ question, sec }, index) => {
                  const globalIndex = MOCK_PAPER.questions.findIndex((item) => item.id === question.id);
                  const outcome = gradeQuestion(question, attempt.answers[question.id]);
                  return (
                    <li key={question.id}>
                      <span className="slow-index num">Q{globalIndex + 1}</span>
                      <div className="slow-copy">
                        <strong>{question.concept}</strong>
                        <span className="history-meta">
                          {subjectName(question.subject)} · {outcome === "correct" ? "correct" : outcome === "incorrect" ? "wrong" : "not answered"}
                        </span>
                      </div>
                      <span className="slow-time num">
                        <Clock3 size={14} aria-hidden="true" />
                        {formatClock(Math.round(sec))}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="form-hint">If a question took over three minutes, practise recognising when to skip and return.</p>
          </section>
        </div>
      </div>

      <section className="card card-pad" aria-labelledby="review-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">Answer review</p>
            <h2 className="section-title" id="review-title">
              Every question, with the worked solution
            </h2>
          </div>
          <span className="badge badge-neutral num">
            {reviewFiltered.length} of {review.length} shown
          </span>
        </div>

        <div className="review-controls">
          <div className="tab-row" role="group" aria-label="Filter review by subject">
            <button
              type="button"
              className={`tab${subjectFilter === "all" ? " is-active" : ""}`}
              aria-pressed={subjectFilter === "all"}
              onClick={() => setSubjectFilter("all")}
            >
              All subjects
            </button>
            {SUBJECT_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                className={`tab${subjectFilter === id ? " is-active" : ""}`}
                aria-pressed={subjectFilter === id}
                onClick={() => setSubjectFilter(id)}
              >
                {SUBJECTS[id].shortName}
              </button>
            ))}
          </div>
          <div className="tab-row" role="group" aria-label="Filter review by outcome">
            {(["all", "correct", "incorrect", "unattempted"] as StatusFilter[]).map((status) => (
              <button
                key={status}
                type="button"
                className={`tab${statusFilter === status ? " is-active" : ""}`}
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
              >
                {status === "all" ? "Any outcome" : status === "unattempted" ? "Skipped" : status === "correct" ? "Correct" : "Wrong"}
                <span className="tab-count num">{statusCounts[status]}</span>
              </button>
            ))}
          </div>
        </div>

        {reviewFiltered.length === 0 ? (
          <div className="empty-state empty-state-inline">
            <CheckCircle2 size={26} aria-hidden="true" />
            <h3>No questions match these filters</h3>
            <p>
              {statusFilter === "incorrect" && statusCounts.incorrect === 0
                ? "Nothing wrong in this subject on this paper. That is worth protecting."
                : "Try another outcome or subject to see the questions."}
            </p>
            <button type="button" className="btn btn-secondary btn-compact" onClick={resetFilters}>
              Show all 75 questions
            </button>
          </div>
        ) : (
          <div className="answer-review-list">
            {reviewFiltered.map(({ question, outcome, time }) => {
              const globalIndex = MOCK_PAPER.questions.findIndex((item) => item.id === question.id);
              const value = attempt.answers[question.id];
              const chapter = CHAPTERS_BY_ID[question.chapterId];
              return (
                <article key={question.id} id={`review-${question.id}`} className={`review-card card${outcome === "correct" ? " is-correct" : outcome === "incorrect" ? " is-wrong" : " is-skipped"}`}>
                  <div className="review-head">
                    <span className="review-number num">Q{globalIndex + 1}</span>
                    <span className="badge badge-neutral">
                      {subjectName(question.subject)} · {chapter?.title ?? question.chapterId}
                    </span>
                    <span className={`badge ${outcome === "correct" ? "badge-success" : outcome === "incorrect" ? "badge-danger" : "badge-neutral"}`}>
                      {outcome === "correct" ? <Check size={13} aria-hidden="true" /> : outcome === "incorrect" ? <X size={13} aria-hidden="true" /> : null}
                      {outcome === "correct" ? "Correct +4" : outcome === "incorrect" ? "Wrong −1" : "Skipped 0"}
                    </span>
                    <span className="review-time num">
                      <Clock3 size={13} aria-hidden="true" />
                      {formatClock(Math.round(time))}
                    </span>
                  </div>
                  <p className="review-prompt">{question.prompt}</p>
                  {question.type === "mcq" ? (
                    <ul className="option-review">
                      {question.options?.map((option, optionIndex) => {
                        const isCorrectOption = optionIndex === question.correctIndex;
                        const isPicked = Number(value) === optionIndex;
                        return (
                          <li
                            key={option}
                            className={`${isCorrectOption ? "is-correct" : ""}${isPicked && !isCorrectOption ? " is-wrong" : ""}`}
                          >
                            <span className="option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                            <span>{option}</span>
                            {isCorrectOption && <span className="option-tag">Correct answer</span>}
                            {isPicked && !isCorrectOption && <span className="option-tag">Your answer</span>}
                            {isPicked && isCorrectOption && <span className="option-tag">You chose this</span>}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="answer-compare">
                      <span>
                        Your answer: <strong className="num">{answerLabel(question, value)}</strong>
                      </span>
                      <span>
                        Correct answer: <strong className="num">{correctLabel(question)}</strong>
                      </span>
                      <span className="answer-tolerance">Accepted range ±0.05</span>
                    </div>
                  )}
                  <div className="solution-box">
                    <strong>Worked solution</strong>
                    <p>{question.solution}</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <div className="results-footer card card-pad">
        <div>
          <p className="eyebrow">Keep the loop going</p>
          <h2 className="section-title">Review, repair, then write another paper.</h2>
          <p className="body-soft">
            Wrong answers matter more than the score. Note why each one went wrong — concept, calculation or misread — before the
            next mock.
          </p>
        </div>
        <div className="button-row">
          <Link href="/mock" className="btn btn-primary">
            <RotateCcw size={17} aria-hidden="true" />
            Back to Mock
          </Link>
          <Link href="/learn" className="btn btn-secondary">
            <BookOpen size={17} aria-hidden="true" />
            Browse chapters
          </Link>
        </div>
      </div>
    </div>
  );
}

function ChapterGroup({ title, tone, caption, rows }: { title: string; tone: "good" | "improve" | "weak"; caption: string; rows: ChapterRow[] }) {
  return (
    <div className={`chapter-group is-${tone}`}>
      <div className="chapter-group-head">
        <h3>
          {tone === "good" ? <CheckCircle2 size={18} aria-hidden="true" /> : tone === "weak" ? <XCircle size={18} aria-hidden="true" /> : <TriangleAlert size={18} aria-hidden="true" />}
          {title}
          <span className="num">{rows.length}</span>
        </h3>
        <span>{caption}</span>
      </div>
      {rows.length === 0 ? (
        <p className="chapter-group-empty">No attempted chapter in this band on this paper.</p>
      ) : (
        <ul className="chapter-group-list">
          {rows.map(({ chapter, stat }) => (
            <li key={chapter.id}>
              <div>
                <span className="weak-subject">{subjectName(chapter.subject)}</span>
                <strong>{chapter.title}</strong>
              </div>
              <span className="chapter-group-score num">
                {stat.correct}/{stat.correct + stat.incorrect} · {Math.round(stat.accuracy)}%
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
