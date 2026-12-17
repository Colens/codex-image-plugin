import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";

const client = new Client({ name: "doctor", version: "1.0.0" });
try {
  const config = process.argv.includes("--installed")
    ? JSON.parse(readFileSync(new URL("../.mcp.json", import.meta.url), "utf8")).mcpServers["cobabaai-image"]
    : { command: process.execPath, args: [fileURLToPath(new URL("../server/index.js", import.meta.url))] };
  await client.connect(new StdioClientTransport(config));
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(t => t.name), ["cobabaai_draw"]);
  const tool = tools[0];
  assert.ok(tool.inputSchema.properties.sourceId);
  assert.ok(tool.inputSchema.properties.sourcePath);
  assert.equal(tool._meta["openai/ui"].preferredModelDisplayMode, "inline");
  const { contents } = await client.readResource({ uri: tool._meta.ui.resourceUri });
  assert.equal(contents[0].mimeType, "text/html;profile=mcp-app");
  assert.ok(contents[0].text.includes("ui/notifications/tool-result"));
  console.log("tools:cobabaai_draw");
} finally {
  await client.close();
}
