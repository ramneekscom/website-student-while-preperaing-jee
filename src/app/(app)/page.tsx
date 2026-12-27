"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Circle,
  Clock3,
  Flame,
  Plus,
  Target,
  Timer,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useApp, todayKey } from "@/components/AppProvider";
import { ALL_CHAPTERS, CHAPTERS_BY_ID, getChapter, subjectName } from "@/data/index";
import { EXAM_SESSIONS, SUBJECTS } from "@/data/subjects";
import { dayKeyOffset, formatClock, formatLongDate, formatMinutes, getCountdown, localDayKey } from "@/lib/dates";
import { accuracyPercent } from "@/lib/scoring";
import type { Chapter, ChapterStat, SubjectId } from "@/lib/types";

interface WeakSpot {
  chapter: Chapter;
  accuracy: number;
  wrong: number;
  seen: number;
  source: string;
}

function buildWeakSpots(
  practiceAttempts: ReturnType<typeof useApp>["data"]["practiceAttempts"],
  mockStats: Record<string, ChapterStat>[],
): WeakSpot[] {
  const tally = new Map<string, { correct: number; incorrect: number; source: string }>();
  const add = (chapterId: string, correct: number, incorrect: number, source: string) => {
    const entry = tally.get(chapterId) ?? { correct: 0, incorrect: 0, source };
    entry.correct += correct;
    entry.incorrect += incorrect;
    entry.source = source;
    tally.set(chapterId, entry);
  };

  for (const attempt of practiceAttempts) {
    const missed = Math.max(0, attempt.total - attempt.score);
    add(attempt.chapterId, attempt.score, missed, "Practice");
  }
  for (const stats of mockStats) {
    for (const stat of Object.values(stats)) {
      if (stat.correct + stat.incorrect > 0) add(stat.chapterId, stat.correct, stat.incorrect, "Mock");
    }
  }

  const spots: WeakSpot[] = [];
  for (const [chapterId, entry] of tally) {
    const chapter = CHAPTERS_BY_ID[chapterId];
    if (!chapter) continue;
    const seen = entry.correct + entry.incorrect;
    const accuracy = accuracyPercent(entry.correct, entry.incorrect);
    if (seen > 0 && accuracy < 75) {
      spots.push({ chapter, accuracy, wrong: entry.incorrect, seen, source: entry.source });
    }
  }
  return spots.sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong).slice(0, 3);
}

