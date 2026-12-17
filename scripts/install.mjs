import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../", import.meta.url));
const home = resolve(process.env.CODEX_HOME || join(homedir(), ".codex"));
const market = join(home, "marketplaces", "cobabaai");
const plugins = join(market, "plugins");
const dest = join(plugins, "cobabaai-image");
const source = join(repo, "cobabaai-image-plugin");
const codex = process.env.CODEX_BIN || "codex";
const id = "cobabaai-image@cobabaai";
const read = p => JSON.parse(readFileSync(p, "utf8"));
const write = (p, obj) => writeFileSync(p, JSON.stringify(obj, null, 2) + "\n");
const version = read(join(source, "package.json")).version;
const node = process.execPath;
const nodeDir = dirname(node);
const env = { ...process.env, CODEX_HOME: home };
const run = (cmd, args, cwd = repo) => execFileSync(cmd, args, {
  cwd, env, windowsHide: true, stdio: ["ignore", "inherit", "inherit"],
});

function cli(...args) {
  return JSON.parse(execFileSync(codex, ["plugin", ...args, "--json"], {
    env, windowsHide: true, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"],
  }));
}

function runtime() {
  if (!node.startsWith(join(repo, "packages", "node") + (process.platform === "win32" ? "\\" : "/"))) {
    return node;
  }
  // 仅复制运行时。安装结束后可以移除下载的源代码目录。
  const bin = join(home, "cobabaai-runtime", process.version, process.arch);
  mkdirSync(bin, { recursive: true });
  const target = join(bin, process.platform === "win32" ? "node.exe" : "node");
  if (!existsSync(target)) copyFileSync(node, target);
  return target;
}

function verify() {
  const plugin = cli("list", "--marketplace", "cobabaai").installed.find(p => p.pluginId === id);
  if (!plugin?.enabled || plugin.version !== version) throw new Error("Codex 未启用目标版本的插件");
  const config = read(join(dest, ".mcp.json")).mcpServers["cobabaai-image"];
  run(config.command, ["scripts/test-mcp-tools-list.js", "--installed"], dest);
  console.log(`[OK] ${id} v${version} installed, enabled`);
  if (process.argv.includes("--check") && !existsSync(join(home, "cobabaai-image.env")) && !process.env.COBABAAI_API_KEY) {
    console.log("尚未配置密钥。请在本机打开配置密钥程序，勿在聊天中粘贴。");
  }
}

function installDependencies(stage) {
  const npm = [
    join(nodeDir, "node_modules/npm/bin/npm-cli.js"),
    join(nodeDir, "../lib/node_modules/npm/bin/npm-cli.js"),
    join(nodeDir, "npm"),
  ].find(existsSync);
  if (!npm) throw new Error("缺少 npm，请使用含 npm 的 Node.js 安装包");
  console.log("正在按锁文件安装插件依赖…");
  run(node, [npm, "ci", "--ignore-scripts", "--omit=dev", "--include=optional", "--no-audit", "--no-fund"], stage);
}

// v0.3 的自动配置会覆盖新版的启动路径。不改动用户自行配置的服务。
function migrateOldConfig() {
  const file = join(home, "config.toml");
  if (!existsSync(file)) return;
  const old = readFileSync(file, "utf8");
  const updated = old.replace(/^\[plugins\."cobabaai-image@(?:cobabaai-local|cobabaai)"\.mcp_servers\.cobabaai-image\][^\r\n]*(?:\r?\n(?![ \t]*\[)[^\r\n]*)*/gm,
    block => block.includes("server/index.js") && block.includes("marketplaces/cobabaai/plugins/cobabaai-image") &&
      block.includes('default_tools_approval_mode = "auto"') ? "" : block);
  if (old !== updated) {
    writeFileSync(file + ".cobabaai-" + Date.now() + ".bak", old, { mode: 0o600 });
    writeFileSync(file, updated);
  }
}

function install() {
  mkdirSync(home, { recursive: true });
  const registered = cli("marketplace", "list").marketplaces.find(m => m.name === "cobabaai");
  const normalize = path => {
    const root = resolve(path.replace(/^\\\\\?\\/, ""));
    return process.platform === "win32" ? root.toLowerCase() : root;
  };
  const conflict = registered && normalize(registered.root) !== normalize(market);
  if (conflict) {
    const config = readFileSync(join(home, "config.toml"), "utf8");
    const entry = config.match(/^\[marketplaces\.cobabaai\][^\r\n]*(?:\r?\n(?![ \t]*\[)[^\r\n]*)*/m)?.[0];
    if (!entry || !/Colens\/codex-image-plugin(?:\.git)?["']/i.test(entry)) {
      throw new Error("已存在其他来源的 cobabaai 市场，已保留原配置。请先核对 codex plugin marketplace list。");
    }
  }
  mkdirSync(plugins, { recursive: true });
  const scratch = mkdtempSync(join(plugins, ".install-"));
  const stage = join(scratch, "plugin");
  const backup = join(scratch, "previous");
  let keepBackup = false;
  try {
    mkdirSync(stage);
    for (const path of [".codex-plugin", "skills", "server", "scripts", "assets", "package.json", "package-lock.json"]) {
      cpSync(join(source, path), join(stage, path), { recursive: true });
    }
    const mcp = read(join(source, ".mcp.json"));
    const runtimeNode = runtime();
    // 部分 Windows 版本没有替换 cwd 的 ${PLUGIN_ROOT}，插件列表正常但启动会报 267。
    Object.assign(mcp.mcpServers["cobabaai-image"], {
      command: runtimeNode, cwd: dest, args: [join(dest, "server/index.js")],
    });
    write(join(stage, ".mcp.json"), mcp);
    installDependencies(stage);
    run(runtimeNode, ["scripts/test-mcp-tools-list.js"], stage);
    const manifest = read(join(repo, ".agents/plugins/marketplace.json"));
    manifest.plugins[0].source.path = "./plugins/cobabaai-image";
    const manifestFile = join(market, ".agents/plugins/marketplace.json");
    mkdirSync(dirname(manifestFile), { recursive: true });
    if (existsSync(dest)) {
      if (read(join(dest, ".codex-plugin/plugin.json")).name !== "cobabaai-image") {
        throw new Error("目标目录内不是 CobabaAi 插件，已停止安装");
      }
      renameSync(dest, backup);
      keepBackup = true;
    }
    try {
      renameSync(stage, dest);
      write(manifestFile, manifest);
      if (conflict) cli("marketplace", "remove", "cobabaai");
      cli("marketplace", "add", market);
      migrateOldConfig();
      const result = cli("add", id);
      if (result.installedPath) run(runtimeNode, ["scripts/test-mcp-tools-list.js", "--installed"], result.installedPath);
      verify();
      keepBackup = false;
    } catch (error) {
      if (existsSync(dest)) renameSync(dest, stage);
      if (keepBackup) {
        renameSync(backup, dest);
        keepBackup = false;
      }
      throw error;
    }
  } finally {
    if (!keepBackup) rmSync(scratch, { force: true, recursive: true });
  }
}

try {
  if (process.argv.includes("--check")) verify();
  else install();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
