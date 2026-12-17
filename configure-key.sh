#!/usr/bin/env bash
set -euo pipefail
umask 077
home="${CODEX_HOME:-$HOME/.codex}"
path="$home/cobabaai-image.env"
if command -v osascript >/dev/null; then
  key="$(osascript -e 'text returned of (display dialog "粘贴从 cobabaai.com 控制台获取的 API 密钥，仅保存到本机。" default answer "" with hidden answer buttons {"稍后配置", "保存"} default button "保存" cancel button "稍后配置" with title "CobabaAi 生图")')" || { echo '已跳过密钥配置。'; exit 0; }
else
  IFS= read -r -s -p 'CobabaAi API key: ' key
  printf '\n'
fi
[[ "$key" =~ ^sk-[^[:space:]]+$ ]] || { echo '密钥格式无效。' >&2; exit 1; }
mkdir -p "$home"
tmp="$(mktemp "$home/cobabaai-image.env.XXXXXX")"
trap 'rm -f "$tmp"' EXIT
if [[ -f "$path" ]]; then
  awk '!/^[[:space:]]*COBABAAI_API_KEY[[:space:]]*=/' "$path" > "$tmp"
fi
printf 'COBABAAI_API_KEY=%s\n' "$key" >> "$tmp"
mv -f "$tmp" "$path"
echo '密钥已保存在本机。'
