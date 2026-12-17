import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import sharp from "sharp";
import { parseTask } from "../server/cobabaai-client.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const mock = `
  import {readFileSync} from "node:fs";
  const png = readFileSync("assets/logo.png");
  const tasks = new Map();
  globalThis.fetch = async (url, options) => {
    const path = new URL(url).pathname;
    if (path === "/png") return new Response(png, { headers: {"content-type":"image/jpeg"} });
    if (path === "/bad") return new Response("<html>not an image</html>");
    if (path === "/v1/api/generate") {
      const body = JSON.parse(options.body);
      if (body.replyType !== "async" || !body.prompt) throw new Error("unexpected submission");
      if (body.model !== "gpt-image-2") throw new Error("unexpected default model");
      if (body.prompt === "edit" && !body.images[0]?.startsWith("data:image/png;base64,")) throw new Error("missing image");
      if (body.prompt === "reject") return Response.json({code:1,msg:"sk-redacted 服务拒绝"});
      const id = "id-" + tasks.size;
      tasks.set(id,body);
      return Response.json({id,status:"running"});
    }
    if (path === "/v1/api/result") {
      const {id} = JSON.parse(options.body);
      const {prompt} = tasks.get(id);
      const results = [{url:"https://mock.invalid/" + (prompt === "html" ? "bad" : "png")}];
      return Response.json({id,status:"succeeded",results});
    }
    throw new Error("unexpected offline request");
  };
`;

test("新旧任务格式、令牌错误及异常 HTTP 200", () => {
  const running = { id:"task-1", status:"running" };
  for (const body of [running, {code:0,data:running}, {code:200,data:running}]) {
    assert.deepEqual(parseTask(body,200), running);
  }
  assert.throws(() => parseTask({error:{message:"Invalid token"}},401), /令牌无效/);
  assert.throws(() => parseTask(null,200), /不要重复提交/);
  assert.throws(() => parseTask({status:"failed",error:"blocked"},400), /blocked/);
});

test("stdio 工具返回原图路径、JPEG 预览、独立的批量错误和内联画廊", async t => {
  const home = mkdtempSync(join(tmpdir(), "cobabaai test #()-"));
  const client = new Client({ name: "offline-test", version: "1.0.0" });
  t.after(async () => {
    await client.close();
    rmSync(home, { recursive: true, force: true });
  });
  await client.connect(new StdioClientTransport({
    command: process.execPath, cwd: root,
    args: ["--import", "data:text/javascript;base64," + Buffer.from(mock).toString("base64"), "server/index.js"],
    env: { CODEX_HOME: home, COBABAAI_API_KEY: "offline", COBABAAI_BASE_URL: "https://mock.invalid" },
  }));
  const call = args => client.callTool({ name: "cobabaai_draw", arguments: args });
  const single = await call({ prompt: "one" });
  assert.deepEqual(single.content.map(x => x.type), ["text", "image"]);
  assert.match(single.content[0].text, /%20test%20%23%28%29/);
  const file = decodeURIComponent(single.content[0].text.split("](")[1].slice(0,-1));
  assert.match(file, /cbb-[\da-f-]+\.png$/);
  assert.deepEqual(readFileSync(file), readFileSync(join(root, "assets/logo.png")));
  assert.equal(single.content[1].mimeType, "image/jpeg");
  const meta = await sharp(Buffer.from(single.content[1].data, "base64")).metadata();
  assert.equal(meta.format, "jpeg");
  assert.ok(meta.width <= 768);
  const variants = await call({ prompt:"variants", variants:2 });
  assert.equal(variants.content.length, 3);
  const batch = await call({ prompts:["first", "reject", "html", "last"] });
  assert.equal(batch.isError, false);
  assert.equal(batch.content.length, 3);
  assert.match(batch.content[0].text, /第 2 张失败.*服务拒绝/);
  assert.match(batch.content[0].text, /第 3 张失败.*图片格式无效/);
  assert.doesNotMatch(batch.content[0].text, /sk-redacted|<!--/);
  assert.equal(readdirSync(join(home, "cobabaai-images")).length, 5);
  const resumed = await call({taskId:"id-0"});
  assert.equal(resumed.content[1].type, "image");
  assert.equal((await call({taskId:"id-0",prompt:"one"})).isError, true);
  const sourceId = file.split("/").at(-1);
  const edited = await call({prompt:"edit",sourceId});
  assert.equal(edited.isError,false);
  assert.ok(!edited.content[0].text.includes(sourceId));
  assert.equal((await call({prompt:"edit",sourceId:"../file.png"})).isError,true);
  assert.match((await call({prompt:"html"})).content[0].text, /任务 ID id-7/);
  assert.equal((await call({prompt:"html"})).isError, true);
  assert.equal((await call({prompt:"one", prompts:["a","b"]})).isError, true);
  assert.equal((await call({prompts:Array(13).fill("x")})).isError, true);

  const { tools:[tool] } = await client.listTools();
  const { contents:[ui] } = await client.readResource({ uri:tool._meta.ui.resourceUri });
  const grid = { children:[], replaceChildren(){ this.children=[]; }, append(...nodes){ this.children.push(...nodes); } };
  const parent = { postMessage() {} };
  const document = {
    querySelector(selector) { return selector === "#grid" ? grid : {}; },
    createElement() { return { setAttribute(){}, append(...nodes) { this.children=nodes; } }; },
  };
  let receive;
  vm.runInNewContext(ui.text.split("<script>")[1].split("</script>")[0], {
    parent, document, addEventListener: (_,fn) => {receive=fn;}, ResizeObserver:class{observe(){}},
  }, {timeout:2000});
  const send = msg => receive({source:parent,data:{jsonrpc:"2.0", ...msg}});
  send({id:1,result:{}});
  send({method:"ui/notifications/tool-result",params:batch});
  assert.equal(grid.children.length,4);
  assert.equal(grid.children[3].children[0].alt,"第 4 张");
  assert.ok(grid.children[0].children[0].src.startsWith("data:image/jpeg;base64,"));
});
