# Packages the extension into dist/autofill-by-ai-v<version>.zip for the Chrome Web Store.
# Usage:  powershell -ExecutionPolicy Bypass -File .\build.ps1   (same as: node build.mjs / npm run build)
$ErrorActionPreference = 'Stop'
node (Join-Path $PSScriptRoot 'build.mjs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
