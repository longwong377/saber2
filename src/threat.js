// One sign for one thing: a blow on its way to you. A ring at your feet closes as it comes, starting on the side it comes from,
// and whoever is swinging is lit along the edge. Gold can be turned aside. Red has teeth: step out of its way.
// Where something will fall, the ground itself fills up. All of it is told by the clock that lands the blow (`inc` in crowd.js).
import * as THREE from 'three';
import { clamp, smooth } from './util.js';
import { COMMON, solo } from './gfx.js';
const N = 64, RS = [0, 0.34, 0.66, 1], MAX = 9, VN = (N + 1) * RS.length, R0 = 0.95;
const FS = `uniform sampler2D tN; uniform vec2 uPx; uniform vec3 uHarm; in vec4 q,c; in float vd; out vec4 o;
float soft(float r,float by){ float z=texture(tN,gl_FragCoord.xy*uPx).w; if(z<=0.)z=9999.; return clamp((z-vd+by)/r+.6,0.,1.); }
void main(){ vec3 H=pow(uHarm,vec3(2.2)); float an=q.x,rm=q.y,R=q.z,kd=c.x,k=c.y,A=c.z,left=c.w,pi=3.14159265; float px=length(vec2(dFdx(rm),dFdy(rm)))+.001; float br=nz(vec2(an*.42+.5,rm*.23)).x,b2=nz(vec2(an*2.6,rm*3.1)).y; vec3 col=vec3(0.); float cov=0.,ink=0.;
 if(kd<1.5){ // the ring round you
  float red=step(.5,kd),a=abs(an)/pi,go=smoothstep(.16,.04,left); float zig=(abs(fract(an*14./(2.*pi)+.5)-.5)*2.-.5)*.17*red; float d=rm-R-(br-.5)*.07-zig;
  float on=smoothstep(-.012,.012,k-a+(b2-.5)*.05),th=mix(.026,.072+.03*b2,on)*(1.+.55*go); float ln=smoothstep(th+px,th-px,abs(d)); if(red>.5)ln*=mix(smoothstep(.05,.14,abs(fract(an*14./(2.*pi))-.5)),1.,on);
  vec3 g=mix(vec3(1.7,1.08,.30),H*1.7,red); vec3 lit=mix(g,mix(vec3(2.9,2.05,.70),H*2.4+vec3(.10,.03,.02),red),go); col=mix(vec3(.62,.55,.44)*mix(vec3(1.),H*1.3,red),lit,on); cov=ln*mix(.42,1.,on); ink=smoothstep(th+.115,th+.02,abs(d))*mix(.55,1.,on); col=mix(col,vec3(2.6,2.45,2.1),(1.-red)*on*smoothstep(th*.55,th*.2,abs(d))*.8);
  float tip=exp(-pow((k-a)*22.,2.))*(1.-go)*smoothstep(.13,.02,abs(d)); col+=g*tip*1.2; cov=max(cov,tip);
  // the point of it, coming in from the side it comes from
  float x=an*rm,y=rm-R-.10-(1.-k)*.62; float tr=min(y+.02,min(.46-y,(y*.52+.02-abs(x))*.88)); float tc=smoothstep(-px,px,tr-.012)*(1.-.5*smoothstep(.12,.40,y)*step(.5,b2)); ink=max(ink,smoothstep(-.06,0.,tr)*.8); col=mix(col,mix(g*1.15,lit,go),tc*(1.-ln)); cov=max(cov,tc);
  // step aside: two marks that point the way out
  if(red>.5){ float s=abs(an)-pi*.5,xx=s*rm,yy=rm-R-.24-.16*fract(uTime*2.2); float ch=abs(yy+abs(xx)*.75); float cc=smoothstep(.05+px,.05-px,ch)*step(abs(xx),.25)*step(0.,rm-R-.08); col=mix(col,H*1.8,cc); cov=max(cov,cc); ink=max(ink,smoothstep(.11,.05,ch)*step(abs(xx),.29)*.7); } }
 else { // ground that is about to be struck
  float d=rm-R-(br-.5)*.10*sqrt(R),W=.05+.018*R; float ed=smoothstep(W+px,W-px,abs(d)); float in_=step(rm,R),f=smoothstep(.06,-.06,rm-R*k-(b2-.5)*.5); float hat=smoothstep(.25,.45,abs(fract((rm*sin(an)+rm*cos(an))*.85+br*.7)-.5)); vec3 g=kd>3.5?vec3(2.5,1.75,.72):kd>2.5?vec3(1.3,.62,2.2):H*1.6; float go=smoothstep(.18,.0,left); col=g*(1.+.6*go)*mix(kd>3.5?.42:.7,1.,ed); cov=max(ed,in_*max(f*(.26+.34*hat+.3*go),.07)); ink=max(smoothstep(W+.12+.02*R,W,abs(d))*.6,in_*f*.34); }
 float s=soft(.10,kd<1.5?.42:.12)*A; /* grass does not hide the ring */ cov*=s; ink*=s; o=vec4(col*cov+vec3(.05,.03,.05)*ink*(1.-cov),max(ink,cov*.92)); }`;
