// Pip in real-time 3D: the program the graphics card runs once for every pixel (a WebGL fragment shader).
// There's no 3D model file: map() describes Pip as soft shapes ("how far is this point from the body,
// the beak, the band?") and smin() melts neighbours together like clay. main() walks a ray from the
// camera until it touches Pip, then paint() picks the colour and the rest works out the light.
// pip3d.ts sends the pose in through the uniforms.

export const PIP_VERTEX = `attribute vec2 a;
varying vec2 v;
void main(){v=a;gl_Position=vec4(a,0.,1.);}`

export const PIP_FRAGMENT = `precision highp float;
varying vec2 v;
uniform vec3 uR,uU,uF,uL;          // camera right/up/forward and the light, turned into Pip's space
uniform float uView,uLook,uPx;
uniform vec4 uBody;                // roll, lean, bob, squash
uniform vec3 uHead;                // nod, turn, tilt
uniform vec3 uEl,uHl,uEr,uHr;      // elbows and hands
uniform vec4 uFl,uFr;              // feet: x, y, z, pitch
uniform vec4 uEye;                 // closed, happy, look x, look y
uniform float uPack,uProp,uBlush,uShade,uNight;
uniform vec3 uAt;                  // where Pip stands: the mat and the scale stay put while Pip hops
uniform float uMat,uLit;           // what is on the floor, and how bright the scale's display is
uniform vec3 cNavy,cCream,cGreen,cAmber,cPack,cOrange,cGrey,cInk,cBlush,cPaper,cWood,cRubber,cRug,cTile,cSky;

float gT,gM,gN,gB,gA,gP,gO,gG,gW,gF,gD; vec3 gBp,gHp,gWp,gFp;   // distance to each colour, and the point in body/head/paper/floor space
float nearest(){return min(min(min(min(gN,gB),min(gA,gP)),min(min(gO,gG),gW)),min(gF,gD));}

float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,1e-4);}
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r1,r2,h);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float foot(vec3 p,vec4 f,float s){p-=f.xyz;p.xz=rot(p.xz,.3*s);p.yz=rot(p.yz,f.w);float d=ell(p,vec3(.2,.125,.285));return max(d,-(p.y+.085))*.9;}

float glove(vec3 p,vec3 e,vec3 h,float side){
  vec3 d=normalize(h-e), s=normalize(cross(vec3(0.,1.,0.),d)+vec3(0.,0.,1e-3)), q=p-h-d*.05;
  vec3 a=vec3(dot(q,s)*side,dot(q,cross(d,s)),dot(q,d));
  float r=smin(ell(a,vec3(.235,.235,.255)),ell(a-vec3(-.18,.11,.02),vec3(.09,.09,.15)),.03);
  gW=min(gW,cone(a,vec3(0.,0.,-.28),vec3(0.,0.,-.21),.185,.185)); // its cuff
  return r;
}

float map(vec3 p){
  gP=9.;gO=9.;gG=9.;gW=9.;gF=9.;gD=9.;
  gFp=p+uAt;
  if(uMat>.5){vec2 w=vec2(length(gFp.xz)-1.04,abs(gFp.y+.045)-.015);gF=length(max(w,0.))+min(max(w.x,w.y),0.)-.03;}
  if(uProp>4.5&&uProp<5.5){ // the scale on the floor, and its slanted display
    gW=box(gFp-vec3(0.,.075,.12),vec3(.62,.075,.66),.07);
    vec3 a=gFp-vec3(0.,.13,.74);a.yz=rot(a.yz,-.55);gWp=gFp;
    gG=box(a,vec3(.4,.055,.19),.045);
    gD=box(a-vec3(0.,.037,0.),vec3(.34,.024,.135),.02);
  }
  gA=min(foot(p,uFl,1.),foot(p,uFr,-1.));
  // the whole body rocks over the feet
  p.y-=uBody.z; p.xy=rot(p.xy,uBody.x); p.yz=rot(p.yz,uBody.y);
  float sq=uBody.w, wide=1./sqrt(sq);
  gBp=p;
  vec3 b=vec3(p.x/wide,p.y/sq,p.z/wide);
  float body=ell(b-vec3(0.,.62,.0),vec3(.585,.56,.545));
  body=smin(body,ell(b-vec3(0.,.95,-.01),vec3(.46,.42,.42)),.22);
  body=smin(body,ell(b-vec3(0.,.3,-.47),vec3(.17,.12,.17)),.16)*min(sq,1.);
  // head, on its own little neck joint
  vec3 h=p-vec3(0.,1.06*sq+.02,0.);
  h.xy=rot(h.xy,uHead.z); h.yz=rot(h.yz,uHead.x); h.xz=rot(h.xz,uHead.y);
  h.y-=.34; gHp=h;
  float head=ell(h,vec3(.645,.56,.61));
  float navy=smin(body,head,.2);
  float arms=smin(cone(p,vec3(.44,.93*sq,-.02),uEl,.165,.18),cone(p,uEl,uHl,.18,.15),.07);
  arms=min(arms,smin(cone(p,vec3(-.44,.93*sq,-.02),uEr,.165,.18),cone(p,uEr,uHr,.18,.15),.07));
  gT=navy;gM=arms;gN=smin(navy,arms,.035);
  // headband: a rounded strip that hugs the head, higher at the front
  float up=dot(h,vec3(0.,.93,-.367))-.215;
  vec2 q=vec2(abs(head-.004)-.004,abs(up)-.04);
  gB=(length(max(q,0.))+min(max(q.x,q.y),0.)-.064)*.85;
  // beak: two soft halves
  vec3 k=h-vec3(0.,-.09,.6);
  gA=min(gA,smin(ell(k-vec3(0.,.012,0.),vec3(.165,.085,.15)),ell(k-vec3(0.,-.04,-.015),vec3(.125,.065,.125)),.015));
  if(uPack>.5){
    vec3 a=vec3(p.x,p.y-.82*sq,p.z+.59);
    a.yz=rot(a.yz,-.08);a/=1.1;
    float d=box(a,vec3(.31,.36,.17),.14);
    d=smin(d,box(a-vec3(0.,.2,-.055),vec3(.325,.165,.19),.1),.018);
    d=smin(d,box(a-vec3(0.,-.17,-.17),vec3(.2,.125,.1),.07),.018);
    d=smin(d,cone(vec3(abs(a.x),a.yz),vec3(0.,.4,.02),vec3(.07,.37,.02),.03,.03),.02);
    // straps: a soft ribbon on the body, circling each shoulder
    vec3 c=vec3(abs(p.x)-.47,p.y-.86*sq,p.z+.06);
    vec3 w=vec3(abs(gT)-.004,abs(length(c*vec3(.75,1.32,.98))-.35)*.85-.006,abs(p.x)-.58);
    gP=min(d*1.1,(length(max(w,0.))-.041)*.8);
  }
  if(uProp>12.5){ // a dumbbell in each flipper
    vec3 a=p-(p.x>0.?uHl:uHr)-vec3(0.,.1,.02); a.xz=rot(a.xz,p.x>0.?.25:-.25);
    a.x=abs(a.x); vec2 w=vec2(length(a.yz)-.15,abs(a.x-.24)-.055);
    gG=min(max(length(a.yz)-.05,a.x-.4),length(max(w,0.))+min(max(w.x,w.y),0.)-.06)*.9;
  }else if(uProp>11.5){ // a shoe on the left foot, with two laces across it
    vec3 a=gFp-uFl.xyz;a.xz=rot(a.xz,.3);a.yz=rot(a.yz,uFl.w);
    float d=smin(ell(a-vec3(0.,.02,.01),vec3(.235,.155,.33)),ell(a-vec3(0.,.1,-.13),vec3(.17,.15,.16)),.08);
    gW=max(d,-(a.y+.095))*.85; float l=min(abs(a.z-.03),abs(a.z-.13))-.022;
    gO=max(max(d-.02,l),-(a.y-.06))*.8; gG=max(max(d-.016,-(a.y+.095)),a.y+.05)*.85;
  }else if(uProp>10.5){ // a boxing glove on each flipper
    gO=min(glove(p,uEl,uHl,1.),glove(p,uEr,uHr,-1.));
  }else if(uProp>8.5&&uProp<9.5){ // a racket in the right flipper, and the shuttlecock above it
    vec3 d=normalize(uHr-uEr+vec3(-.12,.1,.05)), n=vec3(0.,.66,.75); n=normalize(n-d*dot(n,d)); vec3 s=cross(d,n), q=p-uHr;
    vec3 a=vec3(dot(q,s),dot(q,d),dot(q,n)); gG=cone(a,vec3(0.,-.1,0.),vec3(0.,.42,0.),.05,.028);
    a.y-=.74; float r=length(a.xy*vec2(1.14,1.)); gO=length(vec2(r-.33,a.z))-.036;
    vec2 g=abs(fract(a.xy/.115+.5)-.5)*.115; gW=max(max(r-.33,abs(a.z)-.01),min(g.x,g.y)-.011);
    vec3 c=q-d*.74-n*.1-vec3(0.,uLit*.95,0.); gO=min(gO,length(c)-.062);
    gW=min(gW,max(cone(c,vec3(0.,.02,0.),vec3(0.,.2,0.),.05,.125),c.y-.2));
  }else if(uProp>7.5&&uProp<8.5){ // a watering can in the left flipper, its spout forwards
    vec3 a=p-uHl; a.yz=rot(a.yz,-uLit*.55); a-=vec3(0.,-.06,.3);
    float d=max(length(a.xz)-.23+.05*a.y,abs(a.y)-.19)*.95-.015; d=max(d,.07-length(vec2(length(a.xz),(a.y-.2)*1.6))+.08);
    d=smin(d,cone(a,vec3(0.,-.08,.18),vec3(0.,.22,.5),.05,.035),.04);
    d=min(d,cone(a,vec3(0.,.2,.48),vec3(0.,.26,.54),.05,.085));
    gG=min(d,length(vec2(length(a.yz-vec2(.03,-.22))-.15,a.x))-.028);
  }else if(uProp>6.5){ // the paper between the flippers, open, with a page that turns, or a map (10)
    vec3 a=p-(uHl+uHr)*.5-vec3(0.,.13,.14); a.yz=rot(a.yz,.3); gWp=a;
    vec3 b=a; b.z+=abs(b.x)*.28; gW=box(b,vec3(.43,.29,.012),.01)*.9;
    vec3 c=a; c.z+=.02; c.xz=rot(c.xz,-.27-uLit*2.6); if(uLit>0.)gW=min(gW,box(c-vec3(.21,0.,0.),vec3(.21,.28,.008),.007));
  }else if(uProp>5.5){ // a cup with a straw in the right flipper
    vec3 a=p-uHr-vec3(.2,-.14,.17); gWp=a;
    gW=min(max(length(a.xz)-.135-.045*clamp(a.y/.36,0.,1.),abs(a.y-.18)-.18)*.95-.012,length(vec2(max(length(a.xz)-.185,0.),a.y-.375))-.022);
    gO=cone(a,vec3(0.,.36,0.),vec3(0.,.62,.05),.024,.024);
  }else if(uProp>.5&&uProp<1.5){ // dumbbell in the left flipper
    vec3 a=p-uHl-vec3(0.,.1,.0); a.xz=rot(a.xz,-.35);a.xy=rot(a.xy,.2);
    gG=cone(a,vec3(-.16,0.,0.),vec3(.16,0.,0.),.06,.06);
    a.x=abs(a.x)-.23; vec2 w=vec2(length(a.yz)-.12,abs(a.x)-.05);
    gO=length(max(w,0.))+min(max(w.x,w.y),0.)-.06;
  }else if(uProp>3.5&&uProp<4.5){ // a phone between the flippers, its screen towards Pip
    vec3 a=p-uHr-vec3(.2,.08,.19); a.yz=rot(a.yz,.38);
    gWp=a; gG=box(a,vec3(.18,.27,.032),.03);
  }else if(uProp>2.5&&uProp<3.5){ // a page (the CV) in the right flipper
    vec3 a=p-uHr-vec3(-.03,.2,.18); a.yz=rot(a.yz,.18);
    gWp=a; gW=box(a,vec3(.2,.26,.014),.013);
  }else if(uProp>1.5&&uProp<2.5){ // barbell across the shoulders
    vec3 a=p-vec3(0.,1.03*sq,-.36);
    gG=max(length(a.yz)-.032,abs(a.x)-1.12);
    float x=abs(a.x);
    vec2 w=vec2(length(a.yz)-.2,abs(x-.93)-.02),z=vec2(length(a.yz)-.12,abs(x-1.05)-.012);
    gO=min(length(max(w,0.))+min(max(w.x,w.y),0.)-.045,length(max(z,0.))+min(max(z.x,z.y),0.)-.04);
  }
  return nearest();
}

float disc(vec2 p,vec2 c,vec2 r){return (length((p-c)/r)-1.)*min(r.x,r.y);}
vec3 paint(){
  float m=nearest();
  if(m==gF){ // the mat: a lifting platform, a rug or a bathroom tile, dimmer at night
    float r=length(gFp.xz),w=uPx*1.5,lamp=1.-uNight*.55;
    if(uMat<1.5){
      vec3 wood=cWood*(1.-.09*mod(floor((gFp.x+3.)/.27),2.));
      wood*=1.-.35*(1.-smoothstep(0.,w,abs(fract((gFp.x+3.)/.27+.5)-.5)*.27-.004));
      return lamp*mix(wood,cRubber,smoothstep(-w,w,r-.86));
    }
    if(uMat<2.5)return lamp*mix(cRug,cRug*vec3(.5,.72,.62),1.-smoothstep(-w,w,abs(abs(r-.88)-.05)-.016));
    return lamp*mix(cTile,cTile*.8,1.-smoothstep(-w,w,abs(r-.94)-.014));
  }
  if(m==gD)return mix(cInk*1.6,cGreen,uLit);
  if(m==gB)return cGreen;
  if(m==gA){float l=gHp.y+.111-gHp.x*gHp.x*1.1;float on=step(.45,gHp.z)*step(-.4,gHp.y);return mix(cAmber,cAmber*vec3(.8,.5,.3),on*(1.-smoothstep(.003,.003+uPx*1.3,abs(l)))*.75);}
  if(m==gP)return cPack;
  if(m==gO)return uProp>5.5&&uProp<8.5&&fract(gWp.y*11.)>.5?cPaper:cOrange;
  if(m==gG){
    if(uProp<3.5)return cGrey;
    if(uProp>12.5)return cRubber*.55;
    if(uProp>8.5)return cInk*1.6;
    if(uProp>7.5)return cSky;
    if(uProp>4.5)return cInk*1.5;
    // the back of the phone, with its camera
    vec2 l=gWp.xy-vec2(-.095,.18);
    return mix(cOrange,cInk,(1.-smoothstep(-uPx,uPx,length(l)-.042))*step(0.,gWp.z));
  }
  if(m==gW&&uProp>10.5)return cPaper;
  if(m==gW&&uProp>9.5){ // the map: woods, a river, and the way to the cross
    vec2 l=gWp.xy; float w=uPx*.6;
    vec3 c=mix(cPaper,cRug,1.-smoothstep(-w,w,min(disc(l,vec2(-.24,.13),vec2(.14,.1)),min(disc(l,vec2(.3,-.14),vec2(.11,.1)),disc(l,vec2(-.02,-.2),vec2(.1,.055))))));
    c=mix(c,cSky,1.-smoothstep(-w,w,abs(l.y-.04-.07*sin(l.x*9.))-.022));
    float way=abs(l.x+.02-.13*sin(l.y*8.+1.)-l.y*.5)-.012; way=max(max(way,abs(l.y)-.2),abs(fract(l.y/.075)-.5)*.075-.024);
    vec2 x=l-vec2(.245,.2); float cross_=max(min(abs(x.x-x.y),abs(x.x+x.y))-.018,max(abs(x.x),abs(x.y))-.05);
    return mix(c,cOrange,1.-smoothstep(-w,w,min(way,cross_)));
  }
  if(m==gW&&uProp>8.5)return cPaper;
  if(m==gW&&uProp>6.5){ // the front page: a headline, a picture and lines of text
    vec2 l=vec2(abs(gWp.x)-.21,gWp.y); float d=abs(l.x)-.15,s=gWp.z>-.06-abs(gWp.x)*.28?1.:0.;
    float ink=max(d,abs(l.y-.2)-.035),pic=max(gWp.x>0.?1.:abs(l.x)-.15,abs(l.y-.04)-.085);
    float text=max(d,abs(fract(l.y/.075)-.5)*.075-.011); text=max(text,l.y-(gWp.x>0.?.13:-.08)); text=max(text,-.24-l.y);
    vec3 c=mix(cPaper,cGrey*.75,1.-smoothstep(-uPx,uPx*.5,text));
    c=mix(c,cOrange,1.-smoothstep(-uPx*.5,uPx*.5,pic));
    return mix(c,cInk*2.5,1.-smoothstep(-uPx*.5,uPx*.5,ink));
  }
  if(m==gW&&uProp>5.5)return gWp.y>.1&&gWp.y<.25||gWp.y>.355?cPaper:cGreen;
  if(m==gW&&uProp>4.5)return mix(cPaper,cGrey,(1.-smoothstep(-uPx,uPx,abs(box(vec3(gWp.x,0.,gWp.z-.02),vec3(.5,1.,.46),.08))-.008))*step(.12,gWp.y)*.6);
  if(m==gW){ // three orange lines, the first one thicker like a name
    vec2 l=gWp.xy; float on=step(abs(l.x),.13);
    float d=min(abs(l.y-.14)-.022,min(abs(l.y-.02)-.012,abs(l.y+.09)-.012));
    return mix(cPaper,cOrange,on*(1.-smoothstep(0.,uPx,d)));
  }
  // cream face and belly, painted on as one shape
  vec3 h=gHp,b=gBp; float w=uPx*1.1;
  vec2 f=vec2(atan(h.x,h.z)*.58,h.y);
  float ax=abs(f.x);
  float face=smin(disc(vec2(ax,f.y),vec2(.225,.01),vec2(.25,.245)),disc(f,vec2(0.,-.2),vec2(.44,.26)),.09);
  vec2 g=vec2(atan(b.x,b.z)*.5,b.y/uBody.w);
  float belly=smin(disc(g,vec2(0.,.54),vec2(.5,.53)),disc(g,vec2(0.,.98),vec2(.35,.3)),.18);
  float c=smin(face,belly,.1);
  // arms and the back stay navy
  float cream=(1.-smoothstep(-w,w,c))*smoothstep(-w,w,gM-gT);
  vec3 col=mix(cNavy,cCream,cream);
  if(h.z>0.&&h.y>-.4){
    vec2 e=vec2(ax-.25,f.y+.005);
    col=mix(col,cBlush,uBlush*.55*(1.-smoothstep(.3,1.15,length((e-vec2(.085,-.15))/vec2(.085,.055)))));
    vec2 o=e-vec2(uEye.z*sign(f.x),uEye.w);
    float open=length(o/vec2(.082,.092*(1.-uEye.x)+.001))-1.;
    open*=.07;
    float line=abs(length(vec2(e.x,(e.y+.035)))-.068)-.014; line=max(line,-(e.y+.03));     // happy: ^
    float shut=abs(length(vec2(e.x,(e.y-.04)))-.07)-.012; shut=max(shut,e.y-.0);       // closed: a soft curve
    float d=uEye.y>.5?line:(uEye.x>.8?shut:open);
    col=mix(col,cInk,1.-smoothstep(-w*.6,w*.6,d)); 
    if(uEye.y<.5&&uEye.x<.5){
      vec2 s=vec2(f.x-sign(f.x)*(.25+uEye.z*sign(f.x))-.022,f.y+.005-uEye.w-.034);
      col=mix(col,vec3(1.),(1.-smoothstep(-w*.6,w*.6,length(s)-.02)));
      col=mix(col,vec3(.12,.14,.2),(1.-smoothstep(-w,w,d+.012))*smoothstep(.02,-.09,o.y)*.35);
    }
  }
  return col;
}

void main(){
  vec3 ro=vec3(0.,uLook,0.)-uAt+uR*v.x*uView+uU*v.y*uView-uF*3.;
  // skip the empty space around Pip
  float t=1.4,near=1.4,edge=9.,hit=0.,d;
  for(int i=0;i<90;i++){
    d=map(ro+uF*t);
    if(d<edge){edge=d;near=t;}
    if(d<.0016){hit=1.;break;}
    t+=d*.92;
    if(t>4.8)break;
  }
  vec4 outc=vec4(0.);
  // soft shadow on the floor
  float g=-(ro.y+uAt.y)/uF.y; vec3 fl=ro+uF*g;
  if(uShade>0.){
    float s=uMat>.5?length((fl.xz+uAt.xz+uL.xz*.05)/1.12):length((fl.xz-vec2(0.,.03)+uL.xz*.1)/vec2(.62,.56)/(1.-uBody.z*.9));
    outc.a=uShade*(1.-smoothstep(.35,1.25,s));
  }
  float cover=hit>.5?1.:1.-smoothstep(0.,uPx*1.1,edge);
  if(cover>0.){
    // a pixel that just misses Pip is coloured from where its ray came closest, for a smooth edge
    vec3 p=ro+uF*(hit>.5?t:near);
    float m=map(p); vec3 base=paint();
    // the phone's screen and the scale's display shine by themselves, and the phone lights Pip up a little
    float shine=m==gD?uLit*.55:0.;
    vec3 glow=vec3(0.); if(uProp>3.5&&uProp<4.5&&gWp.z<-.03)glow=vec3(.35,.8,1.)*.05/(.12+dot(gWp,gWp));
    // one loop for the normal (4 samples), the soft corners (4) and the shadow (12)
    vec3 n=vec3(0.); float ao=0.,sh=1.,st=.05; 
    for(int i=0;i<20;i++){
      vec3 e=vec3(0.),q;
      if(i<4){e=i==0?vec3(1.,-1.,-1.):i==1?vec3(-1.,-1.,1.):i==2?vec3(-1.,1.,-1.):vec3(1.);q=p+e*.0035;}
      else if(i<8){if(i==4)n=normalize(n);q=p+n*(float(i-3)*.065);}
      else q=p+n*.02+uL*st;
      float m=map(q);
      if(i<4)n+=e*m;
      else if(i<8){float a=float(i-3)*.065;ao+=max(a-m,0.)*(1.35-.25*float(i-3));}
      else{sh=min(sh,.5+.5*m/(.16*st+.02));st+=clamp(m,.04,.16);}
    }
    sh=clamp(sh,0.,1.);sh=sh*sh*(3.-2.*sh);
    ao=clamp(1.-ao*1.75,0.,1.);
    float under=smoothstep(-.05,.4,p.y)*.35+.65;
    float dif=clamp(dot(n,uL)*.62+.38,0.,1.);
    float key=dif*mix(.45,1.,sh);
    float sky=.5+.5*n.y, rim=pow(1.-clamp(dot(n,-uF),0.,1.),3.);
    vec3 half_=normalize(uL-uF); float spec=pow(max(dot(n,half_),0.),14.)*.045*sh;
    vec3 light=vec3(1.,.965,.92)*key*1.08+vec3(.86,.93,1.)*sky*.36*ao+vec3(1.,.8,.62)*(1.-sky)*.3*under;
    light*=mix(vec3(.6,.46,.38),vec3(1.),ao);
    vec3 col=base*light+spec+rim*.07*(base+.12)*ao+uNight*pow(rim,.6)*vec3(.16,.17,.3);
    col=mix(col,base,shine)+glow*base;
    col=pow(clamp(col,0.,1.),vec3(1./2.2));
    outc=vec4(col*cover,cover+outc.a*(1.-cover));
  }
  gl_FragColor=outc;
}`
