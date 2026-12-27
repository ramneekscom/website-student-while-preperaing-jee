"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eraser,
  Flag,
  Grid3X3,
  Send,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { getMockPaper, sectionQuestions } from "@/data/mock";
import { SUBJECTS, SUBJECT_ORDER } from "@/data/subjects";
import { formatClock } from "@/lib/dates";
import { buildMockAttempt, isAnswered, numericAnswerValid } from "@/lib/scoring";
import type { ActiveMock, AnswerValue, Question, SubjectId } from "@/lib/types";

type PaletteFilter = "all" | "answered" | "marked" | "unseen";

function questionStatus(active: ActiveMock, question: Question): "answered" | "marked" | "seen" | "unseen" {
  if (active.marked.includes(question.id)) return "marked";
  if (isAnswered(active.answers[question.id])) return "answered";
  if (active.visited.includes(question.id)) return "seen";
  return "unseen";
}

/** Add the time spent on the current question since the last save. */
function settleTime(active: ActiveMock, current: Question | undefined, nowMs: number): Record<string, number> {
  if (!current) return active.timeByQuestion;
  const last = new Date(active.lastTickAt).getTime();
  const spent = Math.max(0, (nowMs - (Number.isFinite(last) ? last : nowMs)) / 1000);
  return { ...active.timeByQuestion, [current.id]: (active.timeByQuestion[current.id] ?? 0) + spent };
}

