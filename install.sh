#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")" && pwd)"
export CODEX_HOME="${CODEX_HOME:-$HOME/.codex}"
export CODEX_BIN="${CODEX_BIN:-$(command -v codex || printf '%s' /Applications/Codex.app/Contents/Resources/codex)}"
[[ -x "$CODEX_BIN" ]] || { echo '请先安装 Codex Desktop 或设置 CODEX_BIN。' >&2; exit 1; }
node="$root/packages/node/bin/node"
if [[ ! -x "$node" ]]; then
  if command -v node >/dev/null && command -v npm >/dev/null && node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)'; then
    node="$(command -v node)"
  elif [[ "${1:-}" == --check ]]; then
    node="$(find "$CODEX_HOME/cobabaai-runtime" -name node -type f | head -n 1)"
  else
    bash "$root/scripts/ensure-node.sh" "$root"
  fi
fi
if [[ "${1:-}" == --check ]]; then
  exec "$node" "$root/scripts/install.mjs" --check
fi
"$node" "$root/scripts/install.mjs"
if [[ "${1:-}" == --setup-key && ! -f "$CODEX_HOME/cobabaai-image.env" && -z "${COBABAAI_API_KEY:-}" ]]; then
  bash "$root/configure-key.sh"
fi
echo '请新建本地对话并在 @ 插件中选择 CobabaAi 生图。若列表未刷新，请完全退出并重新打开 Codex。'
