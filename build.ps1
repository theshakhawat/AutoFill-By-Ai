# Packages the extension into dist/autofill-by-ai-v<version>.zip for the Chrome Web Store.
# Usage:  powershell -ExecutionPolicy Bypass -File .\build.ps1
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$manifest = Get-Content (Join-Path $root 'manifest.json') -Raw | ConvertFrom-Json
$version = $manifest.version

$include = @('manifest.json', 'privacy.html', 'background', 'content', 'icons', 'lib', 'options', 'popup')
$dist = Join-Path $root 'dist'
$stage = Join-Path $dist 'stage'
if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }
New-Item -ItemType Directory -Force $stage | Out-Null

foreach ($item in $include) {
  Copy-Item -Recurse -Force (Join-Path $root $item) (Join-Path $stage $item)
}

$zip = Join-Path $dist "autofill-by-ai-v$version.zip"
if (Test-Path $zip) { Remove-Item -Force $zip }
Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $zip
Remove-Item -Recurse -Force $stage

$size = [Math]::Round((Get-Item $zip).Length / 1KB, 1)
Write-Output "Built $zip ($size KB)"
