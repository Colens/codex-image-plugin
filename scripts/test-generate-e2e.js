// 显式选择真实文生图测试时才提交计费任务。不要输出令牌或签名 URL。
async function main() {
  if (!process.argv.includes("--paid")) throw new Error("实测会产生 API 费用。请明确授权后使用 --paid");
  const { handleDraw } = await import("../cobabaai-image-plugin/server/draw-handler.js");
  const result = await handleDraw({prompt:"一只猫在月球上喝咖啡",resolution:"1280x1280"}, new AbortController().signal);
  console.log(result.content[0].text);
  if (result.isError) process.exitCode = 1;
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
