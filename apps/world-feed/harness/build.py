"""Generate trusted local WorldPack v1 inputs, run original scripts, export only travel tracks."""
import json, subprocess, sys, tempfile, math
def anchor(point):
    # Reference empty camera, 390x844 portrait, y-up after Blender to Three conversion.
    dot=lambda u,v:sum(a*b for a,b in zip(u,v))
    unit=lambda a:[x/math.sqrt(dot(a,a)) for x in a]
    cross=lambda a,b:[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
    eye=[.25,4.67,17.3]
    diff=lambda t:[x-y for x,y in zip(t,eye)]
    f=unit(diff([.04,1.35,-3.7]))
    side=unit(cross(f,[0,1,0]))
    up=cross(side,f)
    p=diff(point)
    size=2*dot(p,f)*math.tan(math.radians(37))
    return [.5+dot(p,side)/size*844/390,.5-dot(p,up)/size]
from pathlib import Path
root=Path(__file__).parent
worlds=[
 ('garden','杭州 · 天目里',[
 ('器物市集','白篷下有一盏小灯，试试摆在家里。'),('水镜庭院','沿树荫停一停，看一池倒影。'),('窗边咖啡','从市集拐进暖光下的咖啡窗口。'),('艺术书房','翻一本摄影集，再看庭院里的雕塑。')],['慢看展','喝咖啡','逛市集']),
 ('market','伦敦 · 博罗市场',[
 ('面包摊','在条纹棚下挑一件餐桌小物。'),('鲜果档','先看时令果蔬的色彩。'),('烘焙咖啡','沿铁架走到柜台喝一杯。'),('拱廊花店','在尽头的花店挑一束花。')],['寻花','喝咖啡','逛市集']),
 ('bank','伦敦 · 泰晤士河岸',[
 ('旧书摊','先在河边看看旧书和器物。'),('观景台','到栏杆旁等一艘渡船。'),('露台咖啡','在砖墙边的露台稍作休息。'),('河岸画廊','沿岸走到临水画廊。')],['看画','喝咖啡','逛书摊'])]
extra=json.loads(Path('src/six/worlds.json').read_text())
for key,w in extra.items():
    worlds.append((key,w['name'],w['stops'],[w['stops'][i][0] for i in [1,2,3]]))
out=[]
for wid,city,stops,themes in worlds:
    pts=[[3.2,1.34,5],[-3.3,1.05,0],[4.65,1.55,-5],[0,2.2,-14]]
    keys=['exhibit','coffee','stalls']
    plans=[[1,3,2],[2,1,0],[0,1,3]]
    if wid in extra:
        pts=[v[3:6] for v in extra[wid]['views']]
        plans=[[1,2,0],[2,3,0],[3,1,0]]
    pack=dict(version=1,id=wid+'-01',time='16:30',empty='entry',fps=24,frames=432,
       captures=[dict(id='front',split='train'),dict(id='side',split='test')],roles=[],events=[])
    for i,(key,order) in enumerate(zip(keys,plans)):
        lines=[]
        for n,k in enumerate(order):
            start=1+n*144
            event=key+str(k)
            pack['events'].append(dict(id=event,frame=start,text=stops[k][0],to=[key]))
            lines.append([start,start+143,event,stops[k][1]])
        pack['roles'].append(dict(id=key,name=themes[i],age=30,job='向导',seed=i,price=1,
          look='随行视角',anchor=anchor(pts[order[0]]),lines=lines))
    src=root/(wid+'.json')
    src.write_text(json.dumps(pack,ensure_ascii=False,indent=2))
    tracks=[]
    with tempfile.TemporaryDirectory() as tmp:
        dst=Path(tmp)/'out'
        subprocess.run([sys.executable,'-B',root/'skills/open-world/scripts/preflight.py',src,'--out',dst],check=True)
        for role in pack['roles']:
            path=dst/(role['id']+'.json')
            d=json.loads(path.read_text())
            (root/path.with_stem(wid+'-'+role['id']).name).write_bytes(path.read_bytes())
            obs={o['id']:o['text'] for o in d['observations']}
            assert len(obs)==3
            tracks.append(dict(name=role['name'],anchor=role['anchor'],key=d['role'],version=d['version'],steps=[
              dict(i=int(ev[-1]),label=obs[ev],reason=reason,seconds=(end-start+1)/d['fps']) for start,end,ev,reason in d['lines']]))
    out.append(dict(id=wid,name=city,points=pts,tracks=tracks))
Path('src/routes.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
