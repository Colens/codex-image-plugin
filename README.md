# CobabaAi 生图 · Codex Desktop

在 Codex 的本地对话中生成、预览和编辑图片。支持单张、多个版本和批量出图。使用自己的 CobabaAi 令牌，原图自动保存在电脑上。适用于 Windows 和 macOS。

[注册](https://cobabaai.com/register) · [登录](https://cobabaai.com/login) · [创建令牌](https://cobabaai.com/console/token) · [模型与计费](https://cobabaai.com/docs/zh/guide/pricing.html) · [下载 ZIP](https://github.com/Colens/codex-image-plugin/archive/refs/heads/main.zip)

## 一句话安装

打开 Codex Desktop 的**本地对话**，复制下面这句话发送。已安装的用户也可以用同一句话升级。

```text
请从 https://github.com/Colens/codex-image-plugin 的 main 下载最新代码，按照仓库 AGENTS.md 安装并自检 CobabaAi 生图插件，首次配置密钥时打开本机输入框，不要在聊天里索要密钥。
```

按客户端提示允许下载和安装。脚本会准备 Node.js、安装依赖、注册插件并检查工具和画廊，无需自己输入终端命令。首次使用时会弹出本机密钥框，也可以先按下面的步骤准备令牌。

## 实测效果

| ① 文字生成 · 蓝色咖啡杯 | ② 选中原图编辑 · 改成红杯 |
| :---: | :---: |
| ![橘白猫穿着宇航服坐在月球上，捧着蓝色咖啡杯](docs/images/moon-cat-blue.jpg) | ![编辑后的月球猫，杯身和杯把已改成红色](docs/images/moon-cat-red.jpg) |

两张都来自 Windows 版 Codex 中的 `cobabaai_draw` 实测，使用 `gpt-image-2`。第二次请求附带第一张图，只描述要改的部分。上方为插件生成的 768 × 768 预览，原图分别保存在本机。

## 第一步 · 获取 CobabaAi 令牌

1. 已有账号请[直接登录](https://cobabaai.com/login)。新用户先[注册账号](https://cobabaai.com/register)，按页面提示完成验证。
2. 进入 **控制台 → [令牌管理](https://cobabaai.com/console/token)**，点击 **创建令牌**。如果链接跳转到了登录页，登录后再打开令牌管理。
3. 给令牌取一个容易识别的名字，例如 `Codex 生图`。可以限制额度和模型范围。如果启用模型白名单，请允许下表中需要的模型。
4. 按[官方快速开始](https://cobabaai.com/docs/zh/guide/quickstart.html)的提示，完整令牌仅显示一次。创建后立即复制并妥善保存以 `sk-` 开头的完整字符串。请勿复制令牌名称、令牌编号、带星号的缩略值或 `Bearer` 前缀。
5. 把令牌**只粘贴到本机的 CobabaAi 密钥框**，点击 **保存**。请勿将令牌发送到聊天、截图、工单或 GitHub。

| 使用场景 | 建议允许的模型 |
| --- | --- |
| 默认生图和编辑（v0.4.2） | `gpt-image-2` |
| 指定 Nano Banana 2 | `nano-banana-2` |
| 显式指定其他模型 | 再勾选对应模型，具体名称见[插件模型列表](cobabaai-image-plugin/server/model-config.js) |

安装、自检和查询已有任务不会发起新生图。生成、变体和编辑会消耗 API 额度。开始前可在控制台查看余额和令牌限额，实际费用见[模型与计费](https://cobabaai.com/docs/zh/guide/pricing.html)。批量提交和多个版本会生成多个任务，建议先从单张开始。

## 第二步 · 确认插件能用

安装完成后，报告中应同时出现 `tools:cobabaai_draw` 和 `installed, enabled`。这是本机自检通过的标志，令牌是否可用要看首次请求的结果。

新建一个本地对话，点 **@ → 插件 → CobabaAi 生图**。列表未刷新时，完全退出 Codex 后重新打开。首次安装前的旧对话可能还没有加载新工具。

如果跳过了密钥框、已有密钥需要更新，或安装时没有键入令牌，可以在仓库目录双击 Windows 的 **配置密钥.bat** 或 macOS 的 **配置密钥.command**。也可以把下面这句话发给 Codex。

```text
请打开 CobabaAi 生图插件的本机密钥配置窗口，我自己输入令牌。不要读取或显示密钥内容。
```

## 第三步 · 从第一张图到局部修改

**1. 发送画面描述。** 下面是一组可以连续使用的例子。第一条写清主体、环境、光线和构图。想固定模型，可以直接在开头写出来。

```text
用 gpt-image-2 生成一张图，1024x1024。一只橘白猫穿着白色宇航服，坐在月球表面，双爪捧着一只醒目的钴蓝色陶瓷咖啡杯，杯口有一缕蒸汽。远方左上角有一颗小小的蓝色地球，黑色星空，温暖的金色侧光。精致的手工微缩模型摄影，正方形构图，猫居中，杯子清晰完整，无文字，无水印。
```

**2. 等待出图。** Codex 调用 `cobabaai_draw`，插件向 CobabaAi 提交请求，按任务编号查询进度。生成完成后，插件下载原图，在本机保存一份，并把预览和原图路径返回聊天。等待期间不必反复发送同一句话。

**3. 在同一对话选图修改。** 明确说明改什么、保留什么。下面这条只说明需要改变的部分。

```text
用 gpt-image-2 编辑刚才那张图。只将原图中的钴蓝色陶瓷咖啡杯改成鲜红色，包括杯把。保留杯沿和蒸汽，其他所有细节、光线、构图和画幅尽量保持不变。
```

编辑会将选中的原图重新编码后发送给 CobabaAi。插件给结果分配新文件名，保留原图。生成式编辑可能改变局部细节。只处理你有权上传的图片。

**4. 尝试多张方案。** 批量结果按原顺序编号。需要修改时，可以说“只改第 2 张”，不用手动复制长文件名。

| 想要的结果 | 可以这样说 |
| --- | --- |
| 同一提示词的 3 个版本 | 画一张春日茶饮海报，出 3 个版本 |
| 两张不同主题 | 分别生成两张海报，第 1 张是雨夜街道，第 2 张是清晨海港 |
| 多个主体放进一张图 | 两只边牧一左一右坐在沙发上，画在同一张图里 |
| 修改本机原图 | 编辑我指定的这张图片，把桌布换成浅绿色，保留商品和标签。图片路径是「在这里填写本机绝对路径」 |

同一描述可以一次生成 2～4 个版本，不同描述可以一次提交 2～12 张，最多并行处理 4 个任务。每次编辑使用一张源图，支持静态 PNG、JPEG、WebP，原图上限 20 MiB、4000 万像素。

## 查看原图、找回任务和费用

插件在本机保存原图，用较小的 JPEG 做聊天预览。预览里的透明区域显示为白色，原图保留服务返回的格式。**以保存的原图尺寸为准。** 上面这组示例请求了 1024 × 1024，服务实际返回两张 1254 × 1254 的 PNG。

| 系统 | 默认原图目录 | 更换令牌 |
| --- | --- | --- |
| Windows | `%USERPROFILE%\.codex\cobabaai-images` | 双击 `配置密钥.bat` |
| macOS | `~/.codex/cobabaai-images/` | 运行 `bash ./configure-key.sh` |

自定义 `CODEX_HOME` 时，图片与配置以该目录为准。密钥保存在本机 `cobabaai-image.env`，请勿分享。移动或删除原图会使旧聊天中的图片链接和编号失效。

**如果看不到图片，先检查原图目录和控制台日志。** 预览失败不代表生成失败。若工具报告了任务 ID，可以要求它只取回该任务，用真实 ID 替换下面的占位符。

```text
请用 CobabaAi 查询任务 ID <任务编号> 并下载图片，不要重新生成。
```

查询会调用[已有任务的结果接口](https://cobabaai.com/docs/zh/guide/api.html)。任务 ID 和本地以 `cbb-` 开头的文件名用途不同。前者用于取回服务端结果，后者用于指明本机哪张图片要继续编辑。

## 常见问题

| 现象 | 怎么处理 |
| --- | --- |
| 未配置密钥或提示 `Invalid token` | 到[令牌管理](https://cobabaai.com/console/token)确认令牌未停用、未过期。若原始令牌已丢失，请创建新令牌，用本机配置程序重新保存 |
| 提示余额、额度或模型权限不足 | 分别检查账户余额、令牌剩余额度和允许使用的模型。在控制台的日志中核对请求状态、模型和扣费 |
| 生图成功，聊天里只有文件名 | 确认原图仍在本机，尝试新建本地对话。插件提供画廊、图片预览和 Markdown 原图链接，客户端不一定同时显示这三种内容 |
| 要修改上传的图片，插件说找不到文件 | 若客户端不能提供附件路径，请把图片保存到本机，再提供该文件的完整路径。不要让插件猜测图片位置 |
| 插件列表找不到，或工具没有连接 | 新开本地对话，重新选择 **@ CobabaAi 生图**。必要时完全重启 Codex，并运行下方自检 |
| 依赖下载失败或出现同名市场 | 确认可以访问 GitHub、nodejs.org 及 registry.npmjs.org。同名市场先核对来源，不要直接删除已有插件 |
| 旧版出现“请求失败 (HTTP 200)”或 Windows 升级提示 `EBUSY` | 用开头的一句话更新到 v0.4.2 或更新版。先查看控制台记录，避免为同一需求重复提交任务 |

## 手动安装、更新和自检

下载 [GitHub main 分支 ZIP](https://github.com/Colens/codex-image-plugin/archive/refs/heads/main.zip) 并解压，或用 Git 克隆项目。进入含 `AGENTS.md` 的目录。只添加 GitHub 市场不能准备本机依赖，请运行安装程序。更新时从最新代码运行同一命令，保留已有密钥和生成结果。

**Windows** 可以直接双击 `一键安装.bat`。下面两行分别用于安装和自检。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -SetupKey
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\doctor.ps1
```

**macOS** 在终端中运行相应脚本。

```bash
bash ./install.sh --setup-key
bash ./doctor.sh
```

如果安装程序无法找到 Codex，可设置 `CODEX_BIN` 指向本机 Codex 可执行文件。程序优先使用可用的 Node.js 22+ 和 npm，缺少时从 Node.js 官网下载便携版本并检查校验值。

## 更多资料

[官方快速开始](https://cobabaai.com/docs/zh/guide/quickstart.html) · [图片 API 文档](https://cobabaai.com/docs/zh/guide/api.html) · [开发说明](CONTRIBUTING.md) · [Codex 操作指引](AGENTS.md) · [MIT 许可证](LICENSE)

代码开源。第三方接口的模型、可用性、额度及价格以 CobabaAi 实际服务为准。
