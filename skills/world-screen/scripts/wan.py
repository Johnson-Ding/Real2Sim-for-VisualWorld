"""Offline-only ComfyUI Wan 2.1 VACE native graph. No external endpoints."""
import json,os,time,http.client,uuid,subprocess as sp
from pathlib import Path
from urllib.parse import urlencode,quote
def graph(name,role,prompt,jid):
 def node(cls,**kw):return dict(class_type=cls,inputs=kw)
 return {
 '1':node('UNETLoader',unet_name='wan2.1_vace_1.3B_fp16.safetensors',weight_dtype='default'),
 '2':node('CLIPLoader',clip_name='umt5_xxl_fp16.safetensors',type='wan',device='default'),
 '3':node('VAELoader',vae_name='wan_2.1_vae.safetensors'),
 '4':node('CLIPTextEncode',text=prompt['positive'],clip=['2',0]),
 '5':node('CLIPTextEncode',text=prompt['negative'],clip=['2',0]),
 '6':node('LoadVideo',file=name),
 '7':node('GetVideoComponents',video=['6',0]),
 '8':node('WanVaceToVideo',positive=['4',0],negative=['5',0],vae=['3',0],width=768,height=432,length=361,batch_size=1,strength=1.,control_video=['7',0]),
 '9':node('ModelSamplingSD3',model=['1',0],shift=8.),
 '10':node('KSampler',model=['9',0],positive=['8',0],negative=['8',1],latent_image=['8',2],seed=role['seed'],steps=24,cfg=5.,sampler_name='uni_pc',scheduler='simple',denoise=1.),
 '11':node('VAEDecode',samples=['10',0],vae=['3',0]),
 '12':node('CreateVideo',images=['11',0],fps=12.),
 '13':node('SaveVideo',video=['12',0],filename_prefix='world/'+jid,format='mp4',codec='h264')}
def call(path,body=None,kind='application/json',binary=False):
 c=http.client.HTTPConnection('127.0.0.1',int(os.getenv('COMFY_PORT','8188')),timeout=45)
 try:
  c.request('GET' if body is None else 'POST',path,body,{'Content-Type':kind})
  r=c.getresponse()
  if r.status!=200:raise ValueError('local Wan service failed')
  data=r.read(150_000_001)
  if len(data)>150_000_000:raise ValueError('size')
  return data if binary else json.loads(data)
 finally:c.close()
def generate(role,jid,dest,progress):
 k=role['id'];name=jid+'.mp4';g=graph(name,role,json.load(open('prompts.json'))[k],jid)
 info=call('/object_info')
 for n in g.values():
  if n['class_type'] not in info:raise ValueError('node')
 for key,field in [('1','unet_name'),('2','clip_name'),('3','vae_name')]:
  n=g[key];opts=info[n['class_type']]['input']['required'][field]
  if n['inputs'][field] not in opts[0]:raise ValueError('weights')
 progress('preparing')
 def ff(*args):return sp.run(['ffmpeg','-v','error','-y',*args],check=True,stdout=sp.PIPE,timeout=80).stdout
 video=ff('-i','guide/'+k+'.mp4','-vf','fps=12,tpad=stop_mode=clone:stop_duration=0.1','-frames:v','361','-an','-pix_fmt','yuv420p','-c:v','libx264','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1')
 mark=uuid.uuid4().hex
 body=(f'--{mark}\r\nContent-Disposition: form-data; name="image"; filename="{name}"\r\nContent-Type: video/mp4\r\n\r\n'.encode()+video+f'\r\n--{mark}--\r\n'.encode())
 g['6']['inputs']['file']=call('/upload/image',body,'multipart/form-data; boundary='+mark)['name']
 pid=call('/prompt',json.dumps(dict(prompt=g,client_id=jid)).encode())['prompt_id']
 progress('submitted')
 stop=time.monotonic()+1800
 while time.monotonic()<stop:
  item=call('/history/'+quote(pid,safe='')).get(pid)
  if item:
   if item['status']['status_str']!='success':raise ValueError('backend failure')
   files=item['outputs']['13'];spec=next(v for values in files.values() if isinstance(values,list) for v in values if isinstance(v,dict) and v.get('filename','').endswith('.mp4'))
   progress('encoding')
   raw=dest.with_suffix('.source.mp4')
   try:
    raw.write_bytes(call('/view?'+urlencode({i:spec[i] for i in ['filename','subfolder','type']}),binary=True))
    ff('-i',str(raw),'-i','site/media/'+k+'.mp4','-map','0:v:0','-map','1:a:0','-vf','fps=12','-t','30','-c:v','libx264','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',str(dest))
   finally:raw.unlink(missing_ok=True)
   return
  queue=call('/queue')
  if any(job[1]==pid for job in queue.get('queue_running',[])):progress('running')
  time.sleep(2)
 raise TimeoutError()
