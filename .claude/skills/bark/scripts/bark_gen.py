"""Generate speech, singing or sound with Bark. Run with the Python that setup.sh prints."""
import argparse
import os
import re
import subprocess
import sys
import tempfile
import time

LANGS = "en de es fr hi it ja ko pl pt ru tr zh".split()
MAX_CHARS = 180  # Bark's window holds about 13 seconds of sound


def split_text(text, song):
    """Cut text into pieces that each fit Bark's window. A song is cut only at line breaks."""
    if song:
        units = [l.strip(" ♪") for l in text.splitlines()]
        limit = 90  # singing is slower than speech
    else:
        units = re.split(r"(?<=[.!?。！？।])\s+", " ".join(text.split()))
        limit = MAX_CHARS
    parts = []
    for unit in filter(None, units):
        while len(unit) > MAX_CHARS:
            cut = max(unit.rfind(c, 0, MAX_CHARS) for c in ",;: ")
            cut = cut + 1 if cut > 0 else MAX_CHARS
            parts.append(unit[:cut].strip())
            unit = unit[cut:].strip()
        if parts and len(parts[-1]) + len(unit) < limit:
            parts[-1] += ("\n" if song else " ") + unit
        elif unit:
            parts.append(unit)
    return [f"♪ {p} ♪" for p in parts] if song else parts


def plan(args, text):
    """Return a list of (voice, text)."""
    if not args.speaker:
        return [(args.voice, p) for p in split_text(text, args.song)]
    voices = dict(s.split("=", 1) for s in args.speaker)
    out = []
    for line in filter(None, map(str.strip, text.splitlines())):
        name, sep, words = line.partition(":")
        if not sep or name.strip() not in voices:
            sys.exit(f"No --speaker matches this line: {line!r}")
        out += [(voices[name.strip()], p) for p in split_text(words, args.song)]
    return out


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("text", nargs="?", help="text to voice (or use --file)")
    p.add_argument("--file", help="read the text from a file")
    p.add_argument("-o", "--out", default="bark.wav", help=".wav, or .mp3/.m4a/.ogg through ffmpeg")
    p.add_argument("--song", action="store_true", help="treat each line as lyrics and sing it")
    p.add_argument("--voice", help="preset such as v2/en_speaker_6, or a .npz from --save-voice")
    p.add_argument("--speaker", action="append", metavar="NAME=VOICE", help="dialogue: repeat per speaker")
    p.add_argument("--save-voice", metavar="FILE.npz", help="keep the voice of the first piece for reuse")
    p.add_argument("--full", action="store_true", help="full-size models (better, much slower)")
    p.add_argument("--temp", type=float, default=0.7, help="0.5 is steadier, 0.9 is more varied")
    p.add_argument("--takes", type=int, default=1, help="make several versions, one file each")
    p.add_argument("--seed", type=int, default=0)
    p.add_argument("--gap", type=float, default=0.2, help="seconds of silence between pieces")
    p.add_argument("--list-voices", action="store_true")
    args = p.parse_args()

    if args.list_voices:
        print("announcer\n" + "\n".join(f"v2/{l}_speaker_0 ... v2/{l}_speaker_9" for l in LANGS))
        return
    if args.file:
        with open(args.file, encoding="utf-8") as f:
            args.text = f.read()
    if not args.text or not args.text.strip():
        p.error("give some text or --file")
    if args.save_voice and not args.save_voice.endswith(".npz"):
        p.error("--save-voice needs a .npz name")
    pieces = plan(args, args.text)

    os.environ["SUNO_USE_SMALL_MODELS"] = str(not args.full)
    import numpy as np
    import torch
    from scipy.io.wavfile import write as write_wav

    # Bark's checkpoints hold a few numpy scalars. Allow exactly those, so PyTorch's
    # safe loading stays on instead of running arbitrary pickle code.
    torch.serialization.add_safe_globals([
        (np._core.multiarray.scalar, "numpy.core.multiarray.scalar"),
        np.dtype, np.dtypes.Float32DType, np.dtypes.Float64DType,
    ])
    from bark import SAMPLE_RATE
    from bark.api import save_as_prompt, semantic_to_waveform
    from bark.generation import generate_text_semantic, preload_models

    preload_models()
    root, ext = os.path.splitext(args.out)
    for take in range(args.takes):
        seed = args.seed + take
        torch.manual_seed(seed)
        np.random.seed(seed)
        start, chunks, first = time.time(), [], None
        for i, (voice, text) in enumerate(pieces):
            # With no preset, later pieces copy the first piece's voice so the singer does not change.
            history = voice or first
            tokens = generate_text_semantic(
                text, history_prompt=history, temp=args.temp, silent=True, use_kv_caching=True,
                min_eos_p=0.2 if args.song else 0.05,  # lower stops sooner: fewer stray words after speech
                max_gen_duration_s=14,
            )
            full, audio = semantic_to_waveform(
                tokens, history_prompt=history, temp=args.temp, silent=True, output_full=True)
            if first is None:
                first = full
                if args.save_voice and take == 0:
                    save_as_prompt(args.save_voice, full)
            if chunks:
                chunks.append(np.zeros(int(args.gap * SAMPLE_RATE), dtype=np.float32))
            chunks.append(audio.astype(np.float32))
            print(f"piece {i + 1}/{len(pieces)}: {len(audio) / SAMPLE_RATE:.1f}s", flush=True)
        audio = np.concatenate(chunks)
        pcm = (np.clip(audio, -1, 1) * 32767).astype(np.int16)
        out = args.out if args.takes == 1 else f"{root}-{take + 1}{ext}"
        if ext.lower() == ".wav":
            write_wav(out, SAMPLE_RATE, pcm)
        else:
            with tempfile.TemporaryDirectory() as tmp:
                wav = os.path.join(tmp, "a.wav")
                write_wav(wav, SAMPLE_RATE, pcm)
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, out], check=True)
        print(f"{out}: {len(audio) / SAMPLE_RATE:.1f}s of audio, seed {seed}, took {time.time() - start:.0f}s")


if __name__ == "__main__":
    main()
