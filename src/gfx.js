// Renderer. Everything draws into colour + normal/depth, then ink, fog, sky, effects, bloom and grade.
import * as THREE from 'three';
import { v3, clamp, Rng, hex, damp } from './util.js';
import { BARE, lean, painter, relearn, solidB, joinB } from './bare.js';

export const NL = 8, ROWS = 2048; // as tall as every card can hold
const T = () => ({ value: null });
export const G = { // shared uniforms
  uDep: { value: new THREE.Vector2(4000 / (4000 - 0.08), 4000 * 0.08 / (4000 - 0.08)) },
  uTime: { value: 0 }, uSun: { value: v3(0.5, 0.6, 0.3).normalize() }, uSunC: { value: new THREE.Color(1, 1, 1) }, uSkyC: { value: new THREE.Color() }, uGndC: { value: new THREE.Color() },
  uFogC: { value: new THREE.Color() }, uFogS: { value: new THREE.Color() }, uFog: { value: new THREE.Vector4(0.004, 0.02, 0, 0.5) }, // density, height falloff, base height, layering
  uCam: { value: v3() }, uSM0: { value: new THREE.Matrix4() }, uSM1: { value: new THREE.Matrix4() }, uS0: T(), uS1: T(), uShadow: { value: 1 },
  uL: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -999, 0, 1)) }, uLC: { value: Array.from({ length: NL }, () => new THREE.Color(0, 0, 0)) },
  uPal: T(), uNoise: T(), uMark: T(), uMarkB: { value: new THREE.Vector4(0, 0, 1 / 256, 0) }, uWind: { value: new THREE.Vector4(1, 0, 0.5, 0) }, uHatch: { value: 1 },
  uFocus: { value: v3() }, uSee: { value: new THREE.Vector4() }, uWater: { value: -999 }, uHF: T(), uHFB: { value: new THREE.Vector4() }, uDent: T(),
  uHarm: { value: new THREE.Color(0.93, 0.13, 0.08) }, // the colour that means harm: marksAs() in hud.js
  uWet: { value: 0 }, uFrost: { value: 0 }, uMirror: { value: 0 }, uHush: { value: 0 }, uAur: { value: 0 }, uFlash: { value: 0 },
  uEnv: T(), uIrr: T(), uEnvK: { value: 0 }, uFr: { value: 0 }, // the painted sky as light: sharp to blurred, and gathered over each half of the world
};

export const COMMON = /*glsl*/`
precision highp float; precision highp sampler2DShadow;
uniform float uTime,uShadow,uHatch,uWater; uniform vec3 uSun,uSunC,uSkyC,uGndC,uCam,uFogC,uFogS,uFocus; uniform vec4 uFog,uWind,uMarkB;
uniform sampler2D uNoise,uPal,uMark,uDent,uEnv,uIrr; uniform float uWet,uFrost,uEnvK,uFr;
vec2 eqr(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);}
vec3 envl(vec3 d,float l){return textureLod(uEnv,eqr(d),l).rgb;}
vec4 nz(vec2 p){return texture(uNoise,p);}
vec4 nl(vec2 p){return textureLod(uNoise,p,0.);} // for places that jump from one stroke to the next, where the picture card would guess wrong
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;
const LIGHT = /*glsl*/`
uniform mat4 uSM0,uSM1; uniform sampler2DShadow uS0,uS1; uniform vec4 uL[${NL}]; uniform vec3 uLC[${NL}];
float tap(sampler2DShadow s,vec3 c,float r){float a=0.;a+=texture(s,c+vec3(-.6,-.35,0)*r);a+=texture(s,c+vec3(.35,-.6,0)*r);a+=texture(s,c+vec3(.6,.35,0)*r);a+=texture(s,c+vec3(-.35,.6,0)*r);return a*.25;}
float sunShadow(vec3 p,vec3 n){ if(uShadow<.5)return 1.; vec3 c=(uSM0*vec4(p+n*.035,1.)).xyz*.5+.5; if(all(greaterThan(c.xy,vec2(.01)))&&all(lessThan(c.xy,vec2(.99)))&&c.z<1.){float t=tap(uS0,c-vec3(0,0,.0006),1./2048.);return uShadow<.9?mix(t,1.,smoothstep(.36,.49,max(abs(c.x-.5),abs(c.y-.5)))):t;} if(uShadow<.9)return 1.;
 c=(uSM1*vec4(p+n*.16,1.)).xyz*.5+.5; if(all(greaterThan(c.xy,vec2(.005)))&&all(lessThan(c.xy,vec2(.995)))&&c.z<1.){float e=max(abs(c.x-.5),abs(c.y-.5));return mix(tap(uS1,c-vec3(0,0,.0012),1./2048.),1.,smoothstep(.42,.495,e));} return 1.;}
// painterly hatching, world-anchored, only close up
float hatch(vec3 p,vec3 n,float d){vec3 a=abs(n);vec2 q=a.y>a.x&&a.y>a.z?p.xz:(a.x>a.z?p.zy:p.xy);float w=nz(q*.09).x*2.6;float l=abs(fract((q.x+q.y*.8)*7.+w)-.5)*2.;return smoothstep(.62,.8,l)*smoothstep(26.,7.,d)*step(.44,nz(q*.21+.3).y+.12);}
// what a thing is made of: how rough, which kind, how strong its grain, how much nap
vec4 gM=vec4(.8,0.,0.,0.); vec3 gQ=vec3(0.); // gQ: where on the thing itself this is, so that brush strokes stay on it
vec3 bend(vec3 n,vec3 p,float h){ vec3 dx=dFdx(p),dy=dFdy(p); float hx=clamp(dFdx(h),-.02,.02),hy=clamp(dFdy(h),-.02,.02); vec3 a=cross(dy,n),b=cross(n,dx); float det=dot(dx,a); return normalize(max(abs(det),1e-9)*n-sign(det)*(hx*a+hy*b)); }
// height of the grain, in metres
float grainH(vec3 q,float k){ vec3 a=q*7.;
 if(k<1.5){ float f=nz(q.xy*.9+q.z*.7).x*.030+nz(q.zy*2.3).y*.008; return f; }
 if(k<2.5) return nz(q.xy*3.1+q.z*2.).x*.004;
 if(k<3.5) return nz(q.xy*1.3+q.z*.8).x*.006;
 if(k<4.5){ float c=nz(q.xy*.55+q.zz*.4).x; float s=nz(q.zy*1.9+q.xx*.7).y; return c*.09+s*.03+smoothstep(.55,.35,s)*-.012; }
 if(k<5.5){ float w=nz(vec2((q.x+q.z)*2.6,q.y*.16)).x; return w*.03+abs(fract(w*7.)-.5)*.007; }
 if(k<6.5){ float h=nz(q.xy*2.6+q.z*1.9).z; return smoothstep(.3,.75,h)*.012; }
 if(k>7.2&&k<7.4) return nz(vec2(q.x*13.,q.z*.7)).x*.014; if(k<7.5) return nz(vec2((q.x*.8+q.y*.83-q.z*.55)*6.,q.y*.5+q.z*.8)).x*.020;
 return nz(q.xy*2.2+q.z*1.4).x*.012+nz(q.zy*6.).y*.004; }
vec3 grain(vec3 n,vec3 wp,vec3 q,float d){ if(gM.z<=0.||d>18.) return n; float f=smoothstep(18.,4.,d)*gM.z; return bend(n,wp,grainH(q,gM.y)*f); }
// what a brush would add close up: wear, crackle in the glaze, grain, stains, all in the colour
// the coat of something as big as a hill: strands a hand wide, seen from across a field. 7.42 they run along z, 7.44 along x, 7.46 along y, 7.48 down a tuft; 7.495 is the moss on it
vec3 pelt(vec3 c,vec3 q,float ao,float ed,float d,float k){ float m=smoothstep(230.,70.,d),n=smoothstep(60.,14.,d); if(k>7.487){ vec4 a=nz(q.xz*.11+q.y*.07),b=nz(q.xz*.83+q.yy*.61); c=mix(c*vec3(.62,.80,.72),c*vec3(1.28,1.12,.78),smoothstep(.40,.60,a.x*.6+b.y*.4)); c*=1.-.34*smoothstep(.54,.62,b.x)*n; return c*(.86+.28*nz(q.xz*3.1+q.y*2.3).z*n+.14*(1.-n)); }
 vec3 e=k<7.43?q:k<7.45?q.yzx:k<7.47?q.zxy:q*vec3(26.,26.,14.); float s=e.x*.83+e.y*.71; float h=nz(vec2(s*.26+nz(e.xy*.05).y*.3,e.z*.030)).x,g=nz(vec2(s*.80,e.z*.075+.3)).y,j=nz(vec2(s*2.6,e.z*.21+.7)).z,w=nz(q.xy*.021+q.z*.017).w; vec3 o=c*mix(1.,.80+.68*smoothstep(.30,.70,h),m); o*=mix(1.,.74+.52*smoothstep(.36,.64,g),m*.9); o*=mix(1.,.80+.40*j,n); o=mix(o,o*vec3(1.16,1.0,.94),smoothstep(.42,.62,w)*.7); return o*mix(vec3(.56,.50,.54),vec3(1.),smoothstep(.06,.50,ao)); }
vec3 worn(vec3 c,vec3 q,float ao,float ed,float d){ if(gM.y>7.41&&gM.y<7.499) return pelt(c,q,ao,ed,d,gM.y); float f=smoothstep(16.,5.,d); if(f<=0.) return c; float k=gM.y; vec4 a=nz(q.xy*.8+q.z*.53),b=nz(q.zy*2.1+q.x*1.3); float br=nz(vec2(q.x*1.2+q.z,q.y*3.7)).z; vec3 o=c;
 if(k<.5) o*=.9+.2*a.x;
 else if(k<1.5){ o*=.80+.34*a.x; o*=1.-.16*smoothstep(.52,.62,b.y); o=mix(o,o*1.3+.015,smoothstep(.55,.85,ed)*.5); o*=1.-.5*smoothstep(.55,.2,ao)*.8; }
 else if(k<2.5){ o*=mix(vec3(1.),vec3(1.09,.93,.88),smoothstep(.42,.62,a.x)*.8); o*=.95+.1*br; }
 else if(k<3.5){ float cr=smoothstep(.011,.002,abs(a.x-.5))+smoothstep(.009,.001,abs(b.z-.47))*.7; o*=1.-.42*clamp(cr,0.,1.)*smoothstep(9.,3.,d); o=mix(o,o*vec3(.82,.74,.62),smoothstep(.6,.25,ao)*.55+smoothstep(.62,.7,a.y)*.25); }
 else if(k<4.5){ float cr=smoothstep(.014,.002,abs(a.x-.5)); o*=1.-.38*cr; o=mix(o,o*vec3(.86,.98,.72)*1.06,smoothstep(.56,.62,b.x)*.5); o*=.86+.26*br; }
 else if(k<5.5){ float w=nz(vec2((q.x+q.z)*2.6,q.y*.16)).x; float l=abs(fract(w*7.)-.5)*2.; o*=.78+.34*l; o*=.92+.16*a.x; }
 else if(k<6.5){ o=mix(o,o*vec3(.52,.62,.60),smoothstep(.7,.3,ao)*.6+smoothstep(.58,.72,b.x)*.35); float sc=smoothstep(.012,.0,abs(nz(vec2(q.x*.7+q.y*2.9,q.z*.6+q.y*.4)).y-.52)); o=mix(o,o*1.6+.05,sc*.5+smoothstep(.5,.9,ed)*.45); }
 else if(k>7.2&&k<7.4){ float h=nz(vec2(q.x*9.,q.z*.55)).x,f=nz(vec2(q.x*23.,q.z*1.1)).y; o*=(.80+.36*h)*(.90+.18*smoothstep(.4,.6,f)); o*=mix(vec3(.58,.51,.51),vec3(1.),smoothstep(.08,.52,ao)); } /* a lock of long fur: the strands run down it and nowhere else */ else if(k<7.5){ float e=q.x*.8+q.y*.83-q.z*.55,h=nz(vec2(e*6.,q.y*.5+q.z*.8)).x; float f=nz(vec2(e*17.+h*.6,q.y*.8+q.z*1.3)).y; /* all one way: back and down, as the coat lies */ o*=(.72+.54*h)*(.85+.25*smoothstep(.4,.6,f)); o*=mix(vec3(.58,.51,.51),vec3(1.),smoothstep(.08,.52,ao)); } // strands, and dark between the locks
 else if(k<8.5){ o*=.82+.3*a.x; o=mix(o,o*1.4+.02,smoothstep(.45,.85,ed)*.5+smoothstep(.02,.0,abs(b.x-.5))*.25); }
 else o*=.85+.3*b.x;
 return mix(c,o,f); }
vec3 shade(vec3 p,vec3 n,vec3 alb,float ao,float metal,vec3 V,float d){
 float nl=dot(n,uSun),sh=sunShadow(p,n); float soft=gM.y>1.5&&gM.y<2.5?1.:0.,cloth=gM.y>.5&&gM.y<1.5?1.:0.; float nv=max(dot(n,V),0.),bn=0.,pelt=gM.y>6.5&&gM.y<7.5?1.:0.;
 // skin is laid on in strokes: flat planes with a wandering edge, never a smooth shine
 if(soft>.5){ bn=nz(gQ.xy*2.7+gQ.z*1.7).x+.5*nz(gQ.zy*5.3+gQ.x*2.1).y-.75; n=normalize(mix(n,normalize(floor(n*2.3+.5+bn*.9)+n*.2),.3)); nl=dot(n,uSun)+bn*.2; ao=mix(1.,ao,.62); alb*=mix(vec3(1.),vec3(.98,.70,.63),clamp((1.-ao)*1.5,0.,1.)); }
 float lit=smoothstep(-.03-.02*soft,.09-.03*soft+.05*cloth,nl)*sh; float hi=smoothstep(.42+.1*soft,.56,nl)*lit*(1.-.45*soft);
 vec3 amb=mix(uGndC,uSkyC,smoothstep(-.7,.8,n.y)); if(uEnvK>0.){ vec3 ir=textureLod(uIrr,eqr(n),0.).rgb,im=textureLod(uIrr,vec2(.5),9.).rgb; amb*=mix(vec3(1.),clamp(ir/max(im,.02),.45,1.9),.6*uEnvK); } vec3 c=alb*(amb*(.35+.65*ao)*(1.+.8*pelt)+uSunC*(lit*.74+hi*.26)*(.7+.3*ao));
 float hat=(1.-lit)*uHatch*(1.-soft); c*=1.-hat*.26*hatch(p,n,d);
 vec3 h=normalize(uSun+V); float gl=1.-gM.x; float sp=pow(max(dot(n,h),0.),mix(18.,64.,metal)*mix(.95,4.5,gl*gl)); if(soft>.5) c+=uSunC*alb*smoothstep(.70,.76,sp+bn*.3)*lit*.10; else c+=uSunC*smoothstep(.12+.2*gl*gl,1.,sp)*lit*mix(.03+.6*gl*gl,.8,metal)*mix(vec3(1),alb*1.6,metal);
 if(soft>.5){ float tr=smoothstep(-.30,-.02,nl)*smoothstep(.16,.04,nl); c+=alb*vec3(1.,.24,.12)*uSunC*tr*.2*(.4+.6*sh); }
 if(gM.y>8.5){ float bk=pow(max(dot(-V,uSun),0.),2.)*sh; c+=alb*vec3(1.05,1.15,.45)*uSunC*bk*.75*(1.-hi); }
 if(uEnvK>0.){ vec3 r=reflect(-V,n); vec3 e=envl(r,gM.x*6.5); if(metal>.05){ e=mix(e,floor(e*5.+.5)/5.,.35); c=mix(c,alb*e*1.75,metal*.72); } else { float fr=.035+.965*pow(1.-nv,5.); c+=e*fr*gl*(.35+.65*ao)*(.9-.7*pelt); } }
 else if(metal>.05){vec3 r=reflect(-V,n);float b=smoothstep(-.05,.1,r.y+.12*nz(p.xz*.05).x);c=mix(c,alb*mix(uGndC*.7,uSkyC*1.9+uSunC*.25,b),metal*.55);}
 float rim=pow(1.-nv,3.5); vec3 rc=uSkyC; if(uEnvK>0.) rc=mix(uSkyC,envl(-V,4.5),.6*uEnvK); c+=rim*rc*(.22+.35*lit)*(.4+.6*ao)*(1.-.6*soft-.55*pelt); c+=alb*(uSkyC*.5+uSunC*lit*.5)*pow(1.-nv,2.)*gM.w;
 vec3 ls=vec3(0.); for(int i=0;i<${NL};i++){ vec3 l=uL[i].xyz-p; float r=uL[i].w,dd=length(l); if(dd<r){ float a=1.-dd/r; a*=a; float k=smoothstep(-.25,.35,dot(n,l/max(dd,.001))); a=mix(a,floor((a+bn*.16)*5.+.5)/5.,(.45+.4*soft)*smoothstep(.05,.42,a)); ls+=uLC[i]*a*k; } }
 { float m=max(ls.r,max(ls.g,ls.b)); if(m>.7) ls*=(.7+.5*(1.-exp(-(m-.7)*1.1)))/m; float al=max(alb.r,max(alb.g,alb.b)); c+=(alb*.85+.05-.035*pelt)*ls*mix(1.,.72,smoothstep(.45,.9,al)); }
 return c; }
