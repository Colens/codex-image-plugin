$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'scripts\init-console.ps1')
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
$dialog = New-Object Windows.Forms.Form
$dialog.Text = 'CobabaAi 生图 · 本机密钥配置'
$dialog.ClientSize = New-Object Drawing.Size(480, 168)
$dialog.StartPosition = 'CenterScreen'
$dialog.FormBorderStyle = 'FixedDialog'
$dialog.MaximizeBox = $false
$dialog.TopMost = $true
$help = New-Object Windows.Forms.Label
$help.Text = '粘贴从 cobabaai.com 控制台获取的 API 密钥，仅保存到本机。'
$help.SetBounds(18,18,448,25)
$inputBox = New-Object Windows.Forms.TextBox
$inputBox.UseSystemPasswordChar = $true
$inputBox.SetBounds(18,52,442,28)
$ok = New-Object Windows.Forms.Button
$ok.Text = '保存'
$ok.SetBounds(258,107,96,32)
$ok.DialogResult = 'OK'
$cancel = New-Object Windows.Forms.Button
$cancel.Text = '稍后配置'
$cancel.SetBounds(364,107,96,32)
$cancel.DialogResult = 'Cancel'
$dialog.AcceptButton = $ok
$dialog.CancelButton = $cancel
$dialog.Controls.AddRange(@($help, $inputBox, $ok, $cancel))
try {
    if ($dialog.ShowDialog() -ne 'OK') { Write-Host '已跳过密钥配置。'; return }
    $key = $inputBox.Text.Trim()
    if ($key -notmatch '^sk-\S+$') { throw '无效的密钥格式，请重新运行配置密钥程序。' }
    $homePath = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE '.codex' }
    New-Item -ItemType Directory -Force -Path $homePath | Out-Null
    $path = Join-Path $homePath 'cobabaai-image.env'
    $settings = @()
    if (Test-Path -LiteralPath $path) {
        $settings = @(Get-Content -LiteralPath $path -Encoding UTF8 | Where-Object { $_ -notmatch '^\s*COBABAAI_API_KEY\s*=' })
    }
    $settings += "COBABAAI_API_KEY=$key"
    [System.IO.File]::WriteAllLines($path, [string[]]$settings, [System.Text.UTF8Encoding]::new($false))
    Write-Host '密钥已保存在本机。'
} finally {
    $inputBox.Clear()
    $dialog.Dispose()
    $key = $null
}
