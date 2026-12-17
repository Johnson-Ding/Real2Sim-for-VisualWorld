set -eu
py=${PYTHON:-python3}
test -s review/approved.txt || { echo 'Review Cycles shots and record findings in review/approved.txt first'; exit 1; }
test review/approved.txt -nt Set.blend || { echo 'Re-review after scene change'; exit 1; }
mkdir -p logs mix site/media
blender -b Set.blend --python-exit-code 1 -P skills/world-stage/scripts/render.py -- pack.json capture 896 19 >logs/plates.log 2>&1
"$py" skills/world-stage/scripts/splat.py pack.json
"$py" skills/world-stage/scripts/ply_check.py
echo 'Inspect review/*-vs.png before running movie'
