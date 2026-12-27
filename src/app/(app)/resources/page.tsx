"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  BookMarked,
  ExternalLink,
  GraduationCap,
  Landmark,
  LibraryBig,
} from "lucide-react";
import { RESOURCES, RESOURCES_CHECKED_ON, RESOURCE_CATEGORIES } from "@/data/resources";
import type { Resource } from "@/lib/types";

type Category = "all" | Resource["category"];

const CATEGORY_ICON = {
  official: Landmark,
  practice: BookMarked,
  lectures: GraduationCap,
  books: LibraryBig,
} as const;

export default function ResourcesPage() {
  const [category, setCategory] = useState<Category>("all");
  const visible = category === "all" ? RESOURCES : RESOURCES.filter((resource) => resource.category === category);

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <p className="eyebrow eyebrow-accent">Resource library · Free and verified</p>
          <h1 className="display display-xl">The few tabs worth keeping open.</h1>
          <p className="lede">
            No link farms and no paid course pitches. These are the official NTA pages, the free public lecture platforms and the
            textbooks that cover the JEE Main 2027 syllabus.
          </p>
        </div>
        <div className="resource-stamp">
          <BadgeCheck size={18} aria-hidden="true" />
          <span>
            Links checked
            <strong>{RESOURCES_CHECKED_ON}</strong>
          </span>
        </div>
      </header>

      <div className="tab-row" role="tablist" aria-label="Filter resources by purpose">
        <button
          type="button"
          role="tab"
          aria-selected={category === "all"}
          className={`tab${category === "all" ? " is-active" : ""}`}
          onClick={() => setCategory("all")}
        >
          Everything
          <span className="tab-count num">{RESOURCES.length}</span>
        </button>
        {RESOURCE_CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={category === item.id}
            className={`tab${category === item.id ? " is-active" : ""}`}
            onClick={() => setCategory(item.id)}
          >
            {item.label}
            <span className="tab-count num">{RESOURCES.filter((resource) => resource.category === item.id).length}</span>
          </button>
        ))}
      </div>

      <div className="resource-groups">
        {RESOURCE_CATEGORIES.filter((group) => category === "all" || group.id === category).map((group) => {
          const items = visible.filter((resource) => resource.category === group.id);
          const Icon = CATEGORY_ICON[group.id];
          return (
            <section key={group.id} className="resource-group" aria-labelledby={`group-${group.id}`}>
              <div className="resource-group-head">
                <div className="resource-group-icon">
                  <Icon size={21} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="section-title" id={`group-${group.id}`}>
                    {group.label}
                  </h2>
                  <p className="body-soft">{group.blurb}</p>
                </div>
              </div>
              <div className="resource-grid">
                {items.map((resource) => (
                  <a
                    key={resource.id}
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="resource-card"
                  >
                    <div className="resource-card-top">
                      <span className="resource-provider">{resource.provider}</span>
                      <span className="resource-tags">
                        {resource.official && <span className="badge badge-official">Official</span>}
                        <span className="badge badge-neutral">{resource.tag}</span>
                      </span>
                    </div>
                    <h3>{resource.title}</h3>
                    <p>{resource.description}</p>
                    <span className="resource-link">
                      Visit {new URL(resource.url).hostname.replace(/^www\./, "")}
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <section className="card card-pad resource-note">
        <div>
          <p className="eyebrow">How to use this shelf</p>
          <h2 className="section-title">Two external links are enough per week</h2>
        </div>
        <div className="resource-note-copy">
          <p>
            <strong>For dates and rules</strong>, trust only the NTA JEE portal and the syllabus PDF. Coaching blogs and WhatsApp
            forwards are often wrong about eligibility, session dates and syllabus changes.
          </p>
          <p>
            <strong>For explanations</strong>, pick one lecture source and stay with it. Jumping between five teachers feels
            productive but delays the practice that actually moves your score.
          </p>
          <p className="body-soft">
            Next Hour is an independent study tool and is not affiliated with NTA, IIT Kanpur, NCERT or NPTEL. External sites
            control their own links and content.
          </p>
        </div>
      </section>
    </div>
  );
}
