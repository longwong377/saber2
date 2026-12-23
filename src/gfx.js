// Renderer. Everything draws into colour + normal/depth, then ink, fog, sky, effects, bloom and grade.
import * as THREE from 'three';
import { v3, clamp, Rng, hex, damp } from './util.js';

export const NL = 8, ROWS = 512;
const T = () => ({ value: null });
export const G = { // shared uniforms
  uTime: { value: 0 }, uSun: { value: v3(0.5, 0.6, 0.3).normalize() }, uSunC: { value: new THREE.Color(1, 1, 1) }, uSkyC: { value: new THREE.Color() }, uGndC: { value: new THREE.Color() },
  uFogC: { value: new THREE.Color() }, uFogS: { value: new THREE.Color() }, uFog: { value: new THREE.Vector4(0.004, 0.02, 0, 0.5) }, // density, height falloff, base height, layering
  uCam: { value: v3() }, uSM0: { value: new THREE.Matrix4() }, uSM1: { value: new THREE.Matrix4() }, uS0: T(), uS1: T(), uShadow: { value: 1 },
  uL: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -999, 0, 1)) }, uLC: { value: Array.from({ length: NL }, () => new THREE.Color(0, 0, 0)) },
  uPal: T(), uNoise: T(), uMark: T(), uMarkB: { value: new THREE.Vector4(0, 0, 1 / 256, 0) }, uWind: { value: new THREE.Vector4(1, 0, 0.5, 0) }, uHatch: { value: 1 },
  uFocus: { value: v3() }, uSee: { value: new THREE.Vector4() }, uWater: { value: -999 }, uHF: T(), uHFB: { value: new THREE.Vector4() }, uDent: T(),
  uWet: { value: 0 }, uFrost: { value: 0 }, uMirror: { value: 0 }, uHush: { value: 0 }, uAur: { value: 0 }, uFlash: { value: 0 },
};

export const COMMON = /*glsl*/`
precision highp float; precision highp sampler2DShadow;
uniform float uTime,uShadow,uHatch,uWater; uniform vec3 uSun,uSunC,uSkyC,uGndC,uCam,uFogC,uFogS,uFocus; uniform vec4 uFog,uWind,uMarkB;
uniform sampler2D uNoise,uPal,uMark,uDent; uniform float uWet,uFrost;
vec4 nz(vec2 p){return texture(uNoise,p);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;
const LIGHT = /*glsl*/`
uniform mat4 uSM0,uSM1; uniform sampler2DShadow uS0,uS1; uniform vec4 uL[${NL}]; uniform vec3 uLC[${NL}];
float tap(sampler2DShadow s,vec3 c,float r){float a=0.;a+=texture(s,c+vec3(-.6,-.35,0)*r);a+=texture(s,c+vec3(.35,-.6,0)*r);a+=texture(s,c+vec3(.6,.35,0)*r);a+=texture(s,c+vec3(-.35,.6,0)*r);return a*.25;}
float sunShadow(vec3 p,vec3 n){ if(uShadow<.5)return 1.; vec3 c=(uSM0*vec4(p+n*.035,1.)).xyz*.5+.5; if(all(greaterThan(c.xy,vec2(.01)))&&all(lessThan(c.xy,vec2(.99)))&&c.z<1.)return tap(uS0,c-vec3(0,0,.0006),1./2048.);
 c=(uSM1*vec4(p+n*.16,1.)).xyz*.5+.5; if(all(greaterThan(c.xy,vec2(.005)))&&all(lessThan(c.xy,vec2(.995)))&&c.z<1.){float e=max(abs(c.x-.5),abs(c.y-.5));return mix(tap(uS1,c-vec3(0,0,.0012),1./2048.),1.,smoothstep(.42,.495,e));} return 1.;}
// painterly hatching, world-anchored, only close up
float hatch(vec3 p,vec3 n,float d){vec3 a=abs(n);vec2 q=a.y>a.x&&a.y>a.z?p.xz:(a.x>a.z?p.zy:p.xy);float w=nz(q*.09).x*2.6;float l=abs(fract((q.x+q.y*.8)*7.+w)-.5)*2.;return smoothstep(.62,.8,l)*smoothstep(26.,7.,d)*step(.44,nz(q*.21+.3).y+.12);}
vec3 shade(vec3 p,vec3 n,vec3 alb,float ao,float metal,vec3 V,float d){
 float nl=dot(n,uSun),sh=sunShadow(p,n); float lit=smoothstep(-.03,.09,nl)*sh; float hi=smoothstep(.42,.56,nl)*lit;
 vec3 amb=mix(uGndC,uSkyC,smoothstep(-.7,.8,n.y)); vec3 c=alb*(amb*(.35+.65*ao)+uSunC*(lit*.74+hi*.26)*(.7+.3*ao));
 float hat=(1.-lit)*uHatch; c*=1.-hat*.26*hatch(p,n,d);
 vec3 h=normalize(uSun+V); float sp=pow(max(dot(n,h),0.),mix(18.,64.,metal)); c+=uSunC*smoothstep(.35,.55,sp)*lit*mix(.05,.85,metal)*mix(vec3(1),alb*1.6,metal);
 if(metal>.05){vec3 r=reflect(-V,n);float b=smoothstep(-.05,.1,r.y+.12*nz(p.xz*.05).x);c=mix(c,alb*mix(uGndC*.7,uSkyC*1.9+uSunC*.25,b),metal*.55);}
 float rim=pow(1.-max(dot(n,V),0.),3.5); c+=rim*uSkyC*(.22+.35*lit)*(.4+.6*ao);
 vec3 ls=vec3(0.); for(int i=0;i<${NL};i++){ vec3 l=uL[i].xyz-p; float r=uL[i].w,dd=length(l); if(dd<r){ float a=1.-dd/r; a*=a; float k=smoothstep(-.25,.35,dot(n,l/max(dd,.001))); a=mix(a,floor(a*5.+.5)/5.,.45); ls+=uLC[i]*a*k; } }
 { float m=max(ls.r,max(ls.g,ls.b)); ls/=1.+max(0.,m-1.2)*.45; c+=(alb*.85+.05)*ls; }
 return c; }
