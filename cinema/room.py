# All dimensions in metres. Lofts follow the sitter's spine and limb axes.
cloth=mat('shell',(.025,.028,.03),.02,.64,noise=550)
cloth.node_tree.nodes.get('Principled BSDF').inputs['Sheen Weight'].default_value=.21
hem=mat('welt',(.007,.009,.011),.04,.64,noise=225)
skin=mat('skin',(.42,.212,.142),0,.51,noise=710)
nail=mat('nails',(.51,.28,.21),0,.38)
keycap=mat('caps',(.017,.021,.023),.25,.25)
wood=mat('walnut',(.075,.035,.021),.12,.34,noise=170)
n=wood.node_tree.nodes;l=wood.node_tree.links
mapping=n.new('ShaderNodeMapping');mapping.inputs['Scale'].default_value=(.01,.71,1)
l.new(n.get('Texture Coordinate').outputs['Object'],mapping.inputs[0]);l.new(mapping.outputs[0],n.get('Noise Texture').inputs[0])
ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(.011,.006,.003,1);ramp.color_ramp.elements[1].color=(.22,.095,.044,1)
l.new(n.get('Noise Texture').outputs[0],ramp.inputs[0]);l.new(ramp.outputs[0],n.get('Principled BSDF').inputs[0])
def curve(points,m,r=.001,loop=False):
 data=B.data.curves.new('stitch','CURVE');data.dimensions='3D';data.bevel_depth=r;data.bevel_resolution=2
 c=data.splines.new('POLY');c.points.add(len(points)-1)
 for v,p in zip(c.points,points):v.co=(*p,1)
 c.use_cyclic_u=loop;data.materials.append(m);return obj('piping',data)
def loft(name,profile,m,wr=0,axis=(0,0,1),resolution=64):
 v=[];f=[];V=Vector(axis).normalized();A=Vector((1,0,0));A=(A-A.dot(V)*V).normalized();C=V.cross(A)
 path=[Vector(row[:3]) for row in profile]
 def row(i):return profile[max(0,min(i,len(profile)-1))]
 for j in range((len(profile)-1)*6+1):
  ix=j//6;u=j/6-ix
  vals=[b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*b-a-3*c+d))) for a,b,c,d in zip(row(ix-1),row(ix),row(ix+1),row(ix+2))]
  center=Vector(vals[:3]);s=j/6
  for i in range(resolution):
   a=tau*i/resolution
   ridge=sin(5*a+1.6*s)+.6*sin(8*a-s)+.36*sin(13*a+.55*s)
   fold=sin(3.9*s+3*sin(a*2+s*.65)+2*sin(3*a))
   k=1+wr*(.59*ridge+.71*fold+.36*fold**3+.24*sin(9*s+3*a+ridge))
   v.append(center+k*(A*(vals[3]*cos(a))+C*(vals[4]*sin(a))))
   if j:
    b=(j-1)*resolution;i2=(i+1)%resolution;f.append((b+i,b+i2,b+i2+resolution,b+i+resolution))
 f.extend([tuple(reversed(range(resolution))),tuple(range(len(v)-resolution,len(v)))])
 o=mesh(name,v,f,m,True)
 sub=o.modifiers.new('tailoring','SUBSURF');sub.levels=1;sub.render_levels=1
 return o,v
def sphere(p,scale,m):
 B.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14,location=p);o=B.context.object;o.scale=scale;o.data.materials.append(m)
 for poly in o.data.polygons:poly.use_smooth=True
 return o
def breath(o,mult=1):
 for j in range(13):
  key(o,'location',1+j*45,(0,.003*mult*sin(j*3.1+.45),mult*.004*(-1)**j))
 return o
cx=-.094
body,verts=loft('jacket',[(cx,y,z,w,d) for z,y,w,d in [(.41,-.575,.171,.12),(.53,-.57,.196,.137),(.63,-.575,.19,.144),(.72,-.555,.203,.151),(.79,-.56,.202,.16),(.92,-.547,.23,.166),(1.025,-.53,.252,.166),(1.093,-.508,.234,.14),(1.128,-.49,.18,.13),(1.167,-.466,.105,.118),(1.18,-.46,.086,.093)]],cloth,.054)
breath(body)
for j in [40,41,55,56]:
 breath(curve(verts[j::64],hem,.0011))
