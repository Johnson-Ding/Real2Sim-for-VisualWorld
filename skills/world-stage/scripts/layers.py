"""Cycles axial depth + visible subject index. Use from WorldPack root."""
import bpy as b,json,sys
from pathlib import Path
p=json.load(open(sys.argv[sys.argv.index('--')+1]));s=b.context.scene;r=s.render
out=Path('layers').absolute();out.mkdir(exist_ok=True)
r.engine='CYCLES';s.cycles.samples=1;s.cycles.max_bounces=0;s.cycles.use_denoising=False;r.use_persistent_data=True
r.resolution_percentage=100;r.resolution_x=960;r.resolution_y=540
r.image_settings.media_type='MULTI_LAYER_IMAGE';r.image_settings.file_format='OPEN_EXR_MULTILAYER';r.image_settings.color_depth='32'
vl=s.view_layers[0];vl.use_pass_z=True;vl.use_pass_object_index=True
cast=b.data.collections['Cast'];cast.hide_render=False
for i,a in enumerate(p['roles'],1):
 for o in b.data.collections[a['id']].all_objects:o.pass_index=i
frames=sorted(set([1,p['frames']]+[i for e in p['events'] if e['to']=='*' for i in [max(e['frame']-1,1),e['frame']]]))
if "--all" in sys.argv:frames=range(1,p["frames"]+1)
for a in p['roles']:
 name=a['id'];s.camera=b.data.objects[name]
 for cl in cast.children:cl.hide_render=cl.name==name
 for i in frames:
  s.frame_set(i);b.context.view_layer.update()
  r.filepath=str(out/f'{name}{i:04d}.exr')
  b.ops.render.render(write_still=True)
