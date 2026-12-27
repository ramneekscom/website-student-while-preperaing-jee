import type { Subject, SubjectId } from "@/lib/types";

export const SUBJECTS: Record<SubjectId, Subject> = {
  maths: {
    id: "maths",
    name: "Mathematics",
    shortName: "Maths",
    tagline: "Pattern, precision and practice.",
    color: "var(--subject-maths)",
    softColor: "var(--subject-maths-soft)",
    iitPalUrl: "https://www.youtube.com/channel/UCfz4W0rG8HoyyrrK6qNc1rA/playlists",
    satheeUrl: "https://sathee.iitk.ac.in/",
    nptelUrl: "https://nptel.ac.in/courses/111",
  },
  physics: {
    id: "physics",
    name: "Physics",
    shortName: "Physics",
    tagline: "Picture the system before you calculate.",
    color: "var(--subject-physics)",
    softColor: "var(--subject-physics-soft)",
    iitPalUrl: "https://www.youtube.com/channel/UCwNr8peMxn8-Nc2V_RZsRvg/playlists",
    satheeUrl: "https://sathee.iitk.ac.in/",
    nptelUrl: "https://nptel.ac.in/courses/115",
  },
  chemistry: {
    id: "chemistry",
    name: "Chemistry",
    shortName: "Chemistry",
    tagline: "Three lenses: physical, inorganic, organic.",
    color: "var(--subject-chemistry)",
    softColor: "var(--subject-chemistry-soft)",
    iitPalUrl: "https://www.youtube.com/channel/UC3Zv0XxBjYlWMjbMv8ODE8Q/playlists",
    satheeUrl: "https://sathee.iitk.ac.in/",
    nptelUrl: "https://nptel.ac.in/courses/104",
  },
};

export const SUBJECT_ORDER: SubjectId[] = ["physics", "chemistry", "maths"];

export const EXAM_SESSIONS = {
  1: { label: "Session 1", date: "2027-01-20T09:00:00+05:30", short: "20 Jan 2027" },
  2: { label: "Session 2", date: "2027-04-02T09:00:00+05:30", short: "2 Apr 2027" },
} as const;

export const EXAM_PATTERN = {
  questions: 75,
  marks: 300,
  minutes: 180,
  correct: 4,
  incorrect: -1,
  perSubject: { mcq: 20, numerical: 5, total: 25 },
} as const;

export function getSubject(id: SubjectId): Subject {
  return SUBJECTS[id];
}
