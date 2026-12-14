# 把当前工作区代码部署到"评委副本" Forge app（af8ffd49），不碰主 app（c3df8fe6）。
#
# 为什么需要：主 app 已送 Marketplace 审核，按规则不能再发安装链接；对外给评委的是
# 同代码的副本 app af8ffd49。副本的 deployment 不随主 app 的 deploy 前进，
# 必须单独 deploy 一次，否则评委装到的是旧构建（12-14 实测：副本曾停在 v2 / 12-09）。
#
# 用法（在仓库任意位置执行）：
#   pwsh -File tools\deploy-judge-copy.ps1
#
# 判据：部署结束后打开 https://guyuezheng33.atlassian.net 任一项目的 Mandate 项目页，
# 应能看到判决带（SHIP / BLOCK / NO CALL）与 Copy pack 按钮。

$ErrorActionPreference = 'Stop'

$repo = Split-Path -Parent $PSScriptRoot
$manifest = Join-Path $repo 'manifest.yml'
$backup = Join-Path $env:TEMP 'manifest.main-app.yml'

$MAIN_ID = 'c3df8fe6-3626-4829-9025-47d55b1bde54'
$COPY_ID = 'af8ffd49-a3a0-4a5f-90ef-6b42f95038d0'

$forge = 'C:\Temp\forge16\forge.cmd'
$nodeDir = 'C:\Temp\nodejs-new\node-v24.24.0-win-x64'
if (-not (Test-Path $forge)) { throw "forge CLI 不在 $forge" }
if (Test-Path $nodeDir) { $env:PATH = "$nodeDir;$env:PATH" }

$text = [IO.File]::ReadAllText($manifest)
if (-not $text.Contains($MAIN_ID)) { throw 'manifest.yml 里找不到主 app id，先确认工作区状态' }

Copy-Item -LiteralPath $manifest -Destination $backup -Force
try {
  [IO.File]::WriteAllText($manifest, $text.Replace($MAIN_ID, $COPY_ID), (New-Object System.Text.UTF8Encoding($false)))
  Push-Location $repo
  & $forge deploy -e production --no-verify
  $code = $LASTEXITCODE
  Pop-Location
  if ($code -ne 0) { throw "deploy 退出码 $code" }
} finally {
  Copy-Item -LiteralPath $backup -Destination $manifest -Force
  $restored = [IO.File]::ReadAllText($manifest).Contains($MAIN_ID)
  Write-Host ("manifest 已还原到主 app: " + $restored)
  if (-not $restored) { throw 'manifest 未还原，立刻手工修正！' }
}