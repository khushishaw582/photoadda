// shrink photo in browser: max 1600px, JPEG 80%
export function compress(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("Compress failed"))), "image/jpeg", 0.8);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Not a supported image")); };
    img.src = url;
  });
}

// Crop the visible square viewport of an image into a JPEG avatar blob
export function cropAvatar(img, { viewportSize, zoom, offsetX, offsetY, outputSize = 512 }) {
  return new Promise((resolve, reject) => {
    const baseScale = Math.max(viewportSize / img.naturalWidth, viewportSize / img.naturalHeight);
    const scale = baseScale * zoom;
    const ratio = outputSize / viewportSize;

    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const drawX = (viewportSize - drawW) / 2 + offsetX;
    const drawY = (viewportSize - drawH) / 2 + offsetY;

    const c = document.createElement("canvas");
    c.width = outputSize;
    c.height = outputSize;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#191421";
    ctx.fillRect(0, 0, outputSize, outputSize);
    ctx.drawImage(img, drawX * ratio, drawY * ratio, drawW * ratio, drawH * ratio);

    c.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not crop image"))),
      "image/jpeg",
      0.85
    );
  });
}
