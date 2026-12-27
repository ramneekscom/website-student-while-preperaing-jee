export type SubjectId = "maths" | "physics" | "chemistry";
export type QuestionType = "mcq" | "numerical";
export type AnswerValue = number | string;

export interface Subject {
  id: SubjectId;
  name: string;
  shortName: string;
  tagline: string;
  color: string;
  softColor: string;
  iitPalUrl: string;
  satheeUrl: string;
  nptelUrl: string;
}

export interface Formula {
  name: string;
  expression: string;
  note?: string;
}

export interface WorkedExample {
  title: string;
  problem: string;
  steps: string[];
  answer: string;
}

export interface Chapter {
  id: string;
  subject: SubjectId;
  unit: number;
  title: string;
  blurb: string;
  minutes: number;
  officialScope: string[];
  overview: string;
  keyPoints: string[];
  formulas: Formula[];
  example: WorkedExample;
  traps: string[];
}

export interface Question {
  id: string;
  chapterId: string;
  subject: SubjectId;
  type: QuestionType;
  concept: string;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  correctValue?: number;
  solution: string;
}

export interface Resource {
  id: string;
  title: string;
  provider: string;
  url: string;
  description: string;
  category: "official" | "practice" | "lectures" | "books";
  tag: string;
  official: boolean;
}

export interface StudySession {
  id: string;
  chapterId: string | null;
  label: string;
  minutes: number;
  completedAt: string;
}

export interface PracticeAttempt {
  id: string;
  kind: "practice";
  chapterId: string;
  subject: SubjectId;
  answers: Record<string, AnswerValue>;
  score: number;
  total: number;
  durationSec: number;
  completedAt: string;
}

export interface SubjectStat {
  score: number;
  maxScore: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  total: number;
}

export interface ChapterStat {
  chapterId: string;
  subject: SubjectId;
  correct: number;
  incorrect: number;
  unattempted: number;
  total: number;
  accuracy: number;
  score: number;
}

export interface MockAttempt {
  id: string;
  kind: "mock";
  paperId: string;
  title: string;
  answers: Record<string, AnswerValue>;
  score: number;
  maxScore: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  subjectStats: Record<SubjectId, SubjectStat>;
  chapterStats: Record<string, ChapterStat>;
  timeByQuestion: Record<string, number>;
  startedAt: string;
  completedAt: string;
  durationSec: number;
}

export interface ActiveMock {
  paperId: string;
  startedAt: string;
  endsAt: string;
  currentIndex: number;
  answers: Record<string, AnswerValue>;
  marked: string[];
  visited: string[];
  timeByQuestion: Record<string, number>;
  lastTickAt: string;
}

export interface CustomTask {
  id: string;
  text: string;
  done: boolean;
}

export interface DayPlan {
  date: string;
  custom: CustomTask[];
  doneBase: string[];
}

export interface AppSettings {
  session: 1 | 2;
  dailyMinutes: number;
}

export interface AppData {
  version: 1;
  settings: AppSettings;
  readChapters: string[];
  sessions: StudySession[];
  practiceAttempts: PracticeAttempt[];
  mockAttempts: MockAttempt[];
  activeMock: ActiveMock | null;
  plan: DayPlan;
}

export interface AppDataV1 extends AppData {
  version: 1;
}
