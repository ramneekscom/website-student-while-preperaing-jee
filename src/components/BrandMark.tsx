export function BrandMark({ size = 38 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="brand-mark-svg"
    >
      <rect x="1" y="1" width="38" height="38" rx="12" fill="var(--ink)" />
      <circle cx="20" cy="20" r="11.5" stroke="var(--bg)" strokeWidth="1.6" opacity="0.55" />
      <path d="M20 20V8.5A11.5 11.5 0 0 1 31.5 20H20Z" fill="var(--accent)" />
      <circle cx="20" cy="20" r="2.1" fill="var(--bg)" />
    </svg>
  );
}
