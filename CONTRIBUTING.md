# 参与开发

感谢你对 CobabaAi 生图 Codex 插件的关注！本项目采用 [MIT License](LICENSE)，欢迎 Fork、二次开发与提交 Pull Request。

## 你可以做什么

- Fork 本仓库并修改后公开发布（保留版权声明即可）
- 接入自有的生图 API（修改 `cobabaai-client.js` 与 `model-config.js`）
- 扩展 MCP 工具、Skill、安装脚本
- 向原仓库提交 Bug 修复与功能改进

> **说明：** 插件代码开源；调用 [CobabaAi API](https://cobabaai.com/) 仍需自行申请 API 密钥并按其服务条款计费。Fork 后可改用 `COBABAAI_BASE_URL` 指向其他兼容端点。

## 环境准备

| 项目 | 要求 |
|------|------|
| Node.js | ≥ 18（开发机可自装；用户侧仍由安装脚本提供便携 Node） |
| Codex Desktop | 用于端到端验证 |
| Git | 克隆与提交 |

```powershell
# Windows
git clone https://github.com/Colens/codex-image-plugin.git
cd codex-image-plugin
cd cobabaai-image-plugin
npm install
npm run build
```

```bash
# macOS / Linux
git clone https://github.com/Colens/codex-image-plugin.git
cd codex-image-plugin/cobabaai-image-plugin
npm install
npm run build
```

## 目录结构（插件核心）

```
cobabaai-image-plugin/
├── server/
│   ├── index.js              # MCP Server 入口，注册 cobabaai_draw
│   ├── draw-handler.js       # 单张 / 变体 / 批量调度
│   ├── cobabaai-client.js    # API 调用、轮询、错误处理
│   ├── model-config.js       # 模型列表与请求体构建
│   ├── batch-normalize.js    # 批量参数规范化
│   ├── resolve-reference-images.js
│   ├── save-image.js         # 本地 PNG 保存
│   └── result-format.js      # 返回 Markdown 格式
├── skills/image-gen/SKILL.md # Codex Skill（AI 行为约束）
└── .codex-plugin/plugin.json # 插件元数据
```

## 本地开发与安装

### 方式 A：安装脚本（推荐，与用户使用路径一致）

在仓库根目录运行安装脚本，会将插件部署到 `~/.codex/marketplaces/cobabaai/`：

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
powershell -ExecutionPolicy Bypass -File .\configure-key.ps1
```

Fork 后若使用自己的 GitHub 仓库作为插件市场，可设置：

```powershell
$env:COBABAAI_GITHUB_REPO = "你的用户名/你的仓库名"
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

### 方式 B：直接运行 MCP Server

```bash
cd cobabaai-image-plugin
export COBABAAI_API_KEY=sk-你的密钥   # Windows: set COBABAAI_API_KEY=...
node server/index.js
```

可选环境变量：

| 变量 | 说明 |
|------|------|
| `COBABAAI_API_KEY` | API 密钥（必填） |
| `COBABAAI_BASE_URL` | API 基址，默认 `https://api.cobabaai.com` |
| `COBABAAI_IMAGE_MODEL` | 默认模型 |
| `COBABAAI_MCP_DEBUG=1` | 启动时在 stderr 输出调试信息 |

## 运行测试

语法检查（CI 友好）：

```bash
cd cobabaai-image-plugin
npm run build
```

单元 / 集成脚本（部分需有效 API 密钥）：

```bash
# MCP 工具列表（无需真实密钥，占位即可）
node scripts/test-mcp-tools-list.js

# 批量参数规范化
node scripts/test-batch-normalize.js

# 参考图路径解析
node scripts/test-resolve-reference.js

# 端到端生图（需有效 COBABAAI_API_KEY）
node ../scripts/test-generate-e2e.js
```

自检脚本（部署后验证）：

```powershell
powershell -ExecutionPolicy Bypass -File .\doctor.ps1
```

## 提交 Pull Request

1. 从 `main` 拉新分支，命名如 `fix/xxx` 或 `feat/xxx`
2. 修改后运行 `npm run build`，相关脚本测试通过
3. 提交信息简明说明「为什么改」
4. 打开 PR 并描述变更与测试方式

## 常见二次开发场景

### 新增模型

编辑 [`cobabaai-image-plugin/server/model-config.js`](cobabaai-image-plugin/server/model-config.js)，在 `MODEL_OPTIONS` 与相关映射中加入新模型 ID。

### 接入其他 API

1. 修改 `cobabaai-client.js` 中的请求与轮询逻辑
2. 按需调整 `model-config.js` 的 `buildRequestBody` / `getEndpoint`
3. 设置 `COBABAAI_BASE_URL` 指向新端点

### 修改 AI 行为（Skill）

编辑 [`cobabaai-image-plugin/skills/image-gen/SKILL.md`](cobabaai-image-plugin/skills/image-gen/SKILL.md) 与 `server/index.js` 中的 `MCP_INSTRUCTIONS`，保持两者语义一致。

## 问题反馈

- Bug 与功能建议：在 [GitHub Issues](https://github.com/Colens/codex-image-plugin/issues) 提交
- API 与账号问题：联系 [cobabaai.com](https://cobabaai.com/)
