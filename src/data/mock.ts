import { MOCK_CHEMISTRY_QUESTIONS } from "@/data/mock/chemistry";
import { MOCK_MATHS_QUESTIONS } from "@/data/mock/maths";
import { MOCK_PHYSICS_QUESTIONS } from "@/data/mock/physics";
import { EXAM_PATTERN } from "@/data/subjects";
import type { Question } from "@/lib/types";

export interface MockPaper {
  id: string;
  title: string;
  subtitle: string;
  durationMin: number;
  questions: Question[];
}

export const MOCK_QUESTIONS: Question[] = [
  ...MOCK_PHYSICS_QUESTIONS,
  ...MOCK_CHEMISTRY_QUESTIONS,
  ...MOCK_MATHS_QUESTIONS,
];

export const MOCK_PAPER: MockPaper = {
  id: "next-hour-full-mock-01",
  title: "Full-length mock 01",
  subtitle: "75 questions · Physics, Chemistry and Maths · +4 for correct, −1 for incorrect",
  durationMin: EXAM_PATTERN.minutes,
  questions: MOCK_QUESTIONS,
};

export const MOCK_QUESTIONS_BY_ID: Record<string, Question> = Object.fromEntries(
  MOCK_QUESTIONS.map((question) => [question.id, question]),
);

export const MOCK_PAPERS: MockPaper[] = [MOCK_PAPER];

export function getMockPaper(id: string): MockPaper | undefined {
  return MOCK_PAPERS.find((paper) => paper.id === id);
}

export function sectionQuestions(paper: MockPaper, subject: Question["subject"]): Question[] {
  return paper.questions.filter((question) => question.subject === subject);
}

export function validateMockBank(): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const chapters = new Set<string>();
  const bySubject = { physics: [] as Question[], chemistry: [] as Question[], maths: [] as Question[] };
  for (const question of MOCK_QUESTIONS) {
    if (ids.has(question.id)) errors.push(`Duplicate mock id ${question.id}`);
    ids.add(question.id);
    chapters.add(question.chapterId);
    bySubject[question.subject].push(question);
    if (question.type === "mcq") {
      if (!question.options || question.options.length !== 4) errors.push(`Mock MCQ ${question.id} needs 4 options`);
      if (
        typeof question.correctIndex !== "number" ||
        question.correctIndex < 0 ||
        question.correctIndex > 3
      ) {
        errors.push(`Mock MCQ ${question.id} has an invalid correctIndex`);
      }
    } else if (typeof question.correctValue !== "number") {
      errors.push(`Mock numerical ${question.id} needs a correctValue`);
    }
  }
  for (const [subject, list] of Object.entries(bySubject)) {
    const mcq = list.filter((question) => question.type === "mcq").length;
    const numerical = list.filter((question) => question.type === "numerical").length;
    if (mcq !== EXAM_PATTERN.perSubject.mcq) errors.push(`Mock ${subject} has ${mcq} MCQs (expected 20)`);
    if (numerical !== EXAM_PATTERN.perSubject.numerical) {
      errors.push(`Mock ${subject} has ${numerical} numericals (expected 5)`);
    }
  }
  if (MOCK_QUESTIONS.length !== EXAM_PATTERN.questions) {
    errors.push(`Mock bank has ${MOCK_QUESTIONS.length} questions (expected 75)`);
  }
  return errors;
}
