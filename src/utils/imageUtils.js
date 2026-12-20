const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
]);

/**
 * Reads an image File and returns a compact Data URL suitable for storing in
 * `gyms.logo_url`. Raster images are scaled to fit within `maxSize x maxSize`.
 */
export const processLogoFile = (
  file,
  { maxSize = 256, maxBytes = 2 * 1024 * 1024 } = {}
) =>
  new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No file selected"));
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      reject(new Error("Please upload a PNG, JPG, WebP, or SVG image"));
      return;
    }

    if (file.size > maxBytes) {
      reject(new Error("Logo file size must be 2 MB or less"));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file"));

    reader.onload = () => {
      const dataUrl = reader.result;
      if (file.type === "image/svg+xml") {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const outputType = file.type === "image/png" ? "image/png" : "image/webp";
        resolve(canvas.toDataURL(outputType, 0.85));
      };
      img.src = dataUrl;
    };

    reader.readAsDataURL(file);
  });
