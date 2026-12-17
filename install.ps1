param([switch]$SetupKey, [switch]$Check)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'scripts\init-console.ps1')
if (-not $env:CODEX_HOME) { $env:CODEX_HOME = Join-Path $env:USERPROFILE '.codex' }
if (-not $env:CODEX_BIN) {
    $cli = Get-Command codex.exe -ErrorAction SilentlyContinue
    if ($cli) { $env:CODEX_BIN = $cli.Source }
    else {
        $root = Join-Path $env:LOCALAPPDATA 'OpenAI\Codex\bin'
        $env:CODEX_BIN = Get-ChildItem -LiteralPath $root -Recurse -Filter codex.exe -ErrorAction SilentlyContinue |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1 -ExpandProperty FullName
    }
}
if (-not $env:CODEX_BIN) { throw '请先安装并打开 Codex Desktop，或设置 CODEX_BIN 指向 codex.exe。' }

$node = Join-Path $PSScriptRoot 'packages\node\node.exe'
if (-not (Test-Path -LiteralPath $node)) {
    $systemNode = Get-Command node.exe -ErrorAction SilentlyContinue
    if ($systemNode -and (Test-Path -LiteralPath (Join-Path (Split-Path $systemNode.Source) 'node_modules\npm\bin\npm-cli.js')) -and
        [int](& $systemNode.Source -p 'parseInt(process.versions.node)') -ge 22) {
        $node = $systemNode.Source
    } elseif ($Check) {
        $node = Get-ChildItem -LiteralPath (Join-Path $env:CODEX_HOME 'cobabaai-runtime') -Recurse -Filter node.exe |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1 -ExpandProperty FullName
    } else {
        & (Join-Path $PSScriptRoot 'scripts\ensure-node.ps1') -RepoRoot $PSScriptRoot
    }
}
$params = @((Join-Path $PSScriptRoot 'scripts\install.mjs'))
if ($Check) { $params += '--check' }
& $node @params
if ($LASTEXITCODE -ne 0) { throw '插件安装或检查未通过，请查看上方错误。' }
if ($Check) { return }
$envFile = Join-Path $env:CODEX_HOME 'cobabaai-image.env'
if ($SetupKey -and (-not (Test-Path -LiteralPath $envFile)) -and (-not $env:COBABAAI_API_KEY)) {
    & (Join-Path $PSScriptRoot 'configure-key.ps1')
}
Write-Host '请新建本地对话并在 @ 插件中选择 CobabaAi 生图。若列表未刷新，请完全退出并重新打开 Codex。'
