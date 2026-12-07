# Builds the publishable site into dist/ using tools/public-manifest.txt.
#
# Why this exists: the repository root is also the web root, so a plain upload
# would publish supabase/, tests/, tools/ and docs/ as well. GitHub Pages in
# particular serves every file in the branch it deploys and ignores .htaccess,
# so the only reliable way to keep development files private is to publish a
# folder that contains only the public files.
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File tools/build-public.ps1
#   powershell -ExecutionPolicy Bypass -File tools/build-public.ps1 -Destination out
#
# The result is gitignored; deploy its contents, not the repository root.
param([string]$Destination = "dist")

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$manifestPath = Join-Path $PSScriptRoot "public-manifest.txt"
$dest = Join-Path $root $Destination

$entries = Get-Content $manifestPath |
  ForEach-Object { $_.Trim() } |
  Where-Object { $_ -and -not $_.StartsWith("#") }

if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
New-Item -ItemType Directory -Path $dest | Out-Null

foreach ($entry in $entries) {
  $source = Join-Path $root $entry
  if (-not (Test-Path $source)) { throw "Public manifest entry is missing: $entry" }

  $target = Join-Path $dest $entry
  $parent = Split-Path $target -Parent
  if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }

  if ((Get-Item $source).PSIsContainer) {
    New-Item -ItemType Directory -Path $target -Force | Out-Null
    Copy-Item (Join-Path $source "*") $target -Recurse -Force
  } else {
    Copy-Item $source $target -Force
  }
}

# Ship the Apache rules as .htaccess so compression, cache headers and the
# path blocks apply on Apache/cPanel hosts.
Copy-Item (Join-Path $root "htaccess-apache.txt") (Join-Path $dest ".htaccess") -Force

$files = Get-ChildItem $dest -Recurse -File
$bytes = ($files | Measure-Object Length -Sum).Sum
Write-Host ("Public build: {0} files, {1:N0} bytes -> {2}" -f $files.Count, $bytes, $dest)
Write-Host "Deploy the CONTENTS of that folder. supabase/, tests/, tools/ and docs/ are not included."