// whoever you are looking at must be seen. How much something that stands at x, y, z, r wide, should thin out: 0 not at all
export const veil = (g, x, y, z, r) => { const s = g.eye_; if (!s) return 0; const dx = x - s.c.x, dy = y - s.c.y, dz = z - s.c.z, t = dx * s.x + dy * s.y + dz * s.z; if (t < 0.4 || t > s.l - 0.35) return 0; const o = Math.hypot(dx - s.x * t, (dy - s.y * t) * 0.6, dz - s.z * t); return 0.86 * clamp((r + 0.45 - o) / 0.4); };
const SF = new Float64Array(4);
const sent = (t, n) => { if (!t.updateRanges.length) solo(t); t.updateRanges[0].count = n; t.needsUpdate = true; };
export class Threat {
  constructor(g) { this.f = this.k0 = this.k = this.red = this.left = this.face = this.gun = undefined; this.g = g; const fx = g.fx; let M = fx.threat; if (!M) { const geo = new THREE.BufferGeometry(); const at = (k, n) => { const a = new THREE.BufferAttribute(new Float32Array(MAX * VN * n), n); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); return a; }; const I = [], C = RS.length; for (let m = 0; m < MAX; m++) for (let i = 0; i < N; i++) for (let j = 0; j < C - 1; j++) { const a = m * VN + i * C + j, b = a + C; I.push(a, b, a + 1, b, b + 1, a + 1); } geo.setIndex(I);
    M = fx.threat = new THREE.Mesh(geo, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: g.gfx.fxU,
      vertexShader: 'in vec4 a,b; out vec4 q,c; out float vd; void main(){ q=a; c=b; vec4 v=viewMatrix*vec4(position,1.); vd=-v.z; gl_Position=projectionMatrix*v; }', fragmentShader: COMMON + FS })); M.p = at('position', 3); M.a = at('a', 4); M.b = at('b', 4); M.frustumCulled = false; M.renderOrder = 3; g.gfx.fx.add(M); } this.m = M; this.n = 0; this.a = 0; this.lit = []; }
  // one ring or one disc, laid over whatever the ground does there
  lay(x, z, R, r0, r1, kd, k, A, left, face) { if (this.n >= MAX) return; const { p, a, b } = this.m, w = this.g.w, P = p.array, Q = a.array, B = b.array; let i = this.n++ * VN; const y0 = this.g.P.pos.y; for (let s = 0; s <= N; s++) { const an = (s / N * 2 - 1) * Math.PI, sx = Math.sin(an + face), cz = Math.cos(an + face); for (let t = 0; t < RS.length; t++) { const r = r0 + (r1 - r0) * RS[t], X = x + sx * r, Z = z + cz * r; SF[0] = X; SF[1] = Z; w.surfAt(SF); let h = SF[2]; if (kd < 2) h = clamp(h, y0 - 1.2, y0 + 0.9); P[i * 3] = X; P[i * 3 + 1] = h + 0.05; P[i * 3 + 2] = Z; Q[i * 4] = an; Q[i * 4 + 1] = r; Q[i * 4 + 2] = R; Q[i * 4 + 3] = 0; B[i * 4] = kd; B[i * 4 + 1] = k; B[i * 4 + 2] = A; B[i * 4 + 3] = left; i++; } } }
  // every blow on its way to this one: who, and how long until it lands
  coming(p) { const g = this.g, c = g.crowd_, L = []; if (!c || g.finale) return L; const now = c.now; for (const b of c.inc) if (b.p === p && !b.off && !(b.near && !b.near(p)) && !(b.a && b.f.pos.distanceTo(p.pos) > (b.f.T.reach || 3) + 5 + (b.f.r > 1 ? b.f.r : 0))) L.push({ f: b.f, left: b.land - now, red: !!(b.red || b.a?.red || b.f.heavyA && b.a) });
    for (let A_ = g.fighters, I_ = 0; I_ < A_.length; I_++) { const f = A_[I_]; const a = f.atk; if (f.team !== 1 || f.dead || !a || a.land || a.f || !a.dur || f.tgt !== p || !(f.T.melee || f.isRival)) continue; const q = a.t / a.dur; if (q >= a.h || f.pos.distanceTo(p.pos) > (f.T.reach || 3) + 3 + (f.r > 1 ? f.r : 0) || L.some(l => l.f === f)) continue; L.push({ f, left: ((f.T.melee === 'blade' || f.isRival ? a.w : (a.w + a.h) / 2) - q) * a.dur, red: !!(a.red || f.heavyA) }); }
    const v = c.v; if (v && v.p === p && (v.l.length || v.gone)) { const l = v.l[0] || this.gun; if (l) { this.gun = l; L.push({ f: l, all: v.l, left: v.land - now, gun: 1 }); } } return L.filter(l => l.left > -0.06).sort((a, b) => a.left - b.left); }
  draw(dt) { const g = this.g, p = g.P; this.n = 0; g.eye_ = null; this.after(); if (!p || p.dead || p.away || g.scene || g.camp || p.camOverride) { this.a = 0; return this.end(); }
    const lk = p.lk && !p.lk.dead ? p.lk : null, see = lk || (this.a > 0.1 && this.f && !this.f.dead ? this.f : p.tgt && !p.tgt.dead && p.tgt.pos.distanceTo(p.pos) < 12 ? p.tgt : null); if (see) { const e = this.e ||= { x: 0, y: 0, z: 0, l: 0, c: null }, q = see.pos, c = e.c = g.gfx.cam.position, y = q.y + (see.h || 1.8) * 0.55; e.x = q.x - c.x; e.y = y - c.y; e.z = q.z - c.z; e.l = Math.hypot(e.x, e.y, e.z) || 1; e.x /= e.l; e.y /= e.l; e.z /= e.l; g.eye_ = e; }
    const L = this.coming(p), l = L[0], SEE = 1.05; let on = 0; if (l && l.left < SEE) { if (this.f !== l.f) { this.f = l.f; this.k0 = 0; this.a *= 0.4; } const k = clamp(1 - l.left / SEE); on = 1; this.k = Math.max(k, 0); this.red = l.red ? 1 : 0; this.left = l.left; const to = Math.atan2(l.f.pos.x - p.pos.x, l.f.pos.z - p.pos.z); this.face = to; }
    this.a = on ? Math.min(1, this.a + dt * 9) : Math.max(0, this.a - dt * 7); if (this.a > 0.01 && this.k !== undefined && !p.mount) this.lay(p.pos.x, p.pos.z, R0, R0 - 0.2, R0 + 1.02, this.red, on ? this.k : 1, this.a, on ? Math.max(0, this.left) : 0.05, this.face);
    let n = 0; for (const q of L) { if (q.left > SEE || n > 2) break; n++; const k = clamp(1 - q.left / SEE); for (const f of q.all || [q.f]) { if (f.flash > 0.45) continue; this.lit.push([f, f.flash]); f.flash = (q.red ? 4 : 2) + 0.15 + 0.8 * k; } }
    if (lk && !(lk.flash > 0.02)) { this.lit.push([lk, lk.flash]); lk.flash = -1; } // a thin line round the one you hold in your eye
    for (const h of g.hazards) { if (h.team !== 1 && h.team !== 9 && h.team !== 0) continue; h.T ??= Math.max(0.3, h.t); const q = h.p.distanceToSquared(p.pos); if (q > 3600 || h.team === 0 && q > (h.r + 7) ** 2) continue; this.lay(h.p.x, h.p.z, h.r, 0, h.r * 1.12 + 0.3, h.gold ? 4 : h.team === 9 && h.v ? 3 : 2, clamp(1 - h.t / h.T), smooth(0, 0.15, h.T - h.t), h.t, 0); }
    this.end(); }
  // the light on them is only for the picture
  after() { for (const [f, v] of this.lit) if (f.flash > 1.5 || f.flash < 0) f.flash = v; this.lit.length = 0; }
  end() { const m = this.m; m.visible = this.n > 0; if (!this.n) return; m.geometry.setDrawRange(0, this.n * N * (RS.length - 1) * 6); sent(m.p, this.n * VN * 3); sent(m.a, this.n * VN * 4); sent(m.b, this.n * VN * 4); }
}
