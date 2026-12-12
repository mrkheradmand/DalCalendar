$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$appDir = Resolve-Path (Join-Path $root '..\app')
$stageDir = Join-Path $root 'stage'
$outDir = Join-Path $root 'out'
$wvDir = Join-Path $root 'vendor\webview2'
$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$versionPath = Join-Path $root '..\VERSION'
$version = (Get-Content -Raw -LiteralPath $versionPath).Trim()
if ($version -notmatch '^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$') {
  throw "Invalid release version in $versionPath"
}
$buildPath = Join-Path $root '..\BUILD'
$build = (Get-Content -Raw -LiteralPath $buildPath).Trim()
if ($build -notmatch '^[1-9][0-9]*$' -or [int]$build -gt 65534) {
  throw "Build number in $buildPath must be a positive .NET assembly version component."
}

if (-not (Test-Path $csc)) {
  throw "C# compiler not found at $csc"
}
if (-not (Test-Path "$wvDir\lib\net462\Microsoft.Web.WebView2.Core.dll")) {
  Write-Host '0. Downloading Microsoft.Web.WebView2 NuGet package...'
  New-Item -ItemType Directory -Force $wvDir | Out-Null
  $nupkg = Join-Path (Split-Path -Parent $wvDir) 'webview2.zip'
  Invoke-WebRequest -Uri 'https://www.nuget.org/api/v2/package/Microsoft.Web.WebView2/1.0.2903.40' -OutFile $nupkg
  Expand-Archive -Path $nupkg -DestinationPath $wvDir -Force
  Remove-Item -Force $nupkg -ErrorAction SilentlyContinue
}

Write-Host '1. Typechecking and building Vite renderer...'
Push-Location $appDir
try {
  npm run typecheck
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  npm run build:renderer
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  if (-not (Test-Path (Join-Path $appDir 'build\icon.ico'))) {
    npm run build:electron
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  }
} finally {
  Pop-Location
}

Write-Host '2. Packing embedded payload (WebView2 DLLs + dist + icon)...'
if (Test-Path $stageDir) { Remove-Item -Recurse -Force $stageDir }
if (Test-Path $outDir) { Remove-Item -Recurse -Force $outDir }
New-Item -ItemType Directory -Force $stageDir, $outDir | Out-Null

$coreDll = Join-Path $wvDir 'lib\net462\Microsoft.Web.WebView2.Core.dll'
$winFormsDll = Join-Path $wvDir 'lib\net462\Microsoft.Web.WebView2.WinForms.dll'
$loaderDll = Join-Path $wvDir 'runtimes\win-x64\native\WebView2Loader.dll'
$iconIco = Join-Path $appDir 'build\icon.ico'

Copy-Item $coreDll $stageDir -Force
Copy-Item $winFormsDll $stageDir -Force
Copy-Item $loaderDll $stageDir -Force
Copy-Item $iconIco $stageDir -Force
Copy-Item (Join-Path $appDir 'dist') (Join-Path $stageDir 'dist') -Recurse -Force

$payloadZip = Join-Path $root 'payload.zip'
if (Test-Path $payloadZip) { Remove-Item $payloadZip -Force }
Compress-Archive -Path "$stageDir\*" -DestinationPath $payloadZip -CompressionLevel Optimal

Write-Host '3. Compiling standalone single-file DalCalendar.exe...'
$versionSource = Join-Path $stageDir 'ReleaseVersion.cs'
"[assembly: System.Reflection.AssemblyVersion(`"${version}.${build}`")]" | Set-Content -Encoding ascii $versionSource
& $csc `
  /nologo `
  /target:winexe `
  /platform:x64 `
  /optimize+ `
  /win32icon:"$iconIco" `
  /reference:"$coreDll" `
  /reference:"$winFormsDll" `
  /reference:System.Web.Extensions.dll `
  /reference:System.IO.Compression.dll `
  /reference:System.IO.Compression.FileSystem.dll `
  /resource:"$payloadZip,DalCalendar.payload.zip" `
  /out:"$outDir\DalCalendar.exe" `
  (Join-Path $root 'Program.cs') `
  $versionSource

if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Remove-Item -Recurse -Force $stageDir
Remove-Item -Force $payloadZip

# Sync the standalone single-file EXE into windows/app/release/win-unpacked
$releaseUnpacked = Join-Path $appDir 'release\win-unpacked'
if (Test-Path $releaseUnpacked) { Remove-Item -Recurse -Force $releaseUnpacked }
New-Item -ItemType Directory -Force $releaseUnpacked | Out-Null
Copy-Item "$outDir\DalCalendar.exe" $releaseUnpacked -Force

$exeKB = [math]::Round(((Get-Item "$outDir\DalCalendar.exe").Length / 1KB), 1)
$exeMB = [math]::Round(((Get-Item "$outDir\DalCalendar.exe").Length / 1MB), 2)
Write-Host ""
Write-Host "Standalone Single-File EXE: $exeKB KB ($exeMB MB)"
Write-Host "  -> $outDir\DalCalendar.exe"
Write-Host "  -> $releaseUnpacked\DalCalendar.exe"
