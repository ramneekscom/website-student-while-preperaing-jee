"use client";

import Link from "next/link";
import { Check, CircleCheck, PencilLine } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export function LessonControls({ chapterId, chapterTitle, minutes }: { chapterId: string; chapterTitle: string; minutes: number }) {
  const { data, hydrated, markRead, recordSession } = useApp();
  const isRead = hydrated && data.readChapters.includes(chapterId);

  return (
    <div className="lesson-controls card card-pad">
      <div className="lesson-controls-copy">
        <p className="eyebrow">Your progress</p>
        <strong>{hydrated ? (isRead ? "Lesson marked as read" : "Finished reading?") : "Checking saved progress…"}</strong>
        <span className="body-soft">
          Marking is just for you: it tells Today which chapter to suggest next. Reading does not count as practice.
        </span>
      </div>
      <div className="lesson-controls-actions">
        <button
          type="button"
          className={`btn ${isRead ? "btn-secondary" : "btn-primary"}`}
          disabled={!hydrated}
          aria-pressed={isRead}
          onClick={() => markRead(chapterId, !isRead)}
        >
          {isRead ? <CircleCheck size={17} aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}
          {isRead ? "Read — click to undo" : "Mark as read"}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!hydrated}
          onClick={() => recordSession({ chapterId, label: chapterTitle, minutes })}
        >
          <PencilLine size={17} aria-hidden="true" />
          Log {minutes} min
        </button>
        <Link href={`/practice/${chapterId}`} className="btn btn-accent">
          Start practice
        </Link>
      </div>
    </div>
  );
}
