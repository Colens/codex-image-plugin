# 安装和维护 CobabaAi 生图

## 用户要求安装时

目标仓库是 https://github.com/Colens/codex-image-plugin ，支持 Windows 和 macOS 上的 Codex Desktop。只安装插件，不调用生图 API。

1. 从 GitHub 的 main 获取新副本。首选 `git clone --depth 1 https://github.com/Colens/codex-image-plugin.git`，目标已存在时使用独立的新目录，勿覆盖用户改动。没有 Git 可以下载 https://github.com/Colens/codex-image-plugin/archive/refs/heads/main.zip 后解压。进入含本文件的仓库根目录。
2. 告知用户安装程序会写入本机 Codex 插件目录，并在首次配置时显示本机密码输入框。根据平台运行以下一条命令，给安装和用户填写留足时间。需要系统权限时按客户端要求申请，不要让用户把令牌发到聊天里。
   - Windows 使用 `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -SetupKey`
   - macOS 使用 `bash ./install.sh --setup-key`
3. 脚本自动准备 Node.js 和锁定依赖，注册一个本地市场，安装 `cobabaai-image@cobabaai`，校验状态、工具列表和内联预览资源。不要再单独注册同名远程市场。只有出现 `installed, enabled` 和 `tools:cobabaai_draw` 才报告插件安装成功。确认安装与验证 API 额度是两件事。用户跳过密钥时说明如何使用仓库内的配置密钥程序。
4. 给出一句简短的使用指引，提示新建本地对话并在 @ 插件中选择 CobabaAi 生图。如果列表未刷新，再完全退出并重开 Codex。绝不读取、打印或传递用户的密钥文件内容。

如需检查运行 `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\doctor.ps1` 或 `bash ./doctor.sh`。更改密钥只使用本机交互程序 `configure-key.ps1` 或 `configure-key.sh`。如果是目录写入、依赖下载或市场冲突，说明实际错误，勿盲目卸载其他插件或覆盖同名第三方市场。

## 使用和开发

- 生成和编辑走唯一工具 `cobabaai_draw`。遵循插件内的 [Skill](cobabaai-image-plugin/skills/image-gen/SKILL.md)。原图只能由用户明确指定，不能跨对话猜测。批量用一次 `prompts` 调用。
- 不要自动发起付费调用或上传客户图片。默认运行离线测试。在 `cobabaai-image-plugin` 目录运行 `npm ci --ignore-scripts`、`npm run build`、`npm test`。做安装回归时使用独立临时 `CODEX_HOME` 和不带密钥弹窗的安装命令。
- 项目为 MIT 开源。不要提交密钥、生成图、运行时二进制或 node_modules。
