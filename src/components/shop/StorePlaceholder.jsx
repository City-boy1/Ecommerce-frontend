const MARKS = [
  <><path d="M12 3 14.8 9.2 21 12l-6.2 2.8L12 21l-2.8-6.2L3 12l6.2-2.8L12 3Z" /><circle cx="12" cy="12" r="2" /></>,
  <><path d="M12 3c2.2 4 6.2 6 9 9-2.8 3-6.8 5-9 9-2.2-4-6.2-6-9-9 2.8-3 6.8-5 9-9Z" /><path d="M12 8v8m-4-4h8" /></>,
  <><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8a3 3 0 0 1 6 0M3 5l2 2m16-2-2 2" /></>,
  <><path d="m12 3 8 9-8 9-8-9 8-9Z" /><circle cx="12" cy="12" r="3" /></>,
];

export default function StorePlaceholder({ name = "Store", className = "" }) {
  const initials = String(name).trim().split(/\\s+/).filter(Boolean).slice(0, 2).map((part) => Array.from(part)[0]).join("").toUpperCase() || "S";
  const variant = Array.from(String(name)).reduce((sum, char) => sum + char.charCodeAt(0), 0) % MARKS.length;
  return (
    <span className={`lm-store-placeholder lm-store-placeholder--${variant} ${className}`.trim()} aria-label={`${name} store mark`} role="img">
      <svg className="lm-store-placeholder__symbol" viewBox="0 0 24 24" fill="none" aria-hidden="true">{MARKS[variant]}</svg>
      <span className="lm-store-placeholder__initials">{initials}</span>
    </span>
  );
}
