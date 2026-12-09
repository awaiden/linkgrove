export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "L";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  const first = parts[0]?.[0] ?? "";
  const last = parts[parts.length - 1]?.[0] ?? "";
  return `${first}${last}`.toUpperCase() || "L";
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image file"));
    img.src = src;
  });
}

function encodeSquareCanvas(
  img: HTMLImageElement,
  size: number,
  mime: string,
  quality: number,
): string {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable");
  }

  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = Math.floor((img.naturalWidth - side) / 2);
  const sy = Math.floor((img.naturalHeight - side) / 2);
  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

  return canvas.toDataURL(mime, quality);
}

/** Crops and resizes an uploaded avatar image to <= 100KB WebP/JPEG data URL. */
export async function resizeAvatarFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file (PNG, JPEG, WebP, or GIF)");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Source image must be under 10MB");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const attempts: Array<{ size: number; mime: string; quality: number }> = [
      { size: 256, mime: "image/webp", quality: 0.84 },
      { size: 256, mime: "image/jpeg", quality: 0.82 },
      { size: 192, mime: "image/webp", quality: 0.72 },
      { size: 192, mime: "image/jpeg", quality: 0.7 },
    ];

    for (const attempt of attempts) {
      const encoded = encodeSquareCanvas(img, attempt.size, attempt.mime, attempt.quality);
      if (encoded.startsWith("data:image/") && encoded.length <= 110_000) {
        return encoded;
      }
    }

    throw new Error("Image is too large even after compression. Try a simpler image.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
