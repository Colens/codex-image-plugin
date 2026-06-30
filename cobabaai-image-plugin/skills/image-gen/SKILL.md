---
name: cobabaai-image-gen
description: "@生图→立刻cobabaai_draw（纯文生图）。图生图/垫图暂未开放，有附件则拒。"
---

# 唯一规则

**第一条输出 = 调用 `cobabaai_draw`（纯文生图），禁止任何文字。**

禁止：读本文件、读 README、搜网页、读 `.env`、列 MCP 工具、找入口。

## 图生图 / 垫图（暂未开放）

用户 **上传了图片**，或要求 **垫图 / 图生图 / 按参考图 / 继续编辑 / 同款 / 改上一张背景** 时：

- **禁止**调用 `cobabaai_draw` 的 `referenceImagePaths`、`referenceUrls`、`items`（含垫图）
- **只回复一行**：`图生图功能尚在调试，请先使用纯文字描述出图（勿上传参考图）。`
- 禁止长篇解释、排查、读文件

## 纯文生图参数

| 情况 | 调用 |
|------|------|
| 单张 | `cobabaai_draw({ prompt, resolution })` |
| 2～4 变体 | `cobabaai_draw({ prompt, variants: 2~4, resolution })` |
| 批量不同描述 | `cobabaai_draw({ prompts: [...], resolution })` |

### prompt 原样传递（重要）

- **`prompt` / `prompts` 须原样使用用户描述**，禁止润色、扩写、翻译、加风格词
- **仅可剥离**非画面参数：`model`、`resolution`（如 `1280x1280`）、`variants`、批量条数
- 用户说「用 gpt-image-2 画一只猫，1280x1280」→ `prompt: "画一只猫"`（或保留「画一只猫」原句），**不要**改成「一只可爱的橘猫，高清摄影…」
- 批量时每条 `prompts[i]` 也须对应用户原句，禁止统一改写

- 「两只狗在一张图里」→ 写进 `prompt`，**不要** variants
- 默认模型可省略（文生图默认 `gpt-image-2`）

## 成功后

**只贴**工具返回的 `![...](C:/...png)` 行，零解释。

## 失败

> 生图工具未连接。退出 Codex → 新对话 → @ CobabaAi 生图 → 重试。
