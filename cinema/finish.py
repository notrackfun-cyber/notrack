"""Perspective particle photography and the final compositing pass."""
import os,sys,math,random
import numpy as np, cv2 as cv
from PIL import Image,ImageFont,ImageDraw
from multiprocessing import Pool
D=os.environ['NT']
cv.setNumThreads(1)
W,H=1920,1080
rng=np.random.default_rng(108)
def rand(n):return rng.random(n,dtype='f')
def smooth(f):
 f=np.clip(f,0,1);return f*f*(3-2*f)
def compose(x,y,values):
 x=x.astype(np.int32);y=y.astype(np.int32)
 ok=(x>=0)&(x<W)&(y>=0)&(y<H)
 return np.bincount(y[ok]*W+x[ok],weights=values[ok],minlength=W*H).reshape(H,W).clip(0,255).astype('uint8')
def text(a,size,name='mono',tracking=0):
 font=ImageFont.truetype(D+'/'+name+'.ttf',size)
 w=math.ceil(sum(font.getlength(l)+tracking for l in a))
 img=Image.new('L',(w+24,2*size));d=ImageDraw.Draw(img);x=12
 for letter in a:
  d.text((x,0),letter,font=font,fill=255);x+=font.getlength(letter)+tracking
 return np.array(img.crop(img.getbbox()))
