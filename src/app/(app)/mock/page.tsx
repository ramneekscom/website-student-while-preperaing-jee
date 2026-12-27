"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock3, FileText, ListChecks, Play, RotateCcw, TriangleAlert } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { MOCK_PAPER, sectionQuestions } from "@/data/mock";
import { EXAM_PATTERN, SUBJECTS, SUBJECT_ORDER } from "@/data/subjects";
import { formatClock, formatLongDate, formatMinutes } from "@/lib/dates";
import { accuracyPercent } from "@/lib/scoring";

const RULES = [
  `The paper has ${EXAM_PATTERN.questions} questions: 25 each in Physics, Chemistry and Mathematics.`,
  "Every subject opens with 20 single-correct MCQs and ends with 5 numerical-value questions. Numerical answers are checked within ±0.05.",
  "Scoring is +4 for a correct answer and −1 for an incorrect answer. Unattempted questions score zero, so the total can go below zero.",
  "The timer runs for 180 minutes and keeps running if you refresh or close the tab. When it reaches zero the paper is submitted automatically.",
  "Use the palette to jump between questions. Mark questions for review and return to them before submitting.",
];

export default function MockPage() {
  const { data, hydrated, setActiveMock } = useApp();
  const router = useRouter();
  const active = data.activeMock;

  function startMock() {
    const started = new Date();
    const ends = new Date(started.getTime() + MOCK_PAPER.durationMin * 60000);
    const firstId = MOCK_PAPER.questions[0]?.id;
    setActiveMock({
      paperId: MOCK_PAPER.id,
      startedAt: started.toISOString(),
      endsAt: ends.toISOString(),
      currentIndex: 0,
      answers: {},
      marked: [],
      visited: firstId ? [firstId] : [],
      timeByQuestion: {},
      lastTickAt: started.toISOString(),
    });
    router.push("/mock/paper");
  }

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <p className="eyebrow eyebrow-accent">Mock · Full-length paper</p>
          <h1 className="display display-xl">Sit one real paper before the real one.</h1>
          <p className="lede">
            {MOCK_PAPER.title} follows the JEE Main 2027 pattern: 75 original questions, a 180-minute clock and negative marking.
            Finish it in one sitting, then read the review before you touch another chapter.
          </p>
        </div>
        <div className="mock-score-chip">
          <span className="num">{EXAM_PATTERN.marks}</span>
          <small>marks · {EXAM_PATTERN.minutes} min</small>
        </div>
      </header>

      {!hydrated ? (
        <div className="skeleton skeleton-hero" aria-hidden="true" />
      ) : active ? (
        <section className="resume-banner card card-pad" aria-labelledby="resume-title">
          <div className="resume-main">
            <span className="badge badge-warn">
              <Clock3 size={14} aria-hidden="true" />
              Paper in progress
            </span>
            <h2 className="section-title" id="resume-title">
              You have a mock still running
            </h2>
            <p className="body-soft">
              Started {formatLongDate(active.startedAt)} at{" "}
              {new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(new Date(active.startedAt))}. The
              clock has not stopped, so go back and finish, or discard it and start fresh.
            </p>
          </div>
          <div className="button-row">
            <Link href="/mock/paper" className="btn btn-primary btn-lg">
              <Play size={18} aria-hidden="true" />
              Resume the paper
            </Link>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                if (window.confirm("Discard the mock in progress? Its answers will be lost.")) {
                  setActiveMock(null);
                }
              }}
            >
              <RotateCcw size={17} aria-hidden="true" />
              Discard attempt
            </button>
          </div>
        </section>
      ) : (
        <section className="mock-start card card-pad" aria-labelledby="start-title">
          <div className="mock-start-main">
            <p className="eyebrow">Ready when you are</p>
            <h2 className="display display-lg" id="start-title">
              {MOCK_PAPER.title}
            </h2>
            <p className="body-soft">{MOCK_PAPER.subtitle}</p>
            <ul className="check-list">
              <li>
                <CheckCircle2 size={18} aria-hidden="true" />
                75 fresh questions covering all 54 syllabus units
              </li>
              <li>
                <CheckCircle2 size={18} aria-hidden="true" />
                Timer survives refresh; auto-submits at zero
              </li>
              <li>
                <CheckCircle2 size={18} aria-hidden="true" />
                Full review with chapter strengths, weak areas and slowest questions
              </li>
            </ul>
            <button type="button" className="btn btn-primary btn-lg" onClick={startMock}>
              <Play size={18} aria-hidden="true" />
              Start the 180-minute mock
            </button>
            <p className="form-hint">Keep this tab open. Answers save after every click on this device.</p>
          </div>
          <div className="mock-start-side" aria-label="Paper pattern">
            <div className="pattern-row">
              <span>Questions</span>
              <strong className="num">{EXAM_PATTERN.questions}</strong>
            </div>
            <div className="pattern-row">
              <span>Marks</span>
              <strong className="num">{EXAM_PATTERN.marks}</strong>
            </div>
            <div className="pattern-row">
              <span>Time</span>
              <strong className="num">{EXAM_PATTERN.minutes} min</strong>
            </div>
            <div className="pattern-row">
              <span>Correct</span>
              <strong className="num">+{EXAM_PATTERN.correct}</strong>
            </div>
            <div className="pattern-row">
              <span>Incorrect</span>
              <strong className="num">−{Math.abs(EXAM_PATTERN.incorrect)}</strong>
            </div>
          </div>
        </section>
      )}

      <section className="card card-pad" aria-labelledby="pattern-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">Section structure</p>
            <h2 className="section-title" id="pattern-title">
              25 questions, 100 marks per subject
            </h2>
          </div>
          <ListChecks size={22} className="section-icon" aria-hidden="true" />
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Subject</th>
                <th scope="col">MCQs</th>
                <th scope="col">Numerical</th>
                <th scope="col">Total questions</th>
                <th scope="col">Marks</th>
                <th scope="col">Starts at</th>
              </tr>
            </thead>
            <tbody>
              {SUBJECT_ORDER.map((subjectId, subjectIndex) => {
                const questions = sectionQuestions(MOCK_PAPER, subjectId);
                return (
                  <tr key={subjectId}>
                    <th scope="row">{SUBJECTS[subjectId].name}</th>
                    <td className="num">{questions.filter((question) => question.type === "mcq").length}</td>
                    <td className="num">{questions.filter((question) => question.type === "numerical").length}</td>
                    <td className="num">{questions.length}</td>
                    <td className="num">{questions.length * EXAM_PATTERN.correct}</td>
                    <td className="num">Q{subjectIndex * 25 + 1}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="desk-grid desk-grid-even">
        <section className="card card-pad" aria-labelledby="rules-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">Before you begin</p>
              <h2 className="section-title" id="rules-title">
                How the paper works
              </h2>
            </div>
            <FileText size={22} className="section-icon" aria-hidden="true" />
          </div>
          <ol className="rule-list">
            {RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ol>
          <p className="notice notice-warn">
            <TriangleAlert size={17} aria-hidden="true" />
            <span>
              A mock is a diagnostic, not a verdict. A low first score usually means the paper exposed gaps early, which is the
              point.
            </span>
          </p>
        </section>

        <section className="card card-pad" aria-labelledby="attempts-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">Past attempts</p>
              <h2 className="section-title" id="attempts-title">
                Your mock record
              </h2>
            </div>
            <span className="badge badge-neutral num">{data.mockAttempts.length} written</span>
          </div>
          {data.mockAttempts.length === 0 ? (
            <div className="empty-state empty-state-inline">
              <FileText size={26} aria-hidden="true" />
              <h3>No attempts yet</h3>
              <p>Your score, subject split and chapter review will be saved here after your first paper.</p>
            </div>
          ) : (
            <ul className="history-list">
              {data.mockAttempts.map((attempt) => {
                const accuracy = accuracyPercent(attempt.correct, attempt.incorrect);
                return (
                  <li key={attempt.id}>
                    <div>
                      <strong>{attempt.title}</strong>
                      <span className="history-meta">
                        {formatLongDate(attempt.completedAt)} · {formatClock(attempt.durationSec)} · {Math.round(accuracy)}% accuracy
                      </span>
                    </div>
                    <Link href={`/mock/results/${attempt.id}`} className="btn btn-secondary btn-compact">
                      <span className="num">{attempt.score}/300</span>
                      Review
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
