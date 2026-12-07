#!/usr/bin/env bash
# Использование:
#   ./make.sh <slug>            полный рендер  -> out/<slug>.mp4
#   ./make.sh <slug> preview    первые 5 секунд -> out/<slug>-preview.mp4
#   ./make.sh <slug> stills     контрольные кадры каждой фразы -> out/<slug>-stills/
set -euo pipefail
cd "$(dirname "$0")"
slug="${1:?укажи эпизод: ./make.sh pompeii}"
mode="${2:-full}"

python3 scripts/build_audio.py "episodes/$slug"
python3 scripts/test_timings.py "$slug"

# реестр эпизодов для Remotion
{
  echo "// Сгенерировано make.sh — не редактировать."
  echo 'import { Timings } from "./types";'
  i=0; names=()
  for f in public/*/timings.json; do
    s=$(basename "$(dirname "$f")")
    echo "import e$i from \"../public/$s/timings.json\";"
    names+=("e$i as Timings"); i=$((i+1))
  done
  echo "export const EPISODES: Timings[] = [$(IFS=,; echo "${names[*]}")];"
} > src/registry.generated.ts
npx tsc --noEmit

mkdir -p out
case "$mode" in
  preview)
    npx remotion render src/index.ts "$slug" "out/$slug-preview.raw.mp4" --frames=0-149 --log=error
    ffmpeg -v error -y -i "out/$slug-preview.raw.mp4" -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k "out/$slug-preview.mp4"
    rm "out/$slug-preview.raw.mp4" ;;
  stills)
    mkdir -p "out/$slug-stills"
    python3 - "$slug" <<'PY' | while read -r n fr; do npx remotion still src/index.ts "$slug" "out/$slug-stills/$n.jpg" --frame="$fr" --scale=0.5 --log=error; done
import json, sys
t = json.load(open(f"public/{sys.argv[1]}/timings.json"))
for i, l in enumerate(t["lines"]):
    print(f"{i+1:02d}", int((l["start"] + (l["end"] - l["start"]) * 0.7) * 30))
PY
    ;;
  full)
    npx remotion render src/index.ts "$slug" "out/$slug.raw.mp4" --log=error
    # громкость под TikTok/Reels: -14 LUFS, пики не выше -1.5 dB
    ffmpeg -v error -y -i "out/$slug.raw.mp4" -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k "out/$slug.mp4"
    rm "out/$slug.raw.mp4" ;;
  *) echo "режим: full | preview | stills"; exit 1 ;;
esac
echo "готово: out/"
