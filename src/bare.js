// The plain way of painting, for a computer with little or no graphics card. The same shapes, colours and signs in a fight, and a tenth of the work.
import * as THREE from 'three';

export const BARE = { on: 0 };
// every material may carry a second, plain way to be painted (bare). Which one is used is asked when the card first learns it, and again after wake()
const P = THREE.ShaderMaterial.prototype;
P.onBeforeCompile = function (p) { if (BARE.on && this.bare) p.fragmentShader = this.bare; };
P.customProgramCacheKey = function () { return BARE.on && this.bare ? 'bare' : ''; };
export const lean = (m, bare) => { m.bare = bare; return m; };
export const relearn = (...scenes) => { for (const s of scenes) s?.traverse(o => { if (o.material?.bare) o.material.needsUpdate = true; }); };

// light without brushwork: a lit side, a dark side, one shadow and the nearest four lamps
export const LIGHT_B = /*glsl*/`
uniform mat4 uSM0; uniform sampler2DShadow uS0; uniform vec4 uL[8]; uniform vec3 uLC[8];
float shB(vec3 p,vec3 n){ if(uShadow<.5)return 1.; vec3 c=(uSM0*vec4(p+n*.06,1.)).xyz*.5+.5; if(any(lessThan(c.xy,vec2(.01)))||any(greaterThan(c.xy,vec2(.99)))||c.z>1.)return 1.; return texture(uS0,c-vec3(0.,0.,.0008)); }
vec3 lampB(vec3 p,vec3 n){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec3 l=uL[i].xyz-p; float r=uL[i].w,d2=dot(l,l); if(d2<r*r){ float d=sqrt(d2),a=1.-d/r; s+=uLC[i]*a*a*clamp(dot(n,l)/max(d,.001)*.8+.35,0.,1.); } } return min(s,vec3(1.6)); }
vec3 shadeB(vec3 p,vec3 n,vec3 alb,float ao){ float nl=dot(n,uSun),lit=smoothstep(-.03,.10,nl)*shB(p,n); return alb*(mix(uGndC,uSkyC,clamp(n.y*.65+.5,0.,1.))*(.35+.65*ao)+uSunC*lit*(.74+.22*smoothstep(.4,.6,nl))*(.7+.3*ao)+lampB(p,n)); }
`;

