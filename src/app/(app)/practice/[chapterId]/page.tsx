import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PracticeRunner } from "@/components/PracticeRunner";
import { ALL_CHAPTERS, getChapter, getChapterQuestions } from "@/data/index";

export function generateStaticParams() {
  return ALL_CHAPTERS.map((chapter) => ({ chapterId: chapter.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ chapterId: string }> }): Promise<Metadata> {
  const { chapterId } = await params;
  const chapter = getChapter(chapterId);
  return { title: chapter ? `Practice: ${chapter.title}` : "Practice not found" };
}

export default async function PracticePage({ params }: { params: Promise<{ chapterId: string }> }) {
  const { chapterId } = await params;
  const chapter = getChapter(chapterId);
  if (!chapter) notFound();
  const questions = getChapterQuestions(chapter.id);
  return <PracticeRunner chapterId={chapter.id} questions={questions} />;
}