export function MockRunner() {
  const { data, hydrated, setActiveMock, saveMockAttempt } = useApp();
  const router = useRouter();
  const active = data.activeMock;
  const paper = active ? getMockPaper(active.paperId) : undefined;

  const [now, setNow] = useState(() => Date.now());
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [filter, setFilter] = useState<PaletteFilter>("all");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [autoSubmitted, setAutoSubmitted] = useState(false);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const submittedRef = useRef(false);

  const endsAtMs = active ? new Date(active.endsAt).getTime() : 0;
  const remainingSec = active ? Math.max(0, Math.floor((endsAtMs - now) / 1000)) : 0;

  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [active]);

  useEffect(() => {
    if (!paletteOpen && !confirmOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPaletteOpen(false);
        setConfirmOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, confirmOpen]);

  const current: Question | undefined = active && paper ? paper.questions[active.currentIndex] : undefined;

  const finalize = useCallback(() => {
    if (submittedRef.current || !active || !paper) return;
    submittedRef.current = true;
    const nowMs = Date.now();
    const currentQuestion = paper.questions[active.currentIndex];
    const timeByQuestion = settleTime(active, currentQuestion, nowMs);
    const startedAtMs = new Date(active.startedAt).getTime();
    const durationSec = Math.min(paper.durationMin * 60, Math.max(1, Math.round((nowMs - startedAtMs) / 1000)));
    const attempt = buildMockAttempt({
      paperId: paper.id,
      title: paper.title,
      questions: paper.questions,
      answers: active.answers,
      timeByQuestion,
      startedAt: active.startedAt,
      completedAt: new Date(nowMs).toISOString(),
      durationSec,
    });
    saveMockAttempt(attempt);
    router.replace(`/mock/results/${attempt.id}`);
  }, [active, paper, router, saveMockAttempt]);

  const finalizeRef = useRef(finalize);
  finalizeRef.current = finalize;

  useEffect(() => {
    if (!hydrated || !active || !paper) return;
    if (remainingSec <= 0) {
      setAutoSubmitted(true);
      finalizeRef.current();
    }
  }, [hydrated, active, paper, remainingSec]);

  const subjectStarts = useMemo(() => {
    const starts: Record<SubjectId, number> = { physics: 0, chemistry: 0, maths: 0 };
    if (!paper) return starts;
    for (const id of SUBJECT_ORDER) {
      const first = sectionQuestions(paper, id)[0];
      starts[id] = first ? paper.questions.findIndex((question) => question.id === first.id) : 0;
    }
    return starts;
  }, [paper]);

  if (!hydrated) {
    return (
      <div className="exam-loading" aria-busy="true" aria-label="Loading the mock paper">
        <div className="skeleton skeleton-hero" />
        <div className="skeleton skeleton-block" />
      </div>
    );
  }

  if (!active || !paper || !current) {
    return (
      <div className="exam-message-wrap">
        <div className="empty-state card">
          <BookOpenFallback />
          <h1>No mock paper is open</h1>
          <p>
            {active && !paper
              ? "The saved attempt points to a paper that is not in this version. Start a fresh mock."
              : "Start the 180-minute paper from the Mock page. Your answers and timer will then be saved on this device."}
          </p>
          <div className="button-row">
            <Link href="/mock" className="btn btn-primary">
              Go to Mock
            </Link>
            <Link href="/" className="btn btn-secondary">
              Back to Today
            </Link>
          </div>
        </div>
      </div>
    );
  }

  function commit(patch: Partial<ActiveMock>, nowMs = Date.now()) {
    if (!active) return;
    setActiveMock({
      ...active,
      ...patch,
      timeByQuestion: patch.timeByQuestion ?? settleTime(active, current, nowMs),
      lastTickAt: new Date(nowMs).toISOString(),
    });
  }

  function goTo(index: number) {
    if (!paper || index < 0 || index >= paper.questions.length || index === active!.currentIndex) return;
    const target = paper.questions[index];
    setValidationMessage(null);
    commit({
      currentIndex: index,
      visited: active!.visited.includes(target.id) ? active!.visited : [...active!.visited, target.id],
    });
    setPaletteOpen(false);
  }

  function selectMcq(optionIndex: number) {
    if (!current) return;
    setValidationMessage(null);
    commit({ answers: { ...active!.answers, [current.id]: optionIndex } });
  }

  function updateNumerical(raw: string) {
    if (!current) return;
    const nextAnswers: Record<string, AnswerValue> = { ...active!.answers };
    if (raw === "") delete nextAnswers[current.id];
    else nextAnswers[current.id] = raw;
    commit({ answers: nextAnswers });
  }

  function clearResponse() {
    if (!current) return;
    const nextAnswers = { ...active!.answers };
    delete nextAnswers[current.id];
    setValidationMessage(null);
    commit({ answers: nextAnswers });
  }

  function toggleMark() {
    if (!current) return;
    const marked = active!.marked.includes(current.id)
      ? active!.marked.filter((id) => id !== current.id)
      : [...active!.marked, current.id];
    commit({ marked });
  }

  function saveAndNext() {
    if (!current || !paper) return;
    if (current.type === "numerical") {
      const value = active!.answers[current.id];
      if (isAnswered(value) && !numericAnswerValid(String(value))) {
        setValidationMessage("That is not a valid number. Enter digits only, or clear the response.");
        return;
      }
    }
    setValidationMessage(null);
    if (active!.currentIndex < paper.questions.length - 1) goTo(active!.currentIndex + 1);
  }

  const answeredCount = paper.questions.filter((question) => isAnswered(active.answers[question.id])).length;
  const markedCount = active.marked.filter((id) => !isAnswered(active.answers[id])).length;
  const unansweredCount = paper.questions.length - answeredCount;
  const numericalRaw = current.type === "numerical" ? active.answers[current.id] : undefined;
  const numericalInvalid = current.type === "numerical" && isAnswered(numericalRaw) && !numericAnswerValid(String(numericalRaw));
  const currentSubject = current.subject;
  const subjectIndex = paper.questions.filter((question) => question.subject === currentSubject).findIndex((question) => question.id === current.id) + 1;
  const filterCounts: Record<PaletteFilter, number> = {
    all: paper.questions.length,
    answered: paper.questions.filter((question) => isAnswered(active.answers[question.id])).length,
    marked: paper.questions.filter((question) => active.marked.includes(question.id)).length,
    unseen: paper.questions.filter((question) => !active.visited.includes(question.id)).length,
  };

  function renderPalette() {
    return (
      <div className="palette-body">
        <div className="palette-filters" role="group" aria-label="Filter questions in the palette">
          {(["all", "answered", "marked", "unseen"] as PaletteFilter[]).map((item) => (
            <button
              key={item}
              type="button"
              className={`chip${filter === item ? " is-active" : ""}`}
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
            >
              {item === "all" ? "All" : item === "answered" ? "Answered" : item === "marked" ? "Marked" : "Not visited"}
              <span className="num">{filterCounts[item]}</span>
            </button>
          ))}
        </div>
        <div className="palette-scroll">
          {SUBJECT_ORDER.map((subjectId) => {
            const questions = paper!.questions
              .map((question, index) => ({ question, index }))
              .filter(({ question }) => question.subject === subjectId)
              .filter(({ question }) => {
                const status = questionStatus(active!, question);
                if (filter === "answered") return isAnswered(active!.answers[question.id]);
                if (filter === "marked") return active!.marked.includes(question.id);
                if (filter === "unseen") return status === "unseen";
                return true;
              });
            if (questions.length === 0) return null;
            return (
              <section key={subjectId} className="palette-group" aria-label={`${SUBJECTS[subjectId].name} questions`}>
                <h3 className="mini-heading">
                  {SUBJECTS[subjectId].name}
                  <span className="num">{questions.length}</span>
                </h3>
                <div className="palette-grid">
                  {questions.map(({ question, index }) => {
                    const status = questionStatus(active!, question);
                    return (
                      <button
                        key={question.id}
                        type="button"
                        className={`palette-btn is-${status}${index === active!.currentIndex ? " is-current" : ""}`}
                        aria-label={`Question ${index + 1}, ${SUBJECTS[question.subject].shortName}, ${status === "seen" ? "visited" : status}${isAnswered(active!.answers[question.id]) && status === "marked" ? ", answered" : ""}`}
                        aria-current={index === active!.currentIndex ? "true" : undefined}
                        onClick={() => goTo(index)}
                      >
                        <span className="num">{index + 1}</span>
                        {status === "marked" && <Flag size={10} aria-hidden="true" />}
                        {status === "answered" && <Check size={10} aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
          {filter !== "all" && filterCounts[filter] === 0 && (
            <p className="palette-empty">No questions in this view yet.</p>
          )}
        </div>
        <ul className="palette-legend" aria-label="Palette legend">
          <li><span className="legend-swatch is-answered" aria-hidden="true" />Answered</li>
          <li><span className="legend-swatch is-seen" aria-hidden="true" />Visited, not answered</li>
          <li><span className="legend-swatch is-marked" aria-hidden="true" />Marked for review</li>
          <li><span className="legend-swatch is-unseen" aria-hidden="true" />Not visited</li>
        </ul>
        <button type="button" className="btn btn-accent btn-full" onClick={() => setConfirmOpen(true)}>
          <Send size={17} aria-hidden="true" />
          Submit paper
        </button>
      </div>
    );
  }

  return (
    <div className="exam">
      <header className="exam-topbar">
        <div className="exam-topbar-left">
          <span className="exam-title">{paper.title}</span>
          <span className="exam-subtitle">JEE Main 2027 pattern · 75 questions · 300 marks</span>
        </div>
        <div className={`exam-timer${remainingSec <= 600 ? " is-urgent" : ""}`} role="timer" aria-label={`${formatClock(remainingSec)} remaining`}>
          <Clock3 size={19} aria-hidden="true" />
          <span className="num">{formatClock(remainingSec)}</span>
          <small>left</small>
        </div>
        <div className="exam-topbar-actions">
          <button type="button" className="btn btn-secondary btn-compact palette-toggle" onClick={() => setPaletteOpen(true)}>
            <Grid3X3 size={16} aria-hidden="true" />
            Palette
          </button>
          <button type="button" className="btn btn-primary btn-compact" onClick={() => setConfirmOpen(true)}>
            <Send size={15} aria-hidden="true" />
            Submit
          </button>
        </div>
      </header>

      <div className="exam-progress" aria-hidden="true">
        <span style={{ width: `${(answeredCount / paper.questions.length) * 100}%` }} />
      </div>

      <div className="exam-layout">
        <main className="exam-main" id="exam-main" tabIndex={-1}>
          <nav className="exam-subject-tabs" aria-label="Jump to a subject">
            {SUBJECT_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                className={`exam-subject-tab${currentSubject === id ? " is-active" : ""}`}
                aria-current={currentSubject === id ? "true" : undefined}
                onClick={() => goTo(subjectStarts[id])}
              >
                {SUBJECTS[id].name}
                <span className="num">
                  {paper.questions.filter((question) => question.subject === id && isAnswered(active.answers[question.id])).length}/25
                </span>
              </button>
            ))}
          </nav>

          <section className="exam-question card" aria-labelledby="exam-prompt">
            <div className="exam-question-head">
              <div className="exam-question-id">
                <span className="exam-qnum num">Question {active.currentIndex + 1}</span>
                <span className="badge badge-neutral">
                  {SUBJECTS[currentSubject].name} · {subjectIndex} of 25
                </span>
                <span className="badge badge-neutral">{current.type === "mcq" ? "Single correct" : "Numerical value"}</span>
              </div>
              <div className="exam-mark-row">
                <button
                  type="button"
                  className={`btn btn-ghost btn-compact${active.marked.includes(current.id) ? " is-active" : ""}`}
                  aria-pressed={active.marked.includes(current.id)}
                  onClick={toggleMark}
                >
                  {active.marked.includes(current.id) ? <Bookmark size={16} aria-hidden="true" /> : <Flag size={16} aria-hidden="true" />}
                  {active.marked.includes(current.id) ? "Marked" : "Mark for review"}
                </button>
              </div>
            </div>

            <p className="exam-prompt" id="exam-prompt">
              {current.prompt}
            </p>

            {current.type === "mcq" ? (
              <div className="option-list" role="group" aria-labelledby="exam-prompt">
                {current.options?.map((option, optionIndex) => {
                  const picked = active.answers[current.id] === optionIndex;
                  return (
                    <button
                      key={option}
                      type="button"
                      className={`option-button${picked ? " is-picked" : ""}`}
                      aria-pressed={picked}
                      onClick={() => selectMcq(optionIndex)}
                    >
                      <span className="option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                      <span className="option-text">{option}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="field numerical-field">
                <label className="label" htmlFor="exam-numerical">
                  Your answer (numerical value)
                </label>
                <input
                  id="exam-numerical"
                  className="input num"
                  inputMode="decimal"
                  autoComplete="off"
                  value={numericalRaw === undefined ? "" : String(numericalRaw)}
                  onChange={(event) => updateNumerical(event.target.value)}
                  placeholder="e.g. 12.5"
                  aria-invalid={numericalInvalid || validationMessage ? true : undefined}
                  aria-describedby="exam-numerical-hint"
                />
                <p className="form-hint" id="exam-numerical-hint">
                  Answers within ±0.05 of the exact value are accepted. A wrong or invalid entry scores −1; leave it blank to skip.
                </p>
                {numericalInvalid && (
                  <p className="field-error" role="alert">
                    Enter a plain number such as 12, −3.5 or 0.25. This entry will be marked wrong if you submit it.
                  </p>
                )}
              </div>
            )}

            {validationMessage && (
              <p className="field-error" role="alert">
                {validationMessage}
              </p>
            )}

            <div className="exam-actions">
              <div className="exam-actions-secondary">
                <button type="button" className="btn btn-ghost btn-compact" onClick={clearResponse} disabled={!isAnswered(active.answers[current.id])}>
                  <Eraser size={16} aria-hidden="true" />
                  Clear response
                </button>
              </div>
              <div className="exam-actions-primary">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => goTo(active.currentIndex - 1)}
                  disabled={active.currentIndex === 0}
                >
                  <ChevronLeft size={17} aria-hidden="true" />
                  Previous
                </button>
                <button type="button" className="btn btn-primary" onClick={saveAndNext} disabled={active.currentIndex === paper.questions.length - 1}>
                  Save &amp; Next
                  <ChevronRight size={17} aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          <div className="exam-footnote">
            <span>
              <span className="legend-swatch is-answered" aria-hidden="true" /> {answeredCount} answered
            </span>
            <span>
              <span className="legend-swatch is-unseen" aria-hidden="true" /> {unansweredCount} unanswered
            </span>
            <span>
              <span className="legend-swatch is-marked" aria-hidden="true" /> {markedCount} marked without an answer
            </span>
          </div>
        </main>

        <aside className="exam-aside" aria-label="Question palette">
          <div className="exam-aside-head">
            <h2>Question palette</h2>
            <span className="badge badge-neutral num">
              {answeredCount}/{paper.questions.length} answered
            </span>
          </div>
          {renderPalette()}
        </aside>
      </div>

      {paletteOpen && (
        <div className="palette-drawer-layer" role="presentation">
          <button type="button" className="palette-scrim" aria-label="Close question palette" onClick={() => setPaletteOpen(false)} />
          <aside className="palette-drawer" role="dialog" aria-modal="true" aria-label="Question palette">
            <div className="palette-drawer-head">
              <div>
                <h2>Question palette</h2>
                <span className="body-soft num">
                  {answeredCount} of {paper.questions.length} answered
                </span>
              </div>
              <button type="button" className="icon-button" aria-label="Close question palette" onClick={() => setPaletteOpen(false)}>
                <X size={19} aria-hidden="true" />
              </button>
            </div>
            {renderPalette()}
          </aside>
        </div>
      )}

      {confirmOpen && (
        <div className="modal-layer" role="presentation">
          <button type="button" className="modal-scrim" aria-label="Close submit confirmation" onClick={() => setConfirmOpen(false)} />
          <div className="confirm-modal card" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
            <div className="confirm-icon">
              <AlertTriangle size={24} aria-hidden="true" />
            </div>
            <h2 className="display display-md" id="confirm-title">
              Submit the paper?
            </h2>
            <p className="body-soft">You cannot change answers after submitting. The timer stops and your review is saved on this device.</p>
            <dl className="confirm-stats">
              <div>
                <dt>Answered</dt>
                <dd className="num">{answeredCount}</dd>
              </div>
              <div>
                <dt>Not answered</dt>
                <dd className="num">{unansweredCount}</dd>
              </div>
              <div>
                <dt>Marked for review</dt>
                <dd className="num">{active.marked.length}</dd>
              </div>
              <div>
                <dt>Time left</dt>
                <dd className="num">{formatClock(remainingSec)}</dd>
              </div>
            </dl>
            {unansweredCount > 0 && (
              <p className="notice notice-warn">
                <AlertTriangle size={17} aria-hidden="true" />
                <span>
                  {unansweredCount} {unansweredCount === 1 ? "question is" : "questions are"} still unanswered. They score zero; there is no penalty for leaving them.
                </span>
              </p>
            )}
            <div className="confirm-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmOpen(false)}>
                <ArrowLeft size={17} aria-hidden="true" />
                Keep writing
              </button>
              <button type="button" className="btn btn-accent" onClick={() => finalize()}>
                <Send size={17} aria-hidden="true" />
                Submit and see results
              </button>
            </div>
          </div>
        </div>
      )}

      {autoSubmitted && (
        <div className="modal-layer">
          <div className="confirm-modal card" role="status" aria-live="assertive">
            <div className="confirm-icon">
              <Clock3 size={24} aria-hidden="true" />
            </div>
            <h2 className="display display-md">Time is up</h2>
            <p className="body-soft">Your paper is being submitted automatically. Taking you to the review…</p>
            <button type="button" className="btn btn-primary" onClick={() => finalizeRef.current()}>
              Open my result
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function BookOpenFallback() {
  return (
    <div className="confirm-icon">
      <Grid3X3 size={24} aria-hidden="true" />
    </div>
  );
}
