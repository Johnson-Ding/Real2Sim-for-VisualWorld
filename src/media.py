import subprocess as sp,hashlib,json,numpy as np
from pathlib import Path
p=json.load(open('pack.json'))
def probe(path):
 o=json.loads(sp.check_output(['ffprobe','-v','error','-show_entries','stream=codec_name,duration,width,height,nb_frames,r_frame_rate,channels,sample_rate','-of','json',path]))
 sp.run(['ffmpeg','-v','error','-xerror','-i',path,'-f','null','-'],check=True)
 o['sha256']=hashlib.sha256(Path(path).read_bytes()).hexdigest()
 return o
def decode(path):
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',path,'-vf','scale=640:360','-pix_fmt','rgb24','-f','rawvideo','-']),np.uint8).reshape(-1,360,640,3)
out={}
for i in ['intro','lin','xu','qiao']:
 path=f'site/media/{i}.mp4'
 o=out[i]=probe(path);v,a=o['streams']
 fps=24 if i=='intro' else 12
 assert int(v['nb_frames'])==360 and v['r_frame_rate']==f'{fps}/1' and float(v['duration'])==float(a['duration'])==360/fps
 frames=decode(path);d=np.array([abs(x.astype('f')-y).mean() for x,y in zip(frames,frames[1:])])
 o.update(uniqueFrames=len(set(hashlib.md5(f).digest() for f in frames)),zeroTransitions=int((d==0).sum()),maxFrameDiff=round(float(d.max()),4),motionBySecond=[round(float(d[i:i+fps].mean()),4) for i in range(0,len(d),fps)])
 if i=='intro':
  o.update(plateMAE=float(abs(frames[-1].astype('f')-decode('capture/empty.png')[0]).mean()),last5=[float(x) for x in d[-5:]])
  assert o['plateMAE']<4
 else:
  assert o['sha256']==next(r['sha256'] for r in p['roles'] if r['id']==i)
 print(i,o,flush=True)
Path('logs/verified.json').write_text(json.dumps(out,indent=2))