export const solidB = (COMMON, ROWS) => COMMON + LIGHT_B + /*glsl*/`
in vec3 vW,vN,vL; in vec4 vS; in vec2 vA; flat in vec4 vP; flat in vec3 vV; in float vD; in vec4 vC; flat in vec4 vK; flat in vec3 vQ;
#ifdef LEAF
in vec2 vUv;
#endif
uniform vec4 uSee; uniform vec3 uHarm;
#ifdef WHOLE
uniform float uKiln;
#endif
layout(location=0) out vec4 oC; layout(location=1) out vec4 oN; layout(location=2) out vec4 oV;
#ifdef CAPS
uniform highp sampler3D uVox; uniform vec3 uVoxA,uVoxB; uniform vec2 uDep;
#endif
void main(){ oV=vec4(0.);
#ifdef CAPS
 float uX=2.; { vec4 e=vec4(0.); for(int i=0;i<4;i++){ if(vK[i]<0.){ if(vC[i]<=vK[i])discard; e[i]=vK[i]/(vK[i]-vC[i]); } else if(vC[i]<0.) uX=min(uX,vK[i]/(vK[i]-vC[i])); } float a=max(max(e.x,e.y),max(e.z,e.w)); if(a<=.001||uX>1.||a>=uX) discard; vec3 q=vQ+(vL-vQ)*a; if(texture(uVox,(q-uVoxA)*uVoxB).r<.42) discard; gl_FragDepth=uDep.x-uDep.y*gl_FragCoord.w/a; }
#else
 if(any(lessThan(vC,vec4(0.)))) discard;
#endif
#ifdef LEAF
 if(length(vUv*2.-1.)>.8) discard;
#endif
#ifdef WHOLE
 if(uKiln>-.5&&uSee.w>.5){ vec3 e=uSee.xyz-uCam,q=vW-uCam; float L=max(length(e),.01),t=dot(q,e)/L,w=uSee.w>1.9?.45+.42*min(t,7.):.2+(uSee.w>1.5?min(t,7.)*.42:t*.27); if(t<L-(uSee.w>1.9?.15:.7)&&(length(q-e*(t/L))<w||length(q)<1.9)) discard; }
#endif
#ifdef CLOTH
 if(distance(vW,uCam)<1.4) discard;
#endif
 float row=(floor(vP.x)+.5)/${ROWS}.; int s=0; float m=vS.x; if(vS.y>m){m=vS.y;s=1;} if(vS.z>m){m=vS.z;s=2;} if(vS.w>m)s=3;
 vec4 pal=texture(uPal,vec2((float(s)+.5)/8.,row)); vec3 alb=pal.rgb,n=normalize(vN),V=normalize(uCam-vW); float emi=pal.a>.6?(pal.a-.6)*10.:0.,dis=vP.w;
 if(dis<-1.5){ vec3 e=uSee.xyz-uCam,q=vW-uCam; float L=max(length(e),.01),t=dot(q,e)/L; vec3 o=q-e*(t/L); o.y*=.55; float man=step(dis,-3.5),k=smoothstep(0.,.45,-dis-2.-2.*man); if(t<L+.35&&(length(o)<mix(.82,1.25,man)*k*clamp(t/L,0.,1.)||length(q)<1.7*k)) discard; }
 else if(dis<-.02){ if(1.-abs(dot(n,V))<mix(-.2,.70,-dis*1.05)) discard; }
 else if(dis>0.&&vD>4.4){ float k=nz(vL.xy*.9+vL.z*.7).x; if(k<dis)discard; if(k<dis+.05)emi=2.; }
 bool inside=!gl_FrontFacing;
#ifdef WHOLE
 if(inside&&uKiln>-.5){ float hot=vP.y; vec3 c=mix(alb*.72*(uSkyC+.4*uSunC),mix(vec3(1.5,.32,.05),vec3(4.2,2.3,.8),smoothstep(.3,.95,hot)),uKiln<.5?smoothstep(.12,.55,hot)*.95:smoothstep(.02,.3,hot)); oC=vec4(c,.5); oN=vec4(-n,vD); return; }
#endif
 if(inside)n=-n;
 vec3 c; float e=1.-max(dot(n,V),0.); if(emi>0.) c=alb*emi; else { c=shadeB(vW,n,alb,vA.x); if(pal.a>.02) c+=uSunC*alb*pow(max(dot(n,normalize(uSun+V)),0.),24.)*1.6+alb*uSkyC*.35; c+=uSkyC*smoothstep(.45,.95,e)*(.10+alb*.35);
#ifdef WHOLE
  if(abs(uKiln)>.5)
#endif
  c=max(c,(alb+.012)*(uSkyC*.52+.055))+uSunC*(alb*.6+.08)*smoothstep(.56,.66,e)*smoothstep(.02,.30,dot(n,uSun)); }
 if(vP.z>1.5){ float rd=step(3.5,vP.z),k=fract(vP.z); vec3 tc=mix(vec3(2.5,1.55,.42),pow(uHarm,vec3(2.2))*3.+vec3(.12,.03,.02),rd); float far=smoothstep(5.,22.,vD)*.22,w=smoothstep(mix(.80,.52,k)-far,mix(.98,.82,k)-far,e); c=mix(c,c*.72,k*.4)+tc*(w*(.65+1.1*k)+.055*k+.03); }
 if(vP.z<-.25&&vP.z>-.5) c*=.78; else if(vP.z<-.01&&vP.z>-.5) c=mix(c,vec3(1.7),smoothstep(.68,.88,e)*-vP.z*2.3);
 if(vP.z<-.5) c=mix(c,vec3(2.1,1.75,1.15),smoothstep(.66,.84,e)*.85);
 float fl=vP.z>1.5?0.:clamp(vP.z,0.,1.); c=mix(c,vec3(3.2,3.0,2.7),smoothstep(.78,.9,fl)*.82)+vec3(2.6,2.2,1.6)*smoothstep(.62,.86,e)*fl*.5;
 c=mix(c,uFogC*.5,smoothstep(uWater+.05,uWater-.3,vW.y)*.6); oC=vec4(c,emi>0.?.25:1.); oN=vec4(n,vD); }`;

