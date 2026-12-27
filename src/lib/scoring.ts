import type {
  AnswerValue,
  ChapterStat,
  MockAttempt,
  Question,
  SubjectId,
  SubjectStat,
} from "@/lib/types";
import { createId } from "@/lib/ids";

export type QuestionOutcome = "correct" | "incorrect" | "unattempted";

export function isAnswered(value: AnswerValue | undefined | null): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  return Number.isFinite(value);
}

export function gradeQuestion(question: Question, value: AnswerValue | undefined | null): QuestionOutcome {
  if (!isAnswered(value)) return "unattempted";
  if (question.type === "mcq") {
    return Number(value) === question.correctIndex ? "correct" : "incorrect";
  }
  const numeric = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isFinite(numeric)) return "incorrect";
  return Math.abs(numeric - (question.correctValue ?? NaN)) <= 0.05 ? "correct" : "incorrect";
}

export function numericAnswerValid(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(trimmed) && Number.isFinite(Number(trimmed));
}

export function scorePractice(questions: Question[], answers: Record<string, AnswerValue>) {
  let correct = 0;
  for (const question of questions) {
    if (gradeQuestion(question, answers[question.id]) === "correct") correct += 1;
  }
  return { correct, total: questions.length };
}

export interface MockScoreBreakdown {
  score: number;
  maxScore: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  subjectStats: Record<SubjectId, SubjectStat>;
  chapterStats: Record<string, ChapterStat>;
}

export function emptySubjectStat(total = 0, maxScore = 100): SubjectStat {
  return { score: 0, maxScore, correct: 0, incorrect: 0, unattempted: total, total };
}

export function scoreMock(
  questions: Question[],
  answers: Record<string, AnswerValue>,
  options: { marksCorrect?: number; marksIncorrect?: number; maxScore?: number } = {},
): MockScoreBreakdown {
  const marksCorrect = options.marksCorrect ?? 4;
  const marksIncorrect = options.marksIncorrect ?? -1;
  const maxScore = options.maxScore ?? 300;

  const subjectStats: Record<SubjectId, SubjectStat> = {
    physics: emptySubjectStat(),
    chemistry: emptySubjectStat(),
    maths: emptySubjectStat(),
  };
  const chapterStats: Record<string, ChapterStat> = {};
  let score = 0;
  let correct = 0;
  let incorrect = 0;
  let unattempted = 0;

  for (const question of questions) {
    const outcome = gradeQuestion(question, answers[question.id]);
    const subject = subjectStats[question.subject];
    const chapter =
      chapterStats[question.chapterId] ??
      (chapterStats[question.chapterId] = {
        chapterId: question.chapterId,
        subject: question.subject,
        correct: 0,
        incorrect: 0,
        unattempted: 0,
        total: 0,
        accuracy: 0,
        score: 0,
      });
    subject.total += 1;
    chapter.total += 1;

    if (outcome === "correct") {
      correct += 1;
      score += marksCorrect;
      subject.correct += 1;
      subject.score += marksCorrect;
      chapter.correct += 1;
      chapter.score += marksCorrect;
    } else if (outcome === "incorrect") {
      incorrect += 1;
      score += marksIncorrect;
      subject.incorrect += 1;
      subject.score += marksIncorrect;
      chapter.incorrect += 1;
      chapter.score += marksIncorrect;
    } else {
      unattempted += 1;
      subject.unattempted += 1;
      chapter.unattempted += 1;
    }
  }

  for (const stat of Object.values(subjectStats)) {
    stat.maxScore = stat.total * marksCorrect;
  }
  for (const stat of Object.values(chapterStats)) {
    const attempted = stat.correct + stat.incorrect;
    stat.accuracy = attempted > 0 ? (stat.correct / attempted) * 100 : 0;
  }

  return { score, maxScore, correct, incorrect, unattempted, subjectStats, chapterStats };
}

export function buildMockAttempt(input: {
  paperId: string;
  title: string;
  questions: Question[];
  answers: Record<string, AnswerValue>;
  timeByQuestion: Record<string, number>;
  startedAt: string;
  completedAt: string;
  durationSec: number;
}): MockAttempt {
  const result = scoreMock(input.questions, input.answers);
  return {
    id: createId("mock"),
    kind: "mock",
    paperId: input.paperId,
    title: input.title,
    answers: input.answers,
    score: result.score,
    maxScore: result.maxScore,
    correct: result.correct,
    incorrect: result.incorrect,
    unattempted: result.unattempted,
    subjectStats: result.subjectStats,
    chapterStats: result.chapterStats,
    timeByQuestion: input.timeByQuestion,
    startedAt: input.startedAt,
    completedAt: input.completedAt,
    durationSec: input.durationSec,
  };
}

export function accuracyPercent(correct: number, incorrect: number): number {
  const attempted = correct + incorrect;
  return attempted > 0 ? (correct / attempted) * 100 : 0;
}
