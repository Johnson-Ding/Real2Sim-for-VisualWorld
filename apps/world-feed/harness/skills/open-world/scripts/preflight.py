"""Check a trusted local pack and derive private tracks, without rendering."""
import argparse, json, runpy, sys
from pathlib import Path
if not __debug__:
    sys.exit("Run without -O to enable pack assertions")
skills = Path(__file__).resolve().parents[2]
check = runpy.run_path(str(skills/'world-stage/scripts/check.py'))['check']
witness = runpy.run_path(str(skills/'world-witness/scripts/project.py'))

def prepare(p):
    check(p)
    if len(p['roles']) != 3:
        raise ValueError('screen template requires three roles')
    return {r['id']: witness['project'](p,r['id'],p['frames']) for r in p['roles']}

if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('pack', type=Path)
    cli.add_argument('--out',type=Path)
    a = cli.parse_args()
    p = json.loads(a.pack.read_text(encoding='utf8'))
    tracks = prepare(p)
    if a.out:
        a.out.mkdir(parents=True,exist_ok=False,mode=0o700)
        for role,d in tracks.items():
            (a.out/(role+'.json')).write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf8')
            (a.out/(role+'.srt')).write_text(witness['srt'](d),encoding='utf8')
    print(p['id'], 'PASS', len(tracks), 'tracks', p['frames']/p['fps'], 'seconds each')
