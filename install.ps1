$ErrorActionPreference = "Stop"
$repo = "official-knightly/Mr-code"
$version = if ($env:MR_CODE_VERSION) { $env:MR_CODE_VERSION } else { "latest" }
$asset = "MR-CODE-Windows-x64.zip"
$url = if ($version -eq "latest") { "https://github.com/$repo/releases/latest/download/$asset" } else { "https://github.com/$repo/releases/download/$version/$asset" }
$temp = Join-Path $env:TEMP ("mr-code-" + [guid]::NewGuid().ToString("N"))
$installDir = Join-Path $env:LOCALAPPDATA "Programs\MrCode\bin"
New-Item -ItemType Directory -Force -Path $temp, $installDir | Out-Null
try {
  $archive = Join-Path $temp "mr-code.zip"
  Invoke-WebRequest -Uri $url -OutFile $archive
  Expand-Archive -Path $archive -DestinationPath $temp -Force
  $binary = Join-Path $temp "mr-code.exe"
  if (!(Test-Path $binary)) { throw "The release archive does not contain mr-code.exe." }
  Copy-Item $binary (Join-Path $installDir "mr-code.exe") -Force
  $userPath = [Environment]::GetEnvironmentVariable("Path", "User")
  $paths = @($userPath -split ";" | Where-Object { $_ })
  if ($paths -notcontains $installDir) {
    [Environment]::SetEnvironmentVariable("Path", (($paths + $installDir) -join ";"), "User")
  }
  Write-Host "Mr Code installed. Open a new terminal and run: mr-code"
}
finally {
  Remove-Item $temp -Recurse -Force -ErrorAction SilentlyContinue
}
