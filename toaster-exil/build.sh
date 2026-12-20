#!/bin/sh
# Toaster-Exil: one command from source to film.
# Needs ffmpeg 7+ on PATH and the Lemo-Opuscar library with its core tier (LIB=<path>).
# The voices in voices/raw/ were made with ElevenLabs (eleven_v4); this script reuses them and does not call ElevenLabs.
set -e
LIB=${LIB:-/root/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
"$PY" "$HERE/voice.py"
cd "$LIB"
node core/render/events.mjs "$HERE" --size 1080x1920
"$PY" "$HERE/music/score.py"
"$PY" "$HERE/mix.py"
"$PY" -c "import json,sys; e=json.load(open(sys.argv[1])); json.dump([{'t0':x['t'],'t1':x['t1'],'text':x['text']} for x in e['ev'] if x['type']=='sub'], open(sys.argv[2],'w'), ensure_ascii=False)" "$HERE/events.json" "$HERE/out/subs.json"
"$PY" core/render/srt.py "$HERE/out/subs.json" "$HERE/subtitles_de.srt"
node core/render/video.mjs "$HERE" --size 1080x1920 --fps 24 --workers 4 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/toaster-exil.mp4" 24 0
ffmpeg -v error -y -ss 9.2 -i "$HERE/toaster-exil.mp4" -frames:v 1 -q:v 3 "$HERE/poster.jpg"
echo "done: $HERE/toaster-exil.mp4"
