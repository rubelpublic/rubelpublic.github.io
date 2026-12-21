---
title: Professional Voice-Over at Home, Free: Remove Noise, Hum and Harshness in Your Browser
seo_title: Professional Voice-Over at Home, Free (Browser Tool)
slug: professional-voice-over-at-home-free
description: Make a home voice-over sound professional for free: remove background noise and hum, soften a harsh voice, de-ess and set YouTube loudness with Korkosh.
date: 2026-12-22
tags: voice-over, remove background noise from audio, free voice cleaner, de-esser, YouTube voice-over, podcast audio, Korkosh
tldr: Most "bad" voice-overs are recording problems, not voice problems — room noise, mains hum, a harsh 2–5 kHz edge, sharp "s" sounds and the wrong loudness.
tldr: Korkosh (korkosh.vercel.app) is a free, in-browser tool that fixes all five with one Action button, and explains each change.
tldr: Pick a style for the job: Pro voice-over (−14 LUFS), Conversational (−16), Agent / AI voice (−16, clear on phones) or Soften harsh voice.
tldr: Nothing is uploaded and there is no sign-up; you download WAV or MP3.
faq: How do I remove background noise from a voice recording for free? :: Open korkosh.vercel.app, choose Voice clean, open your file or press Record, and press Action. AI noise removal (RNNoise) removes fan, AC, traffic and hiss, and the hum filter removes 50/60 Hz buzz. Download as WAV or MP3.
faq: What loudness should a YouTube voice-over be? :: Around −14 LUFS integrated with a true-peak limit, which is what Korkosh's Pro voice-over style targets. Podcasts and conversational audio usually sit around −16 LUFS.
faq: How do I make my voice sound less harsh? :: Reduce the 2–5 kHz region where harshness lives and tame sibilance with a de-esser. In Korkosh, press Action, or choose the "Soften harsh voice" style for the strongest effect.
faq: Can I clean the audio of a video file? :: Yes. Korkosh opens MP4 and MOV files directly and processes their audio, then you export the cleaned audio as WAV or MP3 and place it back in your editor.
faq: Is Korkosh safe for private recordings? :: Yes. Korkosh runs entirely in your browser with the Web Audio API; recordings are never uploaded to a server.
---
I make a lot of videos — explainers, Reels, music videos — and almost every one of them has a voice-over recorded at home. For a long time my voice-overs had the same problems as everyone else's: a fan humming in the background, a scratchy edge on the voice, "s" sounds that hurt on headphones, and a level that was too quiet next to other videos.

So I built **[Korkosh](https://korkosh.vercel.app/)** (কর্কশ, "harsh" in Bangla), a free tool that fixes all of it in the browser. This is the exact workflow I use.

## Why do home voice-overs sound amateur?

It is rarely the voice. It is usually five recording problems:

1. **Room noise** — fans, AC, traffic, computer hiss.
2. **Mains hum** — a low 50 Hz (60 Hz in some countries) buzz from electrical wiring and cheap cables.
3. **Harshness** — too much energy between roughly 2 and 5 kHz, common with phone mics and recording too close.
4. **Sibilance** — sharp "s" and "sh" sounds that jump out.
5. **Wrong loudness** — too quiet, or squashed and distorted, compared with professional audio.

Fix those five and most voice-overs sound broadcast-ready.

## The 2-minute workflow

1. **Open [korkosh.vercel.app](https://korkosh.vercel.app/)** and choose **Voice clean**.
2. **Add your recording.** Open a WAV, MP3, M4A, FLAC, OGG, WebM — or the MP4/MOV video itself. You can also press **Record** and talk straight into it.
3. **Press Action.** Korkosh measures the noise and sets AI noise removal (RNNoise), the hum filter, Soften (the 2–5 kHz edge), the de-esser, EQ and compressor. A card shows each decision and why.
4. **Pick a voice style** if the default is not right (see the table below). Changing the style after Action re-tunes everything for that style.
5. **Compare.** Press `B` to flip between original and cleaned. `Space` plays and pauses, `L` loops a section.
6. **Fine-tune if you want.** Drag the numbered dots on the EQ graph (left/right is frequency, up/down is boost or cut) or bend the compressor curve. Don't like it? **Undo action.**
7. **Export.** Choose loudness, mono or stereo, and WAV 24-bit, WAV 16-bit or MP3 320k.

## Which voice style should you pick?

| Style | Best for | Loudness |
|---|---|---|
| **Pro voice-over** | Ads, documentaries, YouTube narration — clear and full | −14 LUFS |
| **Conversational** | Podcasts, interviews, online classes — light, natural processing | −16 LUFS |
| **Agent / AI voice** | Call centres, IVR, chatbots and AI agents — less low rumble, even level, clear on phones and small speakers | −16 LUFS |
| **Soften harsh voice** | Very scratchy or sharp voices — strongest softening and de-essing | −16 LUFS |

There are also Podcast and Radio styles for those specific sounds.

## What is LUFS, and why −14?

LUFS measures how loud audio *feels*, not just its peaks. YouTube and Spotify turn everything to roughly −14 LUFS, so a voice-over mastered there plays at a full, consistent level without being turned down or distorted. Korkosh measures loudness with the ITU BS.1770 method and adds a true-peak limiter, so nothing clips after export.

## Three mistakes to avoid

- **Don't run noise removal on music.** It is made for speech; on a song it removes the music too. Use Song mastering for songs ([my song mastering guide](../free-online-song-mastering-lufs/)).
- **Don't record too hot.** Leave headroom; Korkosh sets the final loudness for you.
- **Don't over-soften.** If the voice starts sounding dull, step back from Soften harsh voice to Pro voice-over.

## Why it runs in your browser

Voice-overs are often private: client scripts, unreleased songs, class recordings. Korkosh processes everything locally with the Web Audio API, so your audio never leaves your device. There is no account and no upload limit to hit.

The full story of how I built it is in the [Korkosh case study](/work/korkosh/). If you write in Bangla, the [Bangla guide](../korkosh-harsh-voice-noise-remove-bangla/) covers the same steps.

**Try it now:** [korkosh.vercel.app](https://korkosh.vercel.app/) — free, no sign-up.
