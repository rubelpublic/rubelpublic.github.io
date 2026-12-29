---
name: bark
description: Generate speech, singing, laughter and sound effects locally and free with Suno's open-source Bark model, and speak Bangla or any language in the user's own voice from a short recording. Use whenever the user mentions Bark or suno-ai/bark, or wants an audio clip, voiceover, sung lyrics, jingle, two-person dialogue, or text to speech made without paid credits, or asks to use their voice demo or clone their voice.
---

# Bark and voice cloning

Two tools, run locally, no API key:

| Need | Use |
|---|---|
| Speech in a preset voice, singing, `[laughs]`, sounds | `scripts/bark_gen.py` |
| Bangla speech, or anything in the user's own voice | `scripts/clone_voice.py` |

Bark cannot clone a real voice and does not know Bangla: a Bangla test came out as noise. Send Bangla to `clone_voice.py`.

## Set up

Each cloud session starts empty, so run this first. It skips what is already there and prints the Python to use.

```bash
bash .claude/skills/bark/scripts/setup.sh           # Bark, 4.7 GB
bash .claude/skills/bark/scripts/setup.sh --clone   # voice cloning, 3.3 GB
```

## Bark

```bash
PY=~/.local/share/bark-venv/bin/python; B=.claude/skills/bark/scripts/bark_gen.py
$PY $B "Welcome to the show. [laughs]" --voice v2/en_speaker_6 -o intro.mp3
$PY $B --file lyrics.txt --song --takes 3 -o song.mp3
$PY $B --file script.txt --speaker Sam=v2/en_speaker_6 --speaker Maya=v2/en_speaker_9 -o talk.mp3
```

- Languages: en, de, es, fr, hi, it, ja, ko, pl, pt, ru, tr, zh. Voices are `v2/<lang>_speaker_0` to `_9`.
- Cues: `[laughs]` `[laughter]` `[sighs]` `[gasps]` `[clears throat]` `[music]`, `...` for a pause, CAPITALS for emphasis. `[MAN]` and `[WOMAN]` lean the voice.
- A dialogue file has one `Name: words` line per turn.
- One piece holds about 13 seconds. The script cuts longer text and joins the pieces.
- `--song` wraps lyrics in ♪. With no `--voice`, later pieces follow the first piece's voice. `--save-voice singer.npz` keeps a good generated singer for `--voice singer.npz`.
- Results vary a lot, singing most of all: it may drop words or drift off tune. Make several `--takes` and let the user choose.
- On a 4-core CPU a clip takes about 10 to 15 times its own length, so run long jobs in the background. `--full` sounds better but needs `setup.sh --full` and about 12 GB of GPU memory.

Bark makes short vocal clips, not produced songs with a steady band and mix. For a finished song, say so and suggest a music model such as Suno.

## The user's own voice

```bash
~/.local/share/omnivoice-venv/bin/python .claude/skills/bark/scripts/clone_voice.py "বাংলা লেখা" \
  --ref demo.mp3 --start 10 --end 16.7 --ref-text "ঐ অংশে বলা হুবহু কথা" --speed 0.9 -o voice.mp3
```

- Choose 3 to 10 seconds of clean, unbroken speech in the same language as the new text. Find gaps with ffmpeg `silencedetect`.
- `--ref-text` must match that part word for word. Transcribe it, correct the spelling, and check it reads sensibly: a wrong transcript garbles the start of the result.
- `--speed 0.9` keeps Bangla clear. `--steps 32` is cleaner at twice the time. Expect 15 to 30 times the clip's length on a 4-core CPU.
- **The model weights are CC-BY-NC, so output is not for ads, client work or monetised videos.** For those, use the user's clone in a paid service they already have, such as ElevenLabs. Tell the user this whenever the clip looks commercial.
- Clone only the user's own voice or one they have permission to use.
- Never commit a voice recording or saved voice to a public repository: anyone could copy the voice.

## Before handing over

Listen by proxy: transcribe the clip and compare it with the text, and check that its length is sensible. Say what you could not check, such as how singing sounds.
