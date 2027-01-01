"""Speak text in the voice of a short recording, with OmniVoice. Supports Bangla.
Run with the Python that `setup.sh --clone` prints. Model weights are CC-BY-NC: not for commercial work."""
import argparse
import os
import subprocess
import tempfile
import time


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("text", nargs="?", help="text to speak (or use --file)")
    p.add_argument("--file", help="read the text from a file")
    p.add_argument("--ref", required=True, help="recording of the voice; 3 to 10 clean seconds is best")
    p.add_argument("--ref-text", required=True, help="the exact words spoken in the part of --ref that is used")
    p.add_argument("--start", type=float, default=0, help="where the part to use starts in --ref, in seconds")
    p.add_argument("--end", type=float, help="where it ends")
    p.add_argument("--lang", default="bn", help="language of the text, such as bn, en or hi")
    p.add_argument("--speed", type=float, default=1.0)
    p.add_argument("--steps", type=int, default=16, help="32 is cleaner and takes twice as long")
    p.add_argument("--seed", type=int, default=0)
    p.add_argument("-o", "--out", default="voice.wav", help=".wav, .mp3, .m4a or .ogg")
    args = p.parse_args()
    if args.file:
        with open(args.file, encoding="utf-8") as f:
            args.text = f.read()
    if not args.text or not args.text.strip():
        p.error("give some text or --file")

    import soundfile as sf
    import torch
    from omnivoice import OmniVoice

    torch.manual_seed(args.seed)
    gpu = torch.cuda.is_available()
    model = OmniVoice.from_pretrained(
        "k2-fsa/OmniVoice", device_map="cuda:0" if gpu else "cpu",
        dtype=torch.float16 if gpu else torch.float32)
    start = time.time()
    with tempfile.TemporaryDirectory() as tmp:
        ref, wav = os.path.join(tmp, "ref.wav"), os.path.join(tmp, "out.wav")
        cut = ["-ss", str(args.start)] + (["-to", str(args.end)] if args.end else [])
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", args.ref, *cut,
                        "-ac", "1", "-ar", "24000", ref], check=True)
        audio = model.generate(text=args.text, language=args.lang, ref_audio=ref, ref_text=args.ref_text,
                               speed=args.speed, num_step=args.steps)[0]
        sf.write(wav, audio, model.sampling_rate)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, args.out], check=True)
    print(f"{args.out}: {len(audio) / model.sampling_rate:.1f}s of audio, took {time.time() - start:.0f}s")


if __name__ == "__main__":
    main()
