# =====================================================================
# Couriers United Overlay · fabrique le paquet MSIX pour le Microsoft Store
# Le Store signe lui-même le paquet avec un certificat Microsoft : plus d'alerte SmartScreen.
# Utilisation (dans ce dossier) :
#   powershell -ExecutionPolicy Bypass -File .\pack.ps1 -Name "xxxx.CouriersUnitedOverlay" -Publisher "CN=xxxx" -PublisherDisplayName "xxxx"
# Les trois valeurs sont dans Partner Center > ton app > Product management > Product identity.
# =====================================================================
param(
  [Parameter(Mandatory=$true)][string]$Name,
  [Parameter(Mandatory=$true)][string]$Publisher,
  [Parameter(Mandatory=$true)][string]$PublisherDisplayName,
  [string]$Version = "0.5.4.0"
)
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $here
if (-not (Test-Path ".\CouriersUnitedOverlay.exe")) { throw "CouriersUnitedOverlay.exe doit etre dans ce dossier." }
if ($Version -notmatch '^\d+\.\d+\.\d+\.0$') { throw "Version au format x.y.z.0 (le Store exige 0 en dernier)." }

# 1) makeappx.exe : outil officiel Microsoft (paquet NuGet Microsoft.Windows.SDK.BuildTools), rien a installer
$tools = Join-Path $env:TEMP "cu-sdk-buildtools"
$mk = Get-ChildItem $tools -Recurse -Filter makeappx.exe -ErrorAction SilentlyContinue | Where-Object { $_.FullName -match '\\x64\\' } | Select-Object -First 1
if (-not $mk) {
  Write-Host "Telechargement des outils Microsoft (nuget.org)..."
  New-Item -ItemType Directory -Force $tools | Out-Null
  $zip = Join-Path $tools "buildtools.zip"
  Invoke-WebRequest "https://www.nuget.org/api/v2/package/Microsoft.Windows.SDK.BuildTools" -OutFile $zip -UseBasicParsing
  Expand-Archive $zip -DestinationPath $tools -Force
  $mk = Get-ChildItem $tools -Recurse -Filter makeappx.exe | Where-Object { $_.FullName -match '\\x64\\' } | Select-Object -First 1
}
if (-not $mk) { throw "makeappx.exe introuvable." }

# 2) dossier du paquet
$stage = Join-Path $here "_stage"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory $stage | Out-Null
Copy-Item ".\CouriersUnitedOverlay.exe" $stage
Copy-Item ".\Assets" $stage -Recurse
$x = Get-Content ".\AppxManifest.xml" -Raw -Encoding UTF8
$esc = { param($s) [System.Security.SecurityElement]::Escape($s) }
$x = $x.Replace("__NAME__", (& $esc $Name)).Replace("__PUBLISHER__", (& $esc $Publisher)).Replace("__PUBDISPLAY__", (& $esc $PublisherDisplayName)).Replace("__VERSION__", $Version)
[System.IO.File]::WriteAllText((Join-Path $stage "AppxManifest.xml"), $x, (New-Object System.Text.UTF8Encoding $false))

# 3) paquet
$out = Join-Path $here ("CouriersUnitedOverlay_" + $Version + "_x64.msix")
& $mk.FullName pack /d $stage /p $out /o
if ($LASTEXITCODE -ne 0) { throw "makeappx a echoue." }
Remove-Item $stage -Recurse -Force
Write-Host ""
Write-Host "OK : $out" -ForegroundColor Green
Write-Host "Envoie ce fichier dans Partner Center > Packages (pas besoin de le signer)."
