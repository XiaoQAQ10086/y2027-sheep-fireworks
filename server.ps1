param(
  [int]$Port = 4173
)

$ErrorActionPreference = "SilentlyContinue"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$distDir = Join-Path $root "dist"

$mimeMap = @{
  ".html" = "text/html; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".mjs"  = "application/javascript; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".wasm" = "application/wasm"
  ".task" = "application/octet-stream"
  ".gz"   = "application/octet-stream"
  ".glb"  = "model/gltf-binary"
  ".gltf" = "model/gltf+json"
  ".bin"  = "application/octet-stream"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".webp" = "image/webp"
  ".svg"  = "image/svg+xml"
  ".mp3"  = "audio/mpeg"
  ".wav"  = "audio/wav"
}

$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
try {
  $listener.Start()
} catch {
  Write-Host "PORT_IN_USE:$Port"
  exit 0
}

Write-Host "===================================================="
Write-Host "  2027 Sheep Year 3D Fireworks Server Ready!"
Write-Host "  URL: http://localhost:$Port"
Write-Host "  (Pure Windows built-in mode - zero Node needed)"
Write-Host "  Keep this window open during presentation."
Write-Host "===================================================="

function Send-Response($stream, [int]$status, [string]$statusText, [string]$contentType, [byte[]]$body, [string]$extraHeaders = "") {
  $header = "HTTP/1.1 $status $statusText`r`nContent-Type: $contentType`r`nContent-Length: $($body.Length)`r`nAccept-Ranges: bytes`r`nCache-Control: no-cache`r`n$extraHeaders" + "Connection: close`r`n`r`n"
  $hBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
  $stream.Write($hBytes, 0, $hBytes.Length)
  if ($body.Length -gt 0) {
    $stream.Write($body, 0, $body.Length)
  }
  $stream.Flush()
}

$hasClient = $false
$lastHeartbeat = [DateTime]::UtcNow
$shutdownRequestedAt = $null

try {
  while ($true) {
    if (-not $listener.Pending()) {
      Start-Sleep -Milliseconds 120
      $now = [DateTime]::UtcNow
      if ($null -ne $shutdownRequestedAt -and ($now - $shutdownRequestedAt).TotalSeconds -ge 2.6 -and ($now - $lastHeartbeat).TotalSeconds -ge 2.4) {
        Write-Host "[AUTO-EXIT] Browser tab closed. Stopping server..."
        break
      }
      if ($hasClient -and ($now - $lastHeartbeat).TotalSeconds -ge 7.5) {
        Write-Host "[AUTO-EXIT] Browser closed. Stopping server..."
        break
      }
      continue
    }
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 3000
      $client.SendTimeout = 8000
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $reqLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($reqLine)) {
        $client.Close()
        continue
      }
      # Capture Range header (enables seamless HTML5 <audio loop> seeking on localhost!)
      $rangeHeader = $null
      while ($true) {
        $line = $reader.ReadLine()
        if ([string]::IsNullOrEmpty($line)) { break }
        if ($line -match '^(?i)Range:\s*(bytes=\d*-\d*)$') {
          $rangeHeader = $Matches[1]
        }
      }

      $parts = $reqLine.Split(' ')
      $rawUrl = if ($parts.Length -ge 2) { $parts[1] } else { "/" }
      $cleanPath = $rawUrl.Split('?')[0]
      $cleanPath = [System.Uri]::UnescapeDataString($cleanPath)

      if ($cleanPath -eq "/api/heartbeat") {
        $hasClient = $true
        $lastHeartbeat = [DateTime]::UtcNow
        $shutdownRequestedAt = $null
        Send-Response $stream 204 "No Content" "text/plain" ([byte[]]@())
        $client.Close()
        continue
      }

      if ($cleanPath -eq "/api/shutdown") {
        $shutdownRequestedAt = [DateTime]::UtcNow
        Send-Response $stream 204 "No Content" "text/plain" ([byte[]]@())
        $client.Close()
        continue
      }

      if ($cleanPath -eq "/api/model-status") {
        $glbDist = Join-Path $distDir "models\village.glb"
        $glbPub = Join-Path $root "public\models\village.glb"
        $hasModel = (Test-Path $glbDist) -or (Test-Path $glbPub)
        $json = if ($hasModel) { '{"hasVillageModel":true,"url":"/models/village.glb"}' } else { '{"hasVillageModel":false,"url":null}' }
        Send-Response $stream 200 "OK" "application/json; charset=utf-8" ([System.Text.Encoding]::UTF8.GetBytes($json))
        $client.Close()
        continue
      }

      if ($cleanPath -eq "/models/village.glb") {
        $glbPub = Join-Path $root "public\models\village.glb"
        $glbDist = Join-Path $distDir "models\village.glb"
        $targetGlb = if (Test-Path $glbPub) { $glbPub } elseif (Test-Path $glbDist) { $glbDist } else { $null }
        if ($targetGlb) {
          $bytes = [System.IO.File]::ReadAllBytes($targetGlb)
          Send-Response $stream 200 "OK" "model/gltf-binary" $bytes
        } else {
          Send-Response $stream 404 "Not Found" "text/plain" ([System.Text.Encoding]::ASCII.GetBytes("Not found"))
        }
        $client.Close()
        continue
      }

      if ($cleanPath -eq "/") { $cleanPath = "/index.html" }
      $rel = $cleanPath.TrimStart('/').Replace('/', '\')
      if ($rel.Contains("..")) {
        Send-Response $stream 403 "Forbidden" "text/plain" ([System.Text.Encoding]::ASCII.GetBytes("Forbidden"))
        $client.Close()
        continue
      }

      $fullPath = Join-Path $distDir $rel
      if (Test-Path $fullPath -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $mime = if ($mimeMap.ContainsKey($ext)) { $mimeMap[$ext] } else { "application/octet-stream" }
        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        if ($null -ne $rangeHeader -and $bytes.Length -gt 0 -and $rangeHeader -match '^bytes=(\d*)-(\d*)$') {
          $start = if ($Matches[1] -ne "") { [int]$Matches[1] } else { 0 }
          $end = if ($Matches[2] -ne "") { [int]$Matches[2] } else { $bytes.Length - 1 }
          if ($end -ge $bytes.Length) { $end = $bytes.Length - 1 }
          if ($start -ge 0 -and $start -le $end) {
            $len = $end - $start + 1
            $slice = New-Object byte[] $len
            [Array]::Copy($bytes, $start, $slice, 0, $len)
            $cr = "Content-Range: bytes $start-$end/$($bytes.Length)`r`n"
            Send-Response $stream 206 "Partial Content" $mime $slice $cr
          } else {
            Send-Response $stream 200 "OK" $mime $bytes
          }
        } else {
          Send-Response $stream 200 "OK" $mime $bytes
        }
      } else {
        Send-Response $stream 404 "Not Found" "text/plain" ([System.Text.Encoding]::ASCII.GetBytes("Not found"))
      }
    } catch {
      # Ignore aborted client connections
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
