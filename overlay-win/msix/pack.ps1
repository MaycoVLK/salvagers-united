# =====================================================================
# Couriers United Overlay · fabrique le paquet MSIX pour le Microsoft Store
# Le Store signe lui-même le paquet avec un certificat Microsoft : plus d'alerte SmartScreen.
# Utilisation (dans ce dossier) :   powershell -ExecutionPolicy Bypass -File .\pack.ps1
# Les valeurs d'identité (Partner Center > ton app > Product management > Product identity) sont déjà remplies.
# =====================================================================
param(
  [string]$Name = "CouriersUnited.CouriersUnitedOverlay",
  [string]$Publisher = "CN=FCFA30AF-2CE7-4C4A-8679-BDB9CB3FFD4F",
  [string]$PublisherDisplayName = "Couriers United",
  [string]$Version = "0.5.12.0"
)
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $here
if (-not (Test-Path ".\CouriersUnitedOverlay.exe")) { throw "CouriersUnitedOverlay.exe doit etre dans ce dossier." }
if ($Version -notmatch '^\d+\.\d+\.\d+\.0$') { throw "Version au format x.y.z.0 (le Store exige 0 en dernier)." }

# 1) makeappx.exe (outil officiel Microsoft). On essaie dans l'ordre :
#    le SDK Windows s'il est installe, puis le paquet NuGet Microsoft.Windows.SDK.BuildTools (plusieurs versions) ;
#    on garde le premier qui demarre vraiment (certaines versions refusent de se lancer : « configuration cote-a-cote incorrecte »).
function Test-Makeappx($path) {
  try { $null = & $path /? 2>&1; return $true } catch { return $false }
}
function Find-X64($root) {
  Get-ChildItem $root -Recurse -Filter makeappx.exe -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -match '\\x64\\' -and $_.FullName -notmatch 'arm' } | Sort-Object FullName -Descending
}
$mk = $null
$kits = Join-Path ${env:ProgramFiles(x86)} "Windows Kits\10\bin"
if (Test-Path $kits) { foreach ($c in (Find-X64 $kits)) { if (Test-Makeappx $c.FullName) { $mk = $c; break } } }
if (-not $mk) {
  foreach ($v in @("10.0.22621.3233", "10.0.22621.756", "10.0.22000.194", "")) {
    $tools = Join-Path $env:TEMP ("cu-sdk-buildtools-" + $(if ($v) { $v } else { "latest" }))
    if (-not (Find-X64 $tools)) {
      Write-Host ("Telechargement des outils Microsoft (nuget.org) " + $v + "...")
      New-Item -ItemType Directory -Force $tools | Out-Null
      $zip = Join-Path $tools "buildtools.zip"
      $url = "https://www.nuget.org/api/v2/package/Microsoft.Windows.SDK.BuildTools" + $(if ($v) { "/" + $v } else { "" })
      try { Invoke-WebRequest $url -OutFile $zip -UseBasicParsing; Expand-Archive $zip -DestinationPath $tools -Force } catch { Write-Host ("  indisponible : " + $_.Exception.Message); continue }
    }
    foreach ($c in (Find-X64 $tools)) { if (Test-Makeappx $c.FullName) { $mk = $c; break } }
    if ($mk) { break } else { Write-Host "  cette version ne demarre pas sur ce PC, on essaie la suivante." }
  }
}
if (-not $mk) { throw "Aucun makeappx.exe utilisable. Installe le SDK Windows (gratuit) : https://developer.microsoft.com/windows/downloads/windows-sdk/ puis relance ce script." }
Write-Host ("Outil : " + $mk.FullName)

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

# 3) index des images (resources.pri) : sans lui, Windows ignore les variantes d'icônes (tailles, sans plaque)
#    et pose la petite icône sur une plaque de couleur dans la barre des tâches.
$mp = Join-Path $mk.DirectoryName "makepri.exe"
if (-not (Test-Path $mp)) { throw "makepri.exe introuvable a cote de makeappx.exe." }
$cfg = Join-Path $here "_priconfig.xml"
& $mp createconfig /cf $cfg /dq en-US /pv 10.0.0 /o | Out-Null
if ($LASTEXITCODE -ne 0) { throw "makepri createconfig a echoue." }
& $mp new /pr $stage /cf $cfg /mn (Join-Path $stage "AppxManifest.xml") /of (Join-Path $stage "resources.pri") /o | Out-Null
if ($LASTEXITCODE -ne 0) { throw "makepri new a echoue." }
Remove-Item $cfg -Force

# 4) paquet
$out = Join-Path $here ("CouriersUnitedOverlay_" + $Version + "_x64.msix")
& $mk.FullName pack /d $stage /p $out /o
if ($LASTEXITCODE -ne 0) { throw "makeappx a echoue." }
Remove-Item $stage -Recurse -Force
Write-Host ""
Write-Host "OK : $out" -ForegroundColor Green
Write-Host "Envoie ce fichier dans Partner Center > Packages (pas besoin de le signer)."
