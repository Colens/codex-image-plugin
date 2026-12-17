# CobabaAi 生图 × Codex Desktop

在 Windows 或 macOS 的 Codex 本地对话里生成图片、预览多个方案、选图继续修改。原图保存在电脑上。使用 [CobabaAi](https://cobabaai.com/) 的 API，生成与编辑按服务商规则计费。

## 一句话安装

**把下面这句话复制到 Codex Desktop 的本地对话中。**

```text
请从 https://github.com/Colens/codex-image-plugin 的 main 下载最新代码，按照仓库 AGENTS.md 安装并自检 CobabaAi 生图插件，首次配置密钥时打开本机输入框，不要在聊天里索要密钥。
```

1. 按 Codex 提示允许下载和本机安装。安装脚本会查找可用的 Node.js 22+ 和 npm，缺少时下载便携版本。无需自己安装 Node.js。
2. 在 [CobabaAi 控制台](https://cobabaai.com/) 的「令牌管理」里创建 API 密钥。把密钥填进本机弹窗，不要粘贴进聊天、安装提示词或 GitHub。已配置时跳过这一步。
3. 新建本地对话，在 **@ 插件** 中选择 **CobabaAi 生图**。若列表未刷新，完全退出并重开 Codex。以后在该对话中直接描述画面。

安装程序会注册本地市场、安装插件并检查工具和预览组件。安装自检不扣费，也不验证余额。**只添加 GitHub 插件市场会缺少运行依赖**，请使用上面的一句话或下方安装脚本。

## 对话中能做什么

| 需求 | 对话方式 |
| --- | --- |
| 单张 | 画一只在月球上喝咖啡的猫，1280x1280 |
| 同一描述的多个版本 | 画一张春日茶饮海报，出 3 个版本 |
| 不同主题批量出图 | 画两张海报，第一张是雨夜街道，第二张是清晨海港 |
| 指定模型 | 用 nano-banana-2 画一座山间小屋，16:9 |
| 选图编辑 | 在同一对话说明要修改第几张及具体变化。结果另存，保留原图 |
| 编辑本机图片 | 明确选择图片并描述修改需求。若 Codex 无法提供附件路径，需要给出图片的本机绝对路径 |

编辑属于生成式修改，细节可能变化。**编辑时所选原图会重新编码并发送给 CobabaAi**。请只使用有权处理的图片。没有指定目标图时应先确认原图。当前仅支持单张源图，支持静态 PNG、JPEG、WebP，上限 20 MiB、4000 万像素。不能保证每个客户端都能把聊天附件传给本地插件。

## 预览与原图

- 支持 MCP Apps 的客户端可在对话内显示画廊。工具还会返回 JPEG 预览和原图的 Markdown 图片行，预览效果由客户端决定。预览以白底显示透明区域，原图不转换格式。
- 文生图默认 `gpt-image-2`，编辑默认 `nano-banana-2`。可指定模型，尺寸和可用模型以服务接口实际支持为准。
- 变体每次 2～4 张，不同描述的批量请求每次 2～12 张，最多同时处理 4 个任务。单张失败会标出序号。
- 原图在 Windows 的 `%USERPROFILE%\.codex\cobabaai-images\` 或 macOS 的 `~/.codex/cobabaai-images/`。设置了 `CODEX_HOME` 时使用该目录。删除或移动原图后，旧对话的链接和图片编号可能失效。

## 手动安装与升级

下载 [main 分支压缩包](https://github.com/Colens/codex-image-plugin/archive/refs/heads/main.zip) 解压，或克隆仓库。在仓库根目录运行对应命令。升级时用最新代码重复同一流程，原图和已有密钥保留。

**Windows** 可直接双击 `一键安装.bat`，也可用 PowerShell。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -SetupKey
```

**macOS** 可在终端中运行以下命令。

```bash
bash ./install.sh --setup-key
```

如果 Codex 命令不在 PATH 中，安装脚本会查找默认安装位置。自定义安装可以设置 `CODEX_BIN` 指向 Codex 可执行文件。

## 常见问题

| 情况 | 处理 |
| --- | --- |
| 没有弹出密钥框或要更换密钥 | Windows 双击 `配置密钥.bat`，macOS 运行 `bash ./configure-key.sh`。令牌保存在本机 `~/.codex/cobabaai-image.env`，请勿分享 |
| 插件未出现，或找不到工具 | Windows 双击 `自检.bat`，macOS 运行 `bash ./doctor.sh`。确认输出 `tools:cobabaai_draw` 和 `installed, enabled`，然后重启 Codex |
| 同名市场冲突 | 检查 `codex plugin marketplace list`。安装程序会保留无法确认归属的同名市场 |
| npm 或 Node.js 下载失败 | 检查本机对 nodejs.org、registry.npmjs.org 的访问权限后重新安装 |
| 图片已生成，聊天中没有显示 | 在上面的原图目录中查看，确认使用本机对话。请勿仅因预览未显示就重新提交计费请求 |
| 提示超时或只生成了部分图片 | 先核对服务商任务状态和本机原图，再决定是否重试缺失部分 |

## 开发与许可

见 [开发说明](CONTRIBUTING.md)、[插件 Skill](cobabaai-image-plugin/skills/image-gen/SKILL.md) 和 [MIT 许可证](LICENSE)。代码开源，第三方 API 的可用性、额度和费用以服务商为准。
