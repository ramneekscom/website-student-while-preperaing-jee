"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, BookOpen, Check, Search, X } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ALL_CHAPTERS, chaptersBySubject, subjectName } from "@/data/index";
import { SUBJECTS, SUBJECT_ORDER } from "@/data/subjects";
import { accuracyPercent } from "@/lib/scoring";
import type { SubjectId } from "@/lib/types";

type Filter = "all" | SubjectId;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All subjects" },
  ...SUBJECT_ORDER.map((id) => ({ id: id as Filter, label: SUBJECTS[id].name })),
];

export default function LearnPage() {
  const { data, hydrated } = useApp();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const latestPractice = useMemo(() => {
    const map = new Map<string, (typeof data.practiceAttempts)[number]>();
    for (const attempt of data.practiceAttempts) {
      const existing = map.get(attempt.chapterId);
      if (!existing || new Date(attempt.completedAt) > new Date(existing.completedAt)) {
        map.set(attempt.chapterId, attempt);
      }
    }
    return map;
  }, [data.practiceAttempts]);

  const pool = filter === "all" ? ALL_CHAPTERS : chaptersBySubject(filter);
  const normalised = query.trim().toLowerCase();
  const chapters = normalised
    ? pool.filter((chapter) => {
        const haystack = `${chapter.title} ${chapter.blurb} ${chapter.keyPoints.join(" ")} ${chapter.officialScope.join(" ")} ${subjectName(chapter.subject)}`.toLowerCase();
        return haystack.includes(normalised);
      })
    : pool;
  const readCount = ALL_CHAPTERS.filter((chapter) => data.readChapters.includes(chapter.id)).length;

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <p className="eyebrow eyebrow-accent">Learn · 54 units</p>
          <h1 className="display display-xl">The whole syllabus, one shelf.</h1>
          <p className="lede">
            Every unit in the official JEE Main 2027 syllabus, with a short original lesson, the formulas worth knowing and the
            mistakes examiners count on.
          </p>
        </div>
        <div className="learn-progress-pill" aria-label={`${readCount} of ${ALL_CHAPTERS.length} chapters marked as read`}>
          <span className="num">
            {hydrated ? readCount : "–"} / {ALL_CHAPTERS.length}
          </span>
          <small>marked read</small>
        </div>
      </header>

      <div className="filter-bar">
        <div className="tab-row" role="tablist" aria-label="Filter chapters by subject">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={`tab${filter === item.id ? " is-active" : ""}`}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
              <span className="tab-count num">
                {item.id === "all" ? ALL_CHAPTERS.length : chaptersBySubject(item.id).length}
              </span>
            </button>
          ))}
        </div>
        <div className="search-field">
          <Search size={18} aria-hidden="true" />
          <label htmlFor="chapter-search" className="sr-only">
            Search chapters
          </label>
          <input
            id="chapter-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search: capacitor, aldehydes, vectors…"
            autoComplete="off"
          />
          {query && (
            <button type="button" className="search-clear" onClick={() => setQuery("")} aria-label="Clear search">
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <p className="result-count" role="status" aria-live="polite">
        {hydrated
          ? `Showing ${chapters.length} ${chapters.length === 1 ? "chapter" : "chapters"}${filter === "all" ? "" : ` in ${subjectName(filter)}`}${normalised ? ` for “${query.trim()}”` : ""}.`
          : "Loading your progress…"}
      </p>

      {chapters.length === 0 ? (
        <div className="empty-state card">
          <Search size={30} aria-hidden="true" />
          <h2>No chapter matches “{query.trim()}”</h2>
          <p>
            {filter === "all"
              ? "Try a shorter word such as “motion”, “bond” or “matrix”. The chapter title usually carries the exam name."
              : `Nothing in ${subjectName(filter)} matches that. The same topic may sit under another subject.`}
          </p>
          <div className="button-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Clear search and show all 54
            </button>
          </div>
        </div>
      ) : (
        <div className="chapter-grid" aria-busy={!hydrated}>
          {chapters.map((chapter) => {
            const isRead = hydrated && data.readChapters.includes(chapter.id);
            const attempt = hydrated ? latestPractice.get(chapter.id) : undefined;
            const accuracy = attempt ? accuracyPercent(attempt.score, attempt.total - attempt.score) : null;
            const subject = SUBJECTS[chapter.subject];
            return (
              <article key={chapter.id} className="chapter-card" style={{ ["--subject" as string]: subject.color }}>
                <div className="chapter-card-top">
                  <span className="chapter-unit">
                    {subject.shortName} · Unit {chapter.unit}
                  </span>
                  <span className="chapter-time num">{chapter.minutes} min</span>
                </div>
                <h2 className="chapter-title">
                  <Link href={`/learn/${chapter.id}`}>{chapter.title}</Link>
                </h2>
                <p className="chapter-blurb">{chapter.blurb}</p>
                <div className="chapter-status">
                  {!hydrated ? (
                    <span className="skeleton skeleton-chip" aria-hidden="true" />
                  ) : (
                    <>
                      <span className={`badge ${isRead ? "badge-success" : "badge-neutral"}`}>
                        {isRead && <Check size={13} aria-hidden="true" />}
                        {isRead ? "Read" : "Not read"}
                      </span>
                      {attempt ? (
                        <span className={`badge num ${accuracy !== null && accuracy >= 75 ? "badge-success" : "badge-warn"}`}>
                          Practised · {attempt.score}/{attempt.total}
                        </span>
                      ) : (
                        <span className="badge badge-neutral">Not practised</span>
                      )}
                    </>
                  )}
                </div>
                <div className="chapter-actions">
                  <Link href={`/learn/${chapter.id}`} className="btn btn-secondary btn-compact">
                    <BookOpen size={15} aria-hidden="true" />
                    Read lesson
                  </Link>
                  <Link href={`/practice/${chapter.id}`} className="btn btn-primary btn-compact">
                    Practise
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
