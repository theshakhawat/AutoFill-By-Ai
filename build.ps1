# Packages the extension into dist/autofill-by-ai-v<version>.zip for the Chrome Web Store.
# Usage:  powershell -ExecutionPolicy Bypass -File .\build.ps1
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$manifest = Get-Content (Join-Path $root 'manifest.json') -Raw | ConvertFrom-Json
$version = $manifest.version

$include = @('manifest.json', 'privacy.html', 'background', 'content', 'icons', 'lib', 'offscreen', 'options')
$dist = Join-Path $root 'dist'
$stage = Join-Path $dist 'stage'
if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }
New-Item -ItemType Directory -Force $stage | Out-Null

foreach ($item in $include) {
  Copy-Item -Recurse -Force (Join-Path $root $item) (Join-Path $stage $item)
}

$zip = Join-Path $dist "autofill-by-ai-v$version.zip"
if (Test-Path $zip) { Remove-Item -Force $zip }
# Build the zip by hand: Compress-Archive in Windows PowerShell 5.1 writes "\" in entry
# names, which the Chrome Web Store rejects. Entries must use "/".
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::Open($zip, 'Create')
try {
  Get-ChildItem -Recurse -File $stage | ForEach-Object {
    $entry = $_.FullName.Substring($stage.Length + 1).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, $entry, 'Optimal') | Out-Null
  }
} finally {
  $archive.Dispose()
}
Remove-Item -Recurse -Force $stage

$size = [Math]::Round((Get-Item $zip).Length / 1KB, 1)
Write-Output "Built $zip ($size KB)"
