import type { ReactNode } from "react";

export default function ExamLayout({ children }: { children: ReactNode }) {
  return <div className="exam-shell">{children}</div>;
}
