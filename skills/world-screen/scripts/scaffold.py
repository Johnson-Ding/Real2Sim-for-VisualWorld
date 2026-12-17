"""Generate a local preview shell without rewriting user assets."""
from pathlib import Path
from string import Template
from html import escape
import json,sys,shutil
p=json.load(open(sys.argv[1]))
if len(p['roles'])!=3:raise ValueError('template supports exactly three witnesses')
src=Path(__file__).resolve().parent.parent/'assets'
dest=Path('site')
if dest.exists() and list(dest.iterdir()):raise FileExistsError('site already populated')
(dest/'media').mkdir(parents=True,exist_ok=True)
names=dict(place=p.get('place','档案室'),title=p.get('title','见证'),subtitle=p.get('subtitle','同一件事，三段记忆。'),clock=p['time'][:16].replace('T','　/　').replace('-','.'))
names["longclock"]=names["clock"].replace("　/　","　 /　 ")
(dest/'index.html').write_text(Template((src/'index.html').read_text()).substitute(**{k:escape(v) for k,v in names.items()}))
for f in ['app.js','style.css']:shutil.copyfile(src/f,dest/f)
