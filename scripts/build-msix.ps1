# MSIX build script (Tauri exe -> MSIX). Run from the metatext-editor directory.
#   pwsh scripts\build-msix.ps1                      # unsigned MSIX (for Store upload)
#   pwsh scripts\build-msix.ps1 -SelfSign -Install   # self-signed MSIX + local install test
# Defaults = Partner Center > Product identity of this app (override with parameters if needed).
param(
  [string]$IdentityName = "C5312704.MetaTextEditor",
  [string]$Publisher = "CN=E1B3D065-DC01-4A55-9BF6-B8AA00292276",
  [string]$PublisherDisplayName = "",
  [string]$Version = "",
  [switch]$SelfSign,
  [switch]$Install,
  [switch]$SkipBuild
)
$ErrorActionPreference = "Stop"
# Reset PSModulePath when launched from PowerShell 7 so Cert: and Appx modules load cleanly in Windows PowerShell 5.1
if ($SelfSign -or $Install) {
  if ($PSVersionTable.PSEdition -eq "Desktop") {
    $env:PSModulePath = @(
      "$env:USERPROFILE\Documents\WindowsPowerShell\Modules",
      "$env:ProgramFiles\WindowsPowerShell\Modules",
      "$env:windir\System32\WindowsPowerShell\v1.0\Modules"
    ) -join ";"
  }
  Import-Module Microsoft.PowerShell.Security -Force
  Import-Module PKI -Force
  if ($Install) {
    Import-Module Appx -Force
  }
}
$root = Split-Path $PSScriptRoot -Parent
if (-not $PublisherDisplayName) { $PublisherDisplayName = -join [char[]](0x307E,0x307B,0x308D,0x3070,0x30E9,0x30DC) }
if (-not $Version) { $Version = ((Get-Content (Join-Path $root "apps\desktop\package.json") -Raw | ConvertFrom-Json).version -replace "-.*$","") + ".0" }
$tauri = Join-Path $root "apps\desktop\src-tauri"
$icons = Join-Path $tauri "icons"
$exe = Join-Path $tauri "target\release\MetaTextEditor.exe"
$out = Join-Path $root "dist"
$stage = Join-Path $out "msix-layout"

$kit = Get-ChildItem "C:\Program Files (x86)\Windows Kits\10\bin\10.*\x64" -Directory |
  Sort-Object { [version](Split-Path (Split-Path $_.FullName -Parent) -Leaf) } -Descending |
  Where-Object { Test-Path (Join-Path $_.FullName "makeappx.exe") } | Select-Object -First 1
if (-not $kit) { throw "Windows SDK (makeappx.exe) not found." }
$makeappx = Join-Path $kit.FullName "makeappx.exe"
$signtool = Join-Path $kit.FullName "signtool.exe"

if (-not $SkipBuild) {
  Push-Location $root
  pnpm.cmd build:desktop
  if ($LASTEXITCODE) { throw "tauri build failed" }
  Pop-Location
}
if (-not (Test-Path $exe)) { throw "Not found: $exe" }
New-Item -ItemType Directory $out -Force | Out-Null
Copy-Item $exe (Join-Path $out "MetaTextEditor.exe") -Force

if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory "$stage\Assets" | Out-Null
Copy-Item $exe $stage
foreach ($f in "StoreLogo.png","Square44x44Logo.png","Square150x150Logo.png") {
  Copy-Item (Join-Path $icons $f) "$stage\Assets\"
}

@"
<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
         xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
         xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
         IgnorableNamespaces="uap rescap">
  <Identity Name="$IdentityName" Publisher="$Publisher" Version="$Version" ProcessorArchitecture="x64" />
  <Properties>
    <DisplayName>MetaText Editor</DisplayName>
    <PublisherDisplayName>$PublisherDisplayName</PublisherDisplayName>
    <Logo>Assets\StoreLogo.png</Logo>
  </Properties>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.17763.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>
  <Resources><Resource Language="en-us" /><Resource Language="ja-jp" /></Resources>
  <Applications>
    <Application Id="MetaTextEditor" Executable="MetaTextEditor.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements DisplayName="MetaText Editor" Description="MetaText Editor"
        BackgroundColor="transparent"
        Square150x150Logo="Assets\Square150x150Logo.png" Square44x44Logo="Assets\Square44x44Logo.png">
      </uap:VisualElements>
    </Application>
  </Applications>
  <Capabilities><rescap:Capability Name="runFullTrust" /></Capabilities>
</Package>
"@ | Set-Content "$stage\AppxManifest.xml" -Encoding utf8

$msix = Join-Path $out "MetaTextEditor_$Version.msix"
Remove-Item $msix -ErrorAction SilentlyContinue
& $makeappx pack /d $stage /p $msix /o
if ($LASTEXITCODE) { throw "makeappx failed" }

if ($SelfSign) {
  $certFriendlyName = "MetaText Editor Dev"
  $cert = Get-ChildItem "Cert:\CurrentUser\My" |
    Where-Object { $_.FriendlyName -eq $certFriendlyName -and $_.Subject -eq $Publisher -and $_.NotAfter -gt (Get-Date).AddDays(1) } |
    Sort-Object NotAfter -Descending |
    Select-Object -First 1
  if (-not $cert) {
    $cert = New-SelfSignedCertificate -Type Custom -Subject $Publisher -KeyUsage DigitalSignature `
      -FriendlyName $certFriendlyName -CertStoreLocation "Cert:\CurrentUser\My" `
      -TextExtension @("2.5.29.37={text}1.3.6.1.5.5.7.3.3", "2.5.29.19={text}")
  }
  $cer = Join-Path $out "MetaTextEditor-dev.cer"
  Export-Certificate -Cert $cert -FilePath $cer | Out-Null
  & $signtool sign /fd SHA256 /sha1 $cert.Thumbprint $msix
  if ($LASTEXITCODE) { throw "signtool failed" }

  if ($Install) {
    $trusted = Get-ChildItem "Cert:\LocalMachine\TrustedPeople" -ErrorAction SilentlyContinue |
      Where-Object { $_.Thumbprint -eq $cert.Thumbprint }
    if (-not $trusted) {
      Write-Host "Registering dev certificate into LocalMachine\TrustedPeople (UAC prompt may appear)..."
      $importCmd = "Import-Certificate -FilePath '$cer' -CertStoreLocation 'Cert:\LocalMachine\TrustedPeople' | Out-Null"
      $proc = Start-Process powershell.exe -Verb RunAs -Wait -PassThru -ArgumentList "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", $importCmd
      if ($proc.ExitCode -ne 0) { throw "Failed to import certificate (exit $($proc.ExitCode))" }
    }
    $existing = Get-AppxPackage -Name $IdentityName -ErrorAction SilentlyContinue
    if ($existing) {
      Write-Host "Removing existing package: $($existing.PackageFullName)"
      $existing | Remove-AppxPackage
    }
    Write-Host "Installing MSIX: $msix"
    Add-AppxPackage -Path $msix -ForceApplicationShutdown
    Write-Host "Installed! You can now launch 'MetaText Editor' from the Start Menu."
  } else {
    Write-Host "Install test: import $cer into 'Trusted People' (admin), then double-click the msix."
  }
}
Write-Host "MSIX: $msix"






