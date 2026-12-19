import os,sys,math,random,bpy as B
from math import *
from mathutils import Vector
D=os.environ['NT']
args=sys.argv[sys.argv.index('--')+1:]
ext=args[0]=='city'
test=args[1]=='preview'
random.seed(317)
R=random.uniform
B.ops.wm.read_factory_settings(use_empty=True)
S=B.context.scene;S.render.engine='CYCLES'
pref=B.context.preferences.addons['cycles'].preferences
pref.compute_device_type='OPTIX';pref.get_devices()
for gpu in pref.devices:
 gpu.use=gpu.type=='OPTIX';print('device',gpu.name,gpu.type,gpu.use)
S.cycles.device='GPU';S.cycles.samples=int(os.getenv('SAMPLES','4'));S.cycles.max_bounces=3
S.cycles.diffuse_bounces=1;S.cycles.glossy_bounces=2;S.cycles.sample_clamp_indirect=3
S.cycles.use_denoising=True;S.cycles.denoiser='OPTIX';S.cycles.use_preview_denoising=False
S.render.use_persistent_data=True
S.render.resolution_x=int(os.getenv('WIDTH','960' if test else '1920'));S.render.resolution_y=S.render.resolution_x*9//16
S.render.resolution_percentage=100;S.render.fps=24
S.render.image_settings.file_format='JPEG';S.render.image_settings.quality=97
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
S.world=B.data.worlds.new('Night');S.world.color=(.012,.025,.032)
S.render.use_motion_blur=True;S.render.motion_blur_shutter=.42
def obj(name,data):
 o=B.data.objects.new(name,data);S.collection.objects.link(o);return o
def mat(name,rgb,metal=0,rough=.52,em=0,noise=0):
 m=B.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links
 bs=n.get('Principled BSDF');I=bs.inputs
 I['Base Color'].default_value=(*rgb,1);I['Metallic'].default_value=metal;I['Roughness'].default_value=rough
 if em:I['Emission Color'].default_value=(*rgb,1);I['Emission Strength'].default_value=em
 if noise:
  tc=n.new('ShaderNodeTexCoord');tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=noise
  l.new(tc.outputs['Object'],tex.inputs['Vector']);b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.38;b.inputs['Distance'].default_value=.12/noise
  l.new(tex.outputs['Fac'],b.inputs['Height']);l.new(b.outputs[0],I['Normal'])
 return m
def mesh(name,verts,faces,m,smooth=False):
 data=B.data.meshes.new(name);data.from_pydata(verts,[],faces);data.materials.append(m)
 if smooth:data.polygons.foreach_set('use_smooth',[True]*len(faces))
 return obj(name,data)
def bevel(o,b):
 if b:
  mod=o.modifiers.new('edge','BEVEL');mod.width=b;mod.segments=3
 return o
def block(p,d,m,b=0):
 verts=[(x*d[0]/2,y*d[1]/2,z*d[2]/2) for x,y,z in corners]
 o=mesh('panel',verts,faces,m);o.location=p;return bevel(o,b)
corners=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
faces=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
batches={}
def box(p,d,m):
 v,f=batches.setdefault(m,([],[]));k=len(v)
 v.extend([(p[0]+x*d[0]/2,p[1]+y*d[1]/2,p[2]+z*d[2]/2) for x,y,z in corners])
 f.extend([tuple(k+i for i in face) for face in faces])
def flush():
 for m,(v,f) in batches.items():mesh(m.name,v,f,m)
 batches.clear()
def light(p,target,power,col,size):
 data=B.data.lights.new('softbox','AREA');o=obj('key',data);o.location=p;o.rotation_euler=(Vector(target)-Vector(p)).to_track_quat('-Z','Y').to_euler()
 data.energy=power;data.color=col;data.shape='DISK';data.size=size;return o
def key(o,prop,n,value):
 setattr(o,prop,value);o.keyframe_insert(data_path=prop,frame=n)
camera=B.data.cameras.new('35mm');cam=obj('Dolly',camera);S.camera=cam;camera.dof.use_dof=True;camera.clip_start=.008;camera.clip_end=1600
def shot(n,p,target,lens,aperture,dist=None):
 key(cam,'location',n,p);key(cam,'rotation_euler',n,(Vector(target)-Vector(p)).to_track_quat('-Z','Y').to_euler())
 key(camera,'lens',n,lens);key(camera.dof,'focus_distance',n,dist or (Vector(target)-Vector(p)).length);key(camera.dof,'aperture_fstop',n,aperture)
