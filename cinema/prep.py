import os,base64,re,io,math,random
import numpy as np,cv2 as cv
from fontTools.ttLib import TTFont
from PIL import Image,ImageFont,ImageDraw
D=os.environ['NT']
for name,file in [('display','NotrackDisplay.woff'),('mono','ibm-plex-mono-latin-400-normal.woff2')]:
 f=TTFont('vendor/'+file);f.flavor=None;f.save(D+'/'+name+'.ttf')
def font(s,n='mono'):return ImageFont.truetype(D+'/'+n+'.ttf',s)
logo=cv.imdecode(np.frombuffer(base64.b64decode(open('fingerprint-transparent.svg').read().split('base64,')[1].split('"')[0]),np.uint8),1)[320:908,388:874,1]
cv.imwrite(D+'/mask.png',logo)
rng=np.random.default_rng(42)
y,x=np.where(logo>125)
idx=rng.integers(len(y),size=32000)
x=x[idx]*.65+642;y=y[idx]*.65+214
rand=rng.normal(size=(2,len(x)))
def smooth(a):a=np.clip(a,0,1);return a*a*(3-2*a)
for frame in range(1,506):
 t=frame/24
 if 1<frame<288:continue
 img=Image.new('RGB',(1600,900),(1,12,10));d=ImageDraw.Draw(img)
 green=(25,255,158);lite=(191,255,225);dim=(16,120,88)
 for i in range(0,1600,50):d.line((i,0,i,900),fill=(3,24,17))
 for j in range(0,900,50):d.line((0,j,1600,j),fill=(3,24,17))
 d.rectangle((36,34,1564,866),outline=dim,width=2)
 for i in range(2):
  for j in range(2):
   a=36+1528*i;b=34+832*j
   d.line((a+(1-i*2)*28,b,a,b,a,b+(1-j*2)*28),fill=green,width=4)
 if t<12:
  d.text((800,430),'03:17',font=font(135),anchor='mm',fill=green)
  d.text((800,565),'F R I D A Y    /    L O C A L',font=font(21),anchor='mm',fill=lite)
 else:
  d.text((74,76),'NOTRACK.',font=font(28,'display'),fill=lite,anchor='lm')
  d.text((1520,76),'PRIVATE SESSION   /   SIMULATION',font=font(21),fill=green,anchor='rm')
  d.line((72,119,1528,119),fill=dim,width=2)
  status='INITIALIZING' if t<14 else 'GENERATING SESSION' if t<18.2 else 'ENTERING THE UNKNOWN'
  d.text((800,706),status,font=font(46),anchor='mm',fill=lite)
  d.rectangle((568,768,1032,772),fill=dim)
  d.rectangle((568,768,568+464*smooth((t-12)/6.35),772),fill=green)
  for j in range(121):
   for xx in (85,1515):
    d.line((xx,160+5*j,xx+(1 if xx<800 else -1)*(18 if j%10==0 else 6),160+5*j),fill=dim)
  for i in range(4):
   a=554+492*(i%2);b=177+455*(i//2)
   d.line((a+(1-2*(i%2))*37,b,a,b,a,b+(1-2*(i//2))*37),fill=green,width=2)
 img=np.array(img)
 if t>=12:
  sc=1-smooth((t-12)/3)
  X=(x+rand[0]*(1+sc*240)).astype(int).clip(0,1599);Y=(y+rand[1]*(1+sc*153)).astype(int).clip(0,899)
  img[Y,X]=(36,255,153)
  cv.line(img,(570,int(400+192*math.sin(3*t))),(1030,int(400+192*math.sin(3*t))),(24,166,91),2)
 img=cv.addWeighted(img,1,cv.GaussianBlur(img,(15,15),4),.52,0)
 cv.imwrite(D+'/ui/%04d.jpg'%frame,img[:,:,::-1])
 if frame==1:
  for i in range(2,288):
   if not os.path.exists(D+"/ui/%04d.jpg"%i):os.link(D+'/ui/0001.jpg',D+'/ui/%04d.jpg'%i)
