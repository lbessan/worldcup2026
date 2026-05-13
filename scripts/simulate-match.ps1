# =====================================================================
# Simulador de partidos para testear el flujo del Mundial localmente.
#
# Uso:
#   .\scripts\simulate-match.ps1 -BaseUrl "https://worldcup2026-flax-theta.vercel.app" -CronSecret "tu-secret" -ApiId 123 -Home 2 -Away 1
#
# Si querés simular un partido en vivo (con goles que se van anotando),
# usá -Live y el script va incrementando el marcador cada 10s antes
# de marcarlo como finished.
# =====================================================================

param(
  [Parameter(Mandatory=$true)]  [string] $BaseUrl,
  [Parameter(Mandatory=$true)]  [string] $CronSecret,
  [Parameter(Mandatory=$false)] [int]    $ApiId,
  [Parameter(Mandatory=$false)] [string] $MatchId,
  [Parameter(Mandatory=$true)]  [int]    $Home,
  [Parameter(Mandatory=$true)]  [int]    $Away,
  [Parameter(Mandatory=$false)] [switch] $Live,
  [Parameter(Mandatory=$false)] [int]    $StepSeconds = 8
)

if (-not $ApiId -and -not $MatchId) {
  Write-Host "Necesito -ApiId o -MatchId" -ForegroundColor Red
  exit 1
}

function Set-Score {
  param([int]$h, [int]$a, [string]$status)

  $body = @{ home = $h; away = $a; status = $status }
  if ($ApiId)   { $body.apiId   = $ApiId }
  if ($MatchId) { $body.matchId = $MatchId }
  $json = $body | ConvertTo-Json

  $res = Invoke-RestMethod `
    -Uri "$BaseUrl/api/admin/set-match-score" `
    -Method POST `
    -Headers @{ "x-cron-secret" = $CronSecret; "Content-Type" = "application/json" } `
    -Body $json
  return $res
}

if ($Live) {
  Write-Host "=== Simulando partido en vivo: $Home - $Away ===" -ForegroundColor Cyan

  # Status live, 0-0
  $r = Set-Score -h 0 -a 0 -status "live"
  Write-Host ("  > 0' [live]   0-0   " + $r.match.id) -ForegroundColor Gray
  Start-Sleep -Seconds $StepSeconds

  # Iteramos sumando goles uno por uno hasta llegar al final
  $h = 0; $a = 0
  $minute = 0
  while ($h -lt $Home -or $a -lt $Away) {
    # decidir quién hace el próximo gol (alternamos para que no sea siempre el local)
    if ($h -lt $Home -and ($a -ge $Away -or ((Get-Random -Maximum 2) -eq 0))) {
      $h++
      $minute += Get-Random -Minimum 5 -Maximum 25
      Write-Host ("  > $minute' [live]   GOOOL local!  $h-$a") -ForegroundColor Green
    } else {
      $a++
      $minute += Get-Random -Minimum 5 -Maximum 25
      Write-Host ("  > $minute' [live]   GOOOL visit!  $h-$a") -ForegroundColor Yellow
    }
    Set-Score -h $h -a $a -status "live" | Out-Null
    Start-Sleep -Seconds $StepSeconds
  }

  # Cerrar como finished
  $r = Set-Score -h $Home -a $Away -status "finished"
  Write-Host ("  > 90' [FIN]    $Home-$Away (scores recalculados)") -ForegroundColor Cyan
} else {
  Write-Host "Fijando resultado final $Home-$Away ..." -ForegroundColor Cyan
  $r = Set-Score -h $Home -a $Away -status "finished"
  $r | ConvertTo-Json -Depth 5
}