`;
G._light = LIGHT;
const SOLID_VS = /*glsl*/`
in vec4 slotW; in vec2 ao;
#ifdef INST
in vec4 iM0,iM1,iM2,iP,iC0,iC1,iV;
#elif defined(SEWN)
in float aB; uniform vec4 uB[200]; // onebody.js
#elif defined(STILL)
in float aB; uniform highp sampler2D tB; // standstill.js
#else
uniform vec4 uP;
#endif
out vec3 vW,vN,vL; out vec4 vS; out vec2 vA; flat out vec4 vP; flat out vec3 vV; out float vD; out vec4 vC; flat out vec4 vK; flat out vec3 vQ; 
uniform vec4 uWind; uniform vec3 uCam; uniform float uTime; uniform sampler2D uNoise;
#ifdef LEAF
in vec2 luv; out vec2 vUv;
#endif
// a clip plane comes as two numbers: which way it looks, folded into one, and how far off it is
vec3 oc(float f){ float a=floor(f/4096.),b=f-a*4096.; vec2 e=vec2(a,b)/2047.5-1.; vec3 v=vec3(e,1.-abs(e.x)-abs(e.y)); if(v.z<0.) v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.); return normalize(v); }
void main(){
#ifdef INST
 mat4 M=mat4(iM0.x,iM1.x,iM2.x,0.,iM0.y,iM1.y,iM2.y,0.,iM0.z,iM1.z,iM2.z,0.,iM0.w,iM1.w,iM2.w,1.); vP=iP; vV=iV.xyz; vC=vec4(1e6); vK=vec4(1.); vQ=vec3(0.);
 if(iC0.y<1e5){ mat3 A=mat3(M); vQ=(uCam-M[3].xyz)*A/max(dot(A[0],A[0]),1e-6); vec3 a=oc(iC0.x),b=oc(iC0.z),c=oc(iC1.x),d=oc(iC1.z); vec4 W=vec4(iC0.y,iC0.w,iC1.y,iC1.w); vC=vec4(0.); if(iV.w<.5) vC=vec4(dot(a,position),dot(b,position),dot(c,position),dot(d,position))+W; else { int b_=int(iV.w+.5); vec3 q_=position; if((b_&1)==1) q_-=a*min(0.,dot(a,q_)+W.x)*.9; if((b_&2)==2) q_-=b*min(0.,dot(b,q_)+W.y)*.9; if((b_&4)==4) q_-=c*min(0.,dot(c,q_)+W.z)*.9; if((b_&8)==8) q_-=d*min(0.,dot(d,q_)+W.w)*.9; vC=vec4(dot(a,q_),dot(b,q_),dot(c,q_),dot(d,q_))+W; } vK=vec4(dot(a,vQ),dot(b,vQ),dot(c,vQ),dot(d,vQ))+W; }
#elif defined(SEWN)
 int b0=int(aB+.5)*5; vec4 m0=uB[b0],m1=uB[b0+1],m2=uB[b0+2]; mat4 M=mat4(m0.x,m1.x,m2.x,0.,m0.y,m1.y,m2.y,0.,m0.z,m1.z,m2.z,0.,m0.w,m1.w,m2.w,1.); vP=uB[b0+3]; vV=uB[b0+4].xyz; vC=vec4(1e6); vK=vec4(1.); vQ=vec3(0.);
#elif defined(STILL)
 int b0=int(aB+.5); vec4 m0=texelFetch(tB,ivec2(0,b0),0),m1=texelFetch(tB,ivec2(1,b0),0),m2=texelFetch(tB,ivec2(2,b0),0); mat4 M=mat4(m0.x,m1.x,m2.x,0.,m0.y,m1.y,m2.y,0.,m0.z,m1.z,m2.z,0.,m0.w,m1.w,m2.w,1.); vP=texelFetch(tB,ivec2(3,b0),0); vV=vec3(0.); vC=vec4(1e6); vK=vec4(1.); vQ=vec3(0.);
#else
 mat4 M=modelMatrix; vP=uP; vV=vec3(0.); vC=vec4(1e6);vK=vec4(1.);vQ=vec3(0.);
#endif
 vec3 P0=position,N0=normal;
#ifdef INST
 if(iV.w>.5){ int b=int(iV.w+.5); vec4 dW=vec4(iC0.y,iC0.w,iC1.y,iC1.w),dF=vec4(iC0.x,iC0.z,iC1.x,iC1.z); for(int i=0;i<4;i++) if((b>>i&1)==1){ vec3 a=oc(dF[i]); float d=dot(a,P0)+dW[i]; float r=(texture(uNoise,P0.xy*.31+P0.z*.23).x-.5)*.22; if(d<r){ float k=smoothstep(r,r-.12,d); P0-=a*(d-r)*.9; N0=normalize(mix(N0,(dot(N0,a)<0.?-a:a)+(texture(uNoise,P0.zy*.45+P0.x*.3).xyz-.5)*.9,k*.8)); } vC[i]=1e6*(1.+smoothstep(r+.05,r-.22,d)); vK[i]=1.; } }
#endif
 vec4 w=M*vec4(P0,1.); vL=P0; vN=normalize(mat3(M)*N0);
#ifdef LEAF
 vUv=luv; float s=texture(uNoise,w.xz*.012+uWind.xy*uTime*.03).x-.35; w.xyz+=vec3(uWind.x,-.25,uWind.y)*s*uWind.z*.5; w.y+=sin(uTime*5.+position.x*9.+position.z*7.)*.03*uWind.z;
#endif
 vW=w.xyz; vS=slotW; vA=ao; vec4 v=viewMatrix*w; vD=-v.z; gl_Position=projectionMatrix*v; }`;
// What is inside. A cut goes through the thing where it stands, so the drawing is made in its own metres: the courses of a wall and the rings of a tree run on from one piece to the next
const CUT = /*glsl*/`
vec3 cutCol=vec3(0.),cutN=vec3(0.); float cutRo=.9,cutEm=0.,cutMe=0.,cutAo=1.;
vec3 cell3(vec3 p){ return vec3(h21(p.xy+p.z*7.1),h21(p.yz+p.x*3.7),h21(p.zx+p.y*5.3)); }
void boards(vec2 q,float w,vec3 a,vec3 b){ float r=q.x/w,i=floor(r),f=abs(fract(r)-.5); float g=nl(vec2(q.x*1.9+i*.37,q.y*.12+i*.61)).x; cutCol=mix(a,b,h21(vec2(i,floor(q.y*.45+h21(vec2(i,4.))*3.))))*(.74+.5*g)*(1.-.75*smoothstep(.44,.49,f)); }
void bricks(vec3 lp,vec3 ln,vec3 a){ vec3 n=abs(ln); bool top=n.y>.75; vec2 q=top?lp.xz:vec2(n.x>n.z?lp.z:lp.x,lp.y); float h=top?.24:.185,l=.46,r=floor(q.y/h); vec2 c=vec2(q.x/l+.5*mod(r,2.),q.y/h),f=abs(fract(c)-.5),id=vec2(floor(c.x),r); float v=h21(id+.7),k=max(smoothstep(.43,.475,f.x),smoothstep(.36,.45,f.y)),g=nz(q*.9).x; vec3 b=mix(vec3(.33,.105,.055),vec3(.50,.20,.10),v)*(.72+.55*g); b=mix(b,mix(b,a,.6),step(.86,h21(id+3.))); cutCol=mix(b,mix(a,vec3(.60,.54,.46),.5)*.92,k); float out_=step(.80,h21(id+9.)); cutCol*=1.-.55*out_*(1.-k); cutAo=.95-.4*out_*(1.-k); vec2 e=(fract(c)-.5)*(1.-k); cutN=(vec3(h21(id+1.),h21(id+2.),h21(id+5.))-.5)*.5*(1.-k); }
void cutface(float K,vec3 lp,vec3 ln,vec3 a){ vec3 an=abs(ln); vec2 pq=an.y>an.x&&an.y>an.z?lp.xz:an.x>an.z?lp.zy:lp.xy; float g1=nz(pq*.37+dot(ln,lp)*.1).x,g2=nz(pq*1.3+.3).y,g3=nz(pq*.75+.6).z; vec3 rough=vec3(g2,g1,g3)-.5;
 if(K<1.5){ // stone: beds laid one on another, broken off in steps
  float y=lp.y*1.5+g1*1.5+(lp.x+lp.z)*.14,i=floor(y),f=fract(y); vec3 c=floor(lp*1.9+rough*1.6); vec3 fc=cell3(c)-.5; cutCol=a*(.70+.34*h21(vec2(i,2.)))*(.84+.34*step(.5,g2))+.02; cutCol*=1.-.5*smoothstep(.09,.0,min(f,1.-f)); cutCol=mix(cutCol,cutCol*1.7+.05,smoothstep(.012,.0,abs(g3-.5))*.6); cutN=fc*.95+rough*.35; return; }
 if(K<2.5){ bricks(lp,ln,a); return; }
 if(K<3.5){ // mud brick, with the straw still in it
  float r=floor(lp.y/.3); vec2 c=vec2((abs(ln.x)>abs(ln.z)?lp.z:lp.x)/.62+.5*mod(r,2.),lp.y/.3),f=abs(fract(c)-.5); cutCol=a*vec3(.66,.55,.46)*(.72+.5*g1)*(.9+.2*h21(vec2(floor(c.x),r))); cutCol*=1.-.45*max(smoothstep(.44,.49,f.x),smoothstep(.40,.47,f.y)); float st=nz(vec2(lp.x*4.+lp.y*1.3,lp.z*4.-lp.y*.9)).x; cutCol=mix(cutCol,vec3(.78,.58,.28),step(.66,st)*step(.5,g2)); cutN=rough*.9; return; }
 if(K<5.5){ // wood: rings round the heart. The same rings, cut along the grain, are the grain
  float wet=step(4.5,K); vec2 q=lp.xz+(vec2(g1,g3)-.5)*.22; float r=length(q),y=r*7.5+(g1-.5)*1.6,f=fract(y),end=smoothstep(.45,.8,abs(ln.y)); vec3 pale=mix(mix(a,vec3(.70,.44,.21),.68),vec3(.66,.60,.40),wet*.7); float fib=nl(vec2((lp.x-lp.z)*6.,lp.y*.22+floor(y)*.17)).x; cutCol=pale*(.60+.42*smoothstep(.0,.75,f))*(.72+.55*mix(fib,g2,end)); cutCol*=mix(1.,.62,smoothstep(.35,.0,r)); float ray=smoothstep(.02,.0,abs(fract(atan(q.y,q.x)*1.9+g1*.3)-.5)-.012*0.)*step(.12,r)*end; cutCol*=1.-.45*ray; float jag=nl(vec2((lp.x+lp.z)*5.,.3)).y; cutN=mix(vec3((fib-.5)*1.5,0.,(nl(vec2((lp.x-lp.z)*11.,lp.y*.3)).z-.5)*1.5),rough*.5,end); cutRo=mix(.85,.4,wet); cutAo=.8+.2*fib; return; }
 if(K<7.5){ // glass breaks in shells round the blow; ice is laid down winter by winter
  float ice=step(6.5,K); vec3 o=lp-vec3(.6,1.1,.4); float d=length(o+rough*.35),sh=fract(d*3.1+g1*.6); vec3 cl=mix(a,vec3(.42,.82,.98),.62); cutCol=cl*(.50+.62*smoothstep(0.,1.,sh)); float ln_=smoothstep(.07,.0,min(sh,1.-sh)); cutCol=mix(cutCol,vec3(.95,1.,1.),ln_*.55); float y=lp.y*3.1+g1*.5+g3*.15,yk=h21(vec2(floor(y),3.)); vec3 bed=mix(vec3(.36,.66,.86),vec3(.90,.96,1.),yk)*(.80+.25*fract(y))*(.9+.2*g2); bed=mix(bed,vec3(1.),smoothstep(.06,.0,abs(g3-.5))*.35); cutCol=mix(cutCol,bed,ice*.92); cutN=normalize(o+.001)*(sh-.5)*.7+rough*.25; cutRo=mix(.05,.35,ice); cutEm=.22+.4*(1.-abs(dot(ln,normalize(o+.001)))); return; }
 if(K<8.5){ // metal tears bright, with the drag of it showing
  float l=nl(vec2((lp.x+lp.y*.3)*4.5,(lp.z-lp.y*.5)*.4)).x; cutCol=mix(a,vec3(.86,.78,.66),.45)*(.55+.8*l); cutMe=.85; cutRo=.35; cutN=vec3(l-.5,g1-.5,g2-.5)*.7; return; }
 if(K<9.5||K>9.5&&K<10.5){ // bone is a hard rind on a sponge, coral is holes all the way
  float co=step(9.5,K),s=mix(7.,5.,co); vec3 q=lp*s,i=floor(q); vec3 j=(cell3(i)-.5)*.5; float d=length(fract(q)-.5-j),core=mix(smoothstep(.40,.60,nz(lp.xy*.23+lp.z*.17).x+.12),1.,co); float hole=smoothstep(.40,.26,d)*core; cutCol=mix(mix(a,vec3(.95,.84,.66),.4)*(.8+.3*g2),mix(vec3(.30,.12,.09),a*.35,co),hole*.85); cutAo=1.-.6*hole; cutN=rough*.5; return; }
 if(K<11.5){ // salt: little cubes, every face its own way to the light
  vec3 q=lp*7.+rough*.6,i=floor(q),r=cell3(i); vec3 f=abs(fract(q)-.5); cutCol=mix(a,vec3(.97),.72)*(.80+.26*r.x); cutCol*=1.-.28*smoothstep(.42,.5,max(f.x,max(f.y,f.z))); cutN=(r-.5)*.8; cutRo=.25; cutEm=.08; cutCol=mix(cutCol,vec3(.95,.62,.55),smoothstep(.55,.7,g1)*.35); return; }
 if(K<12.5){ // clinker, not yet cold
  vec3 q=lp*2.7,i=floor(q); float d=length(fract(q)-.5-(cell3(i)-.5)*.5),b=smoothstep(.34,.22,d); cutCol=a*.42*(.7+.6*g2)*(1.-.6*b); cutN=rough*1.1; float v=abs(nz(pq*.21+dot(ln,lp)*.07).x-.5)+abs(nz(pq*.8+.4).y-.5)*.22,h=smoothstep(.07,.0,v); cutCol=mix(cutCol,vec3(1.,.28,.05),h); cutEm=h*(1.7+.5*sin(uTime*1.7+lp.x*3.+lp.y*2.)); cutRo=.5; return; }
 if(K<13.5){ // the flesh of a mushroom pulls apart in threads
  float r=length(lp.xz),f=nl(vec2(atan(lp.z,lp.x)*4.,lp.y*.5)).x,h=nl(vec2((lp.x-lp.z)*5.,lp.y*.25)).y; cutCol=mix(a,vec3(.97,.86,.72),.72)*(.72+.45*mix(h,f,.5)); cutCol=mix(cutCol,vec3(.86,.46,.42),smoothstep(.5,.75,g1)*.35); cutN=vec3(h-.5,0.,f-.5)*.9; cutRo=.5; return; }
 // straw, on end and lying down
 { vec2 q=abs(ln.y)>.6?lp.xz*3.1:vec2((lp.x-lp.z)*3.4,lp.y*.9+(lp.x+lp.z)*.6); float s=nl(q).x,t=nl(q*2.3+.3).y; cutCol=mix(a,vec3(.90,.66,.30),.4)*(.40+.95*smoothstep(.3,.7,s))*(.75+.5*t); cutN=vec3(s-.5,.2,t-.5)*1.3; cutAo=.5+.5*smoothstep(.35,.6,s); } }
// the room behind a broken wall. From where the eye comes in it goes on until it meets a wall, a floor or the beams overhead. Gives how far that is, or nothing if this is the wall itself (or the edge of a floor), and then it has drawn that
float room(inout vec3 lp,vec3 rd){ vec3 o=lp-vec3(uRoomB.x,uRoomB.z,uRoomB.y); float H=uRoomB.w-uRoomB.z,st=uFace.y,k=(uRoomA.w-1.)/H; if(o.y<0.||o.y>H) return 0.; float rag=(nz(lp.xz*.5+lp.y*.37).x-.5)*.22; float T=1.+k*o.y; bool rnd=uRoomA.x<1.5;
 float in_=rnd?length(o.xz)-uRoomA.y*T:max(abs(o.x)-uRoomA.y*T,abs(o.z)-uRoomA.z*T); if(in_>rag) return 0.; float yf=mod(o.y,st); const vec3 W1=vec3(.36,.20,.10),W2=vec3(.50,.31,.16);
 if(yf<.13&&o.y>.4){ boards(o.zx+1.,.27,W2*1.1,W1*1.3); cutCol*=1.15; return -1.; } if(yf>st-.24&&o.y<H-.1){ float b=fract(o.x/.78+.5); if(abs(b-.5)<.17){ float r=length(vec2((b-.5)*.78,yf-st+.12)); cutCol=W2*1.25*(.6+.5*fract(r*26.)); return -1.; } }
 float t0=0.; for(int n=0;n<3;n++){ float tw=99.; vec3 nr=vec3(0.); T=1.+k*o.y; if(rnd){ float R=uRoomA.y,kk=R*k*rd.y,A=dot(rd.xz,rd.xz)-kk*kk,B=dot(o.xz,rd.xz)-R*T*kk,C=dot(o.xz,o.xz)-R*R*T*T; tw=(-B+sqrt(max(B*B-A*C,0.)))/max(A,1e-4); vec3 h=o+rd*tw; nr=normalize(vec3(-h.x,0.,-h.z)); } else { for(int i=0;i<2;i++){ float R=i==0?uRoomA.y:uRoomA.z,oo=i==0?o.x:o.z,dd=i==0?rd.x:rd.z,s=dd-sign(dd)*k*R*rd.y>0.&&dd>0.?1.:-1.,t=(s*R*T-oo)/(dd-s*R*k*rd.y); if(t>1e-3&&t<tw){ tw=t; nr=i==0?vec3(-s,0.,0.):vec3(0.,0.,-s); } } }
  float fi=floor(o.y/st),tf=99.; if(rd.y<-1e-3) tf=(fi*st+.13-o.y)/rd.y; else if(rd.y>1e-3) tf=((fi+1.)*st-.13-o.y)/rd.y; if(tf<0.) tf=0.; bool fl=tf<tw; float t=min(tw,tf); vec3 h=o+rd*t; float dist=t0+t;
  if(fl&&n<2){ float up=rd.y>0.?1.:0.,id=fi+up; if(id>.5&&id<floor(H/st+.01)&&nz(h.xz*.17+id*.37).x+.16*nz(h.xz*.9).y>.60){ float go=t+.27/max(abs(rd.y),.05); vec3 p=o+rd*go; float T2=1.+k*p.y; float ins=rnd?length(p.xz)-uRoomA.y*T2:max(abs(p.x)-uRoomA.y*T2,abs(p.z)-uRoomA.z*T2); if(ins<0.&&p.y>0.&&p.y<H){ o=p; t0+=go; continue; } } } // a hole in the boards
  float cor; if(fl){ nr=vec3(0.,rd.y<0.?1.:-1.,0.); boards(h.zx+1.,.27,W2,W1*1.2); if(rd.y>0.){ cutCol*=.55; float b=abs(fract(h.x/.78+.5)-.5); if(b<.17){ cutCol=W1*(.7+.5*nl(vec2(h.x*3.,h.z*.3)).x); cutN=vec3(0.); } } cor=rnd?uRoomA.y*(1.+k*h.y)-length(h.xz):min(uRoomA.y*(1.+k*h.y)-abs(h.x),uRoomA.z*(1.+k*h.y)-abs(h.z)); }
  else { float u=rnd?atan(h.z,h.x)*uRoomA.y:abs(nr.x)>.5?h.z:h.x,yy=mod(h.y,st),pl=nz(vec2(u*.33,h.y*.3)).x+.2*nz(vec2(u,h.y)*1.3).y; vec3 keep=vec3(0.); if(uFace.x>3.5) boards(vec2(u,h.y),.3,W2,W1); else { bricks(vec3(u,h.y,0.),vec3(0.,0.,1.),vec3(.5,.42,.34)); keep=cutN; cutCol=mix(cutCol,vec3(.66,.55,.42)*(.72+.4*pl),smoothstep(.70,.55,pl)); cutN=keep*.0; } if(abs(fract(u/1.35+.3)-.5)<.065||yy>st-.42&&yy<st-.2) cutCol=W1*(.6+.6*nl(vec2(u*4.,h.y*.3)).x); cor=min(yy,st-yy); }
  cutAo=(.30+.70*smoothstep(0.,.7,cor))*exp(-dist*.22); cutCol*=.35+.65*exp(-dist*.28); vec3 nn=nr; lp=h+vec3(uRoomB.x,uRoomB.z,uRoomB.y); cutN=nn; return max(dist,.002); }
 cutCol=vec3(.02); cutN=-rd; return max(t0,.002); }
