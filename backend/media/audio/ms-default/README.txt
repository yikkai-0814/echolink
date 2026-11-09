Bahasa Melayu voice pack (ms-default)

This folder is empty on purpose. No Malay text-to-speech voice was available
to generate placeholders, so until real recordings are added the app speaks
Bahasa Melayu with the browser's Web Speech API (fallback).

TO DO for the group: record the five core-row clips in a quiet room and save
them here as MP3 (or WAV) with exactly these names:

  word-core-i-want.mp3     "Saya mahu"
  word-core-help.mp3       "Tolong"
  word-core-toilet.mp3     "Tandas"
  word-core-more.mp3       "Lagi"
  word-core-stop.mp3       "Berhenti"

Optional, for full BM learning sessions:
  phrase-try_again.mp3     "Cuba lagi"
  phrase-all_done.mp3      "Sudah siap!"
  word-<cardKey>.mp3 / prompt-<cardKey>.mp3   e.g. word-apple.mp3 "epal",
                                              prompt-apple.mp3 "Cari epal"

Then run `npm run db:reset` so the seed registers the new files.