// the ground: its colours, its water, the way across it, and everything that has happened to it
export const groundB = (COMMON, DENT, WAY) => COMMON + LIGHT_B + /*glsl*/`
in vec3 vW,vN; in float vD,vA; layout(location=0) out vec4 oC; layout(location=1) out vec4 oN; layout(location=2) out vec4 oV; uniform vec3 g0,g1,g2,g3,wa,wb; uniform float uTrod,uLava,uSnow,uRip,uMirror,uKind,uHush,uDen,uEar; uniform vec3 uGlowG,ga,gb; uniform vec4 uWay;
${WAY}
void main(){ oV=vec4(0.); vec3 p=vW,n=normalize(vN),V=normalize(uCam-p); vec2 q=p.xz,mu=q*uMarkB.z+.5; vec4 mk=all(greaterThan(mu,vec2(0.)))&&all(lessThan(mu,vec2(1.)))?texture(uMark,mu):vec4(0.); float dn=texture(uDent,q/${DENT}.+.5).r,vH=dn+vA;
 vec4 a0=nz(q*.013),a1=nz(q*.05+.4),a2=nz(q*.31); float m0=a0.x,m1=a1.y,m2=a2.z;
 if(vH<uWater){ float d=uWater-vH; vec2 w=vec2(nz(q*.045+vec2(uTime*.012,uTime*.008)).x,m1);
  if(uLava>.5){ float cr=w.x*.6+m2*.4,k=smoothstep(.5,.62,cr-smoothstep(.5,0.,d)*.25); oC=vec4(mix(mix(wa*2.6,wb*3.4,smoothstep(.38,.2,cr)),vec3(.05,.025,.03),k)+wa*2.*smoothstep(.06,0.,abs(cr-.53)),0.); oN=vec4(0.,1.,0.,vD); return; }
  vec3 wn=normalize(vec3((w.x-.5)*.3,1.,(w.y-.5)*.3)),R=reflect(-V,wn); R.y=abs(R.y); vec3 c=mix(wb,wa,smoothstep(.05,1.5,d))*(uSkyC*.8+uSunC*(.45*shB(p,vec3(0.,1.,0.))+.05)); c=mix(c,uEnvK>0.?envl(R,1.5):uSkyC*1.4,mix(.18,.85,pow(1.-max(dot(wn,V),0.),2.5))); c=mix(c,uSkyC+uSunC*.5,smoothstep(.14,.0,d-.04)*.7); oC=vec4(c,.25); oN=vec4(wn,vD); return; }
 float cl=smoothstep(.2,.26,1.-n.y+(m1-.5)*.14); vec3 alb=mix(g0,g2,smoothstep(.47,.55,m0*.65+m1*.35)); alb=mix(alb,g3,smoothstep(.62,.66,m1*.6+m2*.4)*.45); alb=mix(alb,mix(g1,g3,smoothstep(.45,.55,nz(vec2(p.y*.17+m1*.25,m0*.3)).x)),cl*(1.-uSnow*.4));
 if(uDen>.05&&uSnow<.5){ float gc=nz(q*.017+.13).x*.6+a1.x*.4,gk=smoothstep(.84-uDen,1.16-uDen,gc+(uDen-.5)*.35)*smoothstep(.72,.84,n.y)*step(uWater+.12,vH)*smoothstep(-.12,0.,dn+.1); vec3 gr=mix(ga,gb,clamp((a2.x-.3)*1.5,.1,.95))*(1.-.5*step(.001,uGlowG.g)); alb=mix(alb,gr,gk*.8*smoothstep(.25,.95,uDen)*smoothstep(4.,16.,length(q-uCam.xz))*(1.-uTrod)); }
 if(uWay.w>.5){ float r0=length(q); vec2 w=way(q); if(uWay.w<3.5){ float fr=smoothstep(26.,44.,r0)*smoothstep(190.,150.,r0)*smoothstep(.8,.9,n.y); if(uWay.w<1.5){ float k=h21(floor(vec2(w.x/31.,w.y/13.))); alb=mix(alb,k<.42?mix(ga,gb,.6)*.85:k<.74?mix(g2,gb,.42)*.9:g1*.85,fr*.85); } else alb=mix(alb,g3*vec3(.8,.92,.8),fr*smoothstep(.16,.05,abs(fract(vH*1.35+m1*.9)-.5))*.6); }
  float vw=abs(w.y+(m2-.5)*.7),pw=smoothstep(2.,1.2,vw)*smoothstep(150.,120.,r0)*smoothstep(.72,.84,n.y); alb=mix(alb,mix(g2,g1,.35+.3*m2),pw*.9); }
 alb*=(.93+.14*m2)*.86; alb=mix(alb,mix(g1,g3,step(.5,m2))*.62,smoothstep(-.1,-.5,dn)*.85); alb*=1.-.28*clamp(mk.b,0.,1.); if(uTrod>.5) alb=mix(alb,vec3(.56,.38,.23),smoothstep(.42,.5,mk.b+(m1-.5)*.34)*.94); alb=mix(alb,alb*.2+vec3(.05,.041,.04),clamp(mk.g,0.,.92));
 alb=mix(alb,vec3(.78,.86,.98),uFrost*smoothstep(.30,.42,m1*.6+m0*.4+n.y*.35-.32)*(1.-mk.g)*.9); alb*=1.-uWet*.34;
 vec3 c=shadeB(p,n,alb,1.)+alb*uGlowG*(1.-uHush*clamp(mk.a,0.,1.)); float hc=mk.r; c=mix(c,c*.25,smoothstep(.05,.5,hc)*.8)+mix(vec3(1.2,.16,.02),vec3(2.6,1.05,.22),smoothstep(.45,1.1,hc))*smoothstep(.12,.7,hc);
 if(uHush<.5) c=mix(c,vec3(.86,.5,.12)*(uSkyC*.9+uSunC*.6),smoothstep(.34,.5,mk.a*.62+a2.x*.55-.12)*.92*step(.03,mk.a)); oC=vec4(c,1.); oN=vec4(n,vD); }`;

