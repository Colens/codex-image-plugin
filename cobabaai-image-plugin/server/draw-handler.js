import { generateImage, fetchImageContent, safeError } from "./cobabaai-client.js";
import { resolveSource } from "./resolve-reference-images.js";
import { saveImage, buildLocalImageMarkdown } from "./save-image.js";

export async function handleDraw(args, signal) {
  if (args.taskId) {
    if (Object.keys(args).length !== 1) throw new Error("找回图片时只传 taskId");
  } else if (!!args.prompt === !!args.prompts) throw new Error("请在 prompt 和 prompts 中选择一种");
  if (args.prompts && (args.variants || args.sourcePath || args.sourceId)) {
    throw new Error("批量 prompts 不能同时使用 variants 或编辑原图");
  }
  const referenceImages = await resolveSource(args);
  // 给落盘、预览编码、传输和客户端处理预留时间；超时后不再提交排队任务。
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(540_000)]);
  const prompts = args.prompts ?? Array(args.variants ?? 1).fill(args.prompt);
  const groups = [];
  let cursor = 0;
  async function worker() {
    while (cursor < prompts.length) {
      const index = cursor++;
      const rows = groups[index] = [];
      try {
        deadline.throwIfAborted();
        const result = await generateImage({ ...args, prompt: prompts[index], referenceImages, signal: deadline });
        for (const url of result.imageUrls) {
          try {
            const bytes = await fetchImageContent(url, { signal: deadline });
            rows.push(await saveImage(bytes));
          } catch (error) {
            rows.push({ error: `${safeError(error)}。可用任务 ID ${result.taskId} 重新下载` });
          }
        }
      } catch (error) {
        rows.push({ error: safeError(error) });
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, prompts.length) }, worker));
  const rows = groups.flat();
  const lines = rows.map((row, i) => row.error
    ? `第 ${i + 1} 张失败，${row.error}`
    : buildLocalImageMarkdown(row.path, `第 ${i + 1} 张 · ${row.id}`));
  const previews = rows.filter(row => row.preview).map(row => row.preview);
  return {
    content: [{ type: "text", text: lines.join("\n\n") }, ...previews],
    isError: previews.length === 0,
  };
}
