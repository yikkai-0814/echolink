# Generates the Bahasa Melayu recordings with the Windows voice "Microsoft Rizwan" (ms-MY).
#
#   npm run assets:audio:ms -w backend   (Windows only, with the Malay voice installed: Settings > Time & language >
#                                         Speech > Add voices. The output is committed, so nobody else needs it.)
#
# This voice is only offered through the newer Windows speech interface, not through System.Speech, so it has its own
# script. File names are the same as in English (generate-placeholder-audio.ps1); the Numbers sentences are the ones in
# frontend/src/features/learning/activities/numbers/numberSounds.ts.
#
# Tablets keep a recording by its address. To replace one, use another file type (.mp3 is preferred over .wav).

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]

$root = Split-Path -Parent $PSScriptRoot
$seed = Join-Path $root 'prisma/seed-data'
$cards = Get-Content -Raw -Encoding UTF8 (Join-Path $seed 'cards.json') | ConvertFrom-Json
$voice = Get-Content -Raw -Encoding UTF8 (Join-Path $seed 'voicePacks.json') | ConvertFrom-Json

$malay = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -eq 'ms-MY' } | Select-Object -First 1
if (-not $malay) { throw 'No Malay (ms-MY) voice is installed.' }
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$synth.Voice = $malay
$synth.Options.SpeakingRate = 0.85   # slightly slower = calmer

$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() |
  Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } |
  Select-Object -First 1
$asTask = $asTask.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])

$script:count = 0
function Save-Clip([string]$folder, [string]$name, [string]$text) {
  $task = $asTask.Invoke($null, @($synth.SynthesizeTextToStreamAsync($text)))
  $task.Wait()
  $in = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($task.Result)
  $out = [System.IO.File]::Create((Join-Path $folder "$name.wav"))
  $in.CopyTo($out); $out.Dispose(); $in.Dispose()
  $script:count++
}

$words = Join-Path $root 'media/audio/ms-default'
$numbers = Join-Path $root 'media/audio/numbers-ms'
New-Item -ItemType Directory -Force $words, $numbers | Out-Null

foreach ($c in $cards.core) { Save-Clip $words "word-$($c.key)" $c.labelMs }
foreach ($unit in $cards.units.PSObject.Properties) {
  foreach ($c in $unit.Value) {
    Save-Clip $words "word-$($c.key)" $c.labelMs
    Save-Clip $words "prompt-$($c.key)" ($voice.promptTemplate.ms -replace '\{label\}', $c.labelMs)
  }
}
foreach ($p in $voice.phrases.PSObject.Properties) { Save-Clip $words "phrase-$($p.Name)" $p.Value.ms }

$things = [ordered]@{ apples = 'epal'; balls = 'bola'; bananas = 'pisang'; oranges = 'oren'; pears = 'pear' }
foreach ($t in $things.Keys) {
  Save-Clip $numbers "how-many-$t" "Ada berapa biji $($things[$t])?"
  Save-Clip $numbers "altogether-$t" "Ada berapa biji $($things[$t]) semuanya?"
  Save-Clip $numbers "left-$t" "Tinggal berapa biji $($things[$t])?"
}
$w = 'kosong', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'lapan', 'sembilan', 'sepuluh'
foreach ($n in 1..10) { Save-Clip $numbers "$n" $w[$n]; Save-Clip $numbers "find-$n" "Cari $($w[$n])" }
foreach ($a in 1..4) { foreach ($b in 1..(5 - $a)) { Save-Clip $numbers "add-$a-$b" "$($w[$a]) tambah $($w[$b]) jadi $($w[$a + $b])" } }
foreach ($a in 2..5) { foreach ($b in 1..($a - 1)) { Save-Clip $numbers "take-$a-$b" "$($w[$a]) tolak $($w[$b]), tinggal $($w[$a - $b])" } }

Write-Host "Wrote $script:count recordings with $($malay.DisplayName)."
$synth.Dispose()
