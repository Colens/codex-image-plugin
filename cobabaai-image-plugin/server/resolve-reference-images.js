import { lstat, open } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { imagesDir, inspectImage, MAX_BYTES } from "./save-image.js";

// 在同一对话中使用返回的文件名定位结果，不推测其他对话的“最近一张”。
export async function resolveSource({ sourceId, sourcePath }) {
  if (!sourceId && !sourcePath) return [];
  if (sourceId && sourcePath) throw new Error("每次编辑只能指定一张原图");
  if (sourceId && !/^cbb-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(png|jpg|webp)$/.test(sourceId)) {
    throw new Error("图片 ID 无效，请使用本次对话中返回的完整图片文件名");
  }
  const path = sourceId ? join(imagesDir(), sourceId) : sourcePath;
  if (!isAbsolute(path) || /^[\\/]{2}/.test(path) ||
      (process.platform === "win32" && (!/^[a-z]:[\\/]/i.test(path) || path.slice(2).includes(":"))) ||
      !/\.(png|jpe?g|webp)$/i.test(path)) {
    throw new Error("请指定本机 PNG、JPEG 或 WebP 图片的绝对路径");
  }
  const stats = await lstat(path).catch(() => null);
  if (!stats?.isFile() || stats.isSymbolicLink()) throw new Error("无法读取所选图片，请确认本机原图存在且不是链接");
  if (stats.size > MAX_BYTES) throw new Error("原图超过 20 MiB");
  const file = await open(path, "r");
  let bytes;
  try {
    const current = await file.stat();
    if (current.dev !== stats.dev || current.ino !== stats.ino || current.size !== stats.size) {
      throw new Error("文件已变化，请重新指定图片");
    }
    bytes = await file.readFile();
  } finally {
    await file.close();
  }
  // 重新编码以去掉定位信息、非图片内容等，保留方向和透明度。
  const { image, format } = await inspectImage(bytes);
  const cleaned = await image.rotate().toFormat(format, format === "png" ? {} : { quality: 95 }).toBuffer();
  if (cleaned.length > MAX_BYTES) throw new Error("原图解码后过大，请先缩小图片");
  return [`data:image/${format};base64,${cleaned.toString("base64")}`];
}
