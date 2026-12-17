lining=mat('Piping','fae4be',.75,grain=262)
denim=mat('Warp','2e4863',.82,grain=390)
widgets={}
for role in ['lin','xu','qiao']:
 active=D.collections[role]
 widgets[role]=par=obj('Tailoring',None)
 def pin(o):o.parent=par;return o
 cloth=D.objects[role+'_cloth']
 cloth.data.materials.append(lining)
 if role=='xu':
  for side in [-1,1]:
   pts=[(.003,-.108,1.335),(.048,-.076,1.384),(.101,-.073,1.374),(.117,-.098,1.338),(.066,-.125,1.287),(.029,-.121,1.308)]
   o=pin(mesh('Collar',[(side*x,y-.006,z) for x,y,z in pts],[(0,1,5),(1,2,4,5),(2,3,4)],lining,(0,0,0),smooth=True))
   o.modifiers.new('Roll','SOLIDIFY').thickness=.003
   e=o.modifiers.new('Hem','BEVEL');e.width=.001;e.segments=2
  for z,y in [(1.301,-.124),(1.247,-.145),(1.194,-.165),(1.14,-.15),(1.087,-.154)]:
   pin(ball((0,y,z),(.007,.011,.007),lining))
  for p in cloth.data.polygons:
   v=p.center
   if abs(v.x)>.167 and abs(v.x)-.61*(v.z-1.21)>.208 and v.z>1.131:p.material_index=2
 if role=='qiao':
  for side in [-1,1]:
   x=side*.102
   pin(box((x,-.149,1.376),(.046,.01,.039),gold,.006))
   pin(box((x,-.155,1.378),(.034,.005,.02),denim,.002))
   pin(ball((x,-.158,1.336),(.008,.013,.008),gold))
  pin(box((0,-.156,1.221),(.163,.012,.131),denim,.006))
  pin(tube([(-.072,-.163,1.281),(-.072,-.163,1.173),(0,-.163,1.163),(.072,-.163,1.173),(.072,-.163,1.281)],.0013,iv))
  for x in [.049,.026]:
   pin(cyl((x,-.158,1.299),.005,.056,gold))
  cloth.data.materials.append(denim)
  for p in cloth.data.polygons:
   x,y,z=p.center
   if z<1.073 or (abs(x)<.133 and y<-.103 and z<1.332):p.material_index=2
   if z>1.181 and abs(x)>.251 and z-.34*abs(x)<1.2:p.material_index=1
 if role=='lin':
  for z,y in [(1.322,-.141),(1.253,-.17),(1.177,-.166),(1.11,-.169),(1.041,-.173)]:
   pin(ball((0,y,z),(.006,.012,.006),gold))
  for p in cloth.data.polygons:
   if abs(p.center.x)-.74*(p.center.z-1.08)>.425:p.material_index=2
  hair=D.objects['lin_hair']
  for v in hair.data.vertices:
   if v.co.y<-.132:v.co.z+=.026*max(0,min(1,(-v.co.y-.132)*30))
 if role=='xu':
  hair=D.objects['xu_hair']
  for v in hair.data.vertices:
   if v.co.y>.022:v.co.y+=.041*min(1,(v.co.y-.022)*15)
 t=D.objects[role+'_skin'].data.materials[0].node_tree;q=t.nodes.get('Principled BSDF')
 q.inputs['Subsurface Weight'].default_value=.176;q.inputs['Specular IOR Level'].default_value=.31
 q.inputs['Roughness'].default_value=.622
 a=t.nodes.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=725
 bump=t.nodes.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.0003;bump.inputs['Strength'].default_value=.17
 t.links.new(a.outputs[0],bump.inputs['Height']);t.links.new(bump.outputs[0],q.inputs['Normal'])
 t=D.objects[role+'_eyes'].data.materials[0].node_tree;q=t.nodes.get('Principled BSDF')
 t.links.new(q.inputs['Base Color'].links[0].from_socket,q.inputs['Emission Color']);q.inputs['Emission Strength'].default_value=.38
 q.inputs['Coat Weight'].default_value=.42
active=group('Operator')
o=mount(label((0,.176,.002),'17',.204,call,pi))
for f,h in [(120,True),(121,False)]:o.hide_render=h;o.keyframe_insert('hide_render',frame=f)