hood,verts=loft('hood',[(cx,y,z,w,d) for z,y,w,d in [(1.025,-.55,.105,.105),(1.055,-.535,.156,.155),(1.105,-.494,.178,.187),(1.146,-.478,.168,.192),(1.17,-.455,.153,.177),(1.21,-.429,.15,.17),(1.267,-.408,.153,.18),(1.334,-.398,.145,.16),(1.391,-.39,.117,.13),(1.421,-.388,.076,.085),(1.437,-.392,.024,.031),(1.439,-.394,.004,.006)]],cloth,.039)
breath(hood,1.3)
for j in [37,38,47,48,57,58]:breath(curve(verts[j::64],hem,.00125),1.3)
for j in [12,20,22]:breath(curve(verts[j*64:(j+1)*64],hem,.0015,True),1.3)
for sign in [-1,1]:
 def pt(x,y,z,a,b):return (cx+sign*x+(.108*min(1,max(0,(y+.39)/.26)) if sign==-1 else 0),y,z,a,b)
 sleeve,v=loft('sleeve',[pt(*row) for row in [(.195,-.522,1.116,.048,.045),(.219,-.532,1.08,.089,.092),(.245,-.534,1.026,.092,.098),(.265,-.514,.94,.084,.085),(.272,-.48,.84,.081,.087),(.291,-.44,.766,.078,.084),(.295,-.39,.73,.079,.077),(.286,-.345,.736,.071,.071),(.269,-.288,.742,.082,.069),(.239,-.208,.761,.067,.067),(.213,-.16,.762,.058,.056),(.2,-.134,.76,.058,.053)]],cloth,.06,(0,.82,-.63))
 for idx in [4,5,37]:curve(v[idx::64],hem,.001)
 loft('knit cuff',[pt(*row) for row in [(.21,-.158,.759,.057,.048),(.197,-.129,.757,.051,.041),(.18,-.095,.755,.046,.037)]],hem,.013,(0,1,0))
 # Fan the metacarpals into the knuckles, then articulate each finger.
 X=cx+sign*(.181 if sign==1 else .072)
 def palm(x,y,z,rx,rz):return (X+sign*x,y,z,rx,rz)
 loft('hand',[palm(*r) for r in [(0,-.126,.755,.032,.024),(.003,-.09,.755,.033,.021),(.003,-.056,.765,.041,.023),(-.004,-.025,.771,.044,.019),(-.008,-.012,.769,.039,.014),(-.01,-.006,.765,.024,.008)]],skin,0,(0,1,0),40)
 for i in range(5):
  thumb=i==4;x=(i-1.5)*.021-.006 if not thumb else -.033
  length=[.076,.084,.079,.062,.047][i]
  start=-.02 if not thumb else -.06
  data=[]
  for frac,z,radius in [(0,.77,.011),(.19,.775,.0108),(.46,.778,.0098),(.57,.776,.0096),(.78,.764,.0086),(.92,.754,.008),(.98,.752,.006),(1,.751,.002)]:
   xx=x+frac*((i-1.7)*.004-.011 if not thumb else -.033)
   data.append(palm(xx,start+frac*length,z-(.011 if thumb else .002*abs(i-1)),radius,radius*.92))
  finger,_=loft('finger',data,skin,0,(0,1,0),20)
  tip=sphere((data[5][0],data[5][1]-.001,data[5][2]+.006),(.0055,.007,.0018),nail);tip.rotation_euler.x=-.57;tip.parent=finger
  for k in range(8):
   hit=[182,233,269,290,324,363,391,434][k]
   if k%4==i and sign==(-1 if k%2==0 else 1):
    for dn,z in [(-6,.001),(-3,.007),(0,-.010),(5,0)]:key(finger,'location',hit+dn,(0,0,z))
# Chair, desk, casing, chamfered keycaps, display.
block((0,.24,.68),(2.62,1.016,.062),wood,.008)
block((cx,-.766,.65),(.49,.085,.4),black,.041)
block((0,.036,.721),(.436,.291,.018),steel,.008)
block((0,-.062,.7302),(.16,.075,.001),black,.001)
block((0,.065,.73),(.392,.149,.003),black,.002)
mint=mat('key lights',(.03,.58,.29),em=.48)
for j in range(6):
 for i in range(15):
  if j==0 and 5<=i<=9:continue
  x=(i-7)*.0251;y=.004+j*.024
  cap=block((x,y,.734),(.0225,.021,.005),keycap,.0017)
  if i==11 and j==2:
   for frame,Z in [(430,.734),(434,.731),(438,.734)]:key(cap,'location',frame,(x,y,Z))
   curve([(x+.004,y+.005,.7368),(x+.004,y-.002,.7368),(x-.005,y-.002,.7368),(x-.002,y+.001,.7368)],mint,.00044)
  box((x-.004,y+.003,.7366),(.0023,.001,.0002),mint)
