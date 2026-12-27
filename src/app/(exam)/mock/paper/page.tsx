import type { Metadata } from "next";
import { MockRunner } from "@/components/MockRunner";

export const metadata: Metadata = {
  title: "Full-length mock · Exam mode",
};

export default function MockPaperPage() {
  return <MockRunner />;
}
