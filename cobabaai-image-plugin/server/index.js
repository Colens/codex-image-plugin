#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { MODEL_OPTIONS } from "./model-config.js";
import { handleDraw } from "./draw-handler.js";
import { registerGallery, galleryUri } from "./gallery.js";

const server = new McpServer({ name: "cobabaai-image", version: "0.4.1" });
registerGallery(server);

const prompt = z.string().trim().min(1);
server.registerTool("cobabaai_draw", {
  title: "CobabaAi 生图和编辑",
  description: "调用按量计费的 CobabaAi API。单张传 prompt，批量一次传 prompts。只有用户明确要求编辑时才传原图，会上传该图。修改本对话的作品用 sourceId，用户明确指定的本机图片用 sourcePath。保留画面描述原意。回复中原样输出 Markdown 图片行及失败信息。",
  inputSchema: z.object({
    prompt: prompt.optional(),
    taskId: z.string().regex(/^[a-zA-Z0-9_-]{1,160}$/).optional().describe("仅凭原任务 ID 查询并下载结果，不再提交。不得同时传其他参数。"),
    prompts: z.array(z.string().trim().min(1)).min(2).max(12).optional(),
    model: z.enum(MODEL_OPTIONS).optional(),
    resolution: z.string().trim().min(1).optional(),
    aspectRatio: z.string().trim().min(1).optional(),
    variants: z.number().int().min(1).max(4).optional(),
    sourceId: z.string().min(1).optional().describe("本对话中待编辑图片的完整文件名 cbb-…，含扩展名"),
    sourcePath: z.string().min(1).optional().describe("用户明确选择或上传的本机图片绝对路径，勿自行搜索或猜测"),
  }).strict(),
  _meta: {
    ui: { resourceUri: galleryUri },
    "openai/ui": { preferredModelDisplayMode: "inline" },
  },
}, async (args, { signal }) => handleDraw(args, signal));

await server.connect(new StdioServerTransport());
