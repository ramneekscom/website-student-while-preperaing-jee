import { CHEMISTRY_CHAPTERS } from "@/data/curriculum/chemistry";
import { MATHS_CHAPTERS } from "@/data/curriculum/maths";
import { PHYSICS_CHAPTERS } from "@/data/curriculum/physics";
import { CHEMISTRY_QUESTIONS } from "@/data/questions/chemistry";
import { MATHS_QUESTIONS } from "@/data/questions/maths";
import { PHYSICS_QUESTIONS } from "@/data/questions/physics";
import { SUBJECT_ORDER, SUBJECTS } from "@/data/subjects";
import type { Chapter, Question, SubjectId } from "@/lib/types";

export const ALL_CHAPTERS: Chapter[] = SUBJECT_ORDER.flatMap((subject) => {
  const list =
    subject === "physics"
      ? PHYSICS_CHAPTERS
      : subject === "chemistry"
        ? CHEMISTRY_CHAPTERS
        : MATHS_CHAPTERS;
  return [...list].sort((a, b) => a.unit - b.unit);
});

export const CHAPTERS_BY_ID: Record<string, Chapter> = Object.fromEntries(
  ALL_CHAPTERS.map((chapter) => [chapter.id, chapter]),
);

export const ALL_QUESTIONS: Question[] = [...PHYSICS_QUESTIONS, ...CHEMISTRY_QUESTIONS, ...MATHS_QUESTIONS];

export const QUESTIONS_BY_ID: Record<string, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((question) => [question.id, question]),
);

export const QUESTIONS_BY_CHAPTER: Record<string, Question[]> = Object.fromEntries(
  ALL_CHAPTERS.map((chapter) => [
    chapter.id,
    ALL_QUESTIONS.filter((question) => question.chapterId === chapter.id),
  ]),
);

export function chaptersBySubject(subject: SubjectId): Chapter[] {
  return ALL_CHAPTERS.filter((chapter) => chapter.subject === subject);
}

export function getChapter(id: string): Chapter | undefined {
  return CHAPTERS_BY_ID[id];
}

export function getChapterQuestions(id: string): Question[] {
  return QUESTIONS_BY_CHAPTER[id] ?? [];
}

export function subjectName(subject: SubjectId): string {
  return SUBJECTS[subject].name;
}

/** Structural checks used by the build-time content audit script. */
export function validateContent(): string[] {
  const errors: string[] = [];
  const chapterIds = new Set<string>();
  for (const chapter of ALL_CHAPTERS) {
    if (chapterIds.has(chapter.id)) errors.push(`Duplicate chapter id ${chapter.id}`);
    chapterIds.add(chapter.id);
    if (!chapter.title || !chapter.overview || chapter.keyPoints.length < 3) {
      errors.push(`Chapter ${chapter.id} is missing lesson content`);
    }
    if (chapter.formulas.length < 1 || chapter.traps.length < 1 || chapter.example.steps.length < 1) {
      errors.push(`Chapter ${chapter.id} is missing formulas, traps or a worked example`);
    }
    const questions = getChapterQuestions(chapter.id);
    if (questions.length !== 3) errors.push(`Chapter ${chapter.id} has ${questions.length} practice questions (expected 3)`);
  }

  const questionIds = new Set<string>();
  for (const question of ALL_QUESTIONS) {
    if (questionIds.has(question.id)) errors.push(`Duplicate question id ${question.id}`);
    questionIds.add(question.id);
    const chapter = CHAPTERS_BY_ID[question.chapterId];
    if (!chapter) errors.push(`Question ${question.id} points at missing chapter ${question.chapterId}`);
    else if (chapter.subject !== question.subject) errors.push(`Question ${question.id} has wrong subject`);
    if (question.type === "mcq") {
      if (!question.options || question.options.length !== 4) errors.push(`MCQ ${question.id} needs 4 options`);
      if (typeof question.correctIndex !== "number" || question.correctIndex < 0 || question.correctIndex > 3) {
        errors.push(`MCQ ${question.id} has an invalid correctIndex`);
      }
    } else if (typeof question.correctValue !== "number" || !Number.isFinite(question.correctValue)) {
      errors.push(`Numerical ${question.id} needs a finite correctValue`);
    }
    if (!question.solution || !question.prompt) errors.push(`Question ${question.id} is missing a prompt or solution`);
  }
  return errors;
}
