set -e
blender -b --factory-startup --python-exit-code 1 -P src/build.py >logs/cast.log 2>&1
blender -b Tide4.blend --python-exit-code 1 -P src/render.py -- "$@" >>logs/cast.log 2>&1
