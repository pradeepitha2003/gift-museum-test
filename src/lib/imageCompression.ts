export interface CompressedImageResult {
  blob: Blob;
  contentType: "image/webp" | "image/jpeg";
  extension: "webp" | "jpg";
  width: number;
  height: number;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function decodeImageSource(
  file: File
): Promise<{ source: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall through to HTMLImageElement decoding
    }
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to read image file "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

export async function compressImageFile(
  file: File,
  maxEdge = 1024,
  quality = 0.82
): Promise<CompressedImageResult> {
  const decoded = await decodeImageSource(file);

  try {
    const longestEdge = Math.max(decoded.width, decoded.height, 1);
    const scale = longestEdge > maxEdge ? maxEdge / longestEdge : 1;
    const targetWidth = Math.max(1, Math.round(decoded.width * scale));
    const targetHeight = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Unable to initialize 2D canvas context for compression.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(decoded.source, 0, 0, targetWidth, targetHeight);

    // Prefer WebP; verify browser actually encoded WebP before accepting
    const webpBlob = await canvasToBlob(canvas, "image/webp", quality);
    if (webpBlob && webpBlob.type === "image/webp") {
      return {
        blob: webpBlob,
        contentType: "image/webp",
        extension: "webp",
        width: targetWidth,
        height: targetHeight,
      };
    }

    // Fallback to JPEG if WebP encoding isn't supported
    const jpegBlob = await canvasToBlob(canvas, "image/jpeg", quality);
    if (jpegBlob) {
      return {
        blob: jpegBlob,
        contentType: "image/jpeg",
        extension: "jpg",
        width: targetWidth,
        height: targetHeight,
      };
    }

    throw new Error("Failed to compress image on canvas.");
  } finally {
    decoded.cleanup();
  }
}