black=mat('black',(.008,.009,.012),.28,.32)
steel=mat('steel',(.055,.078,.084),.75,.28)
emerald=(.035,1,.46);ice=(.36,.63,.84)
def skyline(count,near,scale=1):
 dark=mat('granite',(.016,.022,.028),.45,.32)
 glass=mat('glass',(.014,.029,.036),.8,.13)
 windows=[mat('lamp',c,em=e) for c,e in [(ice,.22),(ice,1.1),(emerald,1.6),((1,.66,.42),.63),((.33,.68,.67),.36)]]
 signal=mat('beacons',(.98,.15,.04),em=2)
 for i in range(count):
  y=near+R(0,100)*scale;x=R(-.88,.88)*y;w=R(5,15)*scale;z=R(-4,34)*scale
  if ext and abs(x)<w*.5+7 and y<24:continue
  box((x,y,z-55*scale),(w,7*scale,110*scale),dark)
  box((x,y,z+1*scale),(w*.75,6*scale,2*scale),dark)
  if i%3==0:
   box((x,y,z+5*scale),(.14*scale,.14*scale,9*scale),steel);box((x,y,z+9.55*scale),(.19*scale,)*3,signal)
  for row in range(24):
   zz=z-(row*2.35+1.4)*scale
   if zz<-27*scale:break
   box((x,y-3.52*scale,zz),(w,.05*scale,1.65*scale),glass)
   for col in range(7):
    if random.random()>.19:continue
    box((x+w*(col-3)/7,y-3.58*scale,zz),(w*.103,.05*scale,R(.17,1.31)*scale),random.choice(windows))
if ext:
 skyline(100,14)
 concrete=mat('wet stone',(.052,.062,.073),.22,.39,noise=3)
 pane=mat('mirror',(.011,.026,.031),.65,.12)
 road=mat('asphalt',(.033,.055,.057),.65,.185,noise=1.84)
 glow=mat('window',(.013,.43,.21),em=1.4)
 lightwash=mat('reflected light',(.008,.089,.059),em=.37)
 box((0,5,-4),(13,9,5),concrete);box((0,5,8),(13,9,13),concrete);box((0,5,-8),(13,9,9),concrete);box((0,0,-12.1),(180,200,.2),road)
 for x in [-5,-2.5,0,2.5,5]:
  for z in range(-9,15,3):
   if x!=0 or z!=0:
    box((x,.37,z),(2.32,.37,2.23),black)
    box((x,.16,z),(2.15,.09,2.04),lightwash if x==z==0 else pane)
   for dx in [-1.12,-.63,.69,1.12]:box((x+dx,.059,z),(.054,.16,2.18),steel)
   box((x,-.06,z-1.11),(2.46,.63,.105),concrete)
   if x==z==0:
    for j in range(18):box((x,.04,z+1-j*.026),(2.2,.06,.012),steel)
    flush()
    existing=set(S.objects)
    exec(compile(open('cinema/room.py').read(),'room.py','exec'))
    flush()
    parent=obj('apartment',None)
    for child in list(S.objects):
     if child not in existing and child!=parent and child.parent is None:child.parent=parent
    parent.location=(0,1.29,-1.11)
    box((0,2.7,.0),(5,.1,3),lightwash)
    light((0,1.45,.42),(0,.7,-.15),6,emerald,1.3)
   elif random.random()<.54:
    for j in range(random.randint(4,17)):box((x,.06,z+.96-j*.1),(2.16,.04,.043),steel)
 for x in [-6.4,-3.75,-1.25,1.25,3.75,6.4]:box((x,.08,0),(.16,.32,30),concrete)
 for z in range(-10,14,3):box((0,.09,z-.25),(13.07,.6,.24),concrete)
 for side in (-1,1):
  for j in range(11):
   x=side*(11+R(0,4));y=3-j*5
   box((x,y,1),(5,4.92,36),concrete)
   for k in range(10):
    box((x-2.51*side,y,k*3-10),(.1,4.35,1.86),pane)
   box((side*7.9,y,-10),(.054,.054,4),steel);box((side*7.9,y,-8),(.24,.24,.1),glow)
   if j%2==0:light((side*7.9,y,-8),(side*6,y,-12),170,emerald,.28)
 keylight=light((-7,-12,16),(1,0,0),3800,ice,9)
 for n,power in [(1,2600),(32,2450),(34,14500),(36,3100),(39,7500),(41,2700),(120,1250)]:key(keylight.data,'energy',n,power)
 shot(1,(-4.9,-51,-9.6),(0,0,-1.6),35,2.8)
 shot(58,(-2.45,-17,-3),(0,0,-.73),39,2.8)
 shot(100,(-.84,-6.5,-.4),(0,0,-.15),45,2)
 shot(120,(-.18,-1.69,.13),(-.09,.6,-.065),42,1.8)
else:
 exec(compile(open('cinema/room.py').read(),'room.py','exec'))
flush()
def path(n):return D+('/preview/' if test else '/frames/')+('%04d.jpg'%n)
if test:
 for n in map(int,args[2:]):
  S.frame_set(n);S.render.filepath=path(n);B.ops.render.render(write_still=True)
else:
 S.frame_start=int(args[2]);S.frame_end=int(args[3]);S.render.filepath=D+'/frames/';B.ops.render.render(animation=True)
