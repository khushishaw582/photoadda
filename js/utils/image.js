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

// Preset filter map (shared by live CSS preview & canvas export)
export const AVATAR_FILTERS = [
  { id: "normal", label: "Normal", extra: "" },
  { id: "warm", label: "Warm", extra: "sepia(24%) hue-rotate(-6deg)" },
  { id: "bw", label: "B&W", extra: "grayscale(100%)" },
  { id: "sepia", label: "Sepia", extra: "sepia(78%)" },
  { id: "soft", label: "Soft", extra: "contrast(92%) brightness(106%) saturate(90%)" },
  { id: "fade", label: "Fade", extra: "contrast(86%) brightness(108%) saturate(80%) sepia(12%)" },
];

export function buildAvatarFilter({ brightness = 0, contrast = 0, saturation = 0, filter = "normal" } = {}) {
  const b = 100 + Number(brightness || 0);
  const ct = 100 + Number(contrast || 0);
  const s = 100 + Number(saturation || 0);
  const preset = AVATAR_FILTERS.find((f) => f.id === filter);
  return [`brightness(${b}%)`, `contrast(${ct}%)`, `saturate(${s}%)`, preset ? preset.extra : ""]
    .filter(Boolean)
    .join(" ");
}

// Crop, rotate (0-360°), adjust & filter an image into a square JPEG avatar blob
export function cropAvatar(
  img,
  {
    viewportSize,
    zoom = 1,
    rotation = 0,
    offsetX = 0,
    offsetY = 0,
    brightness = 0,
    contrast = 0,
    saturation = 0,
    filter = "normal",
    outputSize = 512,
  }
) {
  return new Promise((resolve, reject) => {
    const baseScale = Math.max(viewportSize / img.naturalWidth, viewportSize / img.naturalHeight);
    const scale = baseScale * zoom;
    const ratio = outputSize / viewportSize;

    const drawW = img.naturalWidth * scale * ratio;
    const drawH = img.naturalHeight * scale * ratio;

    const c = document.createElement("canvas");
    c.width = outputSize;
    c.height = outputSize;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#1B130E";
    ctx.fillRect(0, 0, outputSize, outputSize);

    ctx.save();
    ctx.filter = buildAvatarFilter({ brightness, contrast, saturation, filter });
    ctx.translate(outputSize / 2 + offsetX * ratio, outputSize / 2 + offsetY * ratio);
    ctx.rotate((Number(rotation || 0) * Math.PI) / 180);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    c.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not crop image"))),
      "image/jpeg",
      0.85
    );
  });
}
