---
title: Free Online Song Mastering: Master Your Song to −14 LUFS in the Browser
seo_title: Free Online Song Mastering to −14 LUFS in Your Browser
slug: free-online-song-mastering-lufs
description: How I master my own Bangla songs for YouTube and Spotify, free: tone, compression, warmth, width and −14 LUFS loudness with Korkosh, in your browser.
date: 2026-12-22
tags: free online mastering, song mastering, LUFS, master a song for YouTube, Spotify loudness, Bangla music, Korkosh
tldr: Mastering makes a finished mix sound balanced, punchy and loud enough to stand next to other songs on YouTube and Spotify.
tldr: Korkosh (korkosh.vercel.app) masters a song free in your browser: one Action sets tone, compressor, warmth, stereo width and loudness.
tldr: For YouTube and Spotify aim for about −14 LUFS with a true-peak limit; louder is not better once platforms normalise.
tldr: Everything stays adjustable on the EQ and compressor graphs, and the B key lets you compare with the original at the same level.
faq: Can I master a song online for free? :: Yes. Korkosh (korkosh.vercel.app) masters songs free in the browser with no sign-up. Open the song in Song mastering mode, press Action, adjust if you like, and download WAV or MP3.
faq: What LUFS should I master to for YouTube and Spotify? :: About −14 LUFS integrated, with a true-peak limit around −1 dBTP. Both platforms normalise to roughly that level, so mastering much louder only adds distortion.
faq: Does Korkosh upload my song? :: No. All processing happens in your browser with the Web Audio API, so unreleased songs never leave your device.
faq: What do the Korkosh mastering presets do? :: Balanced is a neutral starting point; Warm adds body; Bright adds air; Loud pushes level; Bass boost lifts the low end; Vocal up brings the voice forward; Clean keeps processing light.
faq: Can I use AI noise removal on a song? :: No. Noise removal is made for voices; on a song it removes the music too. Use Song mastering mode for music and Voice clean for speech.
---
I write and release Bangla songs on [YouTube](https://www.youtube.com/@raparrubel1156). Getting a mix to sound *finished* — as loud and polished as the next song in the playlist — used to mean exporting, sending it to someone, waiting and paying. So I built mastering into **[Korkosh](https://korkosh.vercel.app/)**, my free in-browser audio tool, and I master my own songs there now.

## What does mastering actually do?

Mastering is the last step after mixing. It does not fix a bad mix, but it makes a good mix:

- **Balanced** — tone shaped so the song does not sound too boomy, thin or harsh on phones, earbuds and speakers.
- **Glued** — gentle compression so the parts feel like one record and the level stays even.
- **Wide and warm** — stereo image and a little saturation for depth.
- **Loud enough** — set to the loudness streaming platforms expect, without clipping.

## How to master a song with Korkosh

1. **Open [korkosh.vercel.app](https://korkosh.vercel.app/)** and stay on **Song mastering**.
2. **Open your mix** (WAV or FLAC is best; MP3, M4A and OGG also work).
3. **Press Action.** Korkosh analyses the song and sets tone, compressor, warmth, width and loudness, then explains each choice.
4. **Try a preset:** Balanced, Warm, Bright, Loud, Bass boost, Vocal up or Clean.
5. **Compare fairly.** Press `B` to switch between Mastered and Original. Keep **Level-match** on, so you hear the change in tone, not just "louder sounds better".
6. **Shape it by hand.** Drag the dots on the **Tone** graph; set threshold, ratio, attack and release on the **Compressor**; use **Warmth** for tape-style saturation and **Width** for the stereo image (100% leaves it as recorded).
7. **Export** at your loudness target as WAV 24-bit, WAV 16-bit or MP3 320k.

## Which loudness should you choose?

| Where it goes | Target |
|---|---|
| YouTube, Spotify, most streaming | −14 LUFS |
| Podcasts and spoken word | −16 LUFS |
| A louder club or promo version | higher, but listen for distortion |

Platforms turn loud songs *down* to their target. A master pushed to −8 LUFS does not play louder on YouTube; it just loses its punch. Korkosh measures loudness with ITU BS.1770 and finishes with a true-peak limiter, so the file will not clip after conversion.

## A few honest limits

- **Mastering cannot fix the mix.** If the vocal is buried or the bass is muddy in the mix, fix it there first; *Vocal up* and the EQ help only a little.
- **Don't use AI noise removal on a song.** It is built for speech and will remove music. For voice recordings, see the [voice-over guide](../professional-voice-over-at-home-free/).
- **Trust your ears over the numbers.** Use the meter as a guide, then listen on earbuds and a phone speaker before you publish.

## Why I made it free

Korkosh started as my own tool for my songs and video voice-overs. Musicians and creators around me have the same problems and often no budget for plugins, so I opened it to everyone: free, no account, and nothing uploaded. The story and technology are in the [Korkosh case study](/work/korkosh/), and the Bangla guide is [here](../korkosh-harsh-voice-noise-remove-bangla/).

**Master your next song:** [korkosh.vercel.app](https://korkosh.vercel.app/)
