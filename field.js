export const particleColor = "mix(vec3(.015,.87,.39),vec3(.69,1.,.92),spark)";
export const titleLight = ".39+spark*.56+.12*sin(word.x*5.-time)";
export const vertexShader = `
attribute vec2 fingerprint,word;
uniform float time,p,pixel,aspect,small,portal,flash,loop,density,velocity;
uniform vec2 mouse;
varying vec4 tint;
varying float shape;
const float tau=6.283185;
float S(float a,float b,float n){return smoothstep(a,b,n);}
float mixStage(float n){return S(n+.12,n+.88,p);}
vec2 polar(float a){return vec2(cos(a),sin(a));}
vec2 focus(float side){return mix(vec2(side*aspect,0.),vec2(0.,.48),small);}
void main(){
 float a=position.x*tau,v=position.y,b=position.z;
 float spark=pow(v,9.);
 float k=fract(b+time*(.018+.006*v));
 float u=k*k;
 float phase=a+time*.128+u*2.7;
 float z=sin(v*tau+phase*2.+time*.29)*(.13+.32*u)+.25*sin(phase)+u*.44;
 float rad=.565+u*1.86+.045*sin(phase*3.-u*14.+time*.24)+.038*sin(phase*5.+time*.21+v*3.)+.09*(v-.5)+u*.19*cos(v*22.+a);
 vec2 center=mix(vec2(.508*aspect,-.01),vec2(.02*aspect,.4),small);
 vec2 ring=rad*polar(phase)*2.6/(2.6-z);
 vec2 delta=(mouse-center)/portal-ring;
 ring+=.045*delta/(.085+dot(delta,delta));
 vec3 home=vec3(center+ring*portal,0.);
 float homeLight=S(.0,.09,k)*(1.-S(.38,1.,k))*((.52+.48*sin(phase*4.+time*.17-8.*u))*.68+.32)*(.31+.45*spark);
 float size=1.04+spark*2.4+z*.75;
 float light=homeLight;
 vec3 pos=home;
 vec3 color=${particleColor};
 shape=0.;
 if(p>0.){
 float enter=S(0.,.84,p);
 pos.xy=mix(center,vec2(0.),enter)+ring*portal*(1.+9.*pow(S(.0,1.05,p),2.));
 float drift=fract(b+time*.011+.19*p);
 vec3 dust=vec3((position.xy-.5)*vec2(aspect,1.)*4.8+polar(a*3.+time*.14)*.09,drift*4.9-3.1);
 float shimmer=(.45+.4*sin(a*37.+time*.7))*(.2+.8*drift);
 float through=S(.21,.98,p);
 vec3 cloud=dust;
 float stream=sin(3.*b+time*.12+cloud.x*2.);
 cloud.y=mix(cloud.y,stream*.46+(v-.5)*.8,.85*step(.33,b));
 cloud.y+=.4*sin(cloud.x*2.+b*4.+time*.16);
 cloud.x+=.22*cos(cloud.y*5.+time*.1);
 pos=mix(pos,cloud,through);
 size=mix(size,.85+spark*2.+drift,through);
 light=mix(light,shimmer*(.62+spark*1.3),through);
 shape=through*(1.-mixStage(1.))*step(.984,v);
 if(p>1.){
 float flow=fract(b+.18*(p-2.)+time*.045);
 float depth=flow*5.25-3.6;
 float theta=a+flow*3.1+time*.12;
 float band=floor(fract(v*7.31)*18.)/18.;
 theta=mix(theta,band*tau+flow*3.1+time*.12,.985*step(.55,v))+.38*p;
 float width=.67+.09*sin(flow*19.+time*.3)+.24*fract(v*18.)+.15*sin(theta*3.+flow*8.);
 vec2 bend=vec2(.52*aspect*cos((p-2.)*3.14159),.16*sin(flow*6.+p))*(1.-flow);
 bend=mix(bend,vec2(.06*sin(flow*6.),.54*(1.-flow)),small);
 vec3 tunnel=vec3(width*mix(1.,.72,small)*polar(theta)+bend,depth);
 float tunnelWeight=mixStage(1.)-mixStage(4.);
 pos=mix(pos,tunnel,tunnelWeight);
 light=mix(light,(.21+.35*spark+.19*step(.55,v))*(1.+small*.48)*S(0.,.13,flow),tunnelWeight);
 size+=tunnelWeight*flow*1.1;
 if(p>4.){
 float orbit=mixStage(4.);
 float turn=a+time*.23+b*3.;
 vec3 sat=vec3(polar(turn)*(.74+.62*v+.085*sin(b*14.+time)+.06*cos(turn*5.)),(b-.5)*1.65);
 sat.xy*=vec2(max(.59,aspect*.61),.87)*(1.+flash*.45);
 pos=mix(pos,sat,orbit);
 light=mix(light,.145+spark*.46+flash*.36,orbit);
 if(p>5.){
 float stage=mixStage(5.);
 float scale=mix(.69,min(.345,aspect*.66),small);
 scale=mix(mix(min(.55,aspect*.30),min(.27,aspect*.56),small),scale,S(6.,7.,p));
 float scan=sin(time*1.1);
 float laser=exp(-abs(fingerprint.y-scan)*55.);
 vec2 fp=fingerprint*vec2(.825,1.)*scale;
 float dissolve=S(.07,.82,fingerprint.x)*S(.12,.95,-fingerprint.y);
 fp+=polar(a+time*.17)*dissolve*.19*pow(v,5.)*(1.+sin(time*.8+b*5.));
 float bulge=.16*(1.-dot(fingerprint,fingerprint)*.61);
 float rot=.27*sin(time*.45)+mouse.x*.085;
 vec3 printPos=vec3(fp.x*cos(rot)+bulge*sin(rot),fp.y,bulge*cos(rot)-fp.x*sin(rot));
 vec2 dest=mix(vec2(.44*aspect,0.),vec2(0.,.57),small);
 vec2 repel=printPos.xy+dest-mouse;
 printPos.xy+=repel*.0018/(.009+dot(repel,repel));
 vec3 identity=printPos+vec3(dest,0.);
 float beam=step(.985,v);
 identity=mix(identity,vec3(dest+vec2((position.x-.5)*scale*1.95,scale*scan+.005*(b-.5)),.1),beam);
 float pathWeight=mixStage(6.);
 float quiet=mixStage(9.);
 float finish=mixStage(10.);
 float title=mixStage(11.);
 float scatter=.67*sin(stage*3.14159)+sin(pathWeight*3.14159)+sin(title*3.14159);
 float stars=step(.84,b);
 float focusLight=(.26+.48*v+.68*laser)*(1.-.55*dissolve)+.14*beam;
 // Twisted light ribbons travel through three diamond-shaped gates.
 float travel=clamp(p-7.,0.,2.);
 float span=mix(1.,.51,small);
 float gate=step(.73,v);
 float lane=fract(v*31.)-.5;
 float d=mix(fract(position.x+time*.035)*4.6-2.3,floor(position.x*3.)-travel,gate);
 float curve=d+travel;
 float twist=curve*4.4+time*.36;
 float lateral=sin(curve*3.14159)*.66;
 vec2 origin=focus(.455*cos(travel*3.14159));
 vec2 route=vec2(lateral,d*.86);
 float braid=(floor(v*28.)/28.-.36)*.68;
 float offset=braid+.023*lane+.035*sin(b*32.+twist);
 vec3 ribbon=vec3(route+vec2(cos(twist),.54*sin(twist))*offset,-d*.63+sin(twist)*offset);
 float angle=b/.84*tau+time*.07;
 vec2 diamond=polar(angle);
 diamond/=abs(diamond.x)+abs(diamond.y);
 float band=fract(v*18.);
 float radius=.35+.095*floor(band*3.)+.009*lane;
 diamond*=mix(1.,.44,S(.08,.98,abs(d)))*radius*(1.+.045*sin(time*1.6)+flash*.24);
 vec3 arch=vec3(route+diamond,-d*.63+.11*diamond.x+.024*sin(angle*4.+time));
 vec3 path=mix(ribbon,arch,gate)*span;
 path.xy+=origin;
 float pulse=pow(.5+.5*cos(curve*tau-time*2.7),12.);
 float trail=mix(.21+.39*pulse+.18*abs(lane),(.34+.52*pulse)*(1.-.86*S(.15,1.,abs(d))),gate);
 trail*=1.-S(.62,2.2,abs(d));
 vec3 result=mix(identity,path,pathWeight);
 float coin=1.-S(.08,.47,abs(p-6.5));
 result=mix(result,dust,max(coin,quiet));
 result=mix(result,printPos*mix(1.14,1.26,small),finish);
 float wordW=min(.87*aspect,2.1);
 vec3 letters=vec3(word*vec2(wordW,wordW*.208)+vec2(0.,.16),.026*sin(word.x*6.+time));
 letters.y+=.005*sin(time*2.+word.x*24.);
 result=mix(result,letters,title);
 result+=vec3(polar(a*7.+time*.16)*(.08+.62*b),v-.5)*scatter;
 float alpha=mix(focusLight,trail,pathWeight);
 alpha=mix(alpha,.22*shimmer,coin);
 alpha=mix(alpha,.1*shimmer,quiet);
 alpha=mix(alpha,focusLight,finish);
 alpha=mix(alpha,${titleLight},title);
 pos=mix(pos,mix(result,dust,stars),stage*stage);
 light=mix(light,mix(alpha,.23*shimmer,stars),stage);
 size=mix(size,mix(1.23+1.14*v,1.+spark,stars),stage);
 color+=vec3(.52,.3,.5)*laser*stage*(1.-pathWeight+finish-title);
 color=mix(color,vec3(.005,1.,.32),beam*stage*(1.-pathWeight));shape=(1.-stars)*dissolve*stage*(1.-pathWeight+finish-title);
 }
 }
 }
 if(loop>0.){
 pos=mix(pos,home,loop)+sin(loop*3.14159)*vec3(polar(a)*v*aspect,b);
 light=mix(light,homeLight,loop);size=mix(size,1.04+spark*2.4+z*.75,loop);
 }
 }
 vec4 mv=modelViewMatrix*vec4(pos,1.);
 gl_Position=projectionMatrix*mv;
 float lens=clamp(2./max(.1,-mv.z),.4,3.);
 gl_PointSize=clamp(pixel*size*lens*(1.+.38*velocity),1.,9.);
 tint=vec4(color,light*density*S(.18,.75,-mv.z));
}`;
export const fragmentShader = `
varying vec4 tint;
varying float shape;
void main(){
 vec2 q=gl_PointCoord-.5;
 float mask=mix(1.-smoothstep(.15,.5,length(q)),1.,shape);
 gl_FragColor=vec4(tint.rgb,tint.a*mask);
}`;