block((0,.004,.734),(.122,.021,.005),keycap,.0017)
block((0,.188,.86),(.44,.015,.261),black,.007).rotation_euler.x=-.088
screen=mat('display',(0,0,0))
n=screen.node_tree.nodes;l=screen.node_tree.links;tex=n.new('ShaderNodeTexImage');im=B.data.images.load(D+'/ui/0001.jpg')
if not ext:
 im.source='SEQUENCE';tex.image=im;tex.image_user.frame_duration=505;tex.image_user.use_auto_refresh=True
else:tex.image=im
emit=n.new('ShaderNodeEmission');l.new(tex.outputs[0],emit.inputs[0]);l.new(emit.outputs[0],n.get('Material Output').inputs[0])
for frame,value in [(1,2.1),(284,2.1),(289,3),(432,3),(462,6),(504,12)]:key(emit.inputs[1],'default_value',frame,value)
B.ops.mesh.primitive_plane_add(size=2,location=(0,.178,.864),rotation=(pi/2-.088,0,0))
o=B.context.object;o.scale=(.208,.117,1);o.data.materials.append(screen)
lamp=light((0,.148,.87),(0,-.42,.97),2.6,emerald,.38)
for n,powr in [(1,2.9),(288,2.9),(299,1.9),(375,3.8),(431,3.3),(448,7),(502,24)]:key(lamp.data,'energy',n,powr)
light((-.83,.48,1.75),(-.18,-.65,1.13),17,(.09,.73,.45),.72)
light((1.32,-.06,1.89),(0,-.55,1.07),9,(.23,.43,.48),.91)
# Window mullions and rain beads
for x in [-2.04,-1.23,-.47,.65,1.55,2.13]:box((x,1.04,1.29),(.046,.117,2.76),black)
for z in [.41,1.63,2.53]:box((0,1.04,z),(4.5,.117,.054),black)
block((0,1,.21),(4.5,.1,.4),black)
if not ext:
 skyline(115,22,.31)
 rain=mat('rain',(.145,.26,.23),.74,.17)
 for j in range(370):
  x=R(-1.85,1.94);z=R(.42,2.45);s=R(.0006,.002)
  box((x,.99,z),(s,s,s*R(1,6)),rain)
 for i in range(22):
  x=R(-1.5,1.5)
  o=curve([(x+.002*sin(j*.81+i),.985,j*.013) for j in range(26)],rain,.00065)
  key(o,'location',1,(0,0,R(1,3)));key(o,'location',506,(0,0,R(-1,.98)))
 shot(121,(-.21,-2.31,1.283),(-.09,-.34,1.066),35,2.3,1.84)
 shot(196,(.52,-1.91,1.52),(-.014,-.23,1.064),38,2.4,1.49)
 shot(287,(.82,-1.44,1.555),(.014,-.07,1.01),43,2.3,1.46)
 shot(288,(.55,-.92,1.53),(.006,.078,.898),50,2.4,1.39)
 shot(399,(.318,-.66,1.275),(.015,.102,.865),50,2.5,.987)
 shot(400,(.289,-.274,.83),(.113,.041,.75),50,2.7,.367)
 shot(441,(.229,-.235,.808),(.113,.041,.75),50,2.7,.313)
 shot(442,(.112,-.357,1.057),(0,.148,.856),50,3.3,.568)
 shot(480,(.039,-.217,.946),(0,.17,.864),47,4,.4)
 shot(505,(0,.063,.876),(0,.178,.864),35,5,.115)
if os.getenv('POSTER'):
 shot(380,(.762,-1.62,1.52),(-.355,-.27,1.077),39,2.1,1.63)
# Keep shutter samples within the shot at edit points.
if not ext:
 for f in (288,400,442):
  for j,enabled in [(f-2,True),(f-1,False),(f,False),(f+1,True)]:key(S.render,'motion_blur_shutter',j,.38 if enabled else .001)
