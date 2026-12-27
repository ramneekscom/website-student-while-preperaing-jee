import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function NotFound() {
  return (
    <div className="exam-shell">
      <div className="not-found card card-pad">
        <div className="not-found-mark">
          <BrandMark size={44} />
        </div>
        <p className="eyebrow eyebrow-accent">Page not found</p>
        <h1 className="display display-lg">This page is not on the desk.</h1>
        <p className="lede">
          The link may be old, or the chapter or attempt it pointed to is not stored in this browser.
        </p>
        <div className="button-row">
          <Link href="/" className="btn btn-primary">
            <ArrowLeft size={17} aria-hidden="true" />
            Back to Today
          </Link>
          <Link href="/learn" className="btn btn-secondary">
            <Compass size={17} aria-hidden="true" />
            Browse chapters
          </Link>
        </div>
      </div>
    </div>
  );
}