`;
const SOLID_FS = COMMON + LIGHT + /*glsl*/`
in vec3 vW,vN,vL; in vec4 vS; in vec2 vA; flat in vec4 vP; flat in vec3 vV; in float vD; in vec4 vC; flat in vec4 vK; flat in vec3 vQ;
#ifdef LEAF
in vec2 vUv;
#endif
uniform vec4 uSee;
#ifdef WHOLE
uniform float uKiln;
uniform vec4 uRoomA,uRoomB; uniform vec2 uFace; // what it is made of, how far from floor to floor; and the hollow in the middle of a house
${CUT}
#endif
uniform float uHush; uniform vec3 uHarm;
layout(location=0) out vec4 oC; layout(location=1) out vec4 oN; layout(location=2) out vec4 oV;
#ifdef CAPS
uniform highp sampler3D uVox; uniform vec3 uVoxA,uVoxB; uniform vec2 uDep;
#endif
void main(){ oV=vec4(vV,1.); float uX=2.;
#ifdef CAPS
 // a lump cut on both sides: the eye goes in by one cut and out by another, and never meets its skin. The plain pass sees nothing there. This one asks the shape itself whether it is solid where the eye goes in
 { vec4 e=vec4(0.); for(int i=0;i<4;i++){ if(vK[i]<0.){ if(vC[i]<=vK[i])discard; e[i]=vK[i]/(vK[i]-vC[i]); } else if(vC[i]<0.) uX=min(uX,vK[i]/(vK[i]-vC[i])); } float a=max(max(e.x,e.y),max(e.z,e.w)); if(a<=.001||uX>1.||a>=uX) discard; vec3 q=vQ+(vL-vQ)*a; if(texture(uVox,(q-uVoxA)*uVoxB).r<.42) discard; gl_FragDepth=uDep.x-uDep.y*gl_FragCoord.w/a; }
#else
 if(any(lessThan(vC,vec4(0.)))) discard;
#endif
 
float hol=0.;
#ifdef WHOLE
 if(uKiln>-.5&&uSee.w>1.9){ // a great one is cut open like paper: one clean hole with an inked edge, and flat colour inside
  vec3 e=uSee.xyz-uCam,q=vW-uCam; float L=length(e),t=dot(q,e)/max(L,.01),r=length(q-e*(t/max(L,.01))); if(!gl_FrontFacing&&t<L+9.&&r<.6+max(t,0.)*.75) discard; float a=atan(q.y-e.y*t/L,q.x-e.x*t/L+q.z-e.z*t/L),R=(.45+.42*min(t,7.))*mix(.3,1.,clamp((L-.15-t)/2.4,0.,1.))*(1.+.05*sin(a*5.)+.03*sin(a*11.+1.)); if(t<L-.15){ if(r<R||length(q)<1.9) discard; if(r<R+.035+.016*t) hol=1.; } if(hol<.5&&!gl_FrontFacing) hol=2.; }
 else if(uKiln>-.5&&uSee.w>.5){ // uSee is where you stand: what crowds the eye melts away in front of you
  vec3 e=uSee.xyz-uCam,q=vW-uCam; float L=length(e),t=dot(q,e)/max(L,.01),tt=uSee.w>1.5?min(t,7.)*1.55:t; if(t<L-.7){ if(!gl_FrontFacing&&vC.x>1e5&&t<3.) discard; float pr=1.5*smoothstep(3.2,1.6,L); /* the eye is pressed against something */ float r=length(q-e*(t/max(L,.01))); float k=max(smoothstep(.35+tt*.34,.1+tt*.22,r),smoothstep((uSee.w>1.1&&uSee.w<1.5?4.6:2.5)+pr,(uSee.w>1.1&&uSee.w<1.5?2.7:1.3)+pr,length(q))); if(k>.02){ /* cut out clean, with a brush: a ragged round hole and a dark line along it */ float a=atan(q.y-e.y*t/L,q.x-e.x*t/L+q.z-e.z*t/L); k+=.07*sin(a*5.+1.)+.045*sin(a*11.); if(k>.5) discard; float w=fwidth(k); if(k>.5-max(.09,w*2.2)) hol=1.; } } }
#endif
#ifdef CLOTH
 { float d=length(vW-uCam),k=smoothstep(2.1,.9,d); if(k>.02&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<k) discard; } // a cloak that sweeps past the eye
#endif
 vec3 n=normalize(vN),V=normalize(uCam-vW); float row=(floor(vP.x)+.5)/${ROWS}.;
 int s=0,s2=-1; float m=vS.x,m2=-9.; if(vS.y>m){m2=m;s2=s;m=vS.y;s=1;}else{m2=vS.y;s2=1;} if(vS.z>m){m2=m;s2=s;m=vS.z;s=2;}else if(vS.z>m2){m2=vS.z;s2=2;} if(vS.w>m){m2=m;s2=s;m=vS.w;s=3;}else if(vS.w>m2){m2=vS.w;s2=3;}
 // where two colours meet: how far off the seam is, in metres, with the wander of a hand in it
 float mg=m-m2,mpx=length(fwidth(vL)),seam=fwidth(mg); seam=seam>1e-5?mg*mpx/seam:9.;
#ifdef LEAF
 vec2 q=vUv*2.-1.; float leaf=length(q*vec2(1.,1.)); float an=atan(q.y,q.x); if(leaf>.62+.36*abs(sin(an*2.5+vL.x*3.))) discard; 
#endif
 gM=texture(uPal,vec2((float(s)+4.5)/8.,row)); float sln=0.; vec3 alb2=vec3(0.); if(seam<.12){
#ifdef WHOLE
  float wo=uKiln>-.5&&uKiln<.5?.05:.007,wq=uKiln>-.5&&uKiln<.5?.45:3.1;
#else
  float wo=.007,wq=3.1;
#endif
  if(gM.y>1.5&&gM.y<2.5) wo*=.22; // a lip is drawn with a finer brush
  vec4 q=nz(vL.xy*wq+vL.z*wq*.7); seam+=(q.x-.5+.5*(q.w-.5))*wo*smoothstep(mpx*.5,mpx*3.,wo); if(seam<0.){int t=s;s=s2;s2=t;seam=-seam;} vec4 o2=texture(uPal,vec2((float(s2)+.5)/8.,row)); alb2=o2.rgb; float lw=wo*(.25+.75*q.y); sln=smoothstep(lw+mpx*.8,lw-mpx*.2,seam)*min(1.,lw*2.5/mpx)*step(o2.a,.6); }
 vec4 pal=texture(uPal,vec2((float(s)+.5)/8.,row)); vec3 alb=pal.rgb; if(sln>0.||seam<mpx){ if(pal.a>.6)sln=0.; else { sln*=smoothstep(.03,.2,distance(alb,alb2)); alb=mix(mix(alb,alb2,.5),alb,smoothstep(0.,.75*mpx,seam)); alb=mix(alb,min(alb,alb2)*vec3(.34,.27,.30),sln*.8); } } float code=pal.a, metal=0., emi=0.; if(code>.6)emi=(code-.6)*10.; else metal=clamp(code*2.,0.,1.);
 float dis=vP.w; // dissolve
 if(dis<-1.5){ /* your wolf gets a window cut in it, the shape of you, with an inked edge. The rest of it stays a wolf. Whoever else stands there opens the same way, wider */ vec3 e=uSee.xyz-uCam,q=vW-uCam; float L=max(length(e),.01),t=dot(q,e)/L; vec3 o=q-e*(t/L); float a=atan(o.y,o.x+o.z); o.y*=.55; float man=step(dis,-3.5),k=smoothstep(0.,.45,-dis-2.-2.*man),wv=1.+.06*sin(a*5.+1.)+.035*sin(a*11.),r=length(o),R=mix(.82,1.25,man)*wv*k*clamp(t/L,0.,1.),z=length(q)*wv/mix(1.,1.4,man); dis=0.; if(t<L+.35){ if(r<R||z<1.7*k) discard; if(r<R+.014*t+.012||z<1.7*k+.05) alb=vec3(.03,.02,.03); } }
 if(dis<-.02){ /* what stands in your eye's way goes from the inside out, till there is only the line round it */ float rm=1.-abs(dot(n,V)),q=-dis*1.05,ed=fwidth(rm)*1.2+.02; if(rm<mix(-.2,.70,q)-ed) discard; float k=smoothstep(.25,.7,-dis); alb=mix(alb,vec3(.05,.03,.045),k); metal*=1.-k; } else
 if(dis<0.||dis>0.&&vD<4.4){ if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<abs(dis))discard; } // stepping out of your eye's way: no fire
 else if(dis>0.){float k=nz(vL.xy*.9+vL.z*.7).x; if(k<dis)discard; if(k<dis+.05){oC=vec4(vec3(3.2,1.7,.5),0.);oN=vec4(n,vD);return;}}
 bool inside=!gl_FrontFacing;
#ifdef CLOTH
 if(inside){n=-n;alb*=.62;} inside=false;
#endif
#ifdef LEAF
 if(dot(n,V)<-.3)n=normalize(n+V*.6); inside=false;
#endif
#ifdef WHOLE
 if(inside&&uKiln>-.5){ // a cut face: molten in porcelain, bright grain in stone and wood
  float g=nz(vL.xz*2.3+vL.y*1.7).x; float hot=vP.y; vec3 core=mix(vec3(.16,.055,.03),mix(vec3(1.5,.32,.05),vec3(4.2,2.3,.8),smoothstep(.3,.95,hot+g*.25-.1)),smoothstep(.02,.3,hot+(g-.45)*.35));
  if(uKiln<.5&&hot<.98){ // stone and wood are solid: where the eye goes in through the cut, that is where the face of it is
   vec4 u4=mix(vec4(0.),vK/(vK-vC),vec4(lessThan(vK,vec4(0.)))); float u=max(max(u4.x,u4.y),max(u4.z,u4.w)); if(u>.001&&u<=1.){ vec3 ray=vW-uCam,cp=uCam+ray*u,lp=vQ+(vL-vQ)*u,cn=normalize(cross(dFdx(cp),dFdy(cp))),ln=normalize(cross(dFdx(lp),dFdy(lp))); if(dot(cn,V)<0.)cn=-cn; vec4 p0=texture(uPal,vec2(.5/8.,row)); vec3 a0=p0.a>.6?alb*.4:p0.rgb; cutCol=a0; cutN=vec3(0.); cutRo=.9; cutEm=0.; cutMe=0.; cutAo=.95; float fl=.6;
    if(uRoomA.x>.5){ float L=length(vL-vQ),t=room(lp,(vL-vQ)/L); if(t>0.){ if(u+t/L>uX)discard; u=min(u+t/L,1.); cp=uCam+ray*u; cn=cutN; cutN=vec3(0.); fl=.3; } else if(t>-.5) cutface(uFace.x,lp,ln,a0); } else cutface(uFace.x,lp,ln,a0);
    cn=normalize(cn+cutN); if(dot(cn,V)<0.)cn=normalize(cn-V*dot(cn,V)*1.2); gM=vec4(cutRo,0.,0.,0.); vec3 c=shade(cp,cn,cutCol,cutAo,cutMe,V,vD*u); c+=cutCol*cutEm; float gl=uFace.x>5.5&&uFace.x<7.5?0.:1.; c=mix(c,vec3(1.7,.42,.08)*(.4+g),smoothstep(.35,1.,hot+(g-.5)*.5)*.8*gl); oC=vec4(c,fl); oN=vec4(cn,vD*u); return; } }
  if(uKiln<.5) core=mix(alb*.85*(uSkyC+.35*uSunC)*(.8+.4*g),core,smoothstep(.12,.55,hot)*.95); 
  oC=vec4(core,.25); oN=vec4(-n,vD); return; }
 if(inside)n=-n;
 if(uFace.x>7.5&&uFace.x<8.5&&vP.x>-1.){ vec4 b=clamp(vC*1e-6-1.,0.,1.)*vec4(equal(vK,vec4(1.))); float k=max(max(b.x,b.y),max(b.z,b.w)); if(k>.001){ float l=nl(vec2((vL.x+vL.y*.6)*3.1,(vL.z-vL.y*.4)*.5)).x,m=nz(vL.xy*.7+vL.z*.4).y; alb=mix(alb,alb*1.25+vec3(.06,.055,.04),k*smoothstep(.5,.62,l)*.5); alb*=1.-.4*smoothstep(.0,.3,k)*smoothstep(.7,.35,k)-.08*k*smoothstep(.55,.4,m); } } // beaten metal: bright where it was scraped, dark in the crease
 if(uRoomA.x>.5&&vK.x!=1.&&vL.y<uRoomB.z-.03){ vec3 ln=normalize(cross(dFdx(vL),dFdy(vL))); if(abs(ln.y)>.9){ cutface(uFace.x,vL,ln,alb); alb=cutCol*.8; } } // the underside of a house, once it lies on its side
 { float e=min(min(vC.x,vC.y),min(vC.z,vC.w)); if(e<.05&&uKiln>-.5&&vP.y>.02){ alb=mix(alb,vec3(.05,.03,.03),smoothstep(.05,.0,e)*.8); emi+=0.; } }
#endif
 if(uHush>.5&&emi>0.){ vec4 hk=texture(uMark,vW.xz*uMarkB.z+.5); emi*=1.-.94*clamp(hk.a*1.4,0.,1.); emi=max(emi,.02); }
 gM=texture(uPal,vec2((float(s)+4.5)/8.,row)); float grn=nz(vL.xy*.55+vL.zz*.35).x; alb*=.9+.2*grn; if(gM.y>1.5&&gM.y<2.5) alb*=mix(vec3(1.),vec3(1.06,.74,.68),smoothstep(.05,.6,vA.y)*.75); else alb=mix(alb,alb*1.35+.03,vA.y*.55*(1.-emi*.2));

#ifdef WHOLE
 if(uKiln<.5){ float fs=uFrost*smoothstep(.55,.72,n.y+(grn-.5)*.35); alb=mix(alb,vec3(.8,.88,1.),fs*.92); alb*=1.-uWet*.26; metal=max(metal,uWet*.12); gM.x=mix(gM.x,.3,uWet*.6*smoothstep(-.2,.7,n.y)); }
#endif
 gQ=vL; if(emi<=0.) alb=worn(alb,vL,vA.x,vA.y,vD); vec3 c=shade(vW,emi>0.?n:grain(n,vW,vL,vD),alb,vA.x,metal,V,vD);
#ifdef WHOLE
 float fig=step(.5,abs(uKiln));
#else
 float fig=1.;
#endif
 if(fig>.5&&emi<=0.){ float e=1.-max(dot(n,V),0.),sk=gM.y>1.5&&gM.y<2.5?.45:1.; c=max(c,(alb+.012)*(uSkyC*.52+.055)); c+=sk*(uSkyC*.66+uSunC*.55*smoothstep(-.7,.45,dot(n,uSun)))*smoothstep(.38,.88,e)*(.17+alb*.6)*smoothstep(-.5,.4,n.y); c+=(alb*.75+.10)*uSunC*1.15*smoothstep(.56,.66,e)*smoothstep(.02,.30,dot(n,uSun))*smoothstep(-.35,.45,dot(-V,uSun)); } // people stand out from the land they stand on
 if(emi>0.) c=alb*emi*(1.05+.15*sin(uTime*3.+vL.y*4.));
#ifdef WHOLE
 { float e=min(min(vC.x,vC.y),min(vC.z,vC.w)); if(e<.022&&uKiln>-.5) c+=vec3(3.,1.1,.25)*vP.y*vP.y*smoothstep(.022,.0,e); }