def stamp(img,plate,x,y,color,opacity):
 hh,ww=plate.shape
 out=img[y-hh//2:y-hh//2+hh,x-ww//2:x-ww//2+ww]
 f=plate[:,:,None]*(opacity/255)
 out[:]=(out*(1-f)+np.array(color)*f).astype('uint8')
title=text('NOTRACK.',122,'display',5)
tag=text('BEYOND THE VISIBLE.',27,'mono',11)
clock=text('03 : 17   AM',26,'mono',5)
N=365000
A=rand(N)*6.283;B=rand(N);C=rand(N);Z=rand(N)*34
spr=rand(N);sx=rand(N)
iy,ix=np.where(cv.imread(D+'/mask.png',0)>100)
idx=rng.integers(len(iy),size=N);ix=(ix[idx]-243).astype('f');iy=(iy[idx]-294).astype('f')
def colorize(g):
 # Emerald toe, soft pale highlights.
 return cv.merge([cv.addWeighted(g,.61,cv.subtract(g,158),.82,0),g,cv.addWeighted(g,.08,cv.subtract(g,98),1.25,0)])
def glow(g):
 s=cv.resize(g,(480,270),interpolation=cv.INTER_AREA)
 mid=cv.GaussianBlur(s,(0,0),3)
 fog=cv.GaussianBlur(cv.resize(s,(120,68)),(0,0),5)
 return cv.addWeighted(g,1,cv.resize(cv.addWeighted(mid,.92,cv.resize(fog,(480,270)),1.37,0),(W,H)),1,0)
def tunnel(t):
 u=t-20.1
 rush=smooth((u-5.3)/2)
 travel=u*4.4+max(0,u-4.9)**3*1.17
 z=(Z-travel)%34+.12
 angle=A+.24*t+.25*z+.3*np.sin(.53*z-t)
 band=np.floor(B*28)
 angle=np.where(spr>.64,band*.2244+.155*z+.3*u+.026*np.sin(z*1.3+u)+.036*C,angle)
 rad=1.65+.19*np.sin(angle*5+.42*z-u)+.17*np.cos(angle*3-u)+.72*C
 rad=np.where(spr<.05,.48+2.7*B,rad)
 focal=1130-290*rush
 bendX=169*np.sin(.96*u+.108*z)*np.minimum(1,z*.18)
 bendY=98*np.sin(.65*u+.119*z)*np.minimum(1,z*.14)
 x=np.cos(angle)*rad*focal/z+bendX;y=np.sin(angle)*rad*focal/z+bendY
 br=(38+spr*101+88*sx**12)*np.maximum(0,(1-z/34))**1.5
 br*=np.minimum(1,1.3*(5/z)**2.4)
 br*=.53+.47*np.sin(2*angle-z*.42+u)**2
 g=compose(960+x,540+y,br)
 # Perspective motion trails
 for k in range(1,7):
  mask=sx>.72
  scale=1+(k*.004+k*.018*rush)/np.maximum(.3,z[mask]*.19)
  g=cv.add(g,compose(960+x[mask]*scale,540+y[mask]*scale,br[mask]*(1-k/8)))
 g=cv.addWeighted(g,1,cv.GaussianBlur(g,(3,3),.95),1.15,0)
 # Rings, curved links and translucent fragments placed along the flight path.
 wire=np.zeros_like(g)
 for j in range(52):
  zz=(j*1.41-travel)%32+.1;a=j*2.39+u*.36
  def project(zz,a,r):
   return np.stack((960+np.cos(a)*r*focal/zz+169*np.sin(.96*u+.108*zz)*np.minimum(1,zz*.18),540+np.sin(a)*r*focal/zz+98*np.sin(.65*u+.119*zz)*np.minimum(1,zz*.14)),axis=-1).astype('int32')
  if zz<1.6:continue
  b=int(119*(1-zz/33))
  if j%3==0:
   for rr in (1.91,1.937):
    points=project(zz,np.linspace(a,a+4.4,110),rr)
    cv.polylines(wire,[points],False,b,1,cv.LINE_AA)
  v=np.linspace(0,1,19)
  curve=project(zz+v*1.91,a+.75*v,1.69-.39*np.sin(v*math.pi))
  cv.polylines(wire,[curve],False,b,1,cv.LINE_AA);cv.circle(wire,tuple(curve[0]),2,199,-1)
  if zz>11:continue
  px,py=project(zz,a,1.37);size=2.8/zz
  if -220<px<2030 and -140<py<1170:
   for row in range(4):
    cv.putText(wire,('%08X  /  %04X'%((j*3010867+row*1536951)%2**32,int(u*37+row+j*53)%65536)),(px,py+int(21*row*size)),cv.FONT_HERSHEY_PLAIN,size,b+50,1,cv.LINE_AA)
   cv.line(wire,(px,py-int(23*size)),(px+int(189*size),py-int(23*size)),b,1)
 g=cv.add(g,wire)
 return colorize(glow(g))
def reveal(t):
 # True blackout followed by a single point and a burst of suspended fragments.
 if t<28.48:
  g=np.zeros((H,W),np.uint8)
  if t>27.93:cv.circle(g,(960,540),max(1,int(smooth((t-27.93)/.45)*6)),240,-1,cv.LINE_AA)
  return colorize(glow(g))
 n=85000
 a=A[:n];b=B[:n];c=C[:n];s=spr[:n]
 expand=smooth((t-28.48)/.69)
 lock=smooth((t-28.85)/1.44)
 scale=1.1-.39*smooth((t-30.06)/1.36)
 fragment=smooth((t-30.24)/1.5)*smooth((ix[:n]+iy[:n]-122)/250)*s**3
 end=smooth((t-33.41)/1.10)
 turn=a+3*(1-lock)
 x=expand*((1-lock)*np.cos(turn)*b*1290+lock*ix[:n]*scale)+fragment*581
 y=expand*((1-lock)*np.sin(turn)*b*738+lock*iy[:n]*scale)+fragment*337-180*smooth((t-30.06)/1.36)
 x+=np.sin(a*7+t*2)*2;y+=np.cos(a*4+t*2)*1.6
 phase=a+2.7*c*c+.34*t;rad=(.53+2.8*c*c+.029*np.sin(phase*5+t)+.021*np.sin(phase*3+2*t))*356
 x=x*(1-end)+end*(np.cos(phase)*rad)+np.sin(end*math.pi)*(s-.5)*600
 y=y*(1-end)+end*(np.sin(phase)*rad)+np.sin(end*math.pi)*(b-.5)*600
 bright=(43+122*b)*(.32+.68*end+.4*(scale-.71))*(1-fragment*.69)*(1-c*end*.94)
 g=compose(x+960,y+540,bright)
 g=cv.addWeighted(g,.87,cv.GaussianBlur(g,(3,3),1),1.04,0)
 result=colorize(glow(g))
 visibility=smooth((t-30.42)/.76)*(1-smooth((t-33.35)/.7))
 stamp(result,title,960,694,(240,255,247),visibility)
 stamp(result,tag,960,812,(146,248,52),visibility)
 return result
yy,xx=np.mgrid[0:270,0:480].astype('f')
vig=cv.resize((1-.34*((xx-240)/250)**2-.31*((yy-130)/150)**2).clip(.23,1),(W,H))
vignette=cv.merge([vig]*3)
mist=rng.normal(size=(16,25)).astype('f')
rainX=rand(5200);rainY=rand(5200);rainS=rand(5200)
def atmosphere(img,t,n):
 h,w=img.shape[:2]
 if t<5:
  matte=np.zeros((H,W),np.uint8)
  x=((rainX*2200-t*(68+rainS*65))%2200-80).astype(int)
  y=((rainY*1300+t*(790+rainS*690))%1300-100).astype(int)
  for j in range(len(x)):
   length=int(13+rainS[j]**5*58)
   cv.line(matte,(x[j],y[j]),(x[j]-length//10,y[j]+length),int(7+rainS[j]**5*59),1,cv.LINE_AA)
  fog=cv.resize(mist,(W+350,H),interpolation=cv.INTER_CUBIC)[:,int(t*54):int(t*54)+W]
  fog=((fog+2.4)*4.5*(1-smooth((t-2.9)/2.1)*.86)).clip(0,40).astype('uint8')
  veil=cv.add(fog,cv.GaussianBlur(matte,(3,3),.82))
  img=cv.add(img,cv.merge([veil,veil,cv.convertScaleAbs(veil,alpha=.61)]))
  stamp(img,clock,300,876,(207,241,207),smooth((t-.35)/.8)*(1-smooth((t-2.67)/.73)))
 elif t<17:
  for i in range(125):
   pt=(int((rainX[i]*W+t*4)%W),int((rainY[i]*H-6*t)%H))
   if pt[0]<430 or pt[0]>1560:cv.circle(img,pt,1,(31,57,38),-1,cv.LINE_AA)
 # Soft bright pass and restrained horizontal lens spill.
 small=cv.resize(img,(480,270),interpolation=cv.INTER_AREA)
 mask=cv.subtract(small,(46,46,46,0))
 veil=cv.addWeighted(cv.GaussianBlur(mask,(0,0),4),.6,cv.GaussianBlur(mask,(0,0),23, sigmaY=2),.22,0)
 return cv.add(img,cv.resize(veil,(w,h)))
def final(n):
 t=(n-1)/24
 if n<=505:
  img=cv.imread(D+'/frames/%04d.jpg'%n)
  img=atmosphere(img,t,n)
  if t>20:
   weight=smooth((t-20)/1.0)
   img=cv.addWeighted(img,1-weight,tunnel(t),weight,0)
 elif t<27.48:img=tunnel(t)
 else:img=reveal(t)
 fade=smooth(t/.5)*(1-smooth((t-34.53)/.42))
 if 27.1<t<27.48:fade*=1-smooth((t-27.1)/.32)
 img=cv.multiply(img,vignette,dtype=cv.CV_8U)
 if not 27.4<t<28.4:
  noise=np.random.default_rng(n).integers(-4,5,(H,W),dtype='int16')
  img=cv.add(img,cv.merge([noise]*3),dtype=cv.CV_8U)
 img=cv.convertScaleAbs(img,alpha=fade)
 cv.imwrite(D+'/graded/%04d.jpg'%n,img,[cv.IMWRITE_JPEG_QUALITY,96])
 if n in [24,51,100,172,270,330,388,431,468,499,517,560,635,685,707,726,766,806,827]:
  cv.imwrite(D+'/preview/g%d.jpg'%n,cv.resize(img,(800,450),interpolation=cv.INTER_AREA))
if __name__=='__main__':
 os.makedirs(D+'/graded',exist_ok=True)
 frames=list(map(int,sys.argv[1:]))
 if len(frames)==2:frames=range(frames[0],frames[1]+1)
 with Pool(5) as pool:pool.map(final,frames)
