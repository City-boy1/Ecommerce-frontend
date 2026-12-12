const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || "http://localhost:3000").replace(/\/+$/, "");

// Category uploads are stored by the API. Resolve relative upload paths against that API,
// not the Vercel storefront origin.
export function categoryImageUrl(url, width = 700) {
  if (!url || typeof url !== "string") return "";
  try {
    const u = new URL(url.trim(), API_ORIGIN);
    if (!/^https?:$/.test(u.protocol)) return "";
    if (u.hostname.endsWith("unsplash.com")) {
      u.searchParams.set("w", String(width));
      u.searchParams.set("q", "80");
      u.searchParams.set("auto", "format");
      u.searchParams.set("fit", "crop");
    }
    return u.toString();
  } catch {
    return "";
  }
}
