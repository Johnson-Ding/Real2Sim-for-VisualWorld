"""Run in WorldPack root. Optional additional paths are delivery films."""
from pathlib import Path
import json,subprocess as sp,numpy as np,sys,hashlib
from PIL import Image
from scipy.spatial.transform import Rotation
p=json.load(open('pack.json'));roles=[r['id'] for r in p['roles']];media=Path('site/media');proof=Path('review');proof.mkdir(exist_ok=True)
def decode(f,opts,stdout=sp.DEVNULL):
 return sp.run(['ffmpeg','-v','error','-xerror','-i',str(f),*opts],stdout=stdout,check=True).stdout
def frame(f,i):
 return np.frombuffer(decode(f,['-vf',f'select=eq(n\\,{i}),scale=640:360','-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-'],sp.PIPE),np.uint8).reshape(360,640,3)
def probe(f):
 data=json.loads(sp.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type,codec_name,width,height,duration,nb_frames,r_frame_rate,sample_rate,channels','-of','json',str(f)]))
 decode(f,['-f','null','-'])
 data['sha256']=hashlib.sha256(f.read_bytes()).hexdigest();data['decode']='ok'
 v=data['streams'][0]
 if f.stem in roles:
  assert v['r_frame_rate']==str(p['fps'])+'/1' and int(v['nb_frames'])==p['frames']
 if f.parent==media or len(data['streams'])>1:
  a=data['streams'][1];assert abs(float(v['duration'])-float(a['duration']))<1/p['fps']
  samples=np.frombuffer(decode(f,['-map','0:a','-ac','1','-f','f32le','-'],sp.PIPE),'f')
  data['monoPeakDB']=float(20*np.log10(np.max(abs(samples))))
 return data
files=sorted(media.glob('*.mp4'))+sorted(Path('guide').glob('*.mp4'))+[Path(i) for i in sys.argv[1:]]
out={}
for f in files:out[str(f)]=probe(f)
out['motion']={}
for n in roles:
 meta=[json.load(open(f'sequence/{n}{i:04d}.json')) for i in range(1,p['frames']+1)]
 assert [m['frame'] for m in meta]==list(range(1,p['frames']+1))
 mat=np.array([m['c2w'] for m in meta])
 pose=Rotation.from_matrix(mat[:,:3,:3]);dr=(pose[:-1].inv()*pose[1:]).as_rotvec(degrees=True)
 assert np.max(np.abs(mat[:,:3,3]-mat[0,:3,3]))<.001
 out['motion'][n]=dict(maxDegreesPerFrame=float(np.linalg.norm(dr,axis=1).max()),maxSecondDifferenceDegrees=float(np.linalg.norm(np.diff(dr,axis=0),axis=1).max()),maxRollBasis=float(abs(mat[:,2,0]).max()),seconds=sum(x['seconds'] for x in meta),frames=len(meta))
intro=media/'intro.mp4';last=frame(intro,int(out[str(intro)]['streams'][0]['nb_frames'])-1)
out['arrivalToPlateMAE']=float(abs(last.astype(float)-frame(media/'empty.png',0)).mean())
print(json.dumps(out,indent=2,ensure_ascii=False))