`;
G._light = LIGHT;
const SOLID_VS = /*glsl*/`
in vec4 slotW; in vec2 ao;
#ifdef INST
in vec4 iM0,iM1,iM2,iP,iC0,iC1;
#else
uniform vec4 uP;
#endif
out vec3 vW,vN,vL; out vec4 vS; out vec2 vA; flat out vec4 vP; out float vD; out float vC0,vC1; 
uniform vec4 uWind; uniform float uTime; uniform sampler2D uNoise;
#ifdef LEAF
in vec2 luv; out vec2 vUv;
#endif
void main(){
#ifdef INST
 mat4 M=mat4(iM0.x,iM1.x,iM2.x,0.,iM0.y,iM1.y,iM2.y,0.,iM0.z,iM1.z,iM2.z,0.,iM0.w,iM1.w,iM2.w,1.); vP=iP; vC0=dot(iC0.xyz,position)+iC0.w; vC1=dot(iC1.xyz,position)+iC1.w;
#else
 mat4 M=modelMatrix; vP=uP; vC0=1.;vC1=1.;
#endif
 vec4 w=M*vec4(position,1.); vL=position; vN=normalize(mat3(M)*normal);
#ifdef LEAF
 vUv=luv; float s=texture(uNoise,w.xz*.012+uWind.xy*uTime*.03).x-.35; w.xyz+=vec3(uWind.x,-.25,uWind.y)*s*uWind.z*.5; w.y+=sin(uTime*5.+position.x*9.+position.z*7.)*.03*uWind.z;
#endif
 vW=w.xyz; vS=slotW; vA=ao; vec4 v=viewMatrix*w; vD=-v.z; gl_Position=projectionMatrix*v; }`;
const SOLID_FS = COMMON + LIGHT + /*glsl*/`
in vec3 vW,vN,vL; in vec4 vS; in vec2 vA; flat in vec4 vP; in float vD,vC0,vC1;
#ifdef LEAF
in vec2 vUv;
#endif
#ifdef INST
uniform float uKiln; uniform vec4 uSee;
#endif
uniform float uHush;
layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;
void main(){
 if(vC0<0.||vC1<0.) discard;
 
#ifdef INST
 if(uKiln>.5&&uSee.w>.5){ // uSee is where you stand: what crowds the eye melts away in front of you
  vec3 e=uSee.xyz-uCam,q=vW-uCam; float L=length(e),t=dot(q,e)/max(L,.01); if(t<L-1.){ if(!gl_FrontFacing&&vC0>.999&&vC1>.999&&t<3.) discard; float r=length(q-e*(t/max(L,.01))); float k=max(smoothstep(.35+t*.34,.1+t*.22,r),smoothstep(1.1,.55,length(q))); if(k>.02&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<k*.97) discard; } }
#endif
 vec3 n=normalize(vN),V=normalize(uCam-vW); float row=(floor(vP.x)+.5)/${ROWS}.;
 int s=0; float m=vS.x; if(vS.y>m){m=vS.y;s=1;} if(vS.z>m){m=vS.z;s=2;} if(vS.w>m){m=vS.w;s=3;}
#ifdef LEAF
 vec2 q=vUv*2.-1.; float leaf=length(q*vec2(1.,1.)); float an=atan(q.y,q.x); if(leaf>.62+.36*abs(sin(an*2.5+vL.x*3.))) discard; 
#endif
 vec4 pal=texture(uPal,vec2((float(s)+.5)/8.,row)); vec3 alb=pal.rgb; float code=pal.a, metal=0., emi=0.; if(code>.6)emi=(code-.6)*10.; else metal=clamp(code*2.,0.,1.);
 float dis=vP.w; // dissolve
 if(dis>0.){float k=nz(vL.xy*.9+vL.z*.7).x; if(k<dis)discard; if(k<dis+.05){oC=vec4(vec3(3.2,1.7,.5),0.);oN=vec4(n,vD);return;}}
 bool inside=!gl_FrontFacing;
#ifdef CLOTH
 if(inside){n=-n;alb*=.62;} inside=false;
#endif
#ifdef LEAF
 if(dot(n,V)<-.3)n=normalize(n+V*.6); inside=false;
#endif
#ifdef INST
 if(inside&&uKiln>-.5){ // a cut face: molten in porcelain, bright grain in stone and wood
  float g=nz(vL.xz*2.3+vL.y*1.7).x; float hot=vP.y; vec3 core=mix(vec3(.16,.055,.03),mix(vec3(1.5,.32,.05),vec3(4.2,2.3,.8),smoothstep(.3,.95,hot+g*.25-.1)),smoothstep(.02,.3,hot+(g-.45)*.35));
  if(uKiln<.5) core=mix(alb*.85*(uSkyC+.35*uSunC)*(.8+.4*g),core,smoothstep(.12,.55,hot)*.95); 
  oC=vec4(core,.25); oN=vec4(-n,vD); return; }
 if(inside)n=-n;
 { float e=min(vC0,vC1); if(e<.05&&uKiln>-.5&&vP.y>.02){ alb=mix(alb,vec3(.05,.03,.03),smoothstep(.05,.0,e)*.8); emi+=0.; } }
#endif
 if(uHush>.5&&emi>0.){ vec4 hk=texture(uMark,vW.xz*uMarkB.z+.5); emi*=1.-.94*clamp(hk.a*1.4,0.,1.); emi=max(emi,.02); }
 float grain=nz(vL.xy*.55+vL.zz*.35).x; alb*=.9+.2*grain; alb=mix(alb,alb*1.35+.03,vA.y*.55*(1.-emi*.2));

#ifdef INST
 if(uKiln<.5){ float fs=uFrost*smoothstep(.55,.72,n.y+(grain-.5)*.35); alb=mix(alb,vec3(.8,.88,1.),fs*.92); alb*=1.-uWet*.26; metal=max(metal,uWet*.12); }
#endif
 vec3 c=shade(vW,n,alb,vA.x,metal,V,vD);
 if(emi>0.) c=alb*emi*(1.05+.15*sin(uTime*3.+vL.y*4.));
#ifdef INST
 { float e=min(vC0,vC1); if(e<.022&&uKiln>-.5) c+=vec3(3.,1.1,.25)*vP.y*vP.y*smoothstep(.022,.0,e); }
#endif
 float fl=vP.z; c=mix(c,vec3(2.2,1.9,1.6),clamp(fl,0.,1.)*.75);
 float under=smoothstep(uWater+.05,uWater-.3,vW.y); c=mix(c,uFogC*.5,under*.6);
 oC=vec4(c,emi>0.?.25:1.); oN=vec4(n,vD); }`;
const DEPTH_FS = /*glsl*/`precision highp float; in float vC0,vC1; flat in vec4 vP;
#ifdef LEAF
in vec2 vUv;
#endif
void main(){ if(vC0<0.||vC1<0.)discard;
#ifdef LEAF
 if(length(vUv*2.-1.)>.8)discard;
#endif
}`;

const pick = (...k) => Object.fromEntries(k.map(n => [n, G[n]]));
const uni = () => { const { _light, ...u } = G; return u; }; export const LU = uni;
export function solidMat({ inst = true, cloth = false, leaf = false, kiln = 1, row = 0 } = {}) {
  const defines = {}; if (inst) defines.INST = 1; if (cloth) defines.CLOTH = 1; if (leaf) defines.LEAF = 1;
  const uniforms = { ...LU(), uKiln: { value: kiln }, uP: { value: new THREE.Vector4(row, 0, 0, 0) } };
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SOLID_VS, fragmentShader: SOLID_FS, uniforms, defines, side: THREE.DoubleSide });
  m.depth = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SOLID_VS, fragmentShader: DEPTH_FS, uniforms, defines, side: THREE.DoubleSide, colorWrite: false }); return m;
}

// ---------- palettes: each row is a 4-colour scheme. alpha <=.5 metalness, >.6 glow
const palData = new Float32Array(8 * ROWS * 4); let palNext = 0; const palIdx = {};
export const palTex = new THREE.DataTexture(palData, 8, ROWS, THREE.RGBAFormat, THREE.FloatType); palTex.needsUpdate = true; G.uPal.value = palTex;
export function palette(name, cols) { // cols: [hex | [hex, code]]
  let r = palIdx[name]; if (r === undefined) { r = palIdx[name] = palNext++; if (palNext > ROWS) throw new Error('palette full'); }
  cols.forEach((c, i) => { const [h, a] = Array.isArray(c) ? c : [c, 0]; const k = hex(h), o = (r * 8 + i) * 4; palData[o] = k.r; palData[o + 1] = k.g; palData[o + 2] = k.b; palData[o + 3] = a; }); palTex.needsUpdate = true; return r;
}
export const pal = (n) => { const r = palIdx[n]; if (r === undefined) throw new Error('no palette ' + n); return r; };

const STRIDE = 24, NOCLIP = [0, 0, 0, 1];
export class Batch {
  constructor(gfx, geo, cap, mat, shadow = true) {
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    this.mat = mat; this.gfx = gfx; this._alloc(cap); this.n = 0;
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; gfx.scene.add(this.mesh); if (shadow) { this.sh = new THREE.Mesh(g, mat.depth); this.sh.frustumCulled = false; gfx.shadowScene.add(this.sh); } this.end();
  }
  _alloc(cap) { const old = this.arr; this.cap = cap; this.arr = new Float32Array(cap * STRIDE); if (old) this.arr.set(old); if (this.buf) this.geo.dispose(); this.buf = new THREE.InstancedInterleavedBuffer(this.arr, STRIDE, 1); this.buf.setUsage(THREE.DynamicDrawUsage); ['iM0', 'iM1', 'iM2', 'iP', 'iC0', 'iC1'].forEach((k, i) => this.geo.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4))); }
  begin() { this.n = 0; }
  push(e, row, heat = 0, flash = 0, dis = 0, c0 = null, c1 = null) { if (this.n >= this.cap) this._alloc(this.cap * 2); const a = this.arr; let o = this.n++ * STRIDE;
    a[o] = e[0]; a[o + 1] = e[4]; a[o + 2] = e[8]; a[o + 3] = e[12]; a[o + 4] = e[1]; a[o + 5] = e[5]; a[o + 6] = e[9]; a[o + 7] = e[13]; a[o + 8] = e[2]; a[o + 9] = e[6]; a[o + 10] = e[10]; a[o + 11] = e[14];
    a[o + 12] = row; a[o + 13] = heat; a[o + 14] = flash; a[o + 15] = dis; const p = c0 || NOCLIP, q = c1 || NOCLIP; a[o + 16] = p[0]; a[o + 17] = p[1]; a[o + 18] = p[2]; a[o + 19] = p[3]; a[o + 20] = q[0]; a[o + 21] = q[1]; a[o + 22] = q[2]; a[o + 23] = q[3]; }
  end() { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.sh) this.sh.visible = this.n > 0; if (this.n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * STRIDE); this.buf.needsUpdate = true; } }
}

// ---------- post
const FSV = `out vec2 uv0; void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}`;
const fsGeo = new THREE.BufferGeometry(); fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); fsGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
class Pass { constructor(fs, uniforms, opt = {}) { this.u = uniforms; this.m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FSV, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, ...opt }); this.mesh = new THREE.Mesh(fsGeo, this.m); this.mesh.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.mesh); } draw(r, rt) { r.setRenderTarget(rt); r.render(this.s, fsCam); } }
export { Pass };

const SKY = /*glsl*/`
uniform vec3 uZen,uHor,uCloudA,uCloudB,uMoonC,uMoonD; uniform vec4 uCl; uniform float uAur,uFlash; // cover, stars, moonsize, bands
float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*nz(p).x;p=p*2.07+.31;w*=.5;}return a;}
vec3 sky(vec3 rd){
 float y=max(rd.y,0.); vec3 mid=uZen*1.25+vec3(.05,.13,.16)*(uHor.g+.2); vec3 c=mix(uHor,mid,smoothstep(0.,.2,y)); c=mix(c,uZen,smoothstep(.12,.7,y)); float s=max(dot(rd,uSun),0.);
 c+=uFogS*(pow(s,5.)*.35+pow(s,40.)*.5); c=mix(c,uHor*1.04,smoothstep(.12,-.02,rd.y));
 if(uCl.y>0.){vec2 g=rd.xz/(abs(rd.y)+.35)*42.;vec2 id=floor(g);float h=h21(id);vec2 o=fract(g)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.6;float st=smoothstep(.09,.0,length(o))*step(.86,h);c+=st*uCl.y*vec3(1.1,1.15,1.3)*(.6+.6*sin(uTime*2.+h*90.))*smoothstep(.02,.3,rd.y);}
 if(uCl.y>1.){ float T=uTime*.21,k=floor(T),f=fract(T); vec2 h=vec2(h21(vec2(k,1.)),h21(vec2(k,2.))); if(h.x>.25&&f<.16&&rd.y>.05){ float a0=h.y*6.283; vec3 A=normalize(vec3(cos(a0),.75+.5*h.x,sin(a0))),B=normalize(vec3(cos(a0+.7),.28,sin(a0+.7))); float q=f/.16; vec3 P=normalize(mix(A,B,q)),D=normalize(B-A); vec3 r=rd-P; float al=dot(r,D); float ac=length(r-D*al); c+=vec3(1.5,1.7,2.)*smoothstep(.0035,.0,ac)*smoothstep(-.22,0.,al)*step(al,.004)*sin(q*3.14)*2.; } } // a star falls
 if(uAur>0.&&rd.y>.02){ vec3 av=vec3(0.); float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); for(int i=0;i<24;i++){ float f=(float(i)+an)/24.; float t=(1.+f*.9)/(rd.y+.12); vec2 p=rd.xz*t; float w=nz(p*.035+vec2(uTime*.0022,0.)).x-.5; float r=abs(nz(p*.06+w*.5+vec2(0.,uTime*.0016)).y-.5); float cur=smoothstep(.062,.0,r)*smoothstep(.3,.62,nz(p*.021-.2).z); av+=cur*mix(vec3(.1,1.25,.62),vec3(.62,.2,1.2),smoothstep(.15,.95,f))*(1.-f*.75); } c+=av*.05*uAur*smoothstep(.05,.3,rd.y); }
 // the broken moon: plates drifting off a dead face
 { vec3 md=uMoonD; vec3 mx=normalize(cross(vec3(0,1,0),md)),my=cross(md,mx); float dz=dot(rd,md); if(dz>.2){ vec2 q=vec2(dot(rd,mx),dot(rd,my))/dz/uCl.z; q=mat2(.88,-.47,.47,.88)*q; float r=length(q);
  if(r<3.4){ float best=0.; vec3 mc=vec3(0); float edge=1.;
   for(int i=0;i<16;i++){ float f=float(i); vec2 ce=vec2(cos(f*2.399),sin(f*2.399))*sqrt((f+.5)/16.)*.92; float dr=max(0.,ce.x-.05); vec2 off=vec2(dr*dr*1.7+dr*.15,(h21(vec2(f,3.))-.5)*dr*.9); vec2 lp=q-off; float nd=9.,sd=9.; float me=length(lp-ce);
     for(int j=0;j<16;j++){ if(j==i)continue; float g=float(j); vec2 cj=vec2(cos(g*2.399),sin(g*2.399))*sqrt((g+.5)/16.)*.92; vec2 mid=(ce+cj)*.5; sd=min(sd,dot(mid-lp,normalize(cj-ce))); }
     sd=min(sd,1.-length(lp)); if(sd>.012*step(.01,dr)+.004){ float zz=sqrt(max(0.,1.-dot(lp,lp))); vec3 mn=normalize(vec3(lp,zz)); float l=smoothstep(.02,.2,dot(mn,normalize(vec3(-.55,.35,.55)))); float cr=fb(lp*.17+.2); l*=.8+.35*smoothstep(.42,.56,cr); mc=uMoonC*(.2+.8*l); best=1.; edge=smoothstep(.004,.03,sd);} }
   float ringY=q.y+q.x*.18; float rr=length(vec2(q.x,ringY*7.)); float ring=smoothstep(1.35,1.5,rr)*smoothstep(3.3,2.6,rr)*(.35+.65*step(.5,nz(vec2(rr*.21,.4)).x))*step(.42,nz(vec2(atan(ringY*7.,q.x)*.8,rr*.3)).y+.1);
   float veil=smoothstep(.0,.28,rd.y); c=mix(c,mix(uMoonC*.5,mc,edge),best*(.55+.4*veil)*step(-.01,rd.y)); if(best<.5||ringY<0.)c=mix(c,uMoonC,ring*.34*veil); } } }
 // flat-painted cloud banks
 if(rd.y>-.02){ vec2 p=rd.xz/(rd.y+.16); vec2 w=uWind.xy*uTime*.0011; float a=fb(p*.055+w),b=fb(p*.11-w*.6+a*.35); float k=a*.62+b*.38; float e=.64-uCl.x*.34; float d1=smoothstep(e,e+.018,k),d2=smoothstep(e+.055,e+.075,k-.03*dot(normalize(rd.xz+.001),uSun.xz)); float f=smoothstep(.0,.13,rd.y); vec3 cc=mix(uCloudB,uCloudA,d2)+uFogS*pow(s,8.)*.4; c=mix(c,cc,d1*f*.92); }
 // far banded haze layers sitting on the horizon
 for(int i=0;i<3;i++){ float f=float(i); float a=atan(rd.z,rd.x); float hh=(.10-.028*f)*uCl.w*(.35+nz(vec2(a*.35+f*.37,.13*f+.2)).x*.9+.22*nz(vec2(a*1.7,f*.3)).y); float m=smoothstep(hh+.0025,hh,rd.y); c=mix(c,mix(uHor,uFogC,.32+.22*f)*(1.-.05*f),m*.85); }
 float sd=smoothstep(.99925,.9994,s)*step(uCl.y,1.2); c=mix(c,uSunC*3.2+.6,sd*step(0.,rd.y+.02)); c+=uFlash*vec3(.8,.9,1.2)*(.35+smoothstep(.45,.7,nz(rd.xz/(rd.y+.3)*.2+uFlash).x)); return c; }`;
const FOGF = /*glsl*/`
vec3 fogIt(vec3 c,vec3 p,vec3 rd,float d){ float h=max(p.y-uFog.z,-8.); float hf=exp(-h*uFog.y); float ch=max(uCam.y-uFog.z,-8.); float dh=h-ch; float integ=abs(dh)>.5?(exp(-ch*uFog.y)-exp(-h*uFog.y))/(dh*uFog.y):hf; float f=1.-exp(-d*uFog.x*clamp(integ,0.,3.)); float q=floor(f*7.+.5+(nz(p.xz*.004).x-.5)*1.1)/7.; f=mix(f,q,uFog.w*smoothstep(.12,.4,f)); float s=max(dot(rd,uSun),0.); return mix(c,uFogC+uFogS*(pow(s,4.)*.5),clamp(f,0.,1.)); }`;
export const FOG_GLSL = FOGF;
const COMP = COMMON + SKY + FOGF + /*glsl*/`
in vec2 uv0; out vec4 o; uniform sampler2D tC,tN; uniform vec2 uPx; uniform mat4 uIV; uniform vec2 uTan; uniform vec3 uInk; uniform float uInkW,uAO;
void main(){ vec2 uv=uv0; vec4 n0=texture(tN,uv); vec3 rv=vec3((uv*2.-1.)*uTan,-1.); float rl=length(rv); vec3 rd=normalize(mat3(uIV)*rv);
 vec2 wb=(nz(uv*vec2(3.1,1.9)).xy-.5)*uPx*2.4; vec2 px=uPx*uInkW; 
 vec4 a=texture(tN,uv+wb+vec2(px.x,0)),b=texture(tN,uv+wb-vec2(px.x,0)),c=texture(tN,uv+wb+vec2(0,px.y)),d=texture(tN,uv+wb-vec2(0,px.y)),m=texture(tN,uv+wb);
 float far=4000.; float z0=n0.w<=0.?far:n0.w; vec4 zz=vec4(a.w,b.w,c.w,d.w); zz=mix(zz,vec4(far),lessThanEqual(zz,vec4(0.))); float zm=m.w<=0.?far:m.w; vec4 iz=1./zz; float i0=1./zm;
 float ed=max(abs(iz.x+iz.y-2.*i0),abs(iz.z+iz.w-2.*i0))/max(i0,.0002); float zn=min(zm,min(min(zz.x,zz.y),min(zz.z,zz.w)));
 float en=max(max(1.-dot(a.xyz,m.xyz),1.-dot(b.xyz,m.xyz)),max(1.-dot(c.xyz,m.xyz),1.-dot(d.xyz,m.xyz))); if(zn>3000.)en=0.;
 vec4 col=texture(tC,uv); vec3 p=uCam+rd*z0*rl; vec3 cc;
 if(n0.w<=0.){ cc=sky(rd); } else { cc=col.rgb;
  if(uAO>0.){ float occ=0.; float rad=clamp(.55/z0,.004,.09); float an=h21(gl_FragCoord.xy)*6.28; vec3 vn=n0.xyz*mat3(uIV); vec3 vp=rv*z0; for(int i=0;i<8;i++){ float f=float(i)+.5; vec2 of=vec2(cos(an+f*2.4),sin(an+f*2.4))*sqrt(f/8.)*rad*vec2(uPx.x/uPx.y,1.); vec2 u2=uv+of; float zs=texture(tN,u2).w; if(zs<=0.)continue; vec3 sp=vec3((u2*2.-1.)*uTan,-1.)*zs-vp; float l=length(sp); occ+=max(0.,dot(vn,sp/max(l,.001))-.12)*smoothstep(1.1,.1,l); } cc*=mix(vec3(1.),uGndC*.9+.1,clamp(occ*.24*uAO,0.,.62)); } }
 if(n0.w>0.&&abs(col.a-.12)<.03){ // still water: walk the reflected ray across what was drawn, else the sky
  vec3 R=reflect(rd,n0.xyz); R.y=abs(R.y); vec3 vp=rv*z0,vr=R*mat3(uIV); float t=.12+z0*.012,st=.16+z0*.02,pt=0.; vec4 hit=vec4(0.); float jt=h21(gl_FragCoord.xy); t*=.8+.4*jt; for(int i=0;i<26;i++){ vec3 q=vp+vr*t; if(q.z>-.05)break; vec2 u=q.xy/(-q.z)/uTan*.5+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break; float zs=texture(tN,u).w; if(zs>0.&&-q.z>zs){ if(-q.z-zs<(t-pt)*1.6+.35){ float a0=pt,a1=t; for(int j=0;j<4;j++){ float am=(a0+a1)*.5; vec3 qm=vp+vr*am; vec2 um=qm.xy/(-qm.z)/uTan*.5+.5; float zm2=texture(tN,um).w; if(zm2>0.&&-qm.z>zm2)a1=am; else a0=am; u=um; } hit=vec4(texture(tC,u).rgb,smoothstep(0.,.08,min(min(u.x,1.-u.x),min(u.y,1.-u.y)*1.5))); hit.rgb=fogIt(hit.rgb,p+R*a1,R,a1); } break; } pt=t; t+=st; st*=1.27; }
  vec3 rf=hit.a>.99?hit.rgb:mix(sky(R),hit.rgb,hit.a); float f=pow(1.-clamp(dot(-rd,n0.xyz),0.,1.),2.2); cc=mix(cc,rf*.96,mix(.24,.9,f)); }
 float ink=max(smoothstep(.045,.13,ed),smoothstep(.22,.55,en)*smoothstep(70.,18.,zn)); ink*=col.a*smoothstep(900.,60.,zn); ink*=.78+.4*nz(uv*vec2(5.,3.)+.2).z;
 cc=mix(cc,cc*uInk+uInk*.02,clamp(ink,0.,1.)*.92);
 if(n0.w>0.) cc=fogIt(cc,p,rd,z0*rl);
 if(!(cc.r+cc.g+cc.b<1e5))cc=uFogC*.4; o=vec4(cc,1.); }`;
const DOWN = `precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=texture(t,uv0).rgb*4.; c+=texture(t,uv0+px*vec2(1,1)).rgb+texture(t,uv0+px*vec2(-1,1)).rgb+texture(t,uv0+px*vec2(1,-1)).rgb+texture(t,uv0+px*vec2(-1,-1)).rgb; c/=8.; c=min(c,vec3(24.)); if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/max(l,.001);} o=vec4(c,1.);} `;
const UPS = `precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float g; void main(){ vec3 c=vec3(0.); c+=texture(t,uv0+px*vec2(-1,0)).rgb*2.+texture(t,uv0+px*vec2(1,0)).rgb*2.+texture(t,uv0+px*vec2(0,1)).rgb*2.+texture(t,uv0+px*vec2(0,-1)).rgb*2.; c+=texture(t,uv0+px).rgb+texture(t,uv0-px).rgb+texture(t,uv0+px*vec2(1,-1)).rgb+texture(t,uv0+px*vec2(-1,1)).rgb; o=vec4(c/12.*g,1.);} `;
const RAYS = `precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D tN,tC; uniform vec2 sun; uniform float k; float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);} void main(){ vec2 d=(sun-uv0)/22.; vec2 p=uv0+d*h(gl_FragCoord.xy); vec3 a=vec3(0.); float w=1.; for(int i=0;i<22;i++){ if(texture(tN,p).w<=0.) a+=min(texture(tC,p).rgb,vec3(3.))*w; w*=.95; p+=d; } float l=max(0.,1.-length((sun-uv0)*vec2(1.6,1.))*.9); o=vec4(a/22.*k*l*l,1.);} `;
const FINAL = /*glsl*/`precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D tC,tB,tR,uNoise; uniform vec2 uPx; uniform float uTime,uHurt,uSlow,uSpeed,uExp,uSat,uFade,uKick,uBars,uMute; uniform vec3 uLift,uGain;
vec3 tone(vec3 x){ x*=uExp*.58; float m=max(x.r,max(x.g,x.b)); x=mix(x,vec3(m),smoothstep(1.2,9.,m)*.75); x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); return pow(x,vec3(1./2.2)); }
vec3 g(vec2 u){return texture(tC,u).rgb;}
float L(vec3 c){c=c/(1.+c);return dot(c,vec3(.3,.59,.11));}
void main(){ vec2 uv=uv0,c=uv-.5; uv=.5+c*(1.-uKick*.03*dot(c,c)*4.); vec2 p=uPx; vec3 M=g(uv),A=g(uv+vec2(-p.x,-p.y)*.5),B=g(uv+vec2(p.x,-p.y)*.5),C=g(uv+vec2(-p.x,p.y)*.5),D=g(uv+vec2(p.x,p.y)*.5);
 float lA=L(A),lB=L(B),lC=L(C),lD=L(D),lM=L(M); float mn=min(lM,min(min(lA,lB),min(lC,lD))),mx=max(lM,max(max(lA,lB),max(lC,lD))); vec2 dir=vec2(-((lA+lB)-(lC+lD)),(lA+lC)-(lB+lD)); float r=1./(min(abs(dir.x),abs(dir.y))+max((lA+lB+lC+lD)*.03,.008)); dir=clamp(dir*r,-6.,6.)*p; vec3 r1=.5*(g(uv+dir*-.1667)+g(uv+dir*.1667)),r2=r1*.5+.25*(g(uv-dir*.5)+g(uv+dir*.5)); float l2=L(r2); vec3 col=mx-mn<.03?M:((l2<mn||l2>mx)?r1:r2);
 float ca=uHurt*.006+uKick*.004+uSlow*.0025; if(ca>.0002){col.r=mix(col.r,g(uv+c*ca*2.).r,.9);col.b=mix(col.b,g(uv-c*ca*2.).b,.9);}
 col+=texture(tB,uv).rgb*.9+texture(tR,uv).rgb;
 col=tone(col); float l=dot(col,vec3(.25,.65,.1)); { float keep=smoothstep(.1,.34,col.r-max(col.g*1.8,col.b)); col=mix(col,mix(vec3(pow(l,1.15))*vec3(.94,.97,1.06),col*1.08,keep),uMute); } col=mix(vec3(l),col,uSat*(1.-uSlow*.45)); col=col*uGain+uLift*(1.-l); 
 float v=dot(c,c); col*=1.-v*.45; col=mix(col,col*vec3(.72,.86,1.1),uSlow*.55); col=mix(col,vec3(.55,.03,.02)*(.4+l),clamp(uHurt*smoothstep(.08,.5,v),0.,.85));
 if(uSpeed>.01){float an=atan(c.y,c.x);float s=texture(uNoise,vec2(an*1.6,uTime*.9)).x*texture(uNoise,vec2(an*3.1,-uTime*1.3)).y;col+=smoothstep(.36,.46,s)*smoothstep(.1,.42,v)*uSpeed*.28;}
 col+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.98,78.23)))*43758.5)-.5)*.022; col=pow(max(col,0.),vec3(1.0)); float bar=step(.5-.5*uBars*.22,abs(c.y)); col*=1.-bar*step(.01,uBars); o=vec4(col*(1.-uFade),1.); }`;

function noiseTex() { const n = 256, d = new Uint8Array(n * n * 4), r = new Rng(77);
  for (let ch = 0; ch < 4; ch++) { const f = new Float32Array(n * n); for (let o = 0, c = 8, a = 1; o < 5; o++, c *= 2, a *= 0.5) { const L = new Float32Array(c * c).map(() => r.f()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c, v = y / n * c, xi = u | 0, yi = v | 0; let fx = u - xi, fy = v - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const x1 = (xi + 1) % c, y1 = (yi + 1) % c; const A = L[xi + yi * c], B = L[x1 + yi * c], C = L[xi + y1 * c], D = L[x1 + y1 * c]; f[x + y * n] += a * (A + (B - A) * fx + (C - A) * fy + (A - B - C + D) * fx * fy); } }
    let mn = 1e9, mx = -1e9; for (const v of f) { mn = Math.min(mn, v); mx = Math.max(mx, v); } for (let i = 0; i < f.length; i++) d[i * 4 + ch] = (f[i] - mn) / (mx - mn) * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }

export class Gfx {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false }); r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false; r.setPixelRatio(1);
    this.canvas = canvas; this.scene = new THREE.Scene(); this.shadowScene = new THREE.Scene(); this.fx = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = true;
    this.cam = new THREE.PerspectiveCamera(62, 1, 0.08, 4000); this.scale = 1; this.auto = true; this.quality = 'high'; G.uNoise.value = noiseTex(); this.lights = [];
    const srt = () => { const t = new THREE.WebGLRenderTarget(2048, 2048, { type: THREE.UnsignedByteType }); t.depthTexture = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; return t; };
    this.s0 = srt(); this.s1 = srt(); for (const t of [this.s0, this.s1]) { r.setRenderTarget(t); r.clear(true, true, false); } G.uS0.value = this.s0.depthTexture; G.uS1.value = this.s1.depthTexture; this.lc = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600); this.frameN = 0;
    const HF = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }; this.HF = HF;
    this.main = new THREE.WebGLRenderTarget(4, 4, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }); this.main.textures[1].minFilter = this.main.textures[1].magFilter = THREE.NearestFilter;
    this.comp = new THREE.WebGLRenderTarget(4, 4, HF); this.rays = new THREE.WebGLRenderTarget(4, 4, HF); this.dn = Array.from({ length: 6 }, () => new THREE.WebGLRenderTarget(4, 4, HF)); this.up = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, HF));
    const C = hexU => ({ value: new THREE.Color(hexU) });
    this.pComp = new Pass(COMP, { ...LU(), tC: { value: this.main.textures[0] }, tN: { value: this.main.textures[1] }, uPx: { value: new THREE.Vector2() }, uIV: { value: new THREE.Matrix4() }, uTan: { value: new THREE.Vector2() }, uInk: C(0x2a1a22), uInkW: { value: 1 }, uAO: { value: 1 }, uZen: C(0x3c6fa0), uHor: C(0xf2d3a0), uCloudA: C(0xffffff), uCloudB: C(0xd8b090), uMoonC: C(0xf0e0d0), uMoonD: { value: v3(-0.5, 0.35, -0.8).normalize() }, uCl: { value: new THREE.Vector4(0.5, 0, 0.2, 1) } });
    this.pDn = new Pass(DOWN, { t: T(), px: { value: new THREE.Vector2() }, th: { value: 0 } }); this.pUp = new Pass(UPS, { t: T(), px: { value: new THREE.Vector2() }, g: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true }); this.pCopy = new Pass(`precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D t; void main(){o=texture(t,uv0);}`, { t: T() });
    this.pRay = new Pass(RAYS, { tN: { value: this.main.textures[1] }, tC: { value: this.comp.texture }, sun: { value: new THREE.Vector2() }, k: { value: 0 } });
    this.pFin = new Pass(FINAL, { tC: { value: this.comp.texture }, tB: { value: this.up[0].texture }, tR: { value: this.rays.texture }, uNoise: G.uNoise, uPx: { value: new THREE.Vector2() }, uTime: G.uTime, uHurt: { value: 0 }, uSlow: { value: 0 }, uMute: { value: 0 }, uSpeed: { value: 0 }, uExp: { value: 1 }, uSat: { value: 1.12 }, uFade: { value: 0 }, uKick: { value: 0 }, uBars: { value: 0 }, uLift: { value: v3() }, uGain: { value: v3(1, 1, 1) } }); this.fin = this.pFin.u;
    this.fxU = { ...LU(), tN: { value: this.main.textures[1] }, uPx: { value: new THREE.Vector2() } }; this.pre = []; this.ms = 16; this.frustum = new THREE.Frustum(); this.pv = new THREE.Matrix4(); this.resize();
  }
  resize(big) { const w = Math.max(2, window.innerWidth), h = Math.max(2, window.innerHeight), dpr = big || Math.min(window.devicePixelRatio || 1, this.quality === 'ultra' ? 2 : 1.5); this.r.setSize(w, h, false); const base = { low: 0.6, medium: 0.8, high: 1, ultra: 1 }[this.quality] * (this.quality === 'low' ? 1 : dpr); this.r.setPixelRatio(this.quality === 'low' ? 1 : dpr); this.r.setSize(w, h, false);
    const s = base * this.scale; const W = this.W = Math.max(64, Math.round(w * s)), H = this.H = Math.max(64, Math.round(h * s)); this.main.setSize(W, H); this.comp.setSize(W, H); this.rays.setSize(W >> 2, H >> 2); let a = W, b = H; this.dn.forEach((t, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); t.setSize(a, b); if (i < 5) this.up[i].setSize(a, b); }); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.pComp.u.uPx.value.set(1 / W, 1 / H); this.pFin.u.uPx.value.set(1 / W, 1 / H); this.fxU.uPx.value.set(1 / W, 1 / H); this.pComp.u.uInkW.value = Math.max(1, H / 900); }
  setQuality(q) { this.quality = q; this.scale = 1; G.uShadow.value = q === 'low' ? 0 : 1; this.pComp.u.uAO.value = q === 'low' || q === 'medium' ? 0 : 1; this.resize(); }
  light(p, color, radius, power = 1) { this.lights.push([p.x, p.y, p.z, radius, color.r * power, color.g * power, color.b * power, 0]); }
  cull(x, y, z, r) { const pl = this.frustum.planes; for (let i = 0; i < 6; i++) { const p = pl[i]; if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r) return false; } return true; }
  beginFrame() { this.lights.length = 0; this.cam.updateMatrixWorld(); this.pv.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.pv); }
  _shadow(rt, ext, mat, focus) { const L = this.lc, tx = ext * 2 / 2048, s = G.uSun.value; L.left = L.bottom = -ext; L.right = L.top = ext; L.updateProjectionMatrix(); L.position.copy(focus).addScaledVector(s, 260); L.up.set(0, 1, 0); L.lookAt(focus); L.updateMatrixWorld(); const m = L.matrixWorldInverse.elements; const X = m[12], Y = m[13]; m[12] = Math.round(X / tx) * tx; m[13] = Math.round(Y / tx) * tx; L.matrixWorldInverse.elements = m; L.matrixWorld.copy(L.matrixWorldInverse).invert(); L.matrixAutoUpdate = false; L.matrixWorldAutoUpdate = false;
    mat.multiplyMatrices(L.projectionMatrix, L.matrixWorldInverse); this.r.setRenderTarget(rt); this.r.clear(false, true, false); this.r.render(this.shadowScene, L); L.matrixAutoUpdate = true; L.matrixWorldAutoUpdate = true; }
  render(dt) {
    const r = this.r, cam = this.cam; r.info.reset(); G.uCam.value.setFromMatrixPosition(cam.matrixWorld);
    const F = G.uFocus.value; this.lights.sort((a, b) => ((a[0] - F.x) ** 2 + (a[2] - F.z) ** 2 - a[3] * a[3]) - ((b[0] - F.x) ** 2 + (b[2] - F.z) ** 2 - b[3] * b[3])); for (let i = 0; i < NL; i++) { const l = this.lights[i]; if (l) { G.uL.value[i].set(l[0], l[1], l[2], l[3]); G.uLC.value[i].setRGB(l[4], l[5], l[6]); } else { G.uL.value[i].set(0, -9999, 0, 0.001); G.uLC.value[i].setRGB(0, 0, 0); } }
    for (const p of this.pre) p(r, dt);
    if (G.uShadow.value) { const f0 = v3().copy(cam.getWorldDirection(v3())); f0.y *= 0.3; f0.normalize().multiplyScalar(14).add(F); this._shadow(this.s0, 26, G.uSM0.value, f0); if (this.frameN % 2 === 0) { f0.sub(F).multiplyScalar(4.5).add(F); this._shadow(this.s1, 120, G.uSM1.value, f0); } }
    this.frameN++;
    r.setRenderTarget(this.main); r.setClearColor(0, 0); r.clear(true, true, false); r.render(this.scene, cam);
    const u = this.pComp.u; u.uIV.value.copy(cam.matrixWorld); const th = Math.tan(cam.fov * Math.PI / 360); u.uTan.value.set(th * cam.aspect, th); this.pComp.draw(r, this.comp);
    r.setRenderTarget(this.comp); r.render(this.fx, cam);
    const sp = v3().copy(G.uSun.value).multiplyScalar(1000).add(G.uCam.value).project(cam); const vis = cam.getWorldDirection(v3()).dot(G.uSun.value); this.pRay.u.sun.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5); this.pRay.u.k.value = clamp(vis * 1.6 - 0.3) * (this.rayK ?? 0.35); this.pRay.draw(r, this.rays);
    let src = this.comp; this.dn.forEach((t, i) => { this.pDn.u.t.value = src.texture; this.pDn.u.px.value.set(1 / src.width, 1 / src.height); this.pDn.u.th.value = i === 0 ? 1.9 : 0; this.pDn.draw(r, t); src = t; });
    for (let i = 4; i >= 0; i--) { this.pCopy.u.t.value = this.dn[i].texture; this.pCopy.draw(r, this.up[i]); this.pUp.u.t.value = (i === 4 ? this.dn[5] : this.up[i + 1]).texture; this.pUp.u.px.value.set(1 / this.up[i].width, 1 / this.up[i].height); this.pUp.u.g.value = 0.85; this.pUp.draw(r, this.up[i]); }
    this.pFin.draw(r, this.post ? this.post.rt() : null); this.post?.draw(r);
    // dynamic resolution
    if (this.auto && dt > 0) { this.ms = damp(this.ms, dt * 1000, 1.2, dt); this._t = (this._t || 0) + dt; if (this._t > 2.5) { this._t = 0; const o = this.scale; if (this.ms > 21) this.scale = Math.max(0.5, this.scale - 0.12); else if (this.ms < 17.4) this.scale = Math.min(1, this.scale + 0.06); if (Math.abs(o - this.scale) > 0.01) this.resize(); } }
  }
  mood(b) { // apply a theatre's light
    const u = this.pComp.u, c = (t, h, k = 1) => t.copy(hex(h)).multiplyScalar(k); G.uSun.value.set(...b.sun).normalize(); c(G.uSunC.value, b.sunC, b.sunP ?? 2.2); c(G.uSkyC.value, b.skyC, b.ambP ?? 0.75); c(G.uGndC.value, b.gndC, b.ambP ?? 0.75); c(G.uFogC.value, b.fogC, b.fogP ?? 1); c(G.uFogS.value, b.fogS ?? b.sunC, b.fogSP ?? 0.6); G.uFog.value.set(...b.fog);
    c(u.uZen.value, b.zen); c(u.uHor.value, b.hor); c(u.uCloudA.value, b.cA); c(u.uCloudB.value, b.cB); c(u.uMoonC.value, b.moon); u.uMoonD.value.set(...b.moonD).normalize(); u.uCl.value.set(b.cover, b.stars ?? 0, b.moonS ?? 0.2, b.haze ?? 1); c(u.uInk.value, b.ink); this.pFin.u.uExp.value = b.exp ?? 1; this.pFin.u.uSat.value = b.sat ?? 1.12; this.rayK = b.rays ?? 0.35; this.pFin.u.uLift.value.set(...(b.lift ?? [0, 0, 0])); this.pFin.u.uGain.value.set(...(b.gain ?? [1, 1, 1])); G.uWind.value.set(...(b.wind ?? [1, 0.3, 0.6, 0])); G.uWet.value = b.wet ?? 0; G.uFrost.value = b.frost ?? 0; G.uMirror.value = b.mirror ?? 0; G.uHush.value = b.hush ?? 0; G.uAur.value = b.aur ?? 0; G.uFlash.value = 0;
  }
}
