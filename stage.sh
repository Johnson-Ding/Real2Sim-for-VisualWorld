set -e
blender -b --factory-startup --python-exit-code 1 -P src/empty.py > logs/set.log 2>&1
blender -b Set.blend --python-exit-code 1 -P src/render.py -- "$@" >> logs/set.log 2>&1
