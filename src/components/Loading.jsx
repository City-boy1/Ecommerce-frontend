export default function Loading() {
  return (
    <div className="lm-loading-screen" role="status" aria-live="polite" aria-label="Loading LUMORA">
      <div className="lm-loading-content">
        <span className="lm-loading-brand">LUMORA</span>
        <div className="lm-loading-bars" aria-hidden="true">
          {[34, 48, 64, 48, 34].map((height, index) => (
            <span
              key={index}
              style={{
                "--bar-height": `${height}px`,
                "--bar-delay": `${index * 110}ms`,
              }}
            />
          ))}
        </div>
        <p className="lm-loading-label">Preparing your marketplace</p>
      </div>
    </div>
  );
}