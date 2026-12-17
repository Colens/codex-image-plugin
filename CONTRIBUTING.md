# 参与开发

项目采用 [MIT 许可证](LICENSE)。欢迎提交问题与改进。请勿在问题、日志、截图和提交中包含 API 密钥、私人图片或签名下载链接。

## 离线开发

使用 Node.js 22 及以上版本。在仓库根目录运行以下命令。

```bash
cd cobabaai-image-plugin
npm ci --ignore-scripts --include=optional
npm run build
npm test
```

测试用插件自带的 PNG 模拟接口，检查 stdio 工具、图片内容、批量部分失败、路径编码和画廊消息。无需真实令牌。安装回归使用独立的临时 `CODEX_HOME`，运行根目录的 `install.ps1` 或 `bash ./install.sh`，不加密钥弹窗选项，再运行自检。不要把系统的真实配置复制到测试目录。

## 工具约定

`cobabaai_draw` 接受一个 `prompt` 或 2～12 条 `prompts`。单张可以加 `variants`、`model`、`resolution`、`aspectRatio`。编辑时只允许指定一个 `sourceId` 或 `sourcePath`，不接受旧的任意参考图数组和外链。输入经过真实格式检查及重新编码。默认使用 `gpt-image-2`。同一调用中的多个版本分别创建任务，批量按原序返回。

生图使用 [CobabaAi 异步接口](https://cobabaai.com/docs/zh/guide/api.html) 的 `POST /v1/api/generate`，传 `replyType=async`。新旧任务响应可能直接给出任务对象，也可能包装在 `data` 内。只传 `taskId` 时仅调用 `POST /v1/api/result`，不得重新提交生成任务。不要把 HTTP 200 直接当作已出图，检查任务状态和返回的图片内容。

| 模块 | 职责 |
| --- | --- |
| `scripts/install.mjs` | 部署运行时、安装锁定依赖、注册本地市场、验证安装 |
| `server/index.js` | 工具参数和 MCP Apps 元数据 |
| `server/draw-handler.js` | 并发上限、超时、逐项错误及返回内容 |
| `server/model-config.js`、`server/cobabaai-client.js` | 模型和接口参数、轮询与下载 |
| `server/resolve-reference-images.js`、`server/save-image.js` | 原图选择、格式验证、预览和本机保存 |
| `server/gallery.js`、`server/gallery.html` | 内联预览资源和每次调用的 UI |
| `skills/image-gen/SKILL.md` | 对话中的工具选择与结果展示 |

本地密钥文件优先于旧版环境变量。不要把令牌写入启动命令、插件清单、测试数据或系统配置。修改接口时请保持离线测试独立。需要真实请求时必须事先确认计费和图片上传授权。

发布前核对 package.json、package-lock.json、插件清单、MCP 服务的版本，检查干净目录安装、重复安装及真实 Codex 服务发现。Windows 和 macOS 依赖不同平台的 sharp 二进制，请保留锁文件的可选依赖。
