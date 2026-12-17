import bpy as b,sys,time,json
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:]
f,mode,width,spp=args[:4]
p=json.load(open(f));s=b.context.scene;r=s.render;out=Path(mode).absolute();out.mkdir(exist_ok=True)
if mode=='capture':
 assert Path('review/approved.txt').exists(), 'Record visual review first'
r.engine='CYCLES';cy=s.cycles;cy.samples=int(spp);cy.use_denoising=True;cy.seed=417
r.resolution_percentage=100;r.resolution_x=int(width);r.resolution_y=int(width)*9//16
r.use_persistent_data=True;r.fps=p['fps'];r.image_settings.color_mode='RGB'
try:
 pref=b.context.preferences.addons['cycles'].preferences;pref.compute_device_type='METAL';pref.refresh_devices()
 for dev in pref.devices: dev.use=dev.type=='METAL'
 if any(dev.use for dev in pref.devices):cy.device='GPU'
except Exception as e: print(e)
print('ENGINE',cy.device,flush=True)
actors=[v['id'] for v in p['roles']]
cams=[p['empty']]+([v['id'] for v in p['captures']] if mode=='capture' else actors)
if len(args)>4: cams=args[4:]
for n in cams:
 s.camera=c=b.data.objects[n];cast=b.data.collections['Cast'];cast.hide_render=n not in actors
 for cl in cast.children:cl.hide_render=cl.name==n
 for frame in (range(1,p['frames']+1) if mode=='sequence' else [90]):
  dst=out/(n+(f'{frame:04d}' if mode=='sequence' else ''))
  if mode=='sequence' and dst.with_suffix('.png').exists():continue
  start=time.time();s.frame_set(frame);b.context.view_layer.update()
  s.view_layers[0].use_pass_z=True
  if mode=='capture':r.image_settings.media_type='MULTI_LAYER_IMAGE'
  r.image_settings.file_format='OPEN_EXR_MULTILAYER' if mode=='capture' else 'PNG'
  r.image_settings.color_depth='32' if mode=='capture' else '8'
  r.filepath=str(dst)+('.exr' if mode=='capture' else '.png')
  b.ops.render.render(write_still=True)
  if mode=='capture':
   r.image_settings.media_type='IMAGE';r.image_settings.file_format='PNG';r.image_settings.color_depth='8';r.image_settings.color_mode='RGB';b.data.images['Render Result'].save_render(str(dst)+'.png',scene=s)
  meta=dict(c2w=[list(row) for row in c.matrix_world],focal=c.data.lens*r.resolution_x/c.data.sensor_width,w=r.resolution_x,h=r.resolution_y,seconds=time.time()-start,device=cy.device,spp=cy.samples,frame=frame,version=b.app.version_string)
  dst.with_suffix('.json').write_text(json.dumps(meta))
  print('RENDER',dst.name,round(meta['seconds'],2),flush=True)
