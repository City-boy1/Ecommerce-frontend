const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function compressImage(file, { maxDimension = 1600, maxBytes = 2 * 1024 * 1024, quality = 0.84 } = {}) {
  if (!file || !ACCEPTED.has(file.type)) throw new Error("Choose a JPG, PNG or WebP image.");
  if (file.size > 15 * 1024 * 1024) throw new Error("Choose an image smaller than 15 MB.");
  if (typeof createImageBitmap !== "function") return file;
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) throw new Error("This browser could not prepare the image.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const toBlob = (q) => new Promise((resolve) => canvas.toBlob(resolve, "image/webp", q));
    let blob = await toBlob(quality);
    if (!blob) throw new Error("Image compression failed. Try another image.");
    if (blob.size > maxBytes) blob = await toBlob(Math.max(0.68, quality - 0.12));
    if (!blob || blob.size > maxBytes) throw new Error("This image is still too large after compression.");
    const name = (file.name || "image").replace(/\\.[^.]+$/, "") || "image";
    return new File([blob], name + ".webp", { type: "image/webp", lastModified: Date.now() });
  } finally {
    bitmap.close?.();
  }
}
