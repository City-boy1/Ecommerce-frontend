import { useState } from "react";

export default function ProductImage({ src, alt = "", className = "", imageClassName = "", loading = "lazy" }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`lm-product-image ${className}`.trim()}>
      {src && !failed ? (
        <img className={imageClassName} src={src} alt={alt} loading={loading} decoding="async" onError={() => setFailed(true)} />
      ) : (
        <span className="lm-product-image__fallback" role="img" aria-label={alt || "Product image unavailable"}>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13Z"/><circle cx="9" cy="9" r="1.6"/><path d="m5 17 4.5-4.5 3 3L15 13l4 4"/></svg>
        </span>
      )}
    </span>
  );
}
