param(
    [string]$RepoRoot = (Split-Path -Parent $PSScriptRoot),
    [string]$NodeVersion = '24.18.0'
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'init-console.ps1')

function Write-Step($msg) { Write-Host "  >> $msg" -ForegroundColor Cyan }
function Write-Ok($msg) { Write-Host "  [OK] $msg" -ForegroundColor Green }

$targetDir = Join-Path $RepoRoot 'packages\node'
$nodeExe = Join-Path $targetDir 'node.exe'
if (Test-Path $nodeExe) {
    Write-Ok "内置 Node 已存在: $nodeExe"
    return
}

Write-Step "正在下载 Node.js v$NodeVersion（Windows）..."
$arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'arm64' } else { 'x64' }
$zipName = "node-v$NodeVersion-win-$arch.zip"
$url = "https://nodejs.org/dist/v$NodeVersion/$zipName"
$tempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("cobabaai-node-" + [guid]::NewGuid().ToString('N'))
$zipPath = Join-Path $tempRoot $zipName

New-Item -ItemType Directory -Force -Path $tempRoot | Out-Null
try {
    Invoke-WebRequest -Uri $url -OutFile $zipPath -UseBasicParsing
    $checksums = Join-Path $tempRoot 'SHASUMS256.txt'
    Invoke-WebRequest -Uri "https://nodejs.org/dist/v$NodeVersion/SHASUMS256.txt" -OutFile $checksums -UseBasicParsing
    $line = Get-Content -LiteralPath $checksums | Where-Object { $_.EndsWith("  $zipName") }
    if (-not $line -or (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash -ne $line.Substring(0,64)) {
        throw 'Node.js SHA256 mismatch'
    }
    Expand-Archive -Path $zipPath -DestinationPath $tempRoot -Force
    $extracted = Join-Path $tempRoot "node-v$NodeVersion-win-$arch"
    if (-not (Test-Path $extracted)) {
        throw "压缩包结构异常: $extracted"
    }

    New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
    Copy-Item -Path (Join-Path $extracted '*') -Destination $targetDir -Recurse -Force
    Write-Ok "Node 已安装到 $targetDir"
} finally {
    $temp = Get-Item -LiteralPath $tempRoot
    if ($temp.Parent.FullName -eq ([IO.Path]::GetTempPath().TrimEnd('\')) -and $temp.Name -match '^cobabaai-node-[a-f0-9]{32}$') {
        Remove-Item -LiteralPath $temp.FullName -Recurse -Force -ErrorAction SilentlyContinue
    }
}
