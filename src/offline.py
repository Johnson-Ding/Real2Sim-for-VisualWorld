from pathlib import Path
import json,base64
p=json.load(open('pack.json'));site=Path('site');html=(site/'index.html').read_text()
def encode(f):return base64.b64encode((site/'media'/f).read_bytes()).decode()
state=dict(version=p['id'],roles=[{k:r[k] for k in ('id','name','job','hook','anchor','sha256','price')} for r in p['roles']],clips={r['id']:encode(r['id']+'.mp4') for r in p['roles']})
for f in ['cover.jpg','empty.jpg','intro.mp4']:
 html=html.replace('media/'+f,'data:'+('image/jpeg' if f.endswith('.jpg') else 'video/mp4')+';base64,'+encode(f))
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+(site/'style.css').read_text()+'</style>').replace('<script src="app.js"></script>','<script>window.tide='+json.dumps(state,ensure_ascii=False)+';</script><script>'+(site/'app.js').read_text()+'</script>')
out=Path('十七号·选择视角.html');out.write_text(html)
print(out,out.stat().st_size);assert out.stat().st_size<45_000_000
