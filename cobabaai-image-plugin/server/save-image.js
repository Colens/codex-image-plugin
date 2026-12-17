import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { homedir } from "node:os";
import sharp from "sharp";

export const MAX_BYTES = 20 * 1024 * 1024;
export const MAX_PIXELS = 40_000_000;
export const formats = { png: "png", jpeg: "jpg", webp: "webp" };

export function imagesDir() {
  return resolve(process.env.CODEX_HOME?.trim() || resolve(homedir(), ".codex"), "cobabaai-images");
}

export function buildLocalImageMarkdown(path, alt) {
  const target = path.replaceAll("\\", "/").replace(/[% #()?<>]/g,
    c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  return `![${alt}](${target})`;
}

export async function inspectImage(bytes) {
  if (!bytes.length || bytes.length > MAX_BYTES) throw new Error("图片为空或超过 20 MiB");
  // 只接受常见位图，避免把错误页面或其他文件当图片送进解码器。
  const header = bytes.toString("hex", 0, 12);
  if (!/^(89504e470d0a1a0a|ffd8ff|52494646.{8}57454250)/.test(header)) {
    throw new Error("图片格式无效，仅支持 PNG、JPEG、WebP");
  }
  const image = sharp(bytes, { limitInputPixels: MAX_PIXELS, failOn: "error" });
  const { format, pages = 1 } = await image.metadata();
  if (!Object.hasOwn(formats, format) || pages > 1) throw new Error("只支持单帧 PNG、JPEG、WebP");
  return { image, format };
}

export async function saveImage(bytes) {
  const { image, format } = await inspectImage(bytes);
  const preview = await image.rotate().resize({
    width: 768, height: 768, fit: "inside", withoutEnlargement: true,
  }).flatten({ background: "#ffffff" }).jpeg({ quality: 78 }).toBuffer();
  const id = `cbb-${randomUUID()}.${formats[format]}`;
  const dir = imagesDir();
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const path = resolve(dir, id);
  await writeFile(path, bytes, { flag: "wx", mode: 0o600 });
  return { id, path, preview: { type: "image", mimeType: "image/jpeg", data: preview.toString("base64") } };
}
