"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarClock,
  LibraryBig,
  NotebookPen,
  RotateCcw,
  Settings2,
  Timer,
  TriangleAlert,
} from "lucide-react";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/BrandMark";
import { useApp } from "@/components/AppProvider";
import { EXAM_SESSIONS } from "@/data/subjects";
import { getCountdown } from "@/lib/dates";

const NAV = [
  { href: "/", label: "Today", icon: NotebookPen },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/mock", label: "Mock", icon: Timer },
  { href: "/resources", label: "Resources", icon: LibraryBig },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function PersistenceBanner() {
  const { storageError, retryStorage, resetData } = useApp();
  if (!storageError) return null;
  return (
    <div className="persist-banner" role="alert">
      <div className="persist-banner-copy">
        <TriangleAlert size={18} aria-hidden="true" />
        <span>{storageError}</span>
      </div>
      <div className="persist-banner-actions">
        <button type="button" className="btn btn-secondary btn-compact" onClick={retryStorage}>
          <RotateCcw size={16} aria-hidden="true" />
          Try again
        </button>
        <button type="button" className="btn btn-ghost btn-compact" onClick={resetData}>
          Start fresh
        </button>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data, hydrated } = useApp();
  const session = data.settings.session;
  const meta = EXAM_SESSIONS[session];
  const countdown = getCountdown(session);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <aside className="sidebar" aria-label="Main navigation">
        <Link href="/" className="brand" aria-label="Next Hour home">
          <BrandMark />
          <span className="brand-copy">
            <span className="brand-name">Next Hour</span>
            <span className="brand-sub">JEE Main 2027</span>
          </span>
        </Link>

        <nav className="side-nav" aria-label="Study sections">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="nav-link"
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
              >
                <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="side-spacer" />

        <div className="side-countdown" aria-label={`${meta.label} countdown`}>
          <div className="side-countdown-top">
            <CalendarClock size={16} aria-hidden="true" />
            <span>{meta.label}</span>
          </div>
          {hydrated ? (
            countdown.passed ? (
              <p className="side-countdown-passed">The exam window has begun. Keep steady.</p>
            ) : (
              <>
                <p className="side-countdown-number num">
                  {countdown.days}
                  <span>{countdown.days === 1 ? "day" : "days"}</span>
                </p>
                <p className="side-countdown-note">
                  {meta.short} · {countdown.hours}h {countdown.minutes}m remaining today
                </p>
              </>
            )
          ) : (
            <div className="skeleton skeleton-on-ink" aria-hidden="true" />
          )}
        </div>

        <Link
          href="/settings"
          className="nav-link nav-link-quiet side-settings"
          aria-current={isActive(pathname, "/settings") ? "page" : undefined}
        >
          <Settings2 size={18} aria-hidden="true" />
          <span>Setup &amp; data</span>
        </Link>
        <p className="side-footnote">Progress stays in this browser.</p>
      </aside>

      <div className="mobile-topbar">
        <Link href="/" className="brand brand-mobile" aria-label="Next Hour home">
          <BrandMark size={32} />
          <span className="brand-copy">
            <span className="brand-name">Next Hour</span>
            <span className="brand-sub">JEE Main 2027</span>
          </span>
        </Link>
        <div className="mobile-topbar-right">
          {hydrated && !countdown.passed && (
            <Link href="/settings" className="countdown-chip num" aria-label={`${countdown.days} days to ${meta.label}. Open setup.`}>
              {countdown.days}d
            </Link>
          )}
          <Link href="/settings" className="icon-button" aria-label="Setup and data">
            <Settings2 size={20} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="shell-main">
        <div className="shell-inner">
          <PersistenceBanner />
          <main id="main-content" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>

      <nav className="mobile-nav" aria-label="Primary">
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="mobile-nav-link"
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
            >
              <Icon size={21} strokeWidth={1.9} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