#endif
 if(vP.z>1.5){ // about to strike: lit along the edge, gold if it can be turned aside, red if it cannot
  float rd=step(3.5,vP.z),k=fract(vP.z),e=1.-max(dot(n,V),0.); vec3 tc=mix(vec3(2.5,1.55,.42),pow(uHarm,vec3(2.2))*3.+vec3(.12,.03,.02),rd); float far=smoothstep(5.,22.,vD)*.22; float w=smoothstep(mix(.80,.52,k)-far,mix(.98,.82,k)-far,e); c=mix(c,c*.72,k*.4)+tc*(w*(.65+1.1*k)+.055*k+.03); }
 if(vP.z<-.25&&vP.z>-.5) c*=.78; /* somebody else is about to strike: the rest step back into the shade */ else if(vP.z<-.01&&vP.z>-.5){ float e=1.-max(dot(n,V),0.); c=mix(c,vec3(3.4,.16,.3),smoothstep(.5,.8,e)*min(-vP.z*5.,.92)); } // you: one red edge that nothing else wears, so that an enemy is an enemy in any light
 if(vP.z<-.5){ float e=1.-max(dot(n,V),0.); c=mix(c,vec3(2.1,1.75,1.15),smoothstep(.66,.84,e)*.85); } // the one you hold in your eye
 float fl=vP.z>1.5?0.:clamp(vP.z,0.,1.); { float rm=1.-max(dot(n,V),0.); float w=smoothstep(.78,.9,fl); c=mix(c,vec3(3.2,3.0,2.7),w*.82); c+=vec3(2.6,2.2,1.6)*smoothstep(.62,.86,rm)*fl*(1.-w)*.8; }
 float under=smoothstep(uWater+.05,uWater-.3,vW.y); c=mix(c,uFogC*.5,under*.6);
 if(hol>1.5) c=uFogC*.5+vec3(.07,.055,.045); else if(hol>.5) c=vec3(.03,.02,.03);
 oC=vec4(c,emi>0.?.25:1.); oN=vec4(n,vD); }`;
const SOLID_B = solidB(COMMON, ROWS);
const DEPTH_FS = /*glsl*/`precision highp float; in vec4 vC; flat in vec4 vP;
#ifdef LEAF
in vec2 vUv;
#endif
void main(){ if(any(lessThan(vC,vec4(0.))))discard;
#ifdef LEAF
 if(length(vUv*2.-1.)>.8)discard;
#endif
}`;

const pick = (...k) => Object.fromEntries(k.map(n => [n, G[n]]));
const uni = () => { const { _light, ...u } = G; return u; }; export const LU = uni;
// how solid a shape is, room by room: a box of numbers made from its plain mesh the first time one of its lumps is cut twice
const VOX = new WeakMap();
export function voxOf(g) { let o = VOX.get(g); if (o) return o; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, P = g.attributes.position.array, I = g.index.array, L = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z), h = L / 42, D = ['x', 'y', 'z'].map(k => Math.max(3, Math.ceil((b.max[k] - b.min[k]) / h) + 2)), [nx, ny, nz] = D, x0 = b.min.x - h, y0 = b.min.y - h, z0 = b.min.z - h, cr = Array.from({ length: nx * nz }, () => []);
  for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, c = I[i + 1] * 3, d = I[i + 2] * 3, ax = (P[a] - x0) / h - 0.5, az = (P[a + 2] - z0) / h - 0.5013, bx = (P[c] - x0) / h - 0.5, bz = (P[c + 2] - z0) / h - 0.5013, cx = (P[d] - x0) / h - 0.5, cz = (P[d + 2] - z0) / h - 0.5013, q = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(q) < 1e-9) continue; for (let z = Math.max(0, Math.ceil(Math.min(az, bz, cz))); z <= Math.min(nz - 1, Math.max(az, bz, cz)); z++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(nx - 1, Math.max(ax, bx, cx)); x++) { const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / q, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / q; if (u < 0 || v < 0 || u + v >= 1) continue; cr[x + nx * z].push((P[a + 1] + (P[c + 1] - P[a + 1]) * u + (P[d + 1] - P[a + 1]) * v - y0) / h - 0.5); } }
  const data = new Uint8Array(nx * ny * nz); for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const l = cr[x + nx * z].sort((a, b) => a - b); for (let k = 0; k + 1 < l.length; k += 2) for (let y = Math.max(0, Math.floor(l[k])); y <= Math.min(ny - 1, Math.ceil(l[k + 1])); y++) { const f = Math.min(1, Math.max(0, y - l[k] + 0.5)) * Math.min(1, Math.max(0, l[k + 1] - y + 0.5)), j = x + nx * (y + ny * z); data[j] = Math.max(data[j], f * 255); } }
  const t = new THREE.Data3DTexture(data, nx, ny, nz); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; VOX.set(g, o = { t, a: v3(x0, y0, z0), b: v3(1 / (nx * h), 1 / (ny * h), 1 / (nz * h)) }); return o; }
export function solidMat({ inst = true, cloth = false, leaf = false, kiln = 1, row = 0, face = 1, room = null, vox = null, sewn = false, still = false } = {}) {
  const defines = {}; if (inst) defines.INST = 1; if (inst || sewn || still && !cloth) defines.WHOLE = 1; if (sewn) defines.SEWN = 1; if (still) defines.STILL = 1; if (cloth) defines.CLOTH = 1; if (leaf) defines.LEAF = 1; if (vox) defines.CAPS = 1;
  const uniforms = { ...LU(), uKiln: { value: kiln }, uFace: { value: new THREE.Vector2(face, room?.[8] ?? 2.5) }, uRoomA: { value: new THREE.Vector4(room?.[0] ?? 0, room?.[1] ?? 0, room?.[2] ?? 0, room?.[3] ?? 1) }, uRoomB: { value: new THREE.Vector4(room?.[4] ?? 0, room?.[5] ?? 0, room?.[6] ?? 0, room?.[7] ?? 1) }, uP: { value: new THREE.Vector4(row, 0, 0, 0) } }; if (vox) Object.assign(uniforms, { uVox: { value: vox.t }, uVoxA: { value: vox.a }, uVoxB: { value: vox.b } });
  const m = lean(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SOLID_VS, fragmentShader: SOLID_FS, uniforms, defines, side: vox ? THREE.BackSide : THREE.DoubleSide }), SOLID_B);
  m.depth = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SOLID_VS, fragmentShader: DEPTH_FS, uniforms, defines, side: THREE.DoubleSide, colorWrite: false }); return m;
}

// ---------- palettes: each row is a 4-colour scheme. alpha <=.5 metalness, >.6 glow
const palData = new Float32Array(8 * ROWS * 4); let palNext = 0; const palIdx = {};
export const palTex = new THREE.DataTexture(palData, 8, ROWS, THREE.RGBAFormat, THREE.FloatType); palTex.needsUpdate = true; G.uPal.value = palTex;
const KIND = { plain: [0.75, 0, 0, 0], cloth: [0.92, 1, 0.8, 0.35], skin: [0.74, 2, 0.3, 0.06], porc: [0.26, 3, 0.35, 0], stone: [0.93, 4, 0.9, 0], wood: [0.72, 5, 0.9, 0], metal: [0.32, 6, 0.8, 0], fur: [0.85, 7, 1, 0.35], lock: [0.85, 7.25, 1, 0.35], furZ: [0.86, 7.42, 1, 0.3], furX: [0.86, 7.44, 1, 0.3], furY: [0.86, 7.46, 1, 0.3], furT: [0.86, 7.48, 1, 0.35], moss: [0.95, 7.492, 1, 0.1], hide: [0.55, 8, 0.8, 0.05], leaf: [0.6, 9, 0, 0] };
// what each colour row is made of, by its name. Anything with a metal code is metal, whatever the name says.
const MADE = [[/^(t_leaf|th_leaf|tilel_|cFlow|kbloom)/, 'leaf leaf leaf leaf'], [/^(t_stone|t_mound|t_herd|th_crust|th_mound|tilep_|cStoneR|cFireR|cForgeR|gr\d|mkEarth|gRock|cPotR)/, 'stone stone stone stone'], [/^(t_wood|t_rope|th_bark|th_cart|th_boat|th_hull|cWoodR|cGoods|cWag|cBark|gBoard|lullD|cTusk)/, 'wood cloth wood cloth'],
  [/^(cHide|cYurtR|cBedR|cCotR|cSackR|ban\d|awn\d|ru\d|canopy|gMatR|t_banner|t_maskp)/, 'cloth cloth wood cloth'], [/^(kin|t_small|dollwolf|wolf|lull|white_doe|gWolfR)/, 'fur fur hide fur'], [/^m[E\d]+b$/, 'cloth metal hide hide'], [/^m[E\d]+c$/, 'cloth metal cloth cloth'], [/^m[E\d]+s$/, 'porc metal hide cloth'],
  [/^(husk|huskElite|gunner|lancer|bul|cantor|cantorB|kite|kiteEye|podP|pod|car|white|ally|ghost|bell|urn|el\d)/, 'porc metal hide cloth'], [/^gh\d/, 'porc metal porc porc'], [/^(th_glass|th_ice)/, 'porc porc porc porc'], [/^(t_jar|cGlass)/, 'porc metal porc porc']];
export const madeOf = (n) => { for (const [re, l] of MADE) if (re.test(n)) return l.split(' '); return null; };
export function palette(name, cols, made) { // cols: [hex | [hex, code]]
  let r = palIdx[name]; if (r === undefined) { r = palIdx[name] = palNext < ROWS ? palNext : ROWS - 128 + palNext % 128; palNext++; } /* full: the oldest of the last 128 gives up its row. A wrong colour somewhere is better than no field */
  const mk = made ? made.split(' ') : madeOf(name); cols.forEach((c, i) => { const [h, a] = Array.isArray(c) ? c : [c, 0]; const k = hex(h), o = (r * 8 + i) * 4; if (a <= 0.02) { const m = Math.max(k.r, k.g, k.b); if (m > 0.58) k.multiplyScalar((0.58 + (m - 0.58) * 0.42) / m); } palData[o] = k.r; palData[o + 1] = k.g; palData[o + 2] = k.b; palData[o + 3] = a; const K = KIND[a > 0.02 && a <= 0.6 ? 'metal' : mk?.[i]] || KIND.plain; palData.set(K, o + 16); }); palTex.needsUpdate = true; return r;
}
export const pal = (n) => { const r = palIdx[n]; if (r === undefined) throw new Error('no palette ' + n); return r; };

// how soon a shape may be drawn plainer. The eye is where the picture is taken from
// the near shadow map as last drawn. A shadow falls straight down the light, so what stands wholly inside it is never looked up in the far one
export const NEAR = { m: new Float32Array(16), r: 22, on: 0 };
export const LOD = { k: 1, own: 1, x: 0, y: 0, z: 0, f: 1 }; // f: how much a long lens brings things nearer, squared
const STRIDE = 28; // a clip plane is kept as two numbers, so a piece may have four of them
const fold = (a, o, p) => { if (!p) { a[o] = 8390656; a[o + 1] = 1e6; return; } let x = p[0], y = p[1], z = p[2]; const l = Math.sqrt(x * x + y * y + z * z) || 1, k = 1 / (Math.abs(x) + Math.abs(y) + Math.abs(z) || 1); x *= k; y *= k; if (z < 0) { const u = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), v = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = u; y = v; } a[o] = Math.round((x + 1) * 2047.5) * 4096 + Math.round((y + 1) * 2047.5); a[o + 1] = p[3] / l; };
// The same shape with fewer faces: corners that share a small box become the one nearest their middle. Only the list of faces is new, the corners are shared.
// sides: keep the two faces of a thin thing apart, or it would lose its thickness
const SLIM = new WeakMap();
let sN = 0, sH = 0, sBox, sKey, sVal, sS, sOut = new Uint32Array(0); // room to work in, kept from one shape to the next
export function slim(geo, cell, sides) { const p = geo.attributes.position.array, n = geo.attributes.normal.array, N = geo.attributes.position.count, ix = geo.index.array, L = ix.length; if (N > sN) { sN = Math.ceil(N * 1.3); sH = 1024; while (sH < sN * 4) sH *= 2; sBox = new Int32Array(sN); sKey = new Float64Array(sH); sVal = new Int32Array(sH); sS = new Float64Array(sN * 6); } if (L > sOut.length) sOut = new Uint32Array(Math.ceil(L * 1.3)); const box = sBox, S = sS, K = sKey, V = sVal, mask = (2 << 31 - Math.clz32(N * 2)) - 1; let nb = 0; V.fill(0, 0, mask + 1);
  for (let i = 0; i < N; i++) { const a = i * 3, px = p[a], py = p[a + 1], pz = p[a + 2], cx = Math.floor(px / cell) + 4096, cy = Math.floor(py / cell) + 4096, cz = Math.floor(pz / cell) + 4096; let f = 0; if (sides) { const x = n[a], y = n[a + 1], z = n[a + 2], X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z); f = X > Y && X > Z ? (x > 0 ? 0 : 1) : Y > Z ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5; } const k = ((cx * 8192 + cy) * 8192 + cz) * 6 + f; let h = Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663) ^ Math.imul(cz, 83492791) ^ Math.imul(f, 40503); h = (h ^ h >>> 15) & mask; let b = 0; while ((b = V[h]) !== 0 && K[h] !== k) h = h + 1 & mask; if (b === 0) { b = V[h] = ++nb; K[h] = k; const q = (b - 1) * 6; S[q] = S[q + 1] = S[q + 2] = S[q + 3] = S[q + 5] = 0; S[q + 4] = 1e9; } b--; box[i] = b; b *= 6; S[b] += px; S[b + 1] += py; S[b + 2] += pz; S[b + 3]++; }
  for (let i = 0; i < N; i++) { const a = i * 3, b = box[i] * 6, w = S[b + 3], x = p[a] - S[b] / w, y = p[a + 1] - S[b + 1] / w, z = p[a + 2] - S[b + 2] / w, d = x * x + y * y + z * z; if (d < S[b + 4]) { S[b + 4] = d; S[b + 5] = i; } } const out = sOut; let m = 0; for (let i = 0; i < L; i += 3) { const a = box[ix[i]], b = box[ix[i + 1]], c = box[ix[i + 2]]; if (a !== b && b !== c && a !== c) { out[m] = S[a * 6 + 5]; out[m + 1] = S[b * 6 + 5]; out[m + 2] = S[c * 6 + 5]; m += 3; } }
  return m > 30 && m < L * 0.75 ? new THREE.BufferAttribute(N > 65535 ? new Uint32Array(out.subarray(0, m)) : new Uint16Array(out.subarray(0, m)), 1) : geo.index; }
// the same, kept: who asks for a shape at a fineness it was already cut to gets it back. null: it would hardly be plainer
const CUTS = new WeakMap(); export function plain(geo, cell) { let m = CUTS.get(geo); if (!m) CUTS.set(geo, m = new Map()); const k = Math.round(cell * 1e4); if (m.has(k)) return m.get(k); const a = geo.attributes.luv || geo.index.count < 900 ? geo.index : slim(geo, cell, 1), v = a === geo.index ? null : a; m.set(k, v); return v; }
// work on shapes that can wait: one piece a frame
export const later = (gfx, f) => { (gfx.slims ||= []).push({ mesh: { parent: 1 }, slim: f }); };
const LOOK = { sphere: new THREE.Sphere(), fr: new THREE.Frustum() };
// what of a list goes to the card: always one stretch from its start, noted in the same place every time
const same = () => {}; export const solo = (b) => { b.updateRanges = [{ start: 0, count: 0 }]; b.clearUpdateRanges = same; return b; };
export class Batch {
  constructor(gfx, geo, cap, mat, shadow = true, dark = geo) { // dark: the plainer shape that throws the shadow
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    this.mat = mat; this.gfx = gfx; this.of = null; this.fd = 7; this.pn = 0; this.pc = new Float32Array(0); this.o = geo.boundingSphere?.center || v3(); this._alloc(cap); this.n = 0;
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = this.mesh.matrixAutoUpdate = this.mesh.matrixWorldAutoUpdate = false; gfx.scene.add(this.mesh); if (shadow) { this.sg = new THREE.InstancedBufferGeometry(); this.sg.index = dark.index; for (const k in dark.attributes) this.sg.setAttribute(k, dark.attributes[k]); this._shbuf(); this.sh = new THREE.Mesh(this.sg, mat.depth); this.sh.frustumCulled = this.sh.matrixAutoUpdate = this.sh.matrixWorldAutoUpdate = false; gfx.shadowScene.add(this.sh); this.sh.batch = this; if (dark !== geo && dark.index?.count > 1200 && !dark.attributes.luv) this.dk = [dark, undefined, 0]; /* and for the wide map, where a dot is a hand across, a plainer one still */ } this.rad = geo.boundingSphere ? geo.boundingSphere.radius : 1e3; this.mesh.batch = this; if (shadow && dark === geo && !geo.attributes.luv && geo.index?.count > 4500) { this.src = geo; (gfx.slims ||= []).push(this); } this.end();
  }
  // a shape that came with no plain twin is given one, a shape a frame
  slim() { let s = SLIM.get(this.src); const A = this.arr, g = this.of && this.n > 24 ? Math.hypot(A[0], A[4], A[8]) || 1 : 0; /* feathers, a hundred to a cape: made big and worn small */ if (g) this.fd = 7 / g; if (!s) SLIM.set(this.src, s = g ? [slim(this.src, 0.03 / g), slim(this.src, 0.016 / g, 1)] : [slim(this.src, Math.min(0.03, this.rad * 0.15)), slim(this.src, Math.min(0.02, this.rad * 0.12), 1)]); this.i0 = this.geo.index; this.i1 = s[1]; if (this.sg) this.sg.setIndex(s[0]); }
  // just before it is drawn: is any of it in view, and is all of it far enough off for the plain one?
  look(fr, cam) { const n = this.n; if (!n || n > 12 && !this.of) return; /* a cape of a hundred feathers: every eighth is asked */ const a = this.arr, { x: ox, y: oy, z: oz } = this.o, by = n > 12 ? STRIDE * 8 : STRIDE; let seen = n > 12, far = true; for (let q = 0; q < n * STRIDE; q += by) { const g = Math.sqrt(Math.max(a[q] ** 2 + a[q + 4] ** 2 + a[q + 8] ** 2, a[q + 1] ** 2 + a[q + 5] ** 2 + a[q + 9] ** 2, a[q + 2] ** 2 + a[q + 6] ** 2 + a[q + 10] ** 2)), s = LOOK.sphere, c = s.center; c.set(a[q] * ox + a[q + 1] * oy + a[q + 2] * oz + a[q + 3], a[q + 4] * ox + a[q + 5] * oy + a[q + 6] * oz + a[q + 7], a[q + 8] * ox + a[q + 9] * oy + a[q + 10] * oz + a[q + 11]); s.radius = this.rad * g * 1.02 + 0.02; if (!seen && fr.intersectsSphere(s)) seen = true; const d = this.fd * g * LOD.k; if (this.i1 && c.distanceToSquared(cam) < d * d) far = false; } this.mesh.visible = seen; if (this.i1) { const i = far ? this.i1 : this.i0; if (this.geo.index !== i) this.geo.setIndex(i); } }
  _alloc(cap) { const old = this.arr; this.cap = cap; this.arr = new Float32Array(cap * STRIDE); if (old) this.arr.set(old); if (this.buf) this.geo.dispose(); this.buf = solo(new THREE.InstancedInterleavedBuffer(this.arr, STRIDE, 1)); this.buf.setUsage(THREE.DynamicDrawUsage); ['iM0', 'iM1', 'iM2', 'iP', 'iC0', 'iC1', 'iV'].forEach((k, i) => this.geo.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4))); }
  _shbuf(n = 0) { this.sa = new Float32Array(Math.max(Math.ceil(n * 1.4), this.cap) * STRIDE); if (this.sb) this.sg.dispose(); this.sb = solo(new THREE.InstancedInterleavedBuffer(this.sa, STRIDE, 1)); this.sb.setUsage(THREE.DynamicDrawUsage); ['iM0', 'iM1', 'iM2', 'iP', 'iC0', 'iC1', 'iV'].forEach((k, i) => this.sg.setAttribute(k, new THREE.InterleavedBufferAttribute(this.sb, 4, i * 4))); }
  // only what the light can see from here casts into this map
  // `kin` are the lists that throw the same shape: near, far and the ones that never move. They go in one call
  cast(m, ext, cut = 0) { const K = this.kin; let N_ = this.n; if (K) for (const b of K) N_ += b.n; if (!N_) { this.sh.visible = false; return; } if (this.sa.length < N_ * STRIDE) this._shbuf(N_); const s = this.sa; let k = this._cast(this, m, ext, cut, s, 0); if (K) for (const b of K) if (b.n) k = this._cast(b, m, ext, cut, s, k); this.sg.instanceCount = k; this.sh.visible = k > 0; if (k) { const D = this.dk; if (D && D[1] === undefined && !D[2]) { D[2] = 1; const g = Math.hypot(this.arr[0], this.arr[4], this.arr[8]) || 1; later(this.gfx, () => { D[1] = plain(D[0], 0.13 / g); }); } if (D?.[1]) { const i = ext > 30 ? D[1] : D[0].index; if (this.sg.index !== i) this.sg.setIndex(i); } this.sb.updateRanges[0].count = k * STRIDE; this.sb.needsUpdate = true; } }
  _cast(b, m, ext, cut, s, k) { const N = ext > 30 && NEAR.on ? NEAR.m : null, a = b.arr, n = b.n, rad = this.rad, { x: ox, y: oy, z: oz } = this.o, m0 = m[0], m4 = m[4], m8 = m[8], m12 = m[12], m1 = m[1], m5 = m[5], m9 = m[9], m13 = m[13]; for (let i = 0, q = 0; i < n; i++, q += STRIDE) { const a0 = a[q], a1 = a[q + 1], a2 = a[q + 2], a4 = a[q + 4], a5 = a[q + 5], a6 = a[q + 6], a8 = a[q + 8], a9 = a[q + 9], a10 = a[q + 10]; const g = Math.max(Math.abs(a0) + Math.abs(a4) + Math.abs(a8), Math.abs(a1) + Math.abs(a5) + Math.abs(a9), Math.abs(a2) + Math.abs(a6) + Math.abs(a10)), r = rad * g; if (r < cut) continue; const R = r + ext + 1, x = a0 * ox + a1 * oy + a2 * oz + a[q + 3], y = a4 * ox + a5 * oy + a6 * oz + a[q + 7], z = a8 * ox + a9 * oy + a10 * oz + a[q + 11]; if (Math.abs(m0 * x + m4 * y + m8 * z + m12) > R || Math.abs(m1 * x + m5 * y + m9 * z + m13) > R) continue; if (N && Math.abs(N[0] * x + N[4] * y + N[8] * z + N[12]) < NEAR.r - r && Math.abs(N[1] * x + N[5] * y + N[9] * z + N[13]) < NEAR.r - r) continue; const o = k++ * STRIDE; for (let j = 0; j < 24; j++) s[o + j] = a[q + j]; s[o + 27] = a[q + 27]; } return k; }
  begin() { this.n = 0; }
  push(e, row, heat = 0, flash = 0, dis = 0, c0 = null, c1 = null, c2 = null, c3 = null) { if (!c0) { c0 = c1; c1 = null; } if (BARE.on && !this.rest) { const x = e[12] - LOD.x, y = e[13] - LOD.y, z = e[14] - LOD.z, r = this.rad * 64; /* smaller than a few dots: not worth its corners */ if ((e[0] * e[0] + e[1] * e[1] + e[2] * e[2]) * r * r < (x * x + y * y + z * z) * LOD.f) return; } if (this.n >= this.cap) this._alloc(this.cap * 2); const a = this.arr; let o = this.n++ * STRIDE;
    a[o] = e[0]; a[o + 1] = e[4]; a[o + 2] = e[8]; a[o + 3] = e[12]; a[o + 4] = e[1]; a[o + 5] = e[5]; a[o + 6] = e[9]; a[o + 7] = e[13]; a[o + 8] = e[2]; a[o + 9] = e[6]; a[o + 10] = e[10]; a[o + 11] = e[14];
    a[o + 12] = row; a[o + 13] = heat; a[o + 14] = flash; a[o + 15] = dis; if (c0) { fold(a, o + 16, c0); fold(a, o + 18, c1); fold(a, o + 20, c2); fold(a, o + 22, c3); } else a[o + 17] = 1e6; a[o + 24] = 0; a[o + 25] = 0; a[o + 26] = 0; a[o + 27] = c0 ? (c0[4] ? 1 : 0) + (c1?.[4] ? 2 : 0) + (c2?.[4] ? 4 : 0) + (c3?.[4] ? 8 : 0) : 0; }
  // how far each piece moved since the last picture. Lists shift when things come and go, so look a little to each side
  _vel() { const { n, arr: a, o } = this, k = this.pn, old = this.pc, now = this.pq && this.pq.length >= n * 4 ? this.pq : new Float32Array(this.cap * 4), d = n - k;
    for (let i = 0; i < n; i++) { const q = i * STRIDE, x = a[q] * o.x + a[q + 1] * o.y + a[q + 2] * o.z + a[q + 3], y = a[q + 4] * o.x + a[q + 5] * o.y + a[q + 6] * o.z + a[q + 7], z = a[q + 8] * o.x + a[q + 9] * o.y + a[q + 10] * o.z + a[q + 11], w = a[q + 12]; now[i * 4] = x; now[i * 4 + 1] = y; now[i * 4 + 2] = z; now[i * 4 + 3] = w; let b = 6, vx = 0, vy = 0, vz = 0;
      for (let t = 0; t < (d ? 5 : 1); t++) { const j = i - (t === 0 ? 0 : t === 1 ? d : t === 2 ? 1 : t === 3 ? -1 : 2); if (j < 0 || j >= k || old[j * 4 + 3] !== w) continue; const ex = x - old[j * 4], ey = y - old[j * 4 + 1], ez = z - old[j * 4 + 2], e = ex * ex + ey * ey + ez * ez; if (e < b) { b = e; vx = ex; vy = ey; vz = ez; } }
      a[q + 24] = vx; a[q + 25] = vy; a[q + 26] = vz; } this.pq = old; this.pc = now; this.pn = n; }
  end() { if (!this.n && !this.pn) { this.mesh.visible = false; if (this.sh) this.sh.visible = false; return; } if (this.gfx.wantV && !this.rest) this._vel(); else this.pn = this.n; this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.sh) this.sh.visible = this.n > 0; if (this.n) { this.buf.updateRanges[0].count = this.n * STRIDE; this.buf.needsUpdate = true; } }
}

// ---------- post
const FSV = `out vec2 uv0; void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}`;
const fsGeo = new THREE.BufferGeometry(); fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); fsGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
class Pass { constructor(fs, uniforms, opt = {}) { this.u = uniforms; this.m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FSV, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, ...opt }); this.mesh = new THREE.Mesh(fsGeo, this.m); this.mesh.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.mesh); } draw(r, rt) { r.setRenderTarget(rt); r.render(this.s, fsCam); } }
export { Pass };

const SKY = /*glsl*/`
uniform vec3 uZen,uHor,uCloudA,uCloudB,uMoonC,uMoonD; uniform vec4 uCl,uSk; uniform float uAur,uFlash; // uCl: cover, stars, moonsize, bands.  uSk: how still, since the last drum, how loud it was
float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*nz(p).x;p=p*2.07+.31;w*=.5;}return a;}
float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
// Every land has a painter of its own.  uSkA: how many strokes, and how much they curl, run with the wind, lie level.  uSkB: how strong they are, how big the clouds, how hard their edges, how short each dab.  uSkC: banks of cloud on the horizon, how high, rings round the sun, columns of smoke
uniform vec4 uSkA,uSkB,uSkC;
float flow(vec3 rd){ vec2 p=rd.xz/(max(rd.y,0.)+.42),w=uWind.xy*uTime*.0035; float f=0.,n=vn(p*1.1+w+3.7);
 if(uSkA.y>.01){ vec2 q=p+vec2(n-.5,vn(p*1.3-w+9.1)-.5)*1.1; f+=(vn(q*1.2+w*1.6)*1.3+vn(q*2.7-w)*.26)*uSkA.y; }
 if(uSkA.z>.01){ vec2 W=normalize(uWind.xy+1e-4); f+=(dot(p,vec2(-W.y,W.x))*1.15+(n-.5)*.62)*uSkA.z; }
 f+=(rd.y*2.3+(n-.5)*.24)*uSkA.w;
 float as=acos(clamp(dot(rd,uSun),-1.,1.)); as+=.05*exp(-pow((as-uSk.y*1.1)*7.,2.)-uSk.y*.9)*uSk.z; f=mix(f,as*1.25+(f-.8)*.10,smoothstep(.95,.18,as)*min(1.,uSkC.z));
 float am=acos(clamp(dot(rd,uMoonD),-1.,1.)); f=mix(f,am*1.5+(f-.8)*.08,smoothstep(.62,.16,am)*step(.02,uMoonD.y)*step(.01,uCl.z)*min(1.,uSkC.z)); return mix(f,rd.y*1.7+(f-.8)*.03,uSk.x*.95); }
