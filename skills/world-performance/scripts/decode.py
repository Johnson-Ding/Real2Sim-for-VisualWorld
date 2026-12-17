import json,numpy as np,subprocess as sp
from pathlib import Path
from PIL import Image
p=json.load(open('pack.json'));paths=json.load(open('qa/path.json'));metrics={}
for k in paths:
 f=f'media/{k}.mp4'
 frames=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-xerror','-i',f,'-map','0:v','-pix_fmt','rgb24','-f','rawvideo','-']),np.uint8).reshape(360,324,576,3)
 a=[]
 for i,rec in enumerate(paths[k]):
  if 118<=rec['f']<=124:
   x,y,z=rec['screen'];x=round(576*x);y=round(324*(1-y))
   r={'xu':42,'wide':6}.get(k,14)
   patch=frames[i,y-r:y+r,x-r:x+r].astype(float)
   a.append(round(float(np.percentile(patch[:,:,0]-patch[:,:,2],95)),2))
 d=np.mean(abs(np.diff(frames[:,::3,::3].astype(np.float32),axis=0)),axis=(1,2,3))
 onset=119+int(np.argmax(np.diff(a)))
 assert onset==121,(k,a)
 metrics[k]=dict(F118to124_RminusB_p95=a,frame=onset,seconds=(onset-1)/12,delta_min=float(d.min()),delta_max=float(d.max()),max_delta_frame=int(d.argmax()+2),delta_mean=float(d.mean()))
 print(k,metrics[k])
for f in [Path('同步直渲.mp4'),*Path('site/media').glob('*.mp4')]:
 sp.run(['ffmpeg','-v','error','-xerror','-i',f,'-f','null','-'],check=True)
 info=json.loads(sp.check_output(['ffprobe','-v','error','-show_entries','stream=width,height,nb_frames,codec_name,duration','-of','json',f]))
 metrics[str(f)]=info
 print(f,info)
Path('qa/clock.json').write_text(json.dumps(metrics,indent=2))
