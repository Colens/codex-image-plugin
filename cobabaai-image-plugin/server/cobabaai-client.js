import { setTimeout as pause } from "node:timers/promises";
import { DEFAULT_BASE_URL, buildRequestBody, pickModelWithReferences } from "./model-config.js";
import { loadLocalConfig } from "./load-local-config.js";
import { MAX_BYTES } from "./save-image.js";

export function safeError(error) {
  if (error?.name === "AbortError" || error?.name === "TimeoutError") return "请求超时或已取消，重试前请核对任务状态";
  return String(error?.message || "请求失败")
    .replace(/\bsk-[^\s"'，]+/gi, "[已隐藏]")
    .replace(/(?:https?:\/\/|data:image\/)[^\s]+/gi, "[链接已隐藏]")
    .replace(/[\r\n<>\[\]]/g, " ").slice(0, 240);
}

export function parseTask(data, status) {
  // 新版 /v1/api 接口直接返回任务；旧版在 data 中包一层。
  const task = data?.data ?? data;
  const message = data?.error?.message || data?.msg || data?.message ||
    (typeof data?.error === "string" ? data.error : null);
  if (status === 401 || /invalid token|无效的?令牌/i.test(message || "")) {
    throw new Error("令牌无效，请在 CobabaAi 令牌管理中确认令牌有效，再用本机配置密钥程序更新");
  }
  if (data?.code === -22) throw new Error("生图任务超时");
  if (status < 200 || status >= 300 || (data?.code != null && ![0, "0", 200, "200"].includes(data.code))) {
    throw new Error(message || `请求失败 (HTTP ${status})`);
  }
  if (!task || typeof task !== "object" || (!task.id && !task.status)) {
    throw new Error(message || "接口未返回可识别的任务，请先核对控制台日志，不要重复提交");
  }
  return task;
}

async function postJson(url, body, signal, key) {
  const res = await fetch(url, {
    method: "POST", redirect: "error",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
    signal: AbortSignal.any([signal, AbortSignal.timeout(90_000)]),
  });
  const data = await res.json().catch(() => null);
  return parseTask(data, res.status);
}

export function extractAllImageUrls(data) {
  const urls = Array.isArray(data?.results) ? data.results.map(r => r?.url).filter(Boolean) : [];
  return urls.length ? urls : data?.url ? [data.url] : [];
}

export async function generateImage({
  prompt, model, aspectRatio, resolution, taskId,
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
  let task;
  if (!taskId) {
    const body = buildRequestBody({ prompt, model: selected, aspectRatio, resolution, referenceImages });
    task = await postJson(`${base}/v1/api/generate`, body, signal, key);
    taskId = task.id;
  }
  if (!taskId || !/^[a-zA-Z0-9_-]{1,160}$/.test(taskId)) throw new Error("未收到有效的任务 ID，请先核对控制台日志");
  try {
    for (;;) {
      if (task?.status === "succeeded") {
        const imageUrls = extractAllImageUrls(task);
        if (!imageUrls.length) throw new Error("任务未返回图片地址");
        return { taskId, imageUrls };
      }
      if (task && ["failed", "violation", "cancelled"].includes(task.status)) {
        throw new Error(task.error?.message || task.error || task.failure_reason || "生图失败");
      }
      task = await postJson(`${base}/v1/api/result`, { id: taskId }, signal, key);
      if (task.status === "running" || task.status === "pending" || task.status === "queued") {
        await pause(5000, undefined, { signal });
      } else if (!["succeeded", "failed", "violation", "cancelled"].includes(task.status)) {
        throw new Error("服务返回了无法识别的任务状态");
      }
    }
  } catch (error) {
    throw new Error(`任务 ID ${taskId}，${safeError(error)}`, { cause: error });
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
