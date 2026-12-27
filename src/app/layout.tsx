import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/manrope";
import "@/app/globals.css";
import "@/app/shell.css";
import "@/app/pages.css";
import { AppProvider } from "@/components/AppProvider";

export const metadata: Metadata = {
  title: {
    default: "Next Hour · JEE Main 2027 study desk",
    template: "%s · Next Hour",
  },
  description:
    "A calm, phone-first study cockpit for JEE Main 2027: 54 syllabus-mapped chapters, original practice with solutions, a timed full-length mock and verified free resources.",
};

export const viewport: Viewport = {
  themeColor: "#f4efe5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
