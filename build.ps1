$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$dist = Join-Path $root "dist"
New-Item -ItemType Directory -Force -Path $dist | Out-Null

$manifest = Get-Content (Join-Path $root "manifest.json") -Raw | ConvertFrom-Json
$id = $manifest.applications.zotero.id
$version = $manifest.version
$minVer = $manifest.applications.zotero.strict_min_version
$maxVer = $manifest.applications.zotero.strict_max_version

$zip = Join-Path $dist "zotero-paper-nickname.zip"
$xpi = Join-Path $dist "zotero-paper-nickname.xpi"
Remove-Item $zip, $xpi -Force -ErrorAction SilentlyContinue

Compress-Archive -Path (Join-Path $root "manifest.json"), (Join-Path $root "bootstrap.js") -DestinationPath $zip
Rename-Item $zip $xpi

$updateObj = @{
  addons = @{
    $id = @{
      updates = @(
        @{
          version = $version
          update_link = "https://github.com/sxiaonuo/zotero-paper-nickname/releases/download/v$version/zotero-paper-nickname.xpi"
          applications = @{
            zotero = @{
              strict_min_version = $minVer
              strict_max_version = $maxVer
            }
          }
        }
      )
    }
  }
}

$updatePath = Join-Path $dist "update.json"
$updateObj | ConvertTo-Json -Depth 10 | Set-Content -Path $updatePath -Encoding UTF8

Write-Host "Built: $xpi" -ForegroundColor Green
Write-Host "Built: $updatePath" -ForegroundColor Green
