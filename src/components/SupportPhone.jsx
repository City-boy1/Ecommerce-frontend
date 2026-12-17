import { useState } from "react";

export default function SupportPhone() {
  const [revealed, setRevealed] = useState(false);
  return revealed ? (
    <a href="tel:+233551680999" aria-label="Call Lumora support">055 168 0999</a>
  ) : (
    <button type="button" className="lm-support-phone" onClick={() => setRevealed(true)} aria-label="Reveal Lumora support telephone number">Show support number</button>
  );
}
