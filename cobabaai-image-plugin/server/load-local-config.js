import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export function localConfigPath() {
  return join(process.env.CODEX_HOME?.trim() || join(homedir(), ".codex"), "cobabaai-image.env");
}

// 仅在执行请求时加载，避免启动、列工具及安装自检接触令牌。
export function loadLocalConfig() {
  const config = {};
  let text;
  try {
    text = readFileSync(localConfigPath(), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return config;
    throw new Error("无法读取本机密钥配置，请检查文件权限");
  }
  for (const line of text.split(/\r?\n/)) {
    const match = line.trim().match(/^(COBABAAI_API_KEY|COBABAAI_IMAGE_MODEL)\s*=\s*(.+)$/);
    if (match) config[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return config;
}
