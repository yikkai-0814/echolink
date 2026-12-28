# Generates PLACEHOLDER audio with Windows text-to-speech (System.Speech).
#
#   npm run assets:audio -w backend      (Windows only; the output is committed,
#                                         so Mac/Linux teammates don't need it)
#
# Output, per voice pack folder backend/media/audio/<pack>/:
#   word-<cardKey>.wav      the card's label, used on the AAC board ("apple")
#   prompt-<cardKey>.wav    the matching prompt ("Find the apple")
#   phrase-<phraseKey>.wav  shared phrases ("Let's try again", "All done!")
#
# REPLACING WITH REAL RECORDINGS: put an .mp3 with the same base name in the
# same folder (e.g. word-apple.mp3) and run `npm run db:reset`. The seed prefers
# .mp3 over .wav. Teacher recordings made in the Content Builder are stored in
# backend/media/uploads/ instead.
#
# Bahasa Melayu: a ms-MY voice is used if one is installed. If not, nothing is
# generated for ms-default and the app falls back to the Web Speech API until a
# group member records the clips (see README).

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech

$root = Split-Path -Parent $PSScriptRoot
$seed = Join-Path $root 'prisma/seed-data'
$cards = Get-Content -Raw -Encoding UTF8 (Join-Path $seed 'cards.json') | ConvertFrom-Json
$voice = Get-Content -Raw -Encoding UTF8 (Join-Path $seed 'voicePacks.json') | ConvertFrom-Json

$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
$synth.Rate = -2   # slightly slower = calmer

function Save-Clip([string]$folder, [string]$name, [string]$text) {
  $path = Join-Path $folder "$name.wav"
  $synth.SetOutputToWaveFile($path, $format)
  $synth.Speak($text)
  $synth.SetOutputToNull()
}

# Collect all cards: core row + every unit.
$allCards = @($cards.core)
foreach ($unit in $cards.units.PSObject.Properties) { $allCards += $unit.Value }

foreach ($pack in $voice.packs) {
  $lang = $pack.language
  $culture = if ($lang -eq 'ms') { 'ms-MY' } else { 'en-US' }
  $installed = $synth.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -eq $culture }
  if (-not $installed) {
    Write-Host "No $culture voice installed: skipping pack '$($pack.key)' (app will use the Web Speech fallback)."
    continue
  }
  # Prefer Zira (softer) for English if available.
  $chosen = ($installed | Where-Object { $_.VoiceInfo.Name -like '*Zira*' } | Select-Object -First 1)
  if (-not $chosen) { $chosen = $installed | Select-Object -First 1 }
  $synth.SelectVoice($chosen.VoiceInfo.Name)

  $folder = Join-Path $root "media/audio/$($pack.key)"
  New-Item -ItemType Directory -Force $folder | Out-Null
  $count = 0
  foreach ($c in $allCards) {
    $label = if ($lang -eq 'ms' -and $c.labelMs) { $c.labelMs } else { $c.labelEn }
    Save-Clip $folder "word-$($c.key)" $label; $count++
    if (-not $c.coreOrder) {
      $prompt = $voice.promptTemplate.$lang -replace '\{label\}', $label
      Save-Clip $folder "prompt-$($c.key)" $prompt; $count++
    }
  }
  # Numbers (frontend: activities/numbers/numberSounds.ts), in its own folder.
  if ($lang -eq 'en') {
    $numbers = Join-Path $root 'media/audio/numbers-en'
    New-Item -ItemType Directory -Force $numbers | Out-Null
    foreach ($t in 'apples', 'balls', 'bananas', 'oranges', 'pears') {
      Save-Clip $numbers "how-many-$t" "How many $t are there?"
      Save-Clip $numbers "altogether-$t" "How many $t are there altogether?"
      Save-Clip $numbers "left-$t" "How many $t are left?"
    }
    $w = 'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'
    foreach ($n in 1..10) { Save-Clip $numbers "$n" $w[$n]; Save-Clip $numbers "find-$n" "Find $($w[$n])" }
    foreach ($a in 1..4) { foreach ($b in 1..(5 - $a)) { Save-Clip $numbers "add-$a-$b" "$($w[$a]) and $($w[$b]) makes $($w[$a + $b])" } }
    foreach ($a in 2..5) { foreach ($b in 1..($a - 1)) { Save-Clip $numbers "take-$a-$b" "$($w[$a]) take away $($w[$b]) leaves $($w[$a - $b])" } }
  }
  foreach ($p in $voice.phrases.PSObject.Properties) {
    Save-Clip $folder "phrase-$($p.Name)" $p.Value.$lang; $count++
  }
  Write-Host "Pack '$($pack.key)': wrote $count clips with voice $($chosen.VoiceInfo.Name)."
}
$synth.Dispose()
