globals()[W]()
materials={};textures={}
def mat(c):
    if c in materials:return materials[c]
    m=bpy.data.materials.new(c);materials[c]=m
    nt=m.node_tree
    bs=next(q for q in nt.nodes if q.type=='BSDF_PRINCIPLED')
    col={'glass':'91b9c3','water':'43787e','vermilion':'db3416','glow':'ffdd9b','skylight':'c7dfe4'}.get(c,c)
    if list(Path('studio/maps').glob(c+'.*')):
        path=next(Path('studio/maps').glob(c+'.*')).resolve()
        tex=nt.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(path));tex.image.pack()
        textures[c]=path
        tex.location=(-445,285);nt.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
        if c=='spray':nt.links.new(tex.outputs['Alpha'],bs.inputs['Alpha'])
        if c in ['oak','brick','stone','dune','slab','granite','cedar','sienna','setts','pave']:
            bump=nt.nodes.new('ShaderNodeBump');bump.location=(-246,-317)
            bump.inputs['Strength'].default_value=.28;bump.inputs['Distance'].default_value=.014
            height=nt.nodes.new('ShaderNodeTexImage');height.image=tex.image.copy();height.image.colorspace_settings.name='Non-Color';height.location=(-545,-224)
            nt.links.new(height.outputs['Color'],bump.inputs['Height']);nt.links.new(bump.outputs[0],bs.inputs['Normal'])
    else:
        m.diffuse_color=tuple((int(col[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
        bs.inputs['Base Color'].default_value=m.diffuse_color
    if c in ('glass','water','skylight','vermilion',brass,iron,lit):
        bs.inputs['Roughness'].default_value=.063 if c in ('glass','water') else .249
        if c in ('glass','skylight'):
            bs.inputs['Alpha'].default_value=.245
            bs.inputs['Transmission Weight'].default_value=.68
        elif c==lit:
            bs.inputs['Emission Color'].default_value=m.diffuse_color;bs.inputs['Emission Strength'].default_value=2
        else:bs.inputs['Metallic'].default_value=.79 if c=='water' else .47
    return m
for name,(vs,fs,cs,uv,smooth) in layers.items():
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs)
    obj=bpy.data.objects.new(name,me);sc.collection.objects.link(obj)
    palette=list(dict.fromkeys(cs))
    for c in palette:me.materials.append(mat(c))
    me.polygons.foreach_set('material_index',[palette.index(c) for c in cs])
    me.polygons.foreach_set('use_smooth',smooth)
    me.uv_layers.new().data.foreach_set('uv',[a for pt in uv for a in pt]);me.update()
night=W=='rumsky'
sc.world=bpy.data.worlds.new('Sky')
bg=next(n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND');bg.inputs[0].default_value=(.035,.055,.16,1) if night else (.67,.81,.96,1)
bg.inputs[1].default_value=.82
sun=bpy.data.lights.new('Sun','SUN');sun.energy=conf['sun'][3];sun.angle=.075;sun.color=(.62,.73,1) if night else (1,.85,.64)
ob=bpy.data.objects.new('Sun',sun);sc.collection.objects.link(ob)
ob.location=pos(*conf['sun'][:3]);ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
for k,v in enumerate(conf['views']):
    cam=bpy.data.cameras.new('Harness');cam.sensor_fit='VERTICAL';cam.lens=cam.sensor_height/(2*math.tan(math.radians(34)))
    camera=bpy.data.objects.new('Stop '+str(k),cam);sc.collection.objects.link(camera)
    camera.location=pos(*v[:3]);camera.rotation_euler=(pos(*v[3:6])-camera.location).to_track_quat('-Z','Y').to_euler()
    if k==1:sc.camera=camera
if night:
    for x,z in [(-1,1),(.93,2),(-5,-4),(6,-7)]:
        light=bpy.data.lights.new('Amber','POINT');light.energy=150 if abs(x)<3 else 1700;light.color=(1,.24,.035);light.shadow_soft_size=.4
        ob=bpy.data.objects.new('Amber',light);sc.collection.objects.link(ob);ob.location=pos(x,.68,z)
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=True;sc.cycles.max_bounces=6;sc.cycles.sample_clamp_indirect=6
sc.render.resolution_x=540;sc.render.resolution_y=1080;sc.render.resolution_percentage=100
sc.view_settings.look='AgX - Medium High Contrast'
bpy.context.preferences.filepaths.save_version=0
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(W+'.blend')))
sys.path.insert(0,str(Path.home()/'.agents/skills/blender-asset-qa/scripts'))
import qa_check
q=qa_check.run(objects=list(layers),eps=.0001,tol=.045,profile='game',uv=False)
(E/(W+'-qa.json')).write_text(json.dumps(q,indent=2))
print(W,len(q['errors']),q['errors'][:14],q['warnings'][:8],flush=True)
if 'review' in sys.argv:
    assert q['pass']
    import review_shots
    for mode in ['random','wire']:
        review_shots.run(objects=list(layers),out=str(E/(W+'-'+mode+'.png')),mode=mode,res=256)
