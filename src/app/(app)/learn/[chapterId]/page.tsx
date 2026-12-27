import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock3,
  ExternalLink,
  Lightbulb,
  ListChecks,
  PenLine,
  Sigma,
} from "lucide-react";
import { LessonControls } from "@/components/LessonControls";
import { ALL_CHAPTERS, chaptersBySubject, getChapter } from "@/data/index";
import { SUBJECTS } from "@/data/subjects";
import { formatMinutes } from "@/lib/dates";

export function generateStaticParams() {
  return ALL_CHAPTERS.map((chapter) => ({ chapterId: chapter.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ chapterId: string }> }): Promise<Metadata> {
  const { chapterId } = await params;
  const chapter = getChapter(chapterId);
  return { title: chapter ? chapter.title : "Chapter not found" };
}

export default async function LessonPage({ params }: { params: Promise<{ chapterId: string }> }) {
  const { chapterId } = await params;
  const chapter = getChapter(chapterId);
  if (!chapter) notFound();

  const subject = SUBJECTS[chapter.subject];
  const siblings = chaptersBySubject(chapter.subject);
  const index = siblings.findIndex((item) => item.id === chapter.id);
  const previous = index > 0 ? siblings[index - 1] : undefined;
  const next = index < siblings.length - 1 ? siblings[index + 1] : undefined;

  return (
    <article className="lesson page-stack" style={{ ["--subject" as string]: subject.color, ["--subject-soft" as string]: subject.softColor }}>
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/learn">Learn</Link>
        <span aria-hidden="true">/</span>
        <span>{subject.name}</span>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Unit {chapter.unit}</span>
      </nav>

      <header className="lesson-head">
        <div className="lesson-head-main">
          <p className="eyebrow lesson-eyebrow">
            {subject.name} · Unit {chapter.unit}
          </p>
          <h1 className="display display-xl">{chapter.title}</h1>
          <p className="lede">{chapter.blurb}</p>
          <div className="meta-row">
            <span className="meta-chip">
              <Clock3 size={15} aria-hidden="true" />
              {formatMinutes(chapter.minutes)} at a desk
            </span>
            <span className="meta-chip">
              <ListChecks size={15} aria-hidden="true" />
              3 practice questions
            </span>
            <span className="meta-chip">
              <BookOpen size={15} aria-hidden="true" />
              Original notes
            </span>
          </div>
        </div>
      </header>

      <LessonControls chapterId={chapter.id} chapterTitle={chapter.title} minutes={25} />

      <div className="lesson-layout">
        <div className="lesson-body">
          <section className="lesson-section" aria-labelledby="overview-heading">
            <p className="eyebrow">The big picture</p>
            <h2 className="section-title" id="overview-heading">
              What this unit is really asking
            </h2>
            <p className="lesson-overview">{chapter.overview}</p>
          </section>

          <section className="lesson-section" aria-labelledby="points-heading">
            <p className="eyebrow">Must-know points</p>
            <h2 className="section-title" id="points-heading">
              The spine of the chapter
            </h2>
            <ul className="key-point-list">
              {chapter.keyPoints.map((point) => (
                <li key={point}>
                  <span className="key-point-index" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="lesson-section" id="formulas" aria-labelledby="formulas-heading">
            <p className="eyebrow">Formula sheet</p>
            <h2 className="section-title" id="formulas-heading">
              Formulas to recall cold
            </h2>
            <div className="formula-grid">
              {chapter.formulas.map((formula) => (
                <div key={formula.name} className="formula-card">
                  <span className="formula-name">{formula.name}</span>
                  <code className="formula-expression">{formula.expression}</code>
                  {formula.note && <span className="formula-note">{formula.note}</span>}
                </div>
              ))}
            </div>
          </section>

          <section className="lesson-section" aria-labelledby="example-heading">
            <p className="eyebrow">Worked once, slowly</p>
            <h2 className="section-title" id="example-heading">
              {chapter.example.title}
            </h2>
            <div className="example-card">
              <div className="example-problem">
                <span className="example-label">
                  <PenLine size={15} aria-hidden="true" />
                  Question
                </span>
                <p>{chapter.example.problem}</p>
              </div>
              <ol className="example-steps">
                {chapter.example.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <p className="example-answer">
                <Lightbulb size={17} aria-hidden="true" />
                <span>
                  <strong>Answer:</strong> {chapter.example.answer}
                </span>
              </p>
            </div>
          </section>

          <section className="lesson-section" aria-labelledby="traps-heading">
            <p className="eyebrow">Where marks leak</p>
            <h2 className="section-title" id="traps-heading">
              Exam traps to expect
            </h2>
            <ul className="trap-list">
              {chapter.traps.map((trap) => (
                <li key={trap}>
                  <AlertTriangle size={18} aria-hidden="true" />
                  <span>{trap}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="lesson-aside" aria-label="Chapter extras">
          <section className="aside-card">
            <p className="eyebrow">
              <ListChecks size={14} aria-hidden="true" />
              Official scope
            </p>
            <h2 className="aside-title">What the syllabus names</h2>
            <ul className="scope-list">
              {chapter.officialScope.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="aside-footnote">Mapped to the NTA JEE Main 2027 syllabus. Read the official PDF for the final word.</p>
          </section>

          <section className="aside-card aside-card-accent">
            <p className="eyebrow">
              <Sigma size={14} aria-hidden="true" />
              Free lectures
            </p>
            <h2 className="aside-title">Watch a teacher take it</h2>
            <p className="body-soft">Verified free starting points. Playlists change, so pick the lectures matching this unit.</p>
            <ul className="external-list">
              <li>
                <a href={subject.iitPalUrl} target="_blank" rel="noopener noreferrer">
                  IIT-PAL {subject.shortName} playlists
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href={subject.satheeUrl} target="_blank" rel="noopener noreferrer">
                  SATHEE by IIT Kanpur
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href={subject.nptelUrl} target="_blank" rel="noopener noreferrer">
                  NPTEL {subject.shortName} courses
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </li>
            </ul>
          </section>

          <section className="aside-card aside-card-cta">
            <p className="eyebrow">Now prove it</p>
            <h2 className="aside-title">Three questions, immediate feedback</h2>
            <p className="body-soft">No timer on practice. Check each answer, read the solution, then move on.</p>
            <Link href={`/practice/${chapter.id}`} className="btn btn-primary btn-full">
              Start practice
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </section>
        </aside>
      </div>

      <nav className="lesson-pager" aria-label="Previous and next chapter">
        {previous ? (
          <Link href={`/learn/${previous.id}`} className="pager-link">
            <span className="pager-dir">
              <ArrowLeft size={15} aria-hidden="true" />
              Previous · Unit {previous.unit}
            </span>
            <strong>{previous.title}</strong>
          </Link>
        ) : (
          <Link href="/learn" className="pager-link">
            <span className="pager-dir">
              <ArrowLeft size={15} aria-hidden="true" />
              Back to shelf
            </span>
            <strong>All 54 chapters</strong>
          </Link>
        )}
        {next && (
          <Link href={`/learn/${next.id}`} className="pager-link pager-link-next">
            <span className="pager-dir">
              Next · Unit {next.unit}
              <ArrowRight size={15} aria-hidden="true" />
            </span>
            <strong>{next.title}</strong>
          </Link>
        )}
      </nav>
    </article>
  );
}