// a heap of round lumps, the same all the way round the world
float lump(float x,float n,float s){ x*=n; float i=floor(x),m=0.; for(int j=-1;j<2;j++){ float c=i+float(j),k=mod(c,n); float r=.5+.5*h21(vec2(k,s)),u=(x-c-.5-(h21(vec2(k,s+3.7))-.5)*.6)/.82; m=max(m,r*sqrt(max(0.,1.-u*u))); } return m; }
// The fan: one ray of the sky for every land that has come back, all of them standing up from behind him
uniform vec4 uHue,uFan,uFA[8],uFB[8]; // uHue: where colour has come back to the ground, how far out, how grey the rest is.  uFan: which way it stands, how much of it there is.  uFA: a ray's light colour and how far it has opened.  uFB: its dark colour and how new it is
vec4 fan(vec3 rd){ vec3 C=vec3(uFan.x,0.,uFan.y); vec2 q=2.*vec2(dot(rd,vec3(-C.z,0.,C.x)),max(rd.y,0.)+.02)/(1.02+dot(rd,C)); float r=length(q),th=atan(q.y,q.x)/3.14159265;
 float u=th*8.+(nz(vec2(r*.42-uTime*.006,th*1.9)).x-.5)*.85*smoothstep(.02,.5,r); u=clamp(u,0.,7.999); int i=int(u); vec4 A=uFA[i],B=uFB[i]; float R=A.w*A.w*6.; float op=smoothstep(0.,.10+R*.10,R-r+(nz(vec2(u*1.7,r*.35)).y-.5)*(.25+R*.25))*step(.001,A.w);
 float s=u*7.+(nz(vec2(r*.21-uTime*.010,u*.29)).z-.5)*3.1,id=floor(s),f=s-id; float t=nl(vec2(id*.173+.11,r*.13-uTime*.016)).x; t=clamp((t-.5)*2.6+.5+.12*(1.-r),0.,1.); vec3 c=mix(B.rgb,A.rgb,t);
 c*=.80+.34*smoothstep(0.,.55,f); c*=mix(.72,1.,smoothstep(0.,.13,min(f,1.-f))); float e=min(fract(u),1.-fract(u)); c*=mix(.42,1.,smoothstep(.0,.045+.03*r,e)); c+=A.rgb*exp(-r*3.4)*.7;
 c+=A.rgb*exp(-pow((r-uSk.y*2.6)*2.6,2.)-uSk.y*.7)*uSk.z*.45; c=mix(c,A.rgb*1.5+.25,B.w*.75*smoothstep(R*.35,R,r)); return vec4(c,op*uFan.w*smoothstep(-.01,.02,rd.y)); }
vec3 sky(vec3 rd){ float mk=0.;
 float y=max(rd.y,0.); vec3 mid=uZen*1.25+vec3(.05,.13,.16)*(uHor.g+.2); vec3 c=mix(uHor,mid,smoothstep(0.,.2,y)); c=mix(c,uZen,smoothstep(.12,.7,y)); float s=max(dot(rd,uSun),0.);
 c+=uFogS*(pow(s,5.)*.35+pow(s,40.)*.5); c=mix(c,uHor*1.04,smoothstep(.12,-.02,rd.y));
 float az=atan(rd.z,rd.x);
 if(rd.y>-.03){ vec3 X=normalize(vec3(rd.z,0.,-rd.x)+vec3(1e-4,0.,0.)),Y=cross(rd,X); float h=.004,f0=flow(rd); vec2 g=vec2(flow(normalize(rd+X*h))-f0,flow(normalize(rd+Y*h))-f0)/h; float gl=max(length(g),.001); g/=gl;
  vec2 p=rd.xz/(y+.42),W=normalize(uWind.xy+1e-4); float N=uSkA.x,aa=clamp(gl*N*.0017,.012,.5); vec2 sd=vec2(dot(uSun,X),dot(uSun,Y)); sd/=max(length(sd),.05);
  float al=dot(p,normalize(mix(vec2(.83,.56),W,uSkA.z)))*(1.+uSkB.w*4.),v=f0*N+(nz(vec2(f0*1.9,al*.09)).z-.5)*1.7,id=floor(v),f=v-id,ot=f>.5?1.:-1.,hb=f>.5?1.-f:f,nb=.5-.5*smoothstep(0.,aa,hb);
  // a stroke, and the one beside it: where they touch the one runs into the other
  float t=0.,br=0.,rl=0.; for(int i=0;i<2;i++){ float k=i==0?1.-nb:nb; if(k<=0.)break; float d=id+(i==0?0.:ot); float q=nl(vec2(d*.173+.11,al*.10+uTime*.0004)).x; t+=k*clamp((q-.5)*2.1+.5+(h21(vec2(d,3.))-.5)*.3,0.,1.); br+=k*(nl(vec2(v*.55,al*.05+d*.37)).y-.5); rl+=k*(f-.5-(i==0?0.:ot))*dot(g,sd); }
  float b2=nz(vec2(v*1.35+.4,al*.09)).w-.5,far=smoothstep(.04,.40,rd.y),K=uSkB.x*mix(.16,1.,far); t=.5+(t-.5)*mix(.3,1.,far); // low down the sky keeps quiet, so that whoever stands in front of it can be seen
  vec2 w=uWind.xy*uTime*.0011,pc=p-W*dot(p,W)*uSkA.z*.72; pc*=uSkB.y; float k=nz(pc*.075+w).x*.62+nz(pc*.17-w*.6).y*.38,e=.695-uCl.x*.36,m=smoothstep(e-uSkB.z,e+uSkB.z*1.6,k+(t-.5)*.26*uSkB.x); float veil=smoothstep(-.01,.12,rd.y);
  vec3 a=mix(c*mix(1.,.80,min(1.,K)),mix(c,uHor,.28)*1.12+.015,t); vec3 cA=uCloudA*mix(vec3(1.),uSunC/max(uSunC.r,max(uSunC.g,uSunC.b)),.35)*(1.75-.70*step(1.2,uCl.y)); vec3 q=mix(mix(uCloudB,c,.18),cA,smoothstep(.04,.52,t*.62+(k-e)*2.2+.3*(s-.3)))+uFogS*pow(s,6.)*.35; vec3 b=mix(a,q,m*mix(.42,.94,far));
  b*=1.+(rl*.17+br*.26+b2*.16)*K; b*=mix(1.,.87+.13*smoothstep(0.,aa*2.5,hb),K*smoothstep(.45,.1,aa)); // each stroke has a lit side and a dark one
  float as=acos(clamp(dot(rd,uSun),-1.,1.)); b+=mix(uFogS,uSunC,.4)*exp(-pow((as-uSk.y*1.1)*5.,2.)-uSk.y*.8)*uSk.z*.20*(.4+t); c=mix(c,b,veil);
  // smoke: columns that lean with the wind, red underneath
  if(uSkC.w>0.&&rd.y<.8){ for(int i=0;i<3;i++){ float fi=float(i),a0=az-(fi*2.31+.55+uWind.w); a0=a0-6.2831853*floor(a0/6.2831853+.5); float cx=(.55+.35*fi)*rd.y*rd.y*2.2+(nz(vec2(rd.y*.7-uTime*.003,fi*.31)).x-.5)*.5*rd.y,wd=(.035+.012*fi)+rd.y*(.34+.1*fi); float u=(a0-cx)/wd; if(abs(u)>1.6)continue; float n0=nz(vec2(a0*.42/(rd.y+.35),rd.y*.75-uTime*.004)+fi*.37).y,n1=nz(vec2(a0*1.3/(rd.y+.4),rd.y*2.1-uTime*.009)+fi*.7).z; float M=smoothstep(1.02,.80,abs(u)+(n0-.5)*1.1+(n1-.5)*.5)*smoothstep(.78,.25,rd.y)*smoothstep(-.012,.004,rd.y)*uSkC.w; float li=smoothstep(.25,.75,.5+(n0-.5)*1.5+(n1-.5)*.8+u*.22*sign(dot(X.xz,uSun.xz))); vec3 sc=mix(uCloudB*.62,mix(uCloudB,uCloudA,.55),li); sc+=uFogS*smoothstep(.26,.0,rd.y)*(.35+.6*li); c=mix(c,mix(sc,c,.22),M*.9); } }
  // banks of cloud, heaped up behind the hills
  if(uSkC.x>0.&&rd.y<uSkC.y*1.35+.1){ float A=az*.15915494+.5+uTime*.00006*uWind.z; for(int i=0;i<2;i++){ float fi=float(i),H=uSkC.y*(1.-.42*fi),A2=A*(1.+0.)+fi*.137; float en=smoothstep(.30,.70,nl(vec2(A2*2.,fi*.4+.17)).x); float L0=lump(A2,13.+6.*fi,fi*9.+1.),L1=lump(A2,37.+10.*fi,fi*9.+2.),L2=lump(A2,96.+20.*fi,fi*9.+4.); float top=H*en*(.50*L0+.34*L1+.16*L2)*1.25; float dd=top-rd.y,M=smoothstep(-.0012,.0012,dd)*uSkC.x; if(M<=0.)continue; float sh=clamp(dd/max(top,.02),0.,1.); float L3=lump(A2+.011,29.+8.*fi,fi*5.+6.),in1=top*(.30+.45*L3)-rd.y; float li=smoothstep(.95,.05,sh+(nl(vec2(A2*23.,rd.y*3.)).y-.5)*.5); li=mix(li,li*.55+.45*smoothstep(-.05,.02,-in1),.7); vec3 bc=mix(mix(uCloudB,uHor,.25),cA*1.02,li)+uFogS*pow(s,5.)*.3; bc=mix(bc,uHor*1.02,smoothstep(.45,1.,sh)*.85); float il=smoothstep(.0034,.0008,abs(dd-.0014))*step(.42,nl(vec2(A2*9.,fi*.37+.3)).z)+.5*smoothstep(.0026,.0006,abs(in1))*step(.5,nl(vec2(A2*13.,fi*.37+.6)).x)*smoothstep(1.,.5,sh); bc*=1.-.30*min(1.,il)*smoothstep(.02,.06,top); c=mix(c,bc,M*smoothstep(.0,.035,top)*mix(.93,.70,fi)); } } }
 if(uCl.y>0.){vec2 g=rd.xz/(abs(rd.y)+.35)*42.;vec2 id=floor(g);float h=h21(id);vec2 o=fract(g)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.6;float st=smoothstep(.125,.02,length(o))*step(.86,h);c+=st*uCl.y*vec3(1.1,1.15,1.3)*(.6+.6*sin(uTime*2.+h*90.))*smoothstep(.02,.3,rd.y)*smoothstep(.62,.28,uZen.b);}
 if(uCl.y>1.){ float T=uTime*.21,k=floor(T),f=fract(T); vec2 h=vec2(h21(vec2(k,1.)),h21(vec2(k,2.))); if(h.x>.25&&f<.16&&rd.y>.05){ float a0=h.y*6.283; vec3 A=normalize(vec3(cos(a0),.75+.5*h.x,sin(a0))),B=normalize(vec3(cos(a0+.7),.28,sin(a0+.7))); float q=f/.16; vec3 P=normalize(mix(A,B,q)),D=normalize(B-A); vec3 r=rd-P; float al=dot(r,D); float ac=length(r-D*al); c+=vec3(1.5,1.7,2.)*smoothstep(.0035,.0,ac)*smoothstep(-.22,0.,al)*step(al,.004)*sin(q*3.14)*2.; } } // a star falls
 if(uAur>0.&&rd.y>.02){ vec3 av=vec3(0.); float an=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFr*5.588238,vec2(.06711056,.00583715)))); for(int i=0;i<24;i++){ float f=(float(i)+an)/24.; float t=(1.+f*.9)/(rd.y+.12); vec2 p=rd.xz*t; float w=nz(p*.035+vec2(uTime*.0022,0.)).x-.5; float r=abs(nz(p*.06+w*.5+vec2(0.,uTime*.0016)).y-.5); float cur=smoothstep(.062,.0,r)*smoothstep(.3,.62,nz(p*.021-.2).z); av+=cur*mix(vec3(.1,1.25,.62),vec3(.62,.2,1.2),smoothstep(.15,.95,f))*(1.-f*.75); } c+=av*.05*uAur*smoothstep(.05,.3,rd.y); }
 // the moon: a struck bell seen from underneath, still ringing
 { vec3 md=uMoonD; float dz=dot(rd,md); if(dz>.5&&uCl.z>.01){ vec3 mx=normalize(cross(vec3(0,1,0),md)),my=cross(md,mx); vec2 q=vec2(dot(rd,mx),dot(rd,my))/dz/(uCl.z*.42); float r=length(q),a=.006/(uCl.z*.42); if(r<1.3){ float l=smoothstep(-.9,.7,dot(q,normalize(vec2(-.5,.75)))),rg=sin(r*21.+nz(q*.2).x*1.6)*.5+.5; vec3 mc=mix(uMoonC,uSunC,.35)*(.60+.72*l)*(.84+.22*rg)*(.92+.16*nz(q*.5).y); mc=mix(mc,uMoonC*1.25,smoothstep(.20,.13,r)); mc=mix(mc,uMoonC*1.35,smoothstep(.90,.95,r)*l); float mm=smoothstep(1.,1.-a*3.,r)*(.70+.30*smoothstep(0.,.22,rd.y)); mk=mm; c=mix(c,mc,mm); } } }
 // ridge behind ridge, each one standing in its own mist
 for(int i=0;i<3;i++){ float f=float(i); float a=az; float hh=(.10-.028*f)*uCl.w*(.35+nl(vec2(cos(a),sin(a))*.34+f*.37).x*.9+.22*nl(vec2(a*.95492966,f*.3)).y); float m=smoothstep(hh+.0025,hh,rd.y),dp=clamp((hh-rd.y)/max(hh,.01),0.,1.); vec3 rc=mix(uHor,mix(uFogC,uZen,.30),.38+.20*f)*(.97-.05*f); float mr=m*mix(.92,.10,smoothstep(.0,.85,dp)); mk=max(mk,mr); c=mix(c,rc,mr); }
 float sd=smoothstep(.99925,.9994,s)*step(uCl.y,1.2); c=mix(c,uSunC*3.2+.6,sd*step(0.,rd.y+.02)); c+=uFlash*vec3(.8,.9,1.2)*(.35+smoothstep(.45,.7,nz(rd.xz/(rd.y+.3)*.2+uFlash).x)); if(uHue.w>0.){ float gl=dot(c,vec3(.32,.52,.16)); c=mix(c,vec3(gl)*vec3(.96,.98,1.05),uHue.w); } if(uFan.w>.002){ vec4 F=fan(rd); c=mix(c,mix(F.rgb,F.rgb*(.35+dot(c,vec3(.3,.55,.15))*.6),mk),F.a); } return c; }`;
const FOGF = /*glsl*/`
vec3 fogIt(vec3 c,vec3 p,vec3 rd,float d){ float h=max(p.y-uFog.z,-8.); float hf=exp(-h*uFog.y); float ch=max(uCam.y-uFog.z,-8.); float dh=h-ch; float integ=abs(dh)>.5?(exp(-ch*uFog.y)-exp(-h*uFog.y))/(dh*uFog.y):hf; float f=1.-exp(-max(0.,d-14.*smoothstep(0.,26.,d))*uFog.x*clamp(integ,0.,3.)); f*=mix(.3,1.,smoothstep(8.,46.,d)); float q=floor(f*7.+.5+(nz(p.xz*.004).x-.5)*1.1)/7.; f=mix(f,q,uFog.w*smoothstep(.12,.4,f)); float s=max(dot(rd,uSun),0.); vec3 fc=uFogC; if(uEnvK>0.) fc=mix(fc,envl(normalize(vec3(rd.x,max(rd.y,.012)+.012,rd.z)),3.),.6*uEnvK*smoothstep(25.,190.,d)); return mix(c,fc+uFogS*(pow(s,4.)*.5),clamp(f,0.,1.)); }`;
export const FOG_GLSL = FOGF;
// A wolf with its head back, in twelve stars. As much of it as you have sung so far; the whole of it when it answers.
export const WOLF_P = [[-1.12, -0.68], [-0.72, -0.5], [-0.48, 0.18], [-0.25, 0.6], [-0.5, 0.86], [0.08, 1.01], [0.44, 1.36], [0.3, 0.96], [0.36, 0.46], [0.42, 0.04], [0.42, -0.96], [-0.4, -0.97]];
const WOLF_S = [[-1.14, -0.66], [-1, -0.7], [-0.82, -0.8], [-0.71, -0.72], [-0.73, -0.44], [-0.63, -0.1], [-0.5, 0.12], [-0.47, 0.22], [-0.36, 0.3], [-0.33, 0.42], [-0.25, 0.52], [-0.25, 0.68], [-0.52, 0.86], [-0.2, 0.91], [-0.02, 0.95], [0.1, 1.03], [0.28, 1.21], [0.4, 1.37], [0.48, 1.35], [0.46, 1.22], [0.28, 0.97], [0.34, 0.95], [0.57, 1.12], [0.58, 1.02], [0.4, 0.79], [0.3, 0.64], [0.4, 0.5], [0.35, 0.42], [0.46, 0.24], [0.39, 0.18], [0.45, -0.02], [0.36, -0.12], [0.33, -0.4], [0.27, -0.62], [0.27, -0.82], [0.46, -0.96], [0.11, -0.97], [0.1, -0.64], [0.01, -0.46], [-0.07, -0.62], [0.02, -0.84], [0.08, -0.97], [-0.42, -0.97], [-0.62, -0.93], [-0.86, -1], [-1.06, -0.9]];
const WOLFF = /*glsl*/`
uniform vec4 uWf,uWg; uniform float uWo; uniform vec3 uWfC,uWfR; uniform vec2 uWfP[12],uWfS[46]; // how many are lit, how new the last is, how whole, how visible; how many fell, for how long, how long it has howled
vec3 wolf(vec3 c,vec3 rd,float aa){ float k=dot(rd,uWfC); vec2 p=vec2(dot(rd,uWfR),dot(rd,cross(uWfR,uWfC)))/max(k,.05)/(.15*uWg.w); if(uWf.w<=.003||k<.5||abs(p.x)>3.4||abs(p.y)>3.8)return c; vec2 q=p+(nz(p*1.7).xy-.5)*.035; float A=uWf.w,F=uWf.z;
 // the body: it takes shape as you sing
 float bd=9.,sg=1.; for(int i=0;i<46;i++){ vec2 a=uWfS[i],b=uWfS[i==45?0:i+1],e=b-a,w=q-a; bd=min(bd,length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.))); bvec3 cd=bvec3(q.y>=a.y,q.y<b.y,e.x*w.y>e.y*w.x); if(all(cd)||all(not(cd)))sg=-sg; } bd*=sg;
 float L=dot(c,vec3(.3,.5,.2)),du=nz(p*1.9+uTime*.012).x,on=max(F*.93,.14+.5*uWf.x/12.)*step(.5,uWf.x+F); vec3 fc=mix(vec3(.30,.22,.55),vec3(.04,.028,.105),smoothstep(.03,.14,L)); fc=mix(fc,vec3(.62,.20,.20),smoothstep(-.1,-1.3,p.y+du*.7)*F*.8); fc*=.6+.9*du; c=mix(c,fc,smoothstep(aa,-aa,bd)*on*A);
 vec2 cl=p*15.,id=floor(cl); float du2=step(.84,h21(id+5.))*smoothstep(.3,.04,length(fract(cl)-.5-(vec2(h21(id),h21(id+9.))-.5)*.5)); c+=du2*step(bd,-.03)*max(F,.25*uWf.x/12.)*A*vec3(1.9,1.7,1.35)*(.6+.4*sin(uTime*3.+h21(id)*40.));
 float ln=9.,st=9.,dm=9.,fl=0.; for(int i=0;i<12;i++){ float f=float(i); vec2 a=uWfP[i],b=uWfP[i==11?0:i+1]; float lit=step(f+.5,uWf.x),nw=(1.-step(.5,abs(uWf.x-1.-f)))*uWf.y;
  vec2 d=abs(p-a); float r=length(d),sp=.055+.02*sin(f*2.4)+.12*nw+.02*F; float s4=min(r-sp*.5,min((d.x+d.y*5.)*.42-sp*.9,(d.y+d.x*5.)*.42-sp*.9)); if(lit>.5)st=min(st,s4); else if(f<uWo-.5)dm=min(dm,r-.02);
  float nx=step(f+1.5,uWf.x); if(i==11)nx=step(.02,F); if(nx>.5){ vec2 e=b-a,w=q-a; float g=i==11?F:abs(uWf.x-2.-f)<.5?1.-uWf.y*uWf.y:1.,h=min(clamp(dot(w,e)/dot(e,e),0.,1.),g); ln=min(ln,length(w-e*h)-.010-.007*(1.-abs(h*2.-1.))); }
  if(f>=uWf.x-.5&&f<uWf.x+uWg.x-.5){ vec2 z=p-a-vec2((f-5.)*.10*uWg.y,-3.4*uWg.y*uWg.y); fl=max(fl,smoothstep(aa,0.,length(z)-.045)*(1.-uWg.y)); } }
 // and when it howls you can see it
 if(F>0.){ vec2 m=p-uWfP[6]; float r=length(m),up=smoothstep(.25,.95,dot(m/max(r,.001),normalize(vec2(.62,.78)))); for(int i=0;i<4;i++){ float R=uWg.z*1.7-float(i)*.46; if(R>.05)ln=min(ln,abs(r-R)-.018*up*smoothstep(3.2,.4,R)+(1.-up)*9.); } }
 float s=min(ln,st); c=mix(c,vec3(.075,.04,.075),smoothstep(aa,0.,s-.022)*.85*A); c=mix(c,vec3(1.,.9,.7)*.9,smoothstep(aa,0.,dm)*.55*A);
 c=mix(c,vec3(1.,.72,.3)*(1.9+.5*F),smoothstep(aa,0.,ln)*A); c=mix(c,vec3(1.,.9,.62)*(2.6+1.2*F)+vec3(3.)*uWf.y*step(st,0.),smoothstep(aa,0.,st)*A); c+=vec3(1.,.66,.26)*exp(-max(s,0.)*10.)*(.08+.07*F)*A; return mix(c,vec3(1.,.55,.25)*1.6,fl*A); }`;
const COMP = COMMON + LIGHT + SKY + WOLFF + FOGF + /*glsl*/`
in vec2 uv0; out vec4 o; uniform sampler2D tC,tN; uniform vec2 uPx; uniform mat4 uIV; uniform vec2 uTan; uniform vec3 uInk; uniform vec2 uJ; uniform float uInkW,uInkA,uAO,uCon;
void main(){ vec2 uv=uv0; vec4 n0=texture(tN,uv); vec3 rv=vec3((uv*2.-1.+uJ)*uTan,-1.); float dj=h21(gl_FragCoord.xy+uFr*vec2(5.7,3.3)); float rl=length(rv); vec3 rd=normalize(mat3(uIV)*rv);
 vec2 wb=(nz(uv*vec2(3.1,1.9)).xy-.5)*uPx*2.4; vec2 px=uPx*uInkW; 
 vec4 a=texture(tN,uv+wb+vec2(px.x,0)),b=texture(tN,uv+wb-vec2(px.x,0)),c=texture(tN,uv+wb+vec2(0,px.y)),d=texture(tN,uv+wb-vec2(0,px.y)),m=texture(tN,uv+wb);
 float far=4000.; float z0=n0.w<=0.?far:n0.w; vec4 zz=vec4(a.w,b.w,c.w,d.w); zz=mix(zz,vec4(far),lessThanEqual(zz,vec4(0.))); float zm=m.w<=0.?far:m.w; vec4 iz=1./zz; float i0=1./zm;
 float ed=max(abs(iz.x+iz.y-2.*i0),abs(iz.z+iz.w-2.*i0))/max(i0,.0002); float zn=min(zm,min(min(zz.x,zz.y),min(zz.z,zz.w)));
 float en=max(max(1.-dot(a.xyz,m.xyz),1.-dot(b.xyz,m.xyz)),max(1.-dot(c.xyz,m.xyz),1.-dot(d.xyz,m.xyz))); if(zn>3000.)en=0.;
 vec4 col=texture(tC,uv); vec3 p=uCam+rd*z0*rl; vec3 cc;
 float wa=max(fwidth(dot(rd,uWfR))/(.15*uWg.w),.002)*1.4; if(n0.w<=0.){ cc=wolf(sky(rd),rd,wa); } else { cc=col.rgb;
  if(uAO>0.){ float occ=0.; float rad=clamp(.55/z0,.004,.09); float an=dj*6.28; vec3 vn=n0.xyz*mat3(uIV); vec3 vp=rv*z0; for(int i=0;i<8;i++){ float f=float(i)+.5; vec2 of=vec2(cos(an+f*2.4),sin(an+f*2.4))*sqrt(f/8.)*rad*vec2(uPx.x/uPx.y,1.); vec2 u2=uv+of; float zs=texture(tN,u2).w; if(zs<=0.)continue; vec3 sp=vec3((u2*2.-1.)*uTan,-1.)*zs-vp; float l=length(sp); occ+=max(0.,dot(vn,sp/max(l,.001))-.12)*smoothstep(1.1,.1,l); } cc*=mix(vec3(1.),uGndC*.9+.1,clamp(occ*.24*uAO,0.,.62)); }
  // the last hand's breadth of shadow, where a foot meets the ground
  if(uCon>0.&&z0<48.&&col.a>.02&&uShadow>.5){ float nl=dot(n0.xyz,uSun); if(nl>.05){ vec3 vp=rv*z0*.998,vs=uSun*mat3(uIV); float L=min(.7,.09+z0*.03),hit=0.; for(int i=0;i<10;i++){ float t=L*(float(i)+dj+.15)/10.; vec3 q=vp+vs*t; vec2 u=(q.xy/(-q.z)/uTan-uJ)*.5+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break; float zs=texture(tN,u).w,dz=-q.z-zs; if(zs>0.&&dz>.006+.0035*z0&&dz<.10+L*.45){ hit=1.-.55*t/L; break; } }
    if(hit>0.){ hit*=smoothstep(48.,30.,z0)*smoothstep(.05,.2,nl)*sunShadow(p,n0.xyz); vec3 am=mix(uGndC,uSkyC,smoothstep(-.7,.8,n0.y)); cc*=mix(vec3(1.),am/(am+uSunC*.85),hit*.9*uCon); } } } }
 if(n0.w>0.&&abs(col.a-.12)<.032){ // still water: walk the reflected ray across what was drawn, else the sky
  vec3 R=reflect(rd,n0.xyz); R.y=abs(R.y); vec3 vp=rv*z0,vr=R*mat3(uIV); float t=.12+z0*.012,st=.16+z0*.02,pt=0.; vec4 hit=vec4(0.); float jt=dj; t*=.8+.4*jt; for(int i=0;i<26;i++){ vec3 q=vp+vr*t; if(q.z>-.05)break; vec2 u=q.xy/(-q.z)/uTan*.5+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break; float zs=texture(tN,u).w; if(zs>0.&&-q.z>zs){ if(-q.z-zs<(t-pt)*1.6+.35){ float a0=pt,a1=t; for(int j=0;j<4;j++){ float am=(a0+a1)*.5; vec3 qm=vp+vr*am; vec2 um=qm.xy/(-qm.z)/uTan*.5+.5; float zm2=texture(tN,um).w; if(zm2>0.&&-qm.z>zm2)a1=am; else a0=am; u=um; } /* did it meet something, or only pass behind the edge of it? Then there is nothing to show */ vec3 qe=vp+vr*a1; vec2 ue=qe.xy/(-qe.z)/uTan*.5+.5; float er=abs(-qe.z-texture(tN,ue).w); hit=vec4(texture(tC,u).rgb,smoothstep(0.,.08,min(min(u.x,1.-u.x),min(u.y,1.-u.y)*1.5))*smoothstep(.55+.02*z0,.16+.01*z0,er)); hit.rgb=fogIt(hit.rgb,p+R*a1,R,a1); } break; } pt=t; t+=st; st*=1.27; }
  vec3 rf=hit.a>.99?hit.rgb:mix(wolf(sky(R),R,wa*1.6),hit.rgb,hit.a); float f=pow(1.-clamp(dot(-rd,n0.xyz),0.,1.),2.2); cc=mix(cc,rf*.96,mix(.24,.9,f)*clamp((col.a-.09)/.06,0.,1.)); }
 float ink=max(smoothstep(.045,.13,ed),smoothstep(.22,.55,en)*smoothstep(70.,18.,zn)); ink*=col.a*smoothstep(900.,60.,zn);
 // a line made by a brush: it swells, thins and breaks, and it is the colour of what it goes round, only deeper
 { vec3 ip=z0<3000.?p:uCam+rd*zn*rl; float br=nz(ip.xz*.21+ip.y*.17).z*.6+nz(ip.xy*.63+ip.z*.4).y*.4; ink*=mix(smoothstep(.24,.56,br)*1.05,1.,smoothstep(3.,1.2,zn)*.5)*mix(1.,uInkA,smoothstep(70.,20.,zn)); float hm=max(uInk.r,max(uInk.g,uInk.b)); vec3 ih=uInk/max(hm,.001); float cl=dot(cc,vec3(.3,.55,.15)); vec3 lc=mix(vec3(cl),cc,1.35)*(.07+.23*ih)+uInk*.05; cc=mix(cc,max(lc,vec3(0.)),clamp(ink,0.,1.)*.90); }
 if(n0.w>0.){ cc=fogIt(cc,p,rd,z0*rl);
  // the last piece: grey as ash, but for where you stand and as far as the colour has come back
  if(uHue.w>.002){ float n1=nz(p.xz*.043).x-.5,n2=nz(p.xz*.27+p.y*.1).y-.5; float d1=length(p.xz-uHue.xy)-uHue.z*(1.+n1*.5)-n2*4.,d2=length(vec3(p.x-uFocus.x,max(abs(p.y-uFocus.y-1.)-1.,0.),p.z-uFocus.z))-1.5-n2*1.6; float k=uHue.w*smoothstep(-.7,.7,min(d1,d2)); float gl=dot(cc,vec3(.32,.52,.16)); gl=mix(gl,gl*gl*(3.-2.*min(gl,1.)),.35*step(gl,1.)); cc=mix(cc,vec3(gl)*vec3(.96,.98,1.05),k); } }
 if(!(cc.r+cc.g+cc.b<1e5))cc=uFogC*.4; o=vec4(cc,1.); }`;
const ENVF = COMMON + SKY + /*glsl*/`in vec2 uv0; out vec4 o; void main(){ float a=(uv0.x-.5)*6.2831853,e=(uv0.y-.5)*3.1415927; vec3 rd=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a)); vec3 c=sky(rd); c=mix(c,uGndC*(1.1+.5*max(uSun.y,0.))+uFogC*.12,smoothstep(.01,-.10,rd.y)); o=vec4(clamp(c,vec3(0.),vec3(5.)),1.); }`;
const IRRF = COMMON + /*glsl*/`in vec2 uv0; out vec4 o; void main(){ float a=(uv0.x-.5)*6.2831853,e=(uv0.y-.5)*3.1415927; vec3 n=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a)); vec3 c=vec3(0.); float w=0.; for(int i=0;i<72;i++){ float y=1.-(float(i)+.5)/36.,f=float(i)*2.3999632,q=sqrt(max(0.,1.-y*y)); vec3 d=vec3(cos(f)*q,y,sin(f)*q); float k=max(dot(n,d),0.); if(k>0.){c+=envl(d,4.)*k;w+=k;} } o=vec4(c/w,1.); }`;
const REPRO = /*glsl*/`precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D tC,tH,tN,tV,tT; uniform vec2 uPx,uJ,uTan; uniform mat4 uIV,uPV; uniform vec3 uEye; uniform float uK,uFr;
vec3 at(vec2 u,float z){ return uEye+mat3(uIV)*(vec3((u*2.-1.+uJ)*uTan,-1.)*z); }
vec2 was(vec3 p){ vec4 q=uPV*vec4(p,1.); return q.w>0.?q.xy/q.w*.5+.5:vec2(-9.); }`;
// each picture leans on the ones before it, so edges stop crawling
const TAA = REPRO + /*glsl*/`
vec3 ty(vec3 c){ c/=1.+max(c.r,max(c.g,c.b)); return vec3(dot(c,vec3(.25,.5,.25)),.5*(c.r-c.b),.5*c.g-.25*(c.r+c.b)); }
vec3 fy(vec3 y){ float t=y.x-y.z; vec3 c=max(vec3(t+y.y,y.x+y.z,t-y.y),0.); return c/max(1.-max(c.r,max(c.g,c.b)),.004); }
vec3 hist(vec2 uv){ vec2 s=1./uPx,p=uv*s,c=floor(p-.5)+.5,f=p-c; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2; vec2 a=(c-1.)*uPx,b=(c+w2/w12)*uPx,d=(c+2.)*uPx; vec4 r=vec4(0.);
 r+=vec4(texture(tH,vec2(b.x,a.y)).rgb,1.)*w12.x*w0.y; r+=vec4(texture(tH,vec2(a.x,b.y)).rgb,1.)*w0.x*w12.y; r+=vec4(texture(tH,b).rgb,1.)*w12.x*w12.y; r+=vec4(texture(tH,vec2(d.x,b.y)).rgb,1.)*w3.x*w12.y; r+=vec4(texture(tH,vec2(b.x,d.y)).rgb,1.)*w12.x*w3.y; return max(r.rgb/r.a,0.); }
