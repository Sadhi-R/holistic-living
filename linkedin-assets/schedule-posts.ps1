# Schedules Holistic Living LinkedIn posters via bsk (Sadhi Browser).
# Requires: bsk session open, schedule.json next to this script.
param(
  [Parameter(Mandatory = $true)][string]$SessionId,
  [int]$StartIndex = 0,
  [int]$Count = 20
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Schedule = Get-Content (Join-Path $Root 'schedule.json') -Raw | ConvertFrom-Json
$Items = @($Schedule | Select-Object -Skip $StartIndex -First $Count)

function Get-ObsId {
  param([string]$JsonPath)
  $j = Get-Content $JsonPath -Raw | ConvertFrom-Json
  return $j.observation_id
}

function Sync-Bsk {
  $tmp = Join-Path $env:TEMP ("bsk-sched-" + [guid]::NewGuid().ToString('n') + '.json')
  bsk sync --session $SessionId --json 2>&1 | Out-File $tmp -Encoding utf8
  return @{ Path = $tmp; Obs = (Get-ObsId $tmp); Raw = (Get-Content $tmp -Raw) }
}

function Find-Ref {
  param([string]$Text, [string]$Label)
  if ($Text -match ('@(e\d+)\s+(?:button|link|textbox)\s+"' + [regex]::Escape($Label) + '"')) {
    return '@' + $Matches[1]
  }
  return $null
}

$results = @()
foreach ($item in $Items) {
  $file = Join-Path $Root $item.file
  if (-not (Test-Path $file)) { throw "Missing poster: $file" }

  Write-Host "=== Day $($item.day) $($item.slot) $($item.date) $($item.time) :: $($item.file) ==="

  bsk navigate 'https://www.linkedin.com/feed/' --session $SessionId --json | Out-Null
  Start-Sleep -Seconds 2
  $s = Sync-Bsk
  $startRef = Find-Ref $s.Raw 'Start a post'
  if (-not $startRef) { throw "Start a post not found" }
  bsk click --ref $startRef --session $SessionId --observation $s.Obs --json | Out-Null
  Start-Sleep -Seconds 2
  $s = Sync-Bsk

  $mediaRef = Find-Ref $s.Raw 'Media'
  $boxRef = Find-Ref $s.Raw 'Share your thoughts'
  if (-not $boxRef) { $boxRef = Find-Ref $s.Raw 'What do you want to talk about' }
  if (-not $boxRef) { throw "Composer textbox not found" }

  if ($mediaRef) {
    bsk upload --ref $mediaRef --file $file --session $SessionId --observation $s.Obs --json | Out-Null
    Start-Sleep -Seconds 3
    $s = Sync-Bsk
  }

  bsk fill --ref $boxRef --value $item.caption --session $SessionId --observation $s.Obs --json | Out-Null
  Start-Sleep -Seconds 1
  $s = Sync-Bsk

  # Open schedule UI: often under Scheduled link or clock near Post
  $schedRef = Find-Ref $s.Raw 'Scheduled'
  if ($schedRef) {
    bsk click --ref $schedRef --session $SessionId --observation $s.Obs --json | Out-Null
    Start-Sleep -Seconds 2
    $s = Sync-Bsk
  }

  $results += [pscustomobject]@{
    day = $item.day
    slot = $item.slot
    date = $item.date
    time = $item.time
    file = $item.file
    status = 'composer_ready_needs_schedule_confirm'
  }
}

$results | ConvertTo-Json -Depth 4 | Set-Content (Join-Path $Root 'schedule-run-log.json') -Encoding UTF8
Write-Host 'Prepared composers / logged. Full schedule date picking may need interactive confirm per LinkedIn UI.'
