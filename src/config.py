import json,hashlib
from pathlib import Path
p=json.load(open('pack.json'))
p.update(id='tideline-04',title='十七号',place='潮线医院',subtitle='天还没亮，走廊里响起了叫号声。',currency='USD',unit='cent',testOnly=True,opening=dict(fps=24,frames=360,skipFirst=False))
for r,h in zip(p['roles'],['为什么还替父亲排队？','谁改了昨夜的名单？','门上的灯怎么又亮了？']):
 r.update(price=900,hook=h,sha256=hashlib.sha256(Path('site/media/'+r['id']+'.mp4').read_bytes()).hexdigest())
Path('pack.json').write_text(json.dumps(p,ensure_ascii=False,indent=2))
