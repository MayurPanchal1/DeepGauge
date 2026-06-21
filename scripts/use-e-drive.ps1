# Run DeepGauge commands using E: drive for npm cache/temp (avoids full C: drive)
# Usage: .\scripts\use-e-drive.ps1
# Then: npm install -g vercel   OR   vercel --prod

$dirs = @(
    'E:\npm-cache',
    'E:\npm-global',
    'E:\temp'
)
foreach ($d in $dirs) {
    if (-not (Test-Path $d)) { New-Item -ItemType Directory -Path $d -Force | Out-Null }
}

$env:TEMP = 'E:\temp'
$env:TMP = 'E:\temp'
$env:npm_config_cache = 'E:\npm-cache'
$env:NPM_CONFIG_PREFIX = 'E:\npm-global'
$env:Path = "E:\npm-global;$env:Path"

Write-Host 'Using E: drive for npm/temp:' -ForegroundColor Green
Write-Host "  TEMP/TMP     = $env:TEMP"
Write-Host "  npm cache    = $env:npm_config_cache"
Write-Host "  npm global   = $env:NPM_CONFIG_PREFIX"
Write-Host ''
Write-Host 'Next steps:' -ForegroundColor Cyan
Write-Host '  npm install -g vercel'
Write-Host '  cd E:\DeepGauge'
Write-Host '  vercel --prod'