function TodaySkeleton() {
  return (
    <div className="page-stack" aria-busy="true" aria-label="Loading your study desk">
      <div className="skeleton skeleton-title" />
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

export default function TodayPage() {
  const {
    data,
    hydrated,
    toggleBaseTask,
    addCustomTask,
    toggleCustomTask,
    removeCustomTask,
    recordSession,
  } = useApp();
  const [sessionMinutes, setSessionMinutes] = useState("25");
  const [sessionChapter, setSessionChapter] = useState("");
  const [sessionNote, setSessionNote] = useState("");
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionSaved, setSessionSaved] = useState<string | null>(null);
  const [taskText, setTaskText] = useState("");
  const [taskError, setTaskError] = useState<string | null>(null);

  const today = todayKey();

  const recommended = useMemo<Chapter>(() => {
    const practiced = new Map<string, { correct: number; seen: number }>();
    for (const attempt of data.practiceAttempts) {
      const entry = practiced.get(attempt.chapterId) ?? { correct: 0, seen: 0 };
      entry.correct += attempt.score;
      entry.seen += attempt.total;
      practiced.set(attempt.chapterId, entry);
    }
    const unread = ALL_CHAPTERS.find((chapter) => !data.readChapters.includes(chapter.id));
    if (unread) return unread;

    let best = ALL_CHAPTERS[0];
    let bestScore = Number.POSITIVE_INFINITY;
    for (const chapter of ALL_CHAPTERS) {
      const entry = practiced.get(chapter.id);
      const score = entry && entry.seen > 0 ? entry.correct / entry.seen : entry ? 1.01 : 0.99;
      if (score < bestScore) {
        best = chapter;
        bestScore = score;
      }
    }
    return best;
  }, [data.practiceAttempts, data.readChapters]);

  const week = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const ago = 6 - index;
      const key = dayKeyOffset(ago);
      const minutes = data.sessions
        .filter((session) => localDayKey(session.completedAt) === key)
        .reduce((sum, session) => sum + session.minutes, 0);
      return {
        key,
        minutes,
        label: new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(new Date(`${key}T12:00:00`)),
        isToday: key === today,
      };
    });
    const max = Math.max(data.settings.dailyMinutes, ...days.map((day) => day.minutes), 1);
    return { days, max };
  }, [data.sessions, data.settings.dailyMinutes, today]);

  if (!hydrated) return <TodaySkeleton />;

  const session = data.settings.session;
  const sessionMeta = EXAM_SESSIONS[session];
  const countdown = getCountdown(session);
  const todaySessions = data.sessions.filter((item) => localDayKey(item.completedAt) === today);
  const todayMinutes = todaySessions.reduce((sum, item) => sum + item.minutes, 0);
  const dailyTarget = data.settings.dailyMinutes;
  const dayPercent = Math.min(100, Math.round((todayMinutes / dailyTarget) * 100));
  const mockStats = data.mockAttempts.map((attempt) => attempt.chapterStats);
  const weakSpots = buildWeakSpots(data.practiceAttempts, mockStats);
  const readCount = data.readChapters.filter((id) => CHAPTERS_BY_ID[id]).length;
  const practiceCount = new Set(data.practiceAttempts.map((attempt) => attempt.chapterId)).size;
  const attemptedThisPlan = data.plan.date === today ? data.plan.doneBase : [];
  const customTasks = data.plan.date === today ? data.plan.custom : [];
  const planBase = [
    {
      id: `read:${recommended.id}`,
      label: `Read ${recommended.title}`,
      meta: `${formatMinutes(recommended.minutes)} · ${subjectName(recommended.subject)}`,
      href: `/learn/${recommended.id}`,
    },
    {
      id: `practice:${recommended.id}`,
      label: `Solve 3 practice questions on this chapter`,
      meta: "Immediate feedback and worked solutions",
      href: `/practice/${recommended.id}`,
    },
    {
      id: `recall:${recommended.id}`,
      label: "Write key formulas from memory, then check",
      meta: `${recommended.formulas.length} formulas in the lesson`,
      href: `/learn/${recommended.id}#formulas`,
    },
  ];
  const planDone = [...planBase.filter((task) => attemptedThisPlan.includes(task.id)), ...customTasks.filter((task) => task.done)].length;
  const planTotal = planBase.length + customTasks.length;
  const lastPractice = data.practiceAttempts.slice(0, 4);
  const lastMocks = data.mockAttempts.slice(0, 3);
  const recommendedSubject = SUBJECTS[recommended.subject];

  function submitSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const minutes = Number(sessionMinutes);
    if (!sessionMinutes.trim() || !Number.isFinite(minutes) || minutes < 1 || minutes > 600) {
      setSessionError("Enter a focus time between 1 and 600 minutes.");
      setSessionSaved(null);
      return;
    }
    const chapter = sessionChapter ? getChapter(sessionChapter) : undefined;
    const label = sessionNote.trim() || chapter?.title || "General study";
    recordSession({ chapterId: chapter?.id ?? null, label, minutes });
    setSessionError(null);
    setSessionSaved(`Logged ${Math.round(minutes)} min: ${label}.`);
    setSessionNote("");
  }

  function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!taskText.trim()) {
      setTaskError("Write a task first, for example: revise thermodynamics formulas.");
      return;
    }
    if (taskText.trim().length > 140) {
      setTaskError("Keep a task under 140 characters.");
      return;
    }
    addCustomTask(taskText);
    setTaskText("");
    setTaskError(null);
  }

  return (
    <div className="page-stack">
      <header className="page-heading today-heading">
        <div>
          <p className="eyebrow eyebrow-accent">{formatLongDate(new Date(), true)} · Study desk</p>
          <h1 className="display display-xl">One honest hour at a time.</h1>
          <p className="lede">
            JEE Main rewards steady repetition. Pick the next chapter, sit with it, then prove it with three questions.
          </p>
        </div>
        <Link href="/settings" className="btn btn-quiet btn-compact today-setting-link">
          <Target size={16} aria-hidden="true" />
          Target {formatMinutes(dailyTarget)}/day
        </Link>
      </header>

      <section className="next-hour" aria-labelledby="next-hour-title">
        <div className="next-hour-glow" aria-hidden="true" />
        <div className="next-hour-main">
          <p className="eyebrow next-hour-eyebrow" id="next-hour-title">
            <Clock3 size={15} aria-hidden="true" />
            Your next hour
          </p>
          <p className="next-hour-subject">
            {recommendedSubject.name} · Unit {recommended.unit}
          </p>
          <h2 className="display next-hour-title">{recommended.title}</h2>
          <p className="next-hour-blurb">{recommended.blurb}</p>
          <div className="button-row next-hour-actions">
            <Link href={`/learn/${recommended.id}`} className="btn btn-accent">
              <BookOpen size={17} aria-hidden="true" />
              Open the lesson
            </Link>
            <Link href={`/practice/${recommended.id}`} className="btn btn-on-ink">
              Practise 3 questions
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <dl className="next-hour-facts">
          <div>
            <dt>Suggested time</dt>
            <dd className="num">{formatMinutes(recommended.minutes)}</dd>
          </div>
          <div>
            <dt>In your plan</dt>
            <dd className="num">
              {planDone}/{planTotal}
            </dd>
          </div>
          <div>
            <dt>Today&apos;s focus</dt>
            <dd className="num">
              {todayMinutes}
              <span> / {dailyTarget} min</span>
            </dd>
          </div>
        </dl>
      </section>

      <section className="stat-band" aria-label="Preparation at a glance">
        <div className="stat-cell">
          <span className="stat-label">{sessionMeta.label} begins</span>
          <strong className="stat-value num">{countdown.passed ? "Now" : `${countdown.days} days`}</strong>
          <span className="stat-note">
            {sessionMeta.short}, 9:00 am IST{!countdown.passed ? ` · ${countdown.hours}h ${countdown.minutes}m left` : ""}
          </span>
        </div>
        <div className="stat-cell">
          <span className="stat-label">Lessons read</span>
          <strong className="stat-value num">{readCount} / {ALL_CHAPTERS.length}</strong>
          <span className="stat-note">Across Physics, Chemistry and Maths</span>
        </div>
        <div className="stat-cell">
          <span className="stat-label">Chapters practised</span>
          <strong className="stat-value num">{practiceCount} / {ALL_CHAPTERS.length}</strong>
          <span className="stat-note">{data.practiceAttempts.length} practice sets completed</span>
        </div>
        <div className="stat-cell">
          <span className="stat-label">Full-length mocks</span>
          <strong className="stat-value num">{data.mockAttempts.length}</strong>
          <span className="stat-note">
            {data.activeMock ? "One mock is in progress" : data.mockAttempts.length ? `Best ${Math.max(...data.mockAttempts.map((item) => item.score))}/300` : "No mock written yet"}
          </span>
        </div>
      </section>

      <div className="desk-grid">
        <section className="card card-pad" aria-labelledby="plan-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">Today&apos;s plan</p>
              <h2 className="section-title" id="plan-title">
                Three small promises
              </h2>
            </div>
            <span className="badge badge-neutral num">
              {planDone}/{planTotal} done
            </span>
          </div>
          <div className="plan-progress" aria-hidden="true">
            <span style={{ width: `${planTotal ? (planDone / planTotal) * 100 : 0}%` }} />
          </div>
          <ul className="task-list">
            {planBase.map((task) => {
              const done = attemptedThisPlan.includes(task.id);
              return (
                <li key={task.id} className={`task-row${done ? " is-done" : ""}`}>
                  <button
                    type="button"
                    className="task-check"
                    role="checkbox"
                    aria-checked={done}
                    aria-label={`${done ? "Mark as not done" : "Mark as done"}: ${task.label}`}
                    onClick={() => toggleBaseTask(task.id)}
                  >
                    {done ? <Check size={16} aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}
                  </button>
                  <div className="task-copy">
                    <span className="task-label">{task.label}</span>
                    <span className="task-meta">{task.meta}</span>
                  </div>
                  <Link href={task.href} className="task-link" aria-label={`Open: ${task.label}`}>
                    Open
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
            {customTasks.map((task) => (
              <li key={task.id} className={`task-row${task.done ? " is-done" : ""}`}>
                <button
                  type="button"
                  className="task-check"
                  role="checkbox"
                  aria-checked={task.done}
                  aria-label={`${task.done ? "Mark as not done" : "Mark as done"}: ${task.text}`}
                  onClick={() => toggleCustomTask(task.id)}
                >
                  {task.done ? <Check size={16} aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}
                </button>
                <div className="task-copy">
                  <span className="task-label">{task.text}</span>
                  <span className="task-meta">Your own task</span>
                </div>
                <button
                  type="button"
                  className="icon-button icon-button-sm"
                  aria-label={`Remove task: ${task.text}`}
                  onClick={() => removeCustomTask(task.id)}
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <form className="inline-form" onSubmit={submitTask} noValidate>
            <label htmlFor="custom-task" className="sr-only">
              Add your own task for today
            </label>
            <input
              id="custom-task"
              className="input"
              value={taskText}
              onChange={(event) => {
                setTaskText(event.target.value);
                if (taskError) setTaskError(null);
              }}
              placeholder="Add your own task for today"
              maxLength={160}
              aria-invalid={taskError ? true : undefined}
              aria-describedby={taskError ? "custom-task-error" : undefined}
            />
            <button type="submit" className="btn btn-secondary">
              <Plus size={17} aria-hidden="true" />
              Add
            </button>
          </form>
          {taskError && (
            <p className="field-error" id="custom-task-error" role="alert">
              {taskError}
            </p>
          )}
          {customTasks.length === 0 && !taskError && (
            <p className="form-hint">Nothing else on the list? Keep it to three promises if you can.</p>
          )}
        </section>

        <section className="card card-pad" aria-labelledby="focus-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">Focus log</p>
              <h2 className="section-title" id="focus-title">
                Log a sitting
              </h2>
            </div>
            <Flame size={22} className="section-icon" aria-hidden="true" />
          </div>
          <p className="body-soft">
            Count only the minutes your phone was face down. Honest logs make the weekly chart worth reading.
          </p>
          <form className="form-stack" onSubmit={submitSession} noValidate>
            <div className="field-row">
              <div className="field">
                <label className="label" htmlFor="focus-minutes">
                  Minutes
                </label>
                <input
                  id="focus-minutes"
                  className="input num"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={600}
                  step={1}
                  value={sessionMinutes}
                  onChange={(event) => {
                    setSessionMinutes(event.target.value);
                    if (sessionError) setSessionError(null);
                  }}
                  aria-invalid={sessionError ? true : undefined}
                  aria-describedby={sessionError ? "focus-error" : undefined}
                />
              </div>
              <div className="field field-grow">
                <label className="label" htmlFor="focus-chapter">
                  Chapter (optional)
                </label>
                <select
                  id="focus-chapter"
                  className="select"
                  value={sessionChapter}
                  onChange={(event) => setSessionChapter(event.target.value)}
                >
                  <option value="">General study</option>
                  {ALL_CHAPTERS.map((chapter) => (
                    <option key={chapter.id} value={chapter.id}>
                      {SUBJECTS[chapter.subject].shortName} · {chapter.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="focus-note">
                What did you work on? (optional)
              </label>
              <input
                id="focus-note"
                className="input"
                value={sessionNote}
                onChange={(event) => setSessionNote(event.target.value)}
                placeholder="e.g. Rotational motion — pulley problems"
                maxLength={100}
              />
            </div>
            {sessionError && (
              <p className="field-error" id="focus-error" role="alert">
                {sessionError}
              </p>
            )}
            <button type="submit" className="btn btn-primary btn-full">
              <Clock3 size={17} aria-hidden="true" />
              Log focus time
            </button>
            <p className="form-status" role="status">
              {sessionSaved ?? ""}
            </p>
          </form>
          <div className="quick-minutes" aria-label="Quick focus presets">
            {[25, 45, 60].map((value) => (
              <button
                key={value}
                type="button"
                className="chip"
                onClick={() => {
                  setSessionMinutes(String(value));
                  setSessionError(null);
                }}
              >
                {value} min
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className="desk-grid desk-grid-even">
        <section className="card card-pad" aria-labelledby="momentum-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">Last 7 days</p>
              <h2 className="section-title" id="momentum-title">
                Momentum
              </h2>
            </div>
            <TrendingUp size={22} className="section-icon" aria-hidden="true" />
          </div>
          <p className="body-soft">
            {todayMinutes} of {dailyTarget} minutes done today · {dayPercent}% of your daily target.
          </p>
          <div className="momentum-chart" role="img" aria-label={`Focus minutes over the last seven days: ${week.days.map((day) => `${day.label} ${day.minutes} minutes`).join(", ")}.`}>
            {week.days.map((day) => (
              <div key={day.key} className={`momentum-col${day.isToday ? " is-today" : ""}`}>
                <span className="momentum-value num">{day.minutes > 0 ? day.minutes : ""}</span>
                <div className="momentum-track">
                  <span
                    className="momentum-bar"
                    style={{ height: `${day.minutes > 0 ? Math.max(6, (day.minutes / week.max) * 100) : 2}%` }}
                  />
                </div>
                <span className="momentum-day">{day.isToday ? "Today" : day.label}</span>
              </div>
            ))}
          </div>
          <dl className="mini-facts">
            <div>
              <dt>This week</dt>
              <dd className="num">{formatMinutes(week.days.reduce((sum, day) => sum + day.minutes, 0))}</dd>
            </div>
            <div>
              <dt>Sittings logged</dt>
              <dd className="num">{data.sessions.length}</dd>
            </div>
            <div>
              <dt>Daily target</dt>
              <dd className="num">{dailyTarget} min</dd>
            </div>
          </dl>
        </section>

        <section className="card card-pad" aria-labelledby="weak-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">Fix first</p>
              <h2 className="section-title" id="weak-title">
                Weak spots
              </h2>
            </div>
            <Target size={22} className="section-icon" aria-hidden="true" />
          </div>
          {weakSpots.length === 0 ? (
            <div className="empty-state empty-state-inline">
              <Target size={26} aria-hidden="true" />
              <h3>No weak spots yet</h3>
              <p>Finish a practice set or a mock. Chapters under 75% accuracy will appear here with what to do next.</p>
              <Link href="/learn" className="btn btn-secondary btn-compact">
                Choose a chapter
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <ul className="weak-list">
              {weakSpots.map((spot) => (
                <li key={spot.chapter.id} className="weak-row">
                  <div className="weak-copy">
                    <span className="weak-subject">{subjectName(spot.chapter.subject)}</span>
                    <strong>{spot.chapter.title}</strong>
                    <span className="weak-meta">
                      {Math.round(spot.accuracy)}% accuracy · {spot.wrong} missed in {spot.source.toLowerCase()}
                    </span>
                  </div>
                  <div className="weak-actions">
                    <Link href={`/learn/${spot.chapter.id}`} className="btn btn-secondary btn-compact">
                      Re-read
                    </Link>
                    <Link href={`/practice/${spot.chapter.id}`} className="btn btn-primary btn-compact">
                      Retry
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card card-pad" aria-labelledby="history-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">Recent work</p>
            <h2 className="section-title" id="history-title">
              Practice and mock history
            </h2>
          </div>
          <Link href="/mock" className="btn btn-secondary btn-compact">
            <Timer size={16} aria-hidden="true" />
            Go to mock
          </Link>
        </div>
        {lastPractice.length === 0 && lastMocks.length === 0 ? (
          <div className="empty-state empty-state-inline">
            <BookOpen size={26} aria-hidden="true" />
            <h3>Your history starts with one chapter</h3>
            <p>Practice sets score three questions each. A full mock is 75 questions in 180 minutes with negative marking.</p>
            <div className="button-row">
              <Link href={`/practice/${recommended.id}`} className="btn btn-primary btn-compact">
                Try the first practice set
              </Link>
              <Link href="/mock" className="btn btn-secondary btn-compact">
                See the mock pattern
              </Link>
            </div>
          </div>
        ) : (
          <div className="history-columns">
            <div>
              <h3 className="mini-heading">Practice sets</h3>
              {lastPractice.length === 0 ? (
                <p className="body-soft">No practice sets yet. Three questions is enough to start.</p>
              ) : (
                <ul className="history-list">
                  {lastPractice.map((attempt) => {
                    const chapter = CHAPTERS_BY_ID[attempt.chapterId];
                    return (
                      <li key={attempt.id}>
                        <div>
                          <strong>{chapter?.title ?? "Practice set"}</strong>
                          <span className="history-meta">
                            {subjectName(attempt.subject)} · {formatLongDate(attempt.completedAt)} · {formatClock(attempt.durationSec)}
                          </span>
                        </div>
                        <span className={`badge num ${accuracyPercent(attempt.score, attempt.total - attempt.score) >= 75 ? "badge-success" : "badge-warn"}`}>
                          {attempt.score}/{attempt.total}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div>
              <h3 className="mini-heading">Full-length mocks</h3>
              {lastMocks.length === 0 ? (
                <p className="body-soft">
                  No mock written yet. The paper follows the 2027 pattern: 25 questions and 100 marks per subject.
                </p>
              ) : (
                <ul className="history-list">
                  {lastMocks.map((attempt) => (
                    <li key={attempt.id}>
                      <div>
                        <strong>{attempt.title}</strong>
                        <span className="history-meta">
                          {formatLongDate(attempt.completedAt)} · {formatClock(attempt.durationSec)} · {attempt.correct} correct, {attempt.incorrect} wrong
                        </span>
                      </div>
                      <Link href={`/mock/results/${attempt.id}`} className="btn btn-secondary btn-compact">
                        <span className="num">{attempt.score}/300</span> review
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
