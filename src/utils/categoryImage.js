const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || "http://localhost:3000").replace(/\\/+$/, "");

// Curated Unsplash photographs are fallbacks only. Administrator-uploaded images
// always take precedence. Child categories inherit a department image until a
// more specific image is uploaded by an administrator.
const CATEGORY_PHOTOS = {
  fashion: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=82",
  "womens-clothing": "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=82",
  "mens-clothing": "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=82",
  "phones-electronics": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=82",
  "mobile-phones": "https://images.unsplash.com/photo-1598327105666-5bc28a1a8dca?auto=format&fit=crop&w=900&q=82",
  "computers-office": "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=82",
  laptops: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=82",
  "home-living": "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=82",
  furniture: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=82",
  "beauty-personal-care": "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=82",
  skincare: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=82",
  "sports-outdoors": "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=82",
  "baby-kids-toys": "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=900&q=82",
  "food-groceries": "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=82",
  automotive: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=900&q=82",
  "books-stationery": "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=900&q=82",
};

export function categoryImageUrl(url, width = 700) {
  if (!url || typeof url !== "string") return "";
  try {
    const u = new URL(url.trim(), API_ORIGIN);
    if (!/^https?:$/.test(u.protocol)) return "";
    if (u.hostname.endsWith("unsplash.com")) {
      u.searchParams.set("w", String(width));
      u.searchParams.set("q", "82");
      u.searchParams.set("auto", "format");
      u.searchParams.set("fit", "crop");
    }
    return u.toString();
  } catch {
    return "";
  }
}

export function categoryImageFor(category, width = 700) {
  if (!category) return "";
  const uploaded = categoryImageUrl(category.imageUrl || category.image, width);
  if (uploaded) return uploaded;
  const slug = String(category.slug || "").toLowerCase();
  const parentSlug = String(category.parentSlug || "").toLowerCase();
  return categoryImageUrl(CATEGORY_PHOTOS[slug] || CATEGORY_PHOTOS[parentSlug] || "", width);
}
