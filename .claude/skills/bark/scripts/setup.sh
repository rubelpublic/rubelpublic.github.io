#!/usr/bin/env bash
# Install Bark and download its models. Safe to run again: finished steps are skipped.
#   setup.sh          small models (about 4.7 GB)
#   setup.sh --full   also the full-size models (about 13 GB more; wants a GPU)
#   setup.sh --clone  only OmniVoice, for clone_voice.py (about 3.3 GB)
set -euo pipefail
# torch and torchaudio must be the same release from the same index, or they fail to import together.
INDEX=()
if [ "$(uname -s)" = Linux ] && ! command -v nvidia-smi >/dev/null; then
  INDEX=(--index-url https://download.pytorch.org/whl/cpu)
fi
install_torch() { "$1" -m pip install -q "torch==2.11.*" "torchaudio==2.11.*" ${INDEX[@]+"${INDEX[@]}"}; }

if [ "${1:-}" = "--clone" ]; then
  VENV="${OMNIVOICE_VENV:-$HOME/.local/share/omnivoice-venv}"
  PY="$VENV/bin/python"
  [ -x "$PY" ] || python3 -m venv "$VENV"
  if ! "$PY" -W ignore -c "import omnivoice" 2>/dev/null; then
    install_torch "$PY"
    "$PY" -m pip install -q "omnivoice==0.2.1"
  fi
  "$PY" -c "from huggingface_hub import snapshot_download as d; d('k2-fsa/OmniVoice')"
  echo "Voice cloning is ready: $PY"
  exit
fi

VENV="${BARK_VENV:-$HOME/.local/share/bark-venv}"
CACHE="${XDG_CACHE_HOME:-$HOME/.cache}/suno/bark_v0"
PY="$VENV/bin/python"

[ -x "$PY" ] || python3 -m venv "$VENV"
if ! "$PY" -c "import encodec, bark" 2>/dev/null; then
  install_torch "$PY"
  # Not "pip install bark": that is an unrelated package.
  "$PY" -m pip install -q "git+https://github.com/suno-ai/bark.git@f4f32d4"
fi

mkdir -p "$CACHE"
FILES=(text.pt coarse.pt fine.pt)
[ "${1:-}" = "--full" ] && FILES+=(text_2.pt coarse_2.pt fine_2.pt)
PIDS=()
for f in "${FILES[@]}"; do
  [ -f "$CACHE/$f" ] && continue
  "$PY" -c "import sys; from huggingface_hub import hf_hub_download as d; d('suno/bark', sys.argv[1], local_dir=sys.argv[2])" "$f" "$CACHE" &
  PIDS+=($!)
done
"$PY" -c "
from encodec import EncodecModel; from transformers import BertTokenizer
EncodecModel.encodec_model_24khz(); BertTokenizer.from_pretrained('bert-base-multilingual-cased')" &
PIDS+=($!)
for p in "${PIDS[@]}"; do wait "$p"; done
echo "Bark is ready: $PY"
