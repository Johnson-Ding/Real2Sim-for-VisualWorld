"""Check original validation, projection and output data without touching the reference repository."""
import json, runpy, hashlib
from pathlib import Path
root=Path(__file__).parent
pre=runpy.run_path(str(root/'skills/open-world/scripts/preflight.py'))
for file in sorted(root.glob('skills/*/scripts/*.py')):
    print(hashlib.sha256(file.read_bytes()).hexdigest(),file)
for world in json.loads(Path('src/routes.json').read_text()):
    pack=json.loads((root/(world['id']+'.json')).read_text())
    tracks=pre['prepare'](pack)
    for track in world['tracks']:
        key=track['key']
        d=tracks[key]
        assert d==json.loads((root/(world['id']+'-'+key+'.json')).read_text())
        assert [step['label'] for step in track['steps']]==[e['text'] for e in d['observations']]
        assert all(e['id'].startswith(key) for e in d['observations'])
        assert len(pre['witness']['project'](pack,key,144)['observations'])==1
        assert sum(s['seconds'] for s in track['steps'])==18
        print(world['id'],key,track['anchor'],'→',*[s['label'] for s in track['steps']])
    original=pack['roles'][0]['anchor']
    pack['roles'][0]['anchor']=[-1,0]
    try:pre['prepare'](pack)
    except AssertionError:print('PASS invalid anchor rejected')
    else:raise RuntimeError()
    pack['roles'][0]['anchor']=original
    pack['events'][0]['to']=['coffee']
    try:pre['prepare'](pack)
    except AssertionError:print('PASS cross-track reference rejected')
    else:raise RuntimeError()