export const bladeB = (COMMON) => COMMON + LIGHT_B + `in vec3 vW,vC,vNn; in float vD,vT,vG,vF; in vec2 vQ; uniform float uGlow;
 layout(location=0) out vec4 oC; layout(location=1) out vec4 oN; layout(location=2) out vec4 oV; void main(){ oV=vec4(0.); vec3 c=vC*(mix(uGndC,uSkyC,.7)*(.35+.65*vT)+uSunC*shB(vW,vec3(0.,1.,0.))*(.62+.35*vT)); c=c*mix(.22,1.,vG)+vC*uGlow*vG*smoothstep(.45,1.,vT); oC=vec4(c,0.); oN=vec4(0.,1.,0.,vD); }`;

// the sky from its own small picture, one line round things, and the mist
export const joinB = (COMMON, FOGF) => COMMON + FOGF + /*glsl*/`
in vec2 uv0; out vec4 o; uniform sampler2D tC,tN,tS; uniform vec2 uPx,uTan; uniform mat4 uIV; uniform vec3 uInk; uniform vec4 uHue; uniform float uFlash;
void main(){ vec2 uv=uv0; float z0=texture(tN,uv).w; vec3 rv=vec3((uv*2.-1.)*uTan,-1.); float rl=length(rv); vec3 rd=mat3(uIV)*rv/rl;
 vec4 z=vec4(texture(tN,uv+vec2(uPx.x,0.)).w,texture(tN,uv-vec2(uPx.x,0.)).w,texture(tN,uv+vec2(0.,uPx.y)).w,texture(tN,uv-vec2(0.,uPx.y)).w); z=mix(z,vec4(4000.),lessThanEqual(z,vec4(0.))); float zz=z0<=0.?4000.:z0,i0=1./zz; vec4 iz=1./z; float ed=max(abs(iz.x+iz.y-2.*i0),abs(iz.z+iz.w-2.*i0))/max(i0,.0002),zn=min(zz,min(min(z.x,z.y),min(z.z,z.w)));
 vec3 cc; float a=1.; if(z0<=0.){ cc=textureLod(tS,eqr(rd),0.).rgb; cc+=uSunC*2.6*smoothstep(.9988,.9993,dot(rd,uSun))+uFlash*vec3(.5,.55,.7); } else { vec4 c=texture(tC,uv); a=c.a; cc=fogIt(c.rgb,uCam+rd*z0*rl,rd,z0*rl); if(uHue.w>.002){ vec3 p=uCam+rd*z0*rl; float k=uHue.w*smoothstep(-.7,.7,min(length(p.xz-uHue.xy)-uHue.z,distance(p,uFocus)-2.5)),g=dot(cc,vec3(.32,.52,.16)); cc=mix(cc,vec3(g)*vec3(.96,.98,1.05),k); } }
 float ink=smoothstep(.06,.16,ed)*a*smoothstep(700.,40.,zn); cc=mix(cc,cc*(.10+.22*uInk)+uInk*.04,ink*.85); if(!(cc.r+cc.g+cc.b<1e5))cc=uFogC*.4; o=vec4(cc,1.); }`;

// who paints: the name of the card, and whether it is a card at all or the processor doing the card's work
export function painter(gl) { let name = ''; try { const x = gl.getExtension('WEBGL_debug_renderer_info'); name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch { /* it keeps its name to itself */ }
  let soft = /swiftshader|llvmpipe|softpipe|software|basic render|lavapipe/i.test(name); if (!soft) try { const c = document.createElement('canvas'), t = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }); if (!t) soft = true; else t.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* then we do not know */ }
  const m = /^ANGLE \([^,]*, *(.*?)(?: Direct3D.*| \(0x.*|, .*)?\)$/.exec(name); return { name: (m ? m[1] : name).replace(/^ANGLE Metal Renderer: /, '').replace(/\((R|TM)\)/g, '').slice(0, 60), soft }; }
// how to give it the card back, in the words of the browser that is in use
export function cure() { const u = navigator.userAgent; if (globalThis.DESK) return 'Update the driver of your graphics card, then start the game again.'; if (/Firefox/.test(u)) return 'In Firefox, open Settings, then Performance, and turn on hardware acceleration. Then restart the browser.'; if (/Chrome|Edg/.test(u) && !/Mobile/.test(u)) return 'Open your browser\u2019s Settings, then System, and turn on \u201cUse graphics acceleration when available\u201d. Then restart the browser.'; return 'Turn on hardware acceleration in your browser\u2019s settings, or try another browser.'; }
