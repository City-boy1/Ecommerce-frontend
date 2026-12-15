const MARKS = [
  <><path d="M12 2.8 14.9 9l6.3 3-6.3 2.9-2.9 6.3-2.9-6.3L2.8 12l6.3-3 2.9-6.2Z"/><circle cx="12" cy="12" r="2"/></>,
  <><path d="M12 2.8c2.4 3.7 6.8 6.8 8.9 9.2-2.1 2.4-6.5 5.5-8.9 9.2-2.4-3.7-6.8-6.8-8.9-9.2 2.1-2.4 6.5-5.5 8.9-9.2Z"/><path d="M12 7v10M7 12h10"/></>,
  <><path d="M4 8h16l-1.3 12H5.3L4 8Z"/><path d="M8 8a4 4 0 0 1 8 0M3 4l2 2m16-2-2 2"/></>,
  <><path d="m12 2.8 8.8 9.2-8.8 9.2L3.2 12 12 2.8Z"/><circle cx="12" cy="12" r="3"/></>,
  <><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/><circle cx="12" cy="12" r="7.5"/></>,
  <><path d="M4 18 12 4l8 14H4Z"/><path d="M9 14h6M12 10v8"/></>,
  <><path d="M12 3 20 7v5c0 4.5-3.2 7.4-8 9-4.8-1.6-8-4.5-8-9V7l8-4Z"/><path d="m8.5 12 2.2 2.2 4.8-5"/></>,
  <><path d="M4 12c2.2-5.5 13.8-5.5 16 0-2.2 5.5-13.8 5.5-16 0Z"/><circle cx="12" cy="12" r="2.6"/></>,
];

export default function StorePlaceholder({ name = "Store", className = "" }) {
  const cleanName = String(name || "Store").trim();
  const initials = cleanName.split(/\\s+/).filter(Boolean).slice(0, 2).map((part) => Array.from(part)[0]).join("").toUpperCase() || "S";
  const hash = Array.from(cleanName.toLowerCase()).reduce((sum, char, index) => (sum * 31 + char.charCodeAt(0) * (index + 1)) >>> 0, 7);
  const variant = hash % MARKS.length;
  const motif = (hash >>> 3) % 4;
  return (
    <span className={`lm-store-placeholder lm-store-placeholder--${variant} lm-store-placeholder--motif-${motif} ${className}`.trim()} aria-label={`${cleanName} store mark`} role="img">
      <svg className="lm-store-placeholder__symbol" viewBox="0 0 24 24" fill="none" aria-hidden="true">{MARKS[variant]}</svg>
      <span className="lm-store-placeholder__initials">{initials}</span>
      <span className="lm-store-placeholder__spark" aria-hidden="true">✳</span>
    </span>
  );
}
