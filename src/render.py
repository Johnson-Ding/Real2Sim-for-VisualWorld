import bpy as b,sys,time
from pathlib import Path
s=b.context.scene;r=s.render;cy=s.cycles
args=sys.argv[sys.argv.index('--')+1:]
w,n=int(args[0]),int(args[1])
r.resolution_percentage=100;r.resolution_x=w;r.resolution_y=w*9//16;r.image_settings.color_mode='RGB';r.image_settings.file_format='PNG';r.image_settings.compression=10
r.use_persistent_data=True;cy.samples=n;cy.seed=411;cy.use_denoising=True
p=b.context.preferences.addons['cycles'].preferences;p.compute_device_type='METAL';p.refresh_devices()
for d in p.devices:d.use=d.type=='METAL'
cy.device='GPU'
shots=0
for pair in args[2:]:
 if pair=='old':continue
 role,frames=pair.split(':')
 s.camera=b.data.objects[role]
 if 'Cast' in b.data.collections:b.data.collections['Cast'].hide_render=role=='empty' or role.endswith('entry')
 for f in (range(1,s.frame_end+1) if frames=='all' else map(int,frames.split(','))):
  dst=Path('frames' if frames=='all' else 'qa')/f'{role}{f:04d}.png'
  if frames=='all' and dst.exists():continue
  start=time.time();s.frame_set(f);r.filepath=str(dst.resolve())
  b.ops.render.render(write_still=True)
  shots+=1
  if shots>=80:break
  print('SHOT',dst,time.time()-start,flush=True)
 if shots>=80:break
