import type { Resource } from "@/lib/types";

export const RESOURCES_CHECKED_ON = "27 December 2026";

export const RESOURCES: Resource[] = [
  {
    id: "nta-jee-portal",
    title: "JEE Main official portal",
    provider: "National Testing Agency",
    url: "https://jeemain.nta.nic.in/",
    description:
      "The only source for information bulletins, application dates, admit cards, answer keys and result notices. Read this before trusting any date you see elsewhere.",
    category: "official",
    tag: "Start here",
    official: true,
  },
  {
    id: "nta-syllabus-2027",
    title: "JEE Main 2027 syllabus",
    provider: "National Testing Agency",
    url: "https://jeemain.nta.nic.in/syllabus-2027.pdf",
    description:
      "The official syllabus PDF. Every unit in Next Hour is mapped to this document, so use it to settle any doubt about what is in or out of scope.",
    category: "official",
    tag: "Syllabus",
    official: true,
  },
  {
    id: "nta-prepare",
    title: "NTA preparation hub",
    provider: "National Testing Agency",
    url: "https://nta.gov.in/prepare/",
    description:
      "NTA's own collection of free preparation links, including the IIT-PAL lecture playlists for Physics, Chemistry and Mathematics.",
    category: "official",
    tag: "Official links",
    official: true,
  },
  {
    id: "nta-exam-karo",
    title: "Exam Prep Karo",
    provider: "National Testing Agency",
    url: "https://ntaexamkaro.in/",
    description:
      "NTA's practice platform for mock tests and previous-year style questions. Use it for extra full-length practice alongside the mock on this site.",
    category: "practice",
    tag: "Mock tests",
    official: true,
  },
  {
    id: "sathee",
    title: "SATHEE",
    provider: "IIT Kanpur and Ministry of Education",
    url: "https://sathee.iitk.ac.in/",
    description:
      "Free video lectures, study material and test series built for JEE and other entrance exams by IIT Kanpur. A strong second explanation when a chapter is not clicking.",
    category: "lectures",
    tag: "Lectures + tests",
    official: true,
  },
  {
    id: "ncert-textbooks",
    title: "NCERT textbooks (Class 11 and 12)",
    provider: "NCERT",
    url: "https://ncert.nic.in/textbook.php",
    description:
      "Download the latest Physics, Chemistry and Mathematics textbooks. For Chemistry, NCERT lines are examinable; for Physics and Maths, the exercises build fundamentals.",
    category: "books",
    tag: "Core books",
    official: true,
  },
  {
    id: "nptel-physics",
    title: "NPTEL Physics courses",
    provider: "NPTEL",
    url: "https://nptel.ac.in/courses/115",
    description:
      "University-level video courses from IITs. Pick a course on mechanics, optics or electricity only when you want a deeper derivation after your revision.",
    category: "lectures",
    tag: "Deep dives",
    official: false,
  },
  {
    id: "nptel-chemistry",
    title: "NPTEL Chemistry courses",
    provider: "NPTEL",
    url: "https://nptel.ac.in/courses/104",
    description:
      "Free IIT lecture courses covering physical, organic and inorganic chemistry. Best used selectively for topics where you want a slower, fuller treatment.",
    category: "lectures",
    tag: "Deep dives",
    official: false,
  },
  {
    id: "nptel-maths",
    title: "NPTEL Mathematics courses",
    provider: "NPTEL",
    url: "https://nptel.ac.in/courses/111",
    description:
      "Free IIT lecture courses on calculus, algebra and probability. Useful for building comfort with derivations behind the formulas you memorise.",
    category: "lectures",
    tag: "Deep dives",
    official: false,
  },
];

export const RESOURCE_CATEGORIES: { id: Resource["category"]; label: string; blurb: string }[] = [
  { id: "official", label: "Official notices", blurb: "NTA portals and the syllabus PDF" },
  { id: "practice", label: "Practice", blurb: "Question banks and mock tests" },
  { id: "lectures", label: "Lectures", blurb: "Free video courses and playlists" },
  { id: "books", label: "Books", blurb: "Textbooks to download" },
];
