import { useState } from "react";
import { getImageUrl } from "../../utils/productHelpers";
import StorePlaceholder from "./StorePlaceholder";

export default function StoreIdentity({ store, className = "" }) {
  const [failed, setFailed] = useState(false);
  const name = store?.name || "Independent seller";
  return (
    <span className={`lm-store-identity ${className}`.trim()}>
      {store?.logo && !failed ? (
        <img src={getImageUrl(store.logo, 160)} alt={`${name} logo`} loading="lazy" onError={() => setFailed(true)} />
      ) : <StorePlaceholder name={name} />}
    </span>
  );
}
