import { setTimeout as pause } from "node:timers/promises";
import { DEFAULT_BASE_URL, buildRequestBody, getEndpoint, pickModelWithReferences } from "./model-config.js";
import { loadLocalConfig } from "./load-local-config.js";
import { MAX_BYTES } from "./save-image.js";

export function safeError(error) {
  if (error?.name === "AbortError" || error?.name === "TimeoutError") return "请求超时或已取消，重试前请核对任务状态";
  return String(error?.message || "请求失败")
    .replace(/sk-[^\s"'，]+/gi, "[已隐藏]")
    .replace(/(?:https?:\/\/|data:image\/)[^\s]+/gi, "[链接已隐藏]")
    .replace(/[\r\n<>\[\]]/g, " ").slice(0, 240);
}

async function postJson(url, body, signal, key) {
  const res = await fetch(url, {
    method: "POST", redirect: "error",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
    signal: AbortSignal.any([signal, AbortSignal.timeout(90_000)]),
  });
  const data = await res.json().catch(() => null);
  if (data?.code === -22) throw new Error("生图任务超时");
  if (!res.ok || data?.code !== 0) {
    throw new Error(data?.msg || data?.error?.message || data?.message || `请求失败 (HTTP ${res.status})`);
  }
  return data.data;
}

export function extractAllImageUrls(data) {
  const urls = Array.isArray(data?.results) ? data.results.map(r => r?.url).filter(Boolean) : [];
  return urls.length ? urls : data?.url ? [data.url] : [];
}

export async function generateImage({
  prompt, model, aspectRatio, resolution, variants,
  referenceImages = [], signal = AbortSignal.timeout(540_000),
}) {
  const config = loadLocalConfig();
  const key = config.COBABAAI_API_KEY || process.env.COBABAAI_API_KEY?.trim();
  if (!key) throw new Error("未配置 CobabaAi 密钥，请运行本机的配置密钥程序，勿在聊天中发送密钥");
  const base = (process.env.COBABAAI_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
  const selected = pickModelWithReferences(
    model || (referenceImages.length ? undefined : config.COBABAAI_IMAGE_MODEL || process.env.COBABAAI_IMAGE_MODEL),
    referenceImages.length > 0,
  );
  const body = buildRequestBody({ prompt, model: selected, aspectRatio, resolution, variants, referenceImages });
  const task = await postJson(getEndpoint(base, selected), body, signal, key);
  if (!task?.id) throw new Error("未返回任务 ID");
  for (;;) {
    const data = await postJson(`${base}/v1/draw/result`, { id: task.id }, signal, key);
    if (data?.status === "succeeded") {
      const imageUrls = extractAllImageUrls(data);
      if (!imageUrls.length) throw new Error("任务未返回图片地址");
      return { taskId: task.id, imageUrls };
    }
    if (data?.status === "failed") throw new Error(data.error?.message || data.error || data.failure_reason || "生图失败");
    await pause(5000, undefined, { signal });
  }
}

export async function fetchImageContent(url, { signal = AbortSignal.timeout(120_000) } = {}) {
  if (new URL(url).protocol !== "https:") throw new Error("图片地址必须使用 HTTPS");
  for (let attempt = 0; ; attempt++) {
    signal.throwIfAborted();
    const res = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]),
    });
    if (!res.ok) {
      await res.body?.cancel();
      if (attempt >= 3 || ![404, 429, 500, 502, 503, 504].includes(res.status)) {
        throw new Error(`下载图片失败 (HTTP ${res.status})`);
      }
      await pause(1500 * (attempt + 1), undefined, { signal });
      continue;
    }
    if (!res.body || Number(res.headers.get("content-length")) > MAX_BYTES) {
      await res.body?.cancel();
      throw new Error("图片为空或超过 20 MiB");
    }
    const chunks = [];
    let total = 0;
    for await (const chunk of res.body) {
      total += chunk.byteLength;
      if (total > MAX_BYTES) throw new Error("图片超过 20 MiB");
      chunks.push(chunk);
    }
    return Buffer.concat(chunks, total);
  }
}