void main(){ vec2 uv=uv0,bu=uv; float bz=1e9; for(int i=0;i<5;i++){ vec2 u=uv+(i==0?vec2(0.):vec2(float(i&1)*2.-1.,float((i>>1)&1)*2.-1.))*uPx; float z=texture(tN,u).w; if(z<=0.)z=3800.; if(z<bz){bz=z;bu=u;} }
 vec2 d=was(at(bu,bz)-texture(tV,bu).xyz)-(bu+uJ*.5); vec2 hu=uv+d; vec3 m=vec3(0.),q=vec3(0.),cur=vec3(0.),mn=vec3(9.),mx=vec3(-9.); float ws=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 f=vec2(x,y); vec3 c=ty(texture(tC,uv+f*uPx).rgb); m+=c; q+=c*c; mn=min(mn,c); mx=max(mx,c); vec2 e=f+uJ*.5/uPx; float w=exp(-3.8*dot(e,e)); cur+=c*w; ws+=w; }
 cur/=ws; m/=9.; vec3 sg=sqrt(max(q/9.-m*m,0.)); vec3 lo=max(mn,m-1.15*sg),hi=min(mx,m+1.15*sg); if(uK>.5||hu.x<0.||hu.x>1.||hu.y<0.||hu.y>1.){o=vec4(fy(cur),1.);return;}
 vec3 h=ty(hist(hu)); vec3 ce=.5*(lo+hi),ex=.5*(hi-lo)+1e-4,v=h-ce,av=abs(v/ex); float k=max(av.x,max(av.y,av.z)); float out1=clamp(k-1.,0.,1.); if(k>1.)h=ce+v/k; float sp=length(d/uPx); float al=mix(.075,.2,clamp(sp*.06,0.,1.)); al=mix(al,.3,out1*.5); vec3 c=fy(mix(h,cur,al)); if(!(c.r+c.g+c.b<1e5))c=fy(cur); o=vec4(c,1.); }`;
// how far every point slid across the picture: mostly what things did themselves, a little of what the eye did
const VELF = REPRO + /*glsl*/`void main(){ vec4 n=texture(tN,uv0); float z=n.w<=0.?3800.:n.w; vec3 p=at(uv0,z); vec2 now=uv0+uJ*.5,a=was(p),b=was(p-texture(tV,uv0).xyz); vec2 ob=(a-b)/uPx; vec2 v=(now-b)*mix(.14,1.,smoothstep(.4,2.5,length(ob)))*uK; float l=length(v*vec2(uPx.y/uPx.x,1.)),mx=.028; if(l>mx)v*=mx/l; if(a.x<-8.||b.x<-8.)v=vec2(0.); o=vec4(v,z,1.); }`;
const TILEF = REPRO + /*glsl*/`void main(){ vec2 b=vec2(0.); float m=0.; for(int y=0;y<8;y++)for(int x=0;x<8;x++){ vec2 v=texture(tT,uv0+(vec2(x,y)-3.5)*6.5*uPx).xy; vec2 e=v/uPx; float l=dot(e,e); if(l>m){m=l;b=v;} } o=vec4(b,0.,1.); }`;
const BLURF = REPRO + /*glsl*/`void main(){ vec3 c=texture(tC,uv0).rgb; vec2 vm=texture(tH,uv0).xy; float L=length(vm/uPx); if(L<.9){o=vec4(c,1.);return;} vec4 s0=texture(tT,uv0); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFr*5.588238,vec2(.06711056,.00583715)))),l0=length(s0.xy/uPx); vec3 a=c; float w=1.;
 for(int i=0;i<10;i++){ float t=(float(i)+j)/10.-.5; vec2 u=uv0+vm*t; vec4 s=texture(tT,u); float dd=abs(t)*L,lq=length(s.xy/uPx); float f=clamp((s0.z-s.z)/(.02*s0.z+.05)+.5,0.,1.); float k=f*step(dd,lq*.5+.7)+(1.-f)*step(dd,l0*.5+.7); vec3 q=min(texture(tC,u).rgb,vec3(14.)); a+=q*k; w+=k; } o=vec4(a/w,1.); }`;
// the eye gets used to the light, slowly and only a little
const EYEF = `precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D tC,tH; uniform float k; void main(){ float a=0.; for(int y=0;y<8;y++)for(int x=0;x<8;x++){ vec3 c=min(texture(tC,(vec2(x,y)+.5)/8.).rgb,vec3(6.)); a+=log(max(dot(c,vec3(.3,.59,.11)),.004)); } a=exp(a/64.); float p=texture(tH,vec2(.5)).r; if(!(p>0.))p=a; o=vec4(mix(p,a,k),0.,0.,1.); }`;
const DOWN = `precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=texture(t,uv0).rgb*4.; c+=texture(t,uv0+px*vec2(1,1)).rgb+texture(t,uv0+px*vec2(-1,1)).rgb+texture(t,uv0+px*vec2(1,-1)).rgb+texture(t,uv0+px*vec2(-1,-1)).rgb; c/=8.; c=min(c,vec3(24.)); if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/max(l,.001);} o=vec4(c,1.);} `;
const UPS = `precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float g; void main(){ vec3 c=vec3(0.); c+=texture(t,uv0+px*vec2(-1,0)).rgb*2.+texture(t,uv0+px*vec2(1,0)).rgb*2.+texture(t,uv0+px*vec2(0,1)).rgb*2.+texture(t,uv0+px*vec2(0,-1)).rgb*2.; c+=texture(t,uv0+px).rgb+texture(t,uv0-px).rgb+texture(t,uv0+px*vec2(1,-1)).rgb+texture(t,uv0+px*vec2(-1,1)).rgb; o=vec4(c/12.*g,1.);} `;
const RAYS = `precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D tN,tC; uniform vec2 sun; uniform float k; float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);} void main(){ vec2 d=(sun-uv0)/22.; vec2 p=uv0+d*h(gl_FragCoord.xy); vec3 a=vec3(0.); float w=1.; for(int i=0;i<22;i++){ if(texture(tN,p).w<=0.) a+=min(texture(tC,p).rgb,vec3(3.))*w; w*=.95; p+=d; } float l=max(0.,1.-length((sun-uv0)*vec2(1.6,1.))*.9); o=vec4(a/22.*k*l*l,1.);} `;
const FINAL = /*glsl*/`precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D tC,tB,tR,tE,uNoise; uniform vec2 uPx; uniform float uSharp,uEye,uLum,uCvd; uniform float uTime,uHurt,uSlow,uSpeed,uExp,uSat,uFade,uKick,uBars,uMute; uniform vec3 uLift,uGain,uFrom,uHarm; uniform vec4 uInkF;
vec3 tone(vec3 x){ float ev=uEye>.5?clamp(pow(.34/max(texture(tE,vec2(.5)).r,.01),.2),.9,1.16):1.; x*=uExp*.58*ev; float m=max(x.r,max(x.g,x.b)); x=mix(x,vec3(m),smoothstep(1.2,9.,m)*.75); x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); return pow(x,vec3(1./2.2/uLum)); }
vec3 g(vec2 u){return texture(tC,u).rgb;}
float L(vec3 c){c=c/(1.+c);return dot(c,vec3(.3,.59,.11));}
void main(){ vec2 uv=uv0,c=uv-.5; uv=.5+c*(1.-uKick*.03*dot(c,c)*4.); /*[*/vec2 p=uPx; vec3 M=g(uv),A=g(uv+vec2(-p.x,-p.y)*.5),B=g(uv+vec2(p.x,-p.y)*.5),C=g(uv+vec2(-p.x,p.y)*.5),D=g(uv+vec2(p.x,p.y)*.5);
 float lA=L(A),lB=L(B),lC=L(C),lD=L(D),lM=L(M); float mn=min(lM,min(min(lA,lB),min(lC,lD))),mx=max(lM,max(max(lA,lB),max(lC,lD))); vec2 dir=vec2(-((lA+lB)-(lC+lD)),(lA+lC)-(lB+lD)); float r=1./(min(abs(dir.x),abs(dir.y))+max((lA+lB+lC+lD)*.03,.008)); dir=clamp(dir*r,-6.,6.)*p; vec3 r1=.5*(g(uv+dir*-.1667)+g(uv+dir*.1667)),r2=r1*.5+.25*(g(uv-dir*.5)+g(uv+dir*.5)); float l2=L(r2); vec3 col=mx-mn<.03?M:((l2<mn||l2>mx)?r1:r2);
 if(uSharp>0.){ vec3 n1=g(uv+vec2(p.x,0.)),n2=g(uv-vec2(p.x,0.)),n3=g(uv+vec2(0.,p.y)),n4=g(uv-vec2(0.,p.y)); vec3 lo=min(col,min(min(n1,n2),min(n3,n4))),hi=max(col,max(max(n1,n2),max(n3,n4))); vec3 am=sqrt(clamp(min(lo,1.5-min(hi,1.5))/max(hi,.02),0.,1.)); vec3 sh=col+(col-.25*(n1+n2+n3+n4))*uSharp*(.35+.65*am); col=clamp(sh,lo*.8,hi*1.2); }
 float ca=uHurt*.006+uKick*.004+uSlow*.0025; if(ca>.0002){col.r=mix(col.r,g(uv+c*ca*2.).r,.9);col.b=mix(col.b,g(uv-c*ca*2.).b,.9);}
 col+=texture(tB,uv).rgb*.9+texture(tR,uv).rgb;/*]*/
 col=tone(col); float l=dot(col,vec3(.25,.65,.1)); { float keep=smoothstep(.1,.34,col.r-max(col.g*1.8,col.b)); col=mix(col,mix(vec3(pow(l,1.15))*vec3(.94,.97,1.06),col*1.08,keep),uMute); } col=mix(vec3(l),col,uSat*(1.-uSlow*.45)); col=col*uGain+uLift*(1.-l); { vec3 s=clamp(col,0.,1.); col=mix(col,s*s*(3.-2.*s),.24); } 
 float v=dot(c,c); col*=1.-v*.34; col=mix(col,col*vec3(.72,.86,1.1),uSlow*.55); col=mix(col,vec3(.55,.03,.02)*(.4+l),clamp(uHurt*mix(1.,.30,step(.02,uFrom.z))*smoothstep(.08,.5,v),0.,.85));
 if(uFrom.z>.01){ vec2 q=c*2.; float s0=uFrom.y/(abs(uFrom.x)+abs(uFrom.y)),s=dot(q,uFrom.xy)/(abs(uFrom.x)+abs(uFrom.y)),e=max(abs(q.x)*smoothstep(-.1,.5,uFrom.x*sign(q.x)),abs(q.y)*smoothstep(-.1,.5,uFrom.y*sign(q.y))); vec2 al=vec2(-uFrom.y,uFrom.x); float nn=texture(uNoise,vec2(dot(uv0,al)*.9,dot(uv0,uFrom.xy)*2.6)+.3).x,n2=texture(uNoise,vec2(dot(uv0,al)*7.,dot(uv0,uFrom.xy)*.7)).y; // one hard stroke of red down the side it came from
  float d=e-(1.-.085*uFrom.z*(1.-.55*smoothstep(.3,.9,s0)))+(nn-.5)*.10+(n2-.5)*.06,fa=smoothstep(.05,.45,s),k=min(1.,uFrom.z*2.2)*fa; col=mix(col,vec3(.07,.02,.03),smoothstep(-.022,-.006,d)*k*.85); col=mix(col,uHarm*(.42+.75*n2)*(1.+.5*smoothstep(.05,.0,d)),smoothstep(-.004,.010,d)*k); col=mix(col,col*vec3(1.,.55,.5),smoothstep(-.34,0.,d)*k*.60); }
 if(uSpeed>.01){float an=atan(c.y,c.x);float s=texture(uNoise,vec2(an*1.6,uTime*.9)).x*texture(uNoise,vec2(an*3.1,-uTime*1.3)).y;col+=smoothstep(.38,.47,s)*smoothstep(.20,.5,v)*uSpeed*.085;}
 col+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.98,78.23)))*43758.5)-.5)*.022; col=pow(max(col,0.),vec3(1.0)); if(uInkF.w!=0.){ float k=smoothstep(.40,.46,l); if(uInkF.w<0.) k=1.-k; col=mix(vec3(.075,.045,.06),mix(uInkF.rgb,vec3(1.,.96,.86),.45),k); } if(uCvd>.5){ /* what this pair of eyes would lose is moved to where they can see it */ vec3 L=pow(max(col,0.),vec3(2.2)); vec3 s=uCvd<1.5?vec3(dot(L,vec3(.33,.67,0.)),dot(L,vec3(.30,.70,0.)),dot(L,vec3(-.01,.03,.98))):vec3(dot(L,vec3(1.,.15,-.15)),dot(L,vec3(0.,.86,.14)),dot(L,vec3(0.,.78,.22))); vec3 e=L-s; L+=uCvd<1.5?vec3(0.,.35*e.r+.2*e.g,.9*e.r-.5*e.g)*.6:vec3(.75*e.b,.3*e.b,0.)*1.1; col=pow(clamp(L,0.,1.),vec3(1./2.2)); } float bar=step(.5-.5*uBars*.22,abs(c.y)); col*=1.-bar*step(.01,uBars); o=vec4(col*(1.-uFade),1.); }`;

const FINAL_B = FINAL.replace(/\/\*\[\*\/[\s\S]*?\/\*\]\*\//, 'vec3 col=g(uv);'), COMP_B = joinB(COMMON, FOGF);
function noiseTex() { const n = 256, d = new Uint8Array(n * n * 4), r = new Rng(77);
  for (let ch = 0; ch < 4; ch++) { const f = new Float32Array(n * n); for (let o = 0, c = 8, a = 1; o < 5; o++, c *= 2, a *= 0.5) { const L = new Float32Array(c * c).map(() => r.f()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c, v = y / n * c, xi = u | 0, yi = v | 0; let fx = u - xi, fy = v - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const x1 = (xi + 1) % c, y1 = (yi + 1) % c; const A = L[xi + yi * c], B = L[x1 + yi * c], C = L[xi + y1 * c], D = L[x1 + y1 * c]; f[x + y * n] += a * (A + (B - A) * fx + (C - A) * fy + (A - B - C + D) * fx * fy); } }
    let mn = 1e9, mx = -1e9; for (const v of f) { mn = Math.min(mn, v); mx = Math.max(mx, v); } for (let i = 0; i < f.length; i++) d[i * 4 + ch] = (f[i] - mn) / (mx - mn) * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }

// how sharp the picture is, how much is thinned out, and what a frame then costs beside the best one
const STEPS = [[1, 0, 1, 1], [0.92, 0, 0.87, 0.9], [0.85, 0, 0.76, 0.78], [0.78, 0, 0.66, 0.68], [0.74, 1, 0.58, 0.6], [0.7, 2, 0.51, 0.54], [0.7, 3, 0.47, 0.5], [0.63, 3, 0.4, 0.46], [0.56, 3, 0.33, 0.44], [0.5, 3, 0.28, 0.42]]; // sharpness, what is left out, what it costs, and how near the plain shapes come
export class Gfx {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false }); r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false; r.setPixelRatio(1);
    this.card = painter(r.getContext());
    this.canvas = canvas; this.scene = new THREE.Scene(); this.shadowScene = new THREE.Scene(); this.fx = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = true;
    this.cam = new THREE.PerspectiveCamera(62, 1, 0.08, 4000); this.scale = 1; this.jn = 0; this.auto = true; this.quality = 'high'; G.uNoise.value = noiseTex(); this.lights = [];
    const srt = () => { const t = new THREE.WebGLRenderTarget(2048, 2048, { type: THREE.UnsignedByteType }); t.depthTexture = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; return t; };
    this.s0 = srt(); this.s1 = srt(); for (const t of [this.s0, this.s1]) { r.setRenderTarget(t); r.clear(true, true, false); } G.uS0.value = this.s0.depthTexture; G.uS1.value = this.s1.depthTexture; this.lc = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600); this.frameN = 0;
    const HF = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }; this.HF = HF;
    this.main = new THREE.WebGLRenderTarget(4, 4, { count: 3, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }); for (const i of [1, 2]) this.main.textures[i].minFilter = this.main.textures[i].magFilter = THREE.NearestFilter;
    this.comp = new THREE.WebGLRenderTarget(4, 4, HF); this.rays = new THREE.WebGLRenderTarget(4, 4, HF); this.dn = Array.from({ length: 6 }, () => new THREE.WebGLRenderTarget(4, 4, HF)); this.up = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, HF));
    const C = hexU => ({ value: new THREE.Color(hexU) });
    this.pComp = new Pass(COMP, { ...LU(), tS: T(), uSk: { value: new THREE.Vector4(0, 9, 0, 0) }, uWf: { value: new THREE.Vector4() }, uWo: { value: 12 }, uWg: { value: new THREE.Vector4(0, 0, 0, 1) }, uWfC: { value: new THREE.Vector3(0, 1, 0) }, uWfR: { value: new THREE.Vector3(1, 0, 0) }, uWfP: { value: WOLF_P.map(p => new THREE.Vector2(...p)) }, uWfS: { value: WOLF_S.map(p => new THREE.Vector2(...p)) }, tC: { value: this.main.textures[0] }, tN: { value: this.main.textures[1] }, uPx: { value: new THREE.Vector2() }, uIV: { value: new THREE.Matrix4() }, uTan: { value: new THREE.Vector2() }, uInk: C(0x2a1a22), uInkW: { value: 1 }, uInkA: { value: 1 }, uAO: { value: 1 }, uCon: { value: 1 }, uJ: { value: new THREE.Vector2() }, uZen: C(0x3c6fa0), uHor: C(0xf2d3a0), uCloudA: C(0xffffff), uCloudB: C(0xd8b090), uMoonC: C(0xf0e0d0), uMoonD: { value: v3(-0.5, 0.35, -0.8).normalize() }, uCl: { value: new THREE.Vector4(0.5, 0, 0.2, 1) }, uSkA: { value: new THREE.Vector4(21, 1, 0, 0) }, uSkB: { value: new THREE.Vector4(1, 1, 0.03, 0) }, uSkC: { value: new THREE.Vector4(0, 0.2, 1, 0) }, uHue: { value: new THREE.Vector4() }, uFan: { value: new THREE.Vector4(0, 1, 0, 0) }, uFA: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uFB: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) } });
    this.pDn = new Pass(DOWN, { t: T(), px: { value: new THREE.Vector2() }, th: { value: 0 } }); this.pUp = new Pass(UPS, { t: T(), px: { value: new THREE.Vector2() }, g: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true }); this.pCopy = new Pass(`precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D t; void main(){o=texture(t,uv0);}`, { t: T() });
    this.pRay = new Pass(RAYS, { tN: { value: this.main.textures[1] }, tC: { value: this.comp.texture }, sun: { value: new THREE.Vector2() }, k: { value: 0 } });
    this.pFin = new Pass(FINAL, { tC: { value: this.comp.texture }, tB: { value: this.up[0].texture }, tR: { value: this.rays.texture }, uNoise: G.uNoise, tE: T(), uSharp: { value: 0 }, uLum: { value: 1 }, uCvd: { value: 0 }, uEye: { value: 0 }, uPx: { value: new THREE.Vector2() }, uTime: G.uTime, uHurt: { value: 0 }, uSlow: { value: 0 }, uMute: { value: 0 }, uSpeed: { value: 0 }, uExp: { value: 1 }, uSat: { value: 1.12 }, uFade: { value: 0 }, uKick: { value: 0 }, uBars: { value: 0 }, uInkF: { value: new THREE.Vector4(0, 0, 0, 0) }, uFrom: { value: v3() }, uHarm: G.uHarm, uLift: { value: v3() }, uGain: { value: v3(1, 1, 1) } }); this.fin = this.pFin.u; lean(this.pComp.m, COMP_B); lean(this.pFin.m, FINAL_B);
    { const rt = (o = HF) => new THREE.WebGLRenderTarget(4, 4, o), NF = { ...HF, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
      this.env = new THREE.WebGLRenderTarget(256, 128, { ...HF, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.irr = new THREE.WebGLRenderTarget(32, 16, { ...HF, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); for (const t of [this.env, this.irr]) t.texture.wrapS = THREE.RepeatWrapping;
      const su = this.pComp.u; this.pEnv = new Pass(ENVF, su); this.pIrr = new Pass(IRRF, { uEnv: { value: this.env.texture } }); this.envT = 0; this.envNew = true;
      this.hist = [rt(), rt()]; this.hi = 0; this.vel = rt(NF); this.tile = rt(NF); this.mb = rt(); this.eye = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, NF)); this.fresh = 1; this.pvU = new THREE.Matrix4(); this.pvOld = new THREE.Matrix4(); this.blur = 1; this.taa = 1; this.wantV = true;
      const ru = this.reU = { tC: { value: this.comp.texture }, tH: T(), tN: { value: this.main.textures[1] }, tV: { value: this.main.textures[2] }, tT: T(), uPx: { value: new THREE.Vector2() }, uJ: su.uJ, uTan: su.uTan, uIV: su.uIV, uPV: { value: this.pvOld }, uEye: G.uCam, uK: { value: 0 }, uFr: G.uFr };
      this.pTaa = new Pass(TAA, ru); this.pVel = new Pass(VELF, ru); this.pTile = new Pass(TILEF, ru); this.pBlur = new Pass(BLURF, ru); this.pEye = new Pass(EYEF, { tC: { value: this.comp.texture }, tH: T(), k: { value: 1 } }); }
    this.fxU = { ...LU(), tN: { value: this.main.textures[1] }, uPx: { value: new THREE.Vector2() } }; this.pre = []; this.ms = 16; this.frustum = new THREE.Frustum(); this.pv = new THREE.Matrix4(); this.resize();
  }
  resize(big) { const w = Math.max(2, window.innerWidth), h = Math.max(2, window.innerHeight), own = !big && this.res > 0 ? Math.min(this.res / h, window.devicePixelRatio || 1) : 0, /* so many lines, whatever else is chosen */ dpr = big || Math.max(own, Math.min(window.devicePixelRatio || 1, this.quality === 'ultra' ? 2 : 1.5)); this.r.setSize(w, h, false); const base = { low: 0.6, medium: 0.8, high: 1, ultra: 1 }[this.quality] * (this.quality === 'low' ? 1 : dpr); this.r.setPixelRatio(this.quality === 'low' ? 1 : dpr); this.r.setSize(w, h, false);
    const s = own || (this.bare && !big ? Math.min(1, 432 / Math.min(w, h)) : base) * this.scale; if (this.bare && !big) this.r.setPixelRatio(s); /* the plain picture is made small and the page stretches it */ const W = this.W = Math.max(64, Math.round(w * s)), H = this.H = Math.max(64, Math.round(h * s)); this.main.setSize(W, H); this.comp.setSize(W, H); this.hist.forEach(t => t.setSize(this.taa ? W : 4, this.taa ? H : 4)); this.fresh = 1; const mb = this.blurOn(); this.mb.setSize(mb ? W : 4, mb ? H : 4); this.vel.setSize(mb ? W : 4, mb ? H : 4); this.tile.setSize(mb ? Math.ceil(W / 14) : 4, mb ? Math.ceil(H / 14) : 4); this.reU.uPx.value.set(1 / W, 1 / H); this.rays.setSize(W >> 2, H >> 2); let a = W, b = H; this.dn.forEach((t, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); t.setSize(a, b); if (i < 5) this.up[i].setSize(a, b); }); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.pComp.u.uPx.value.set(1 / W, 1 / H); this.pFin.u.uPx.value.set(1 / W, 1 / H); this.fxU.uPx.value.set(1 / W, 1 / H); this.pComp.u.uInkW.value = Math.max(1, H / 900) * (this.taa ? 1.2 : 1); this.pComp.u.uInkA.value = this.taa ? 1.35 : 1; }
  blurOn() { return this.blur > 0.01 && (this.quality === 'high' || this.quality === 'ultra'); }
  setBlur(v) { this.blur = v; this.resize(); }
  setQuality(q) { const bare = +(q === 'bare'); if (bare) q = 'low'; this.quality = q; this.bare = bare; if (BARE.on !== bare) { BARE.on = bare; this.envNew = true; { const t = this.main.textures[2]; t.type = bare ? THREE.UnsignedByteType : THREE.HalfFloatType; t.format = bare ? THREE.RedFormat : THREE.RGBAFormat; t.internalFormat = null; this.main.dispose(); } relearn(this.scene, this.shadowScene, this.fx, this.pComp.s, this.pFin.s); for (const m of this.loose || []) m.needsUpdate = true; /* these hang on nothing for as long as nobody is close */ } this.pace = null; LOD.k = LOD.own = bare ? 0.32 : q === 'low' ? 0.45 : q === 'medium' ? 0.62 : 1; this.taa = q === 'low' ? 0 : 1; this.wantV = this.taa; this.pComp.u.uCon.value = q === 'low' || q === 'medium' ? 0 : 1;  this.scale = 1; this.thin = 0; this.shadows(); this.pComp.u.uAO.value = q === 'low' || q === 'medium' ? 0 : 1; this.resize(); }
  shadows(v = this.shad) { this.shad = v; const on = v === 'off' ? 0 : v === 'high' || v === 'low' ? 1 : this.quality === 'low' ? 0.75 : 1; G.uShadow.value = on; } // 0.75: the plain picture. Only what stands near you throws a shadow, drawn every other frame, so that nothing floats
  light(p, color, radius, power = 1) { this.lights.push([p.x, p.y, p.z, radius, color.r * power, color.g * power, color.b * power, 0]); }
  // the same question for a shape by its own frame: its middle c and its size r
  cullE(e, c, m = 0) { const r = c.r, cx = c.x, cy = c.y, cz = c.z, x = e[0] * cx + e[4] * cy + e[8] * cz + e[12], y = e[1] * cx + e[5] * cy + e[9] * cz + e[13], z = e[2] * cx + e[6] * cy + e[10] * cz + e[14], a = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], b = e[8] * e[8] + e[9] * e[9] + e[10] * e[10], q = 0.6 + m + r * 1.3 * Math.sqrt(a > b ? a : b), pl = this.frustum.planes; for (let i = 0; i < 6; i++) { const p = pl[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -q) return false; } return true; }
  cull(x, y, z, r) { const pl = this.frustum.planes; for (let i = 0; i < 6; i++) { const p = pl[i]; if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r) return false; } return true; }
  beginFrame() { this.lights.length = 0; this.aim(); }
  // where the camera stands and what it can see. Asked again once the frame's own camera is known, so that nothing at the edge comes in late
  // Work put off to later frames: a millisecond of it a frame, or as much as fits in 30 ms while the curtain is down and nobody sees it. owes: how much was still waiting when the last frame was done; soon: how many are still having their clothes cut
  // is this frame already a long one, before anything is drawn? Then what can wait does. mean_: how long it usually is by then
  set_off() { this.f0_ = performance.now(); }
  weigh() { const e = performance.now() - (this.f0_ ?? 0), m = this.mean_ ?? e; this.heavy = e > m * 1.15 + 0.1; this.mean_ = m + (Math.min(e, m * 3 + 0.1) - m) * 0.04; this.spent = this.heavy ? 1 : 0; }
  // what can wait takes turns: a frame that has sewn a body (spent) does not cut shapes or draw the map as well, unless they have waited three frames for it
  chores() { if (this.spent && this.slims?.length && !this.more() && (this.held_ = (this.held_ || 0) + 1) < 4) { this.spent = 0; return; } this.held_ = this.spent = 0; const q = this.slims, t = performance.now(); do { if (!q?.length) break; const b = q.shift(); if (b.mesh.parent) b.slim(); } while (this.more() || performance.now() - t < 1); this.owes = (this.owed || 0) + (this.soon || 0) + (q?.length || 0); this.owed = 0; }
  more() { return this.hurry && performance.now() < this.till; }
  aim() { if (this.hurry) this.till = performance.now() + 30; const cp = this.cam.position; LOD.x = cp.x; LOD.y = cp.y; LOD.z = cp.z; LOD.f = Math.min(1, (Math.tan(this.cam.fov * Math.PI / 360) / 0.6) ** 2); this.cam.updateMatrixWorld(); this.pv.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.pv); }
  _shadow(rt, ext, mat, focus, cut) { const L = this.lc, tx = ext * 2 / 2048, s = G.uSun.value; L.left = L.bottom = -ext; L.right = L.top = ext; L.updateProjectionMatrix(); L.position.copy(focus).addScaledVector(s, 260); L.up.set(0, 1, 0); L.lookAt(focus); L.updateMatrixWorld(); const m = L.matrixWorldInverse.elements; const X = m[12], Y = m[13]; m[12] = Math.round(X / tx) * tx; m[13] = Math.round(Y / tx) * tx; L.matrixWorldInverse.elements = m; L.matrixWorld.copy(L.matrixWorldInverse).invert(); L.matrixAutoUpdate = false; L.matrixWorldAutoUpdate = false;
    mat.multiplyMatrices(L.projectionMatrix, L.matrixWorldInverse); if (ext < 30) { NEAR.m.set(m); NEAR.on = !LOD.all; } this.r.setRenderTarget(rt); this.r.clear(false, true, false); for (const o of this.shadowScene.children) o.batch?.cast(m, ext, cut); this.r.render(this.shadowScene, L); L.matrixAutoUpdate = true; L.matrixWorldAutoUpdate = true; }
  // light from the sky as it is now. Clouds drift, so look again every few seconds
  _sky(dt) { this.envT -= dt; if (!this.envNew && this.envT > 0) return; const r = this.r; if (this.envNew || !this.envS) { this.envT = this.envNew ? 0.4 : this.bare ? 12 : 5; this.pEnv.draw(r, this.env); this.envS = 1; this.envNew = false; } else { this.envS = 0; this.pIrr.draw(r, this.irr); return; } if (!G.uIrr.value) this.pIrr.draw(r, this.irr); G.uEnv.value = this.env.texture; G.uIrr.value = this.irr.texture; G.uEnvK.value = 1; }
  // the plain picture takes its sky from one sharp sheet all the way round. A sheet is painted a strip a frame and hung when it is done
  _pane() { const S = this.pane ||= [0, 1].map(() => { const t = new THREE.WebGLRenderTarget(1024, 512, { ...this.HF, magFilter: THREE.LinearFilter }); t.texture.wrapS = THREE.RepeatWrapping; return t; }), u = this.pComp.u, N = 64; if (this.pane_ === undefined || this.paneNew) { this.paneNew = 0; this.pEnv.draw(this.r, S[0]); u.tS.value = S[0].texture; this.pane_ = 0; this.paneAt = -40; return; } const i = this.paneAt++; if (i < 0) return; const t = S[this.pane_ ^ 1]; t.scissorTest = true; t.scissor.set(0, i * 512 / N, 1024, 512 / N); this.pEnv.draw(this.r, t); if (i === N - 1) { this.pane_ ^= 1; u.tS.value = t.texture; this.paneAt = -240; } t.scissorTest = false; t.scissor.set(0, 0, 1024, 512); }
  // the card takes a moment to learn each new way of painting, so it learns them behind the curtain. One of each is kept for good, or it would forget them with every field and learn them again in the middle of a fight
  heat(more = []) { try { const r = this.r, H = this.held ||= { m: new Set(), s: new THREE.Scene(), g: new THREE.PlaneGeometry() }, l = [...more]; for (const s of [this.scene, this.shadowScene, this.fx]) s.traverse(o => { if (o.material?.isShaderMaterial) l.push(o.material); }); let n = 0; for (const m of l) { const k = [m.vertexShader, m.fragmentShader, JSON.stringify(m.defines || 0), m.bare ? BARE.on : 0, m.side, m.blending, m.transparent, m.forceSinglePass].join('|'); if (H.m.has(k)) continue; H.m.add(k); n++; const c = new THREE.ShaderMaterial({ glslVersion: m.glslVersion, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, side: m.side, blending: m.blending, transparent: m.transparent, forceSinglePass: m.forceSinglePass, uniforms: {} }); c.defines = { ...m.defines }; c.bare = m.bare; H.s.add(new THREE.Mesh(H.g, c)); } if (n) { const o = r.getRenderTarget(); r.setRenderTarget(this.main); r.compile(H.s, this.cam); r.setRenderTarget(o); } } catch (e) { console.warn('heat', e); } }
  warmUp() { const l = [solidMat(), solidMat({ inst: false, cloth: true }), solidMat({ inst: false }), solidMat({ leaf: true }), solidMat({ inst: false, sewn: true, kiln: -1 }), solidMat({ inst: false, still: true }), solidMat({ inst: false, cloth: true, still: true })]; this.heat([solidMat({ kiln: 0, vox: { t: null } }), ...l, ...l.map(m => m.depth), ...Object.values(this).filter(p => p instanceof Pass).map(p => p.m)]); }
  render(dt) { if (this.dark) return; if ((this.calm ?? 1) < 1) { const F = this.fin; F.uInkF.value.w = 0; F.uKick.value *= this.calm; G.uFlash.value *= this.calm * 0.5; }
    const r = this.r, cam = this.cam; r.info.reset(); G.uCam.value.setFromMatrixPosition(cam.matrixWorld);
    { const n = ++this.jn % 8, h = (i, b) => { let f = 1, q = 0; while (i > 0) { f /= b; q += f * (i % b); i = (i / b) | 0; } return q; }; const j = this.pComp.u.uJ.value; G.uFr.value = this.taa ? this.frameN % 64 : 0; this.pvU.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (this.taa) j.set((h(n + 1, 2) - 0.5) * 2 / this.W, (h(n + 1, 3) - 0.5) * 2 / this.H); else j.set(0, 0); }
    const F = G.uFocus.value; this.lights.sort((a, b) => ((a[0] - F.x) ** 2 + (a[2] - F.z) ** 2 - a[3] * a[3]) - ((b[0] - F.x) ** 2 + (b[2] - F.z) ** 2 - b[3] * b[3])); for (let i = 0; i < NL; i++) { const l = this.lights[i]; if (l) { G.uL.value[i].set(l[0], l[1], l[2], l[3]); G.uLC.value[i].setRGB(l[4], l[5], l[6]); } else { G.uL.value[i].set(0, -9999, 0, 0.001); G.uLC.value[i].setRGB(0, 0, 0); } }
    for (const p of this.pre) p(r, dt);
    this.chores(); LOOK.fr.setFromProjectionMatrix(this.pvU); for (const o of this.scene.children) o.batch?.look(LOOK.fr, G.uCam.value);
    if (G.uShadow.value === 1 && !this.bare || G.uShadow.value && (this.bare ? this.frameN % 3 === 1 : this.frameN & 1)) { const near = G.uShadow.value < 1 || this.bare; const f0 = v3().copy(cam.getWorldDirection(v3())); f0.y *= 0.3; f0.normalize().multiplyScalar(14).add(F); const dm = this.dim; this._shadow(this.s0, 26, G.uSM0.value, f0, near ? 0.14 : [0.045, 0.06, 0.09, 0.14][dm]); if (!near && this.frameN % Math.max(this.quality === 'medium' ? 4 : 3, dm + 2) === 0) { f0.sub(F).multiplyScalar(4.5).add(F); this._shadow(this.s1, 120, G.uSM1.value, f0, [0.16, 0.3, 0.45, 0.7][dm]); } }
    this.frameN++;
    this._sky(dt); const J = this.pComp.u.uJ.value, pm = cam.projectionMatrix.elements; r.setRenderTarget(this.main); r.setClearColor(0, 0); r.clear(true, true, false); pm[8] += J.x; pm[9] += J.y; r.render(this.scene, cam); pm[8] -= J.x; pm[9] -= J.y;
    if (this.bare) this._pane();
    const u = this.pComp.u; u.uIV.value.copy(cam.matrixWorld); const th = Math.tan(cam.fov * Math.PI / 360); u.uTan.value.set(th * cam.aspect, th); this.pComp.draw(r, this.comp);
    if (this.taa) { const q = this.reU, a = this.hist[this.hi], b = this.hist[this.hi ^= 1]; q.tC.value = this.comp.texture; q.tH.value = a.texture; q.uK.value = this.fresh; this.pTaa.draw(r, b); this.fresh = 0; this.pCopy.u.t.value = b.texture; this.pCopy.draw(r, this.comp); }
    r.setRenderTarget(this.comp); r.render(this.fx, cam); let pic = this.comp;
    if (this.still > 0) this.still -= dt; if (this.soft > 0) this.soft -= dt; if (this.blurOn() && !(this.still > 0) && dt > 0.002 && dt < 0.09 && !this.cut) { const q = this.reU; q.uK.value = this.blur * Math.min(0.6, 0.0086 / dt) * (this.soft > 0 ? 0.3 : 1); this.pVel.draw(r, this.vel); q.tT.value = this.vel.texture; this.pTile.draw(r, this.tile); q.tH.value = this.tile.texture; q.tC.value = this.comp.texture; this.pBlur.draw(r, this.mb); pic = this.mb; } this.cut = false; this.pvOld.copy(this.pvU);
    if (this.bare) { const f = this.pFin.u; f.uEye.value = 0; f.uLum.value = this.lum ?? 1; f.uCvd.value = this.cvd | 0; f.tC.value = pic.texture; } else {
    { const a = this.eye[this.ei ? 1 : 0], b = this.eye[this.ei ? 0 : 1]; this.ei = !this.ei; this.pEye.u.tC.value = pic.texture; this.pEye.u.tH.value = a.texture; this.pEye.u.k.value = this.eyeOn ? Math.min(1, dt * 1.4) : 1; this.eyeOn = 1; this.pEye.draw(r, b); const f = this.pFin.u; f.tE.value = b.texture; f.uEye.value = 1; f.uLum.value = this.lum ?? 1; f.uCvd.value = this.cvd | 0; f.uSharp.value = (this.taa ? 0.95 : 0) * (this.sharp ?? 1); f.tC.value = pic.texture; }
    const sp = v3().copy(G.uSun.value).multiplyScalar(1000).add(G.uCam.value).project(cam); const vis = cam.getWorldDirection(v3()).dot(G.uSun.value); this.pRay.u.sun.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5); this.pRay.u.k.value = clamp(vis * 1.6 - 0.3) * (this.rayK ?? 0.35); this.pRay.draw(r, this.rays);
    let src = pic; this.dn.forEach((t, i) => { this.pDn.u.t.value = src.texture; this.pDn.u.px.value.set(1 / src.width, 1 / src.height); this.pDn.u.th.value = i === 0 ? 1.9 : 0; this.pDn.draw(r, t); src = t; });
    for (let i = 4; i >= 0; i--) { this.pCopy.u.t.value = this.dn[i].texture; this.pCopy.draw(r, this.up[i]); this.pUp.u.t.value = (i === 4 ? this.dn[5] : this.up[i + 1]).texture; this.pUp.u.px.value.set(1 / this.up[i].width, 1 / this.up[i].height); this.pUp.u.g.value = 0.85; this.pUp.draw(r, this.up[i]); }
    }
    this.pFin.draw(r, this.post ? this.post.rt() : null); this.post?.draw(r);
    // dynamic resolution
    if ((this.auto || this.give) && dt > 0) this._pace(dt); /* also when you chose the picture yourself: then it is the most it may be */ this._turf(dt);
  }
  // what is wanted: a frame every so many thousandths. 0 asks for whatever the screen can show, and the screen is timed while the game runs
  get goal() { const P = this.pace, w = Math.max(this.want ? 1000 / this.want : 0, this.tick_ || 16.7); return Math.max(w, Math.min(P?.ease || 0, 16.7)); }
  // how quick the screen is, timed before there is anything to draw
  probe() { let n = 0; const f = (t) => { this.beat(t); if (++n < 150 && !this.run_) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  // every call of the screen, drawn or not. Returns true when this one is to be let go by, so that the rest come evenly
  beat(t) { const d = t - (this.bt || t); this.bt = t; const q = this.bq ||= []; if (d > 2 && d < 100) q.push(d); if (q.length >= 45) { const s = q.sort((a, b) => a - b), p = s[s.length * 0.2 | 0]; this.per = p; this.tick_ = Math.max(4, Math.min(this.tick_ && this.skip < 2 ? this.tick_ : 16.7, p)); q.length = 0; this.skip = this.want ? Math.max(1, Math.round(1000 / p / this.want)) : 1; } this.bn = ((this.bn || 0) + 1) % (this.skip || 1); return this.bn > 0; }
  // the steps down: how sharp, how thin. The picture goes first to seven tenths, then the grass and the small shadows, and only then below that.
  // keep it smooth. Fall fast, climb slowly, and do not climb back into a step that has just failed.
  // A screen that is steady at 30, 40 or 50 is a capped screen, not a slow one
  _pace(dt) { const P = this.pace ||= { q: [], t: 0, bad: 0, top: 0, hold: 0, i: 0, ease: 0, wait: 12, cl: 0 }, ms = Math.min(dt * 1000, 100); P.q.push(ms); P.t += dt; P.hold -= dt; P.cl -= dt; if (P.t < 0.8 || P.q.length < (ms > 45 ? 7 : 20)) return; const s = [...P.q].sort((a, b) => a - b), md = s[s.length >> 1], hi = s[s.length * 0.9 | 0], G_ = this.goal, last = STEPS.length - 1; P.q.length = 0; P.t = 0; this.ms = md; this.n_ = (this.n_ || 0) + 1; const flat = hi - s[s.length * 0.1 | 0] < 2.2, cap = flat && [33.3, 25, 20].some(c => c > G_ * 1.1 && Math.abs(md - c) < 0.9), slow = md > G_ * 1.17, o = P.i;
    // more than sixty is a gift, and not worth a blurred or a bare field: past the seventh step, ask for less
    const floor = G_ < 16 ? 4 : last; if (slow && cap && !P.tried && G_ >= 16) { P.tried = 1; P.ms0 = md; P.i = Math.min(last, o + 2); P.test = o + 1; } // see whether less work helps, and then a good deal less. If neither does, the screen is the limit
    else if (P.test) { if (md > P.ms0 - 1.5) { if (P.tried < 2 && o < last) { P.tried = 2; P.i = Math.min(last, o + 4); return this._step(o); } P.i = P.test - 1; P.hold = 60; P.lock = md; } else P.top = P.test; P.test = 0; }
    else if (slow && !(P.lock && Math.abs(md - P.lock) < 1.2)) { if (++P.bad > 1 || md > G_ * 1.8) { P.bad = 0; P.tried = 0; if (P.cl > 0 && o < floor) { P.i = P.top = o + 1; P.cl = 0; P.hold = 8; P.up = 0; P.wait = Math.min(300, P.wait * 2); } else if (o >= floor) { if (floor < last) { P.ease = Math.min(16.7, G_ * 2); P.i = Math.max(0, o - 3); P.top = 0; P.hold = 20; } } else { const c = STEPS[o][2] * G_ / md; let n = o + 1; while (n < floor && STEPS[n][2] > c && n < o + 4) n++; P.i = n; P.top = o + 1; P.hold = 25; P.up = 0; } } }
    else { P.bad = 0; if (md < G_ * 1.055 && hi < G_ * 1.14 && o > 0 && P.hold < 0) { const n = o - 1; if (n >= P.top || (P.up = (P.up || 0) + 1) > P.wait) { P.i = n; P.cl = 3; if (n < P.top) { P.top = n; P.up = 0; P.hold = 6; } } } }
    this._step(o); }
  _step(o) { const P = this.pace; if (o !== P.i) { const q = STEPS[P.i]; this.thin = q[1]; LOD.k = Math.min(LOD.own, Math.max(0.42, LOD.own * q[3])); if (Math.abs(q[0] - this.scale) > 0.01) { this.scale = q[0]; this.resize(); } this.onPace?.(); } }
  // the blades of a bed are sown in no order, so a part of them is still the whole field, only thinner. It comes and goes a little at a time
  _turf(dt) { const T = this.bare ? 0.3 : [1, 0.72, 0.5, 0.34][this.thin || 0], w = { auto: T, full: 1, thin: 0.42, none: 0 }[this.turf] ?? T; if ((this.tfT = (this.tfT || 0) - dt) < 0) { this.tfT = 1; this.tf_ = this.scene.children.filter(o => o.turf); } if (!this.tf_?.length) { this.tfK = w; return; } const k = this.tfK ?? w, d = Math.max(-dt * 0.5, Math.min(dt * 0.5, w - k)); this.tfK = k + d; for (const o of this.tf_) o.turf.thin = this.tfK; }
  // which shadows are thrown: 0 all of them, 3 only the big ones out there
  get dim() { return this.shad === 'high' ? 0 : this.shad === 'low' ? 3 : this.thin || 0; }
  mood(b) { // apply a theatre's light
    this.envNew = true; this.paneNew = 1; this.fresh = 1; this.eyeOn = 0; G.uIrr.value = null; this.pComp.u.uHue.value.set(0, 0, 0, 0); this.pComp.u.uFan.value.w = 0;
    const u = this.pComp.u, c = (t, h, k = 1) => t.copy(hex(h)).multiplyScalar(k); G.uSun.value.set(...b.sun).normalize(); c(G.uSunC.value, b.sunC, b.sunP ?? 2.2); c(G.uSkyC.value, b.skyC, b.ambP ?? 0.75); c(G.uGndC.value, b.gndC, b.ambP ?? 0.75); c(G.uFogC.value, b.fogC, b.fogP ?? 1); c(G.uFogS.value, b.fogS ?? b.sunC, b.fogSP ?? 0.6); G.uFog.value.set(...b.fog);
    c(u.uZen.value, b.zen); c(u.uHor.value, b.hor); c(u.uCloudA.value, b.cA); c(u.uCloudB.value, b.cB); c(u.uMoonC.value, b.moon); u.uMoonD.value.set(...b.moonD).normalize(); u.uCl.value.set(b.cover, b.stars ?? 0, b.moonS ?? 0.2, b.haze ?? 1); c(u.uInk.value, b.ink); { const q = b.brush || [21, 1, 0, 0, 1, 1, 0.03, 0, 0, 0.2, 1, 0]; u.uSkA.value.set(q[0], q[1], q[2], q[3]); u.uSkB.value.set(q[4], q[5], q[6], q[7]); u.uSkC.value.set(q[8], q[9], q[10], q[11]); } this.pFin.u.uExp.value = b.exp ?? 1; this.pFin.u.uSat.value = b.sat ?? 1.12; this.rayK = b.rays ?? 0.35; this.pFin.u.uLift.value.set(...(b.lift ?? [0, 0, 0])); this.pFin.u.uGain.value.set(...(b.gain ?? [1, 1, 1])); G.uWind.value.set(...(b.wind ?? [1, 0.3, 0.6, 0])); G.uWet.value = b.wet ?? 0; G.uFrost.value = b.frost ?? 0; G.uMirror.value = b.mirror ?? 0; G.uHush.value = b.hush ?? 0; G.uAur.value = b.aur ?? 0; G.uFlash.value = 0;
  }
}
export const SHADERS = { COMP, ENVF };
// A land's own sky as a picture, for the road cards. at: which way to look, from the sun, and how high
const SKYP = COMMON + SKY + `in vec2 uv0; out vec4 o; uniform vec4 uLook; void main(){ vec2 q=(uv0*2.-1.)*uLook.zw; float a=uLook.x,e=uLook.y; vec3 F=vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e)),R=normalize(cross(F,vec3(0.,1.,0.))),U=cross(R,F); vec3 c=sky(normalize(F+R*q.x+U*q.y))*.62; float m=max(c.r,max(c.g,c.b)); c=mix(c,vec3(m),smoothstep(1.2,9.,m)*.75); c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); c=pow(c,vec3(1./2.2)); c=mix(vec3(dot(c,vec3(.25,.65,.1))),c,1.15); o=vec4(mix(c,c*c*(3.-2.*c),.24),1.); }`;
let skyP = null;
export function skyPic(gfx, b, w, h, yaw = 0.6, pitch = 0.22, wide = 0.5) { const r = gfx.r; if (!skyP) { const U = {}; for (const [k, u] of Object.entries(gfx.pComp.u)) U[k] = { value: u.value?.isTexture || !u.value?.clone ? u.value : u.value.clone() }; U.uLook = { value: new THREE.Vector4() }; skyP = { p: new Pass(SKYP, U), u: U }; } const u = skyP.u, c = (k, x, m = 1) => u[k].value.copy(hex(x)).multiplyScalar(m), q = b.brush || [21, 1, 0, 0, 1, 1, 0.03, 0, 0, 0.2, 1, 0];
  u.uNoise.value = G.uNoise.value; u.uSun.value.set(...b.sun).normalize(); c('uSunC', b.sunC, b.sunP ?? 2.2); c('uFogC', b.fogC, b.fogP ?? 1); c('uFogS', b.fogS ?? b.sunC, b.fogSP ?? 0.6); c('uZen', b.zen); c('uHor', b.hor); c('uCloudA', b.cA); c('uCloudB', b.cB); c('uMoonC', b.moon); u.uMoonD.value.set(...b.moonD).normalize(); u.uCl.value.set(b.cover, b.stars ?? 0, b.moonS ?? 0.2, b.haze ?? 1); u.uWind.value.set(...(b.wind ?? [1, 0.3, 0.6, 0])); u.uAur.value = b.aur ?? 0; u.uFlash.value = 0; u.uHue.value.set(0, 0, 0, 0); u.uFan.value.set(0, 1, 0, 0); u.uSk.value.set(0, 9, 0, 0); u.uTime.value = 40; u.uEnvK.value = 0; u.uSkA.value.set(q[0], q[1], q[2], q[3]); u.uSkB.value.set(q[4], q[5], q[6], q[7]); u.uSkC.value.set(q[8], q[9], q[10], q[11]); u.uLook.value.set(Math.atan2(b.sun[0], b.sun[2]) + yaw, pitch, wide, wide * h / w);
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, depthBuffer: false }), old = r.getRenderTarget(), buf = new Uint8Array(w * h * 4); skyP.p.draw(r, rt); r.readRenderTargetPixels(rt, 0, 0, w, h, buf); r.setRenderTarget(old); rt.dispose(); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(im, 0, 0); return cv; }
