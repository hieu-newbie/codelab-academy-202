"use client";

import type React from "react";
import type { AiImageAttachment } from "@/lib/ai-tutor-shared";
import { MAX_AI_IMAGES_PER_MESSAGE } from "@/lib/ai-tutor-shared";

const MAX_DIMENSION = 1400;
const FALLBACK_DIMENSION = 1080;
const SOFT_DATA_URL_LIMIT = 1_100_000; // ~825 KB binary -> safely fits 3 images under Vercel 4.5MB body limit
const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024; // 15 MB input file guard

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Không thể đọc dữ liệu tệp ảnh."));
    };
    reader.onerror = () => reject(new Error("Lỗi khi đọc tệp ảnh từ thiết bị."));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Trình duyệt không hỗ trợ định dạng ảnh này."));
    img.src = src;
  });
}

function renderToDataUrl(
  img: HTMLImageElement,
  maxDim: number,
  mime: "image/jpeg" | "image/webp" | "image/png",
  quality: number
): string {
  const srcW = img.naturalWidth || img.width || 1;
  const srcH = img.naturalHeight || img.height || 1;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Không thể khởi tạo bộ nén ảnh của trình duyệt.");
  }

  // Paint white backdrop for JPEG so transparent PNG screenshots stay readable
  if (mime === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas.toDataURL(mime, quality);
}

/**
 * Compress an uploaded or pasted image File into a lightweight base64 dataUrl attachment
 * suitable for Gemini Vision / Groq Vision and Vercel Serverless 4.5MB request budgets.
 */
export async function compressImageFileToAttachment(file: File): Promise<AiImageAttachment> {
  if (!file.type.startsWith("image/")) {
    throw new Error(`"${file.name || "Tệp"}" không phải là hình ảnh hợp lệ (PNG, JPG, WebP, GIF).`);
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error(`Ảnh "${file.name}" vượt quá 15MB. Hãy chọn ảnh nhẹ hơn.`);
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const safeName = (file.name || "screenshot.png").slice(0, 120);

  // If image is already small PNG/JPEG/WebP, keep crisp original without lossy re-encoding
  const allowedNative = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
  try {
    const img = await loadImageElement(rawDataUrl);
    const maxSide = Math.max(img.naturalWidth || 0, img.naturalHeight || 0);

    if (
      allowedNative.has(file.type.toLowerCase()) &&
      rawDataUrl.length <= 420_000 &&
      maxSide <= MAX_DIMENSION
    ) {
      return {
        dataUrl: rawDataUrl,
        mimeType: file.type.toLowerCase(),
        name: safeName,
      };
    }

    // Prefer JPEG for photos/large screenshots; preserve crispness at 1400px & quality 0.82
    let compressed = renderToDataUrl(img, MAX_DIMENSION, "image/jpeg", 0.82);
    const outMime = "image/jpeg";

    if (compressed.length > SOFT_DATA_URL_LIMIT) {
      compressed = renderToDataUrl(img, FALLBACK_DIMENSION, "image/jpeg", 0.68);
    }

    return {
      dataUrl: compressed,
      mimeType: outMime,
      name: safeName,
    };
  } catch {
    // Fallback if canvas decoding fails but dataUrl is already valid & compact
    if (allowedNative.has(file.type.toLowerCase()) && rawDataUrl.length <= SOFT_DATA_URL_LIMIT) {
      return {
        dataUrl: rawDataUrl,
        mimeType: file.type.toLowerCase(),
        name: safeName,
      };
    }
    throw new Error(`Không thể xử lý ảnh "${safeName}". Hãy thử lưu sang PNG hoặc JPG.`);
  }
}

export async function processSelectedImageFiles(
  files: FileList | File[],
  existingCount: number
): Promise<{ added: AiImageAttachment[]; warnings: string[] }> {
  const list = Array.from(files);
  const warnings: string[] = [];
  const remaining = Math.max(0, MAX_AI_IMAGES_PER_MESSAGE - existingCount);

  if (remaining === 0) {
    warnings.push(`Mỗi tin nhắn chỉ hỗ trợ tối đa ${MAX_AI_IMAGES_PER_MESSAGE} ảnh.`);
    return { added: [], warnings };
  }

  if (list.length > remaining) {
    warnings.push(`Chỉ giữ ${remaining} ảnh đầu tiên (tối đa ${MAX_AI_IMAGES_PER_MESSAGE} ảnh/lần gửi).`);
  }

  const slice = list.slice(0, remaining);
  const added: AiImageAttachment[] = [];

  for (const file of slice) {
    try {
      const attachment = await compressImageFileToAttachment(file);
      added.push(attachment);
    } catch (err) {
      warnings.push(err instanceof Error ? err.message : "Không thể đính kèm ảnh.");
    }
  }

  return { added, warnings };
}

export function extractClipboardImageFiles(e: React.ClipboardEvent): File[] {
  const items = e.clipboardData?.items;
  if (!items) return [];
  const files: File[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (item && item.kind === "file" && item.type.startsWith("image/")) {
      const f = item.getAsFile();
      if (f) files.push(f);
    }
  }
  return files;
}
