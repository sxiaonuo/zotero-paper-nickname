$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$dist = Join-Path $root "dist"
New-Item -ItemType Directory -Force -Path $dist | Out-Null

$zip = Join-Path $dist "paper-badge.zip"
$xpi = Join-Path $dist "paper-badge.xpi"
Remove-Item $zip, $xpi -Force -ErrorAction SilentlyContinue

Compress-Archive -Path (Join-Path $root "manifest.json"), (Join-Path $root "bootstrap.js") -DestinationPath $zip
Rename-Item $zip $xpi

Write-Host "Built: $xpi" -ForegroundColor Green
