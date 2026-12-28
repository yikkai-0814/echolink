Bahasa Melayu voice pack (ms-default)

The .wav files are made with the Windows voice "Microsoft Rizwan" (ms-MY):

  npm run assets:audio:ms -w backend

The Numbers recordings are in ../numbers-ms/.

To use a real voice instead, save an MP3 here with the same name, for example
word-apple.mp3 ("epal"), prompt-apple.mp3 ("Cari epal") or
phrase-try_again.mp3 ("Cuba lagi"). The .mp3 is used instead of the .wav.
On a database that was already seeded with the .wav files, also run
`npm run db:reset` (local only: it wipes the data), or record the word in the
content library.
