// The land below home, stood in. One valley of the country farland.js draws from above, laid out again from the same numbers (farshape.js) at the size of a person:
// the village by the bend, the river, the fields, the bell in the lake, and the Camp's own wall behind.
// Here: its light, its ground, and how the ground and the grass are painted so that the two pictures are one place.
import * as THREE from 'three';
import { clamp, smooth, lerp, noise2, fbm2 } from './util.js';
import { THEATRES } from './theatres.js';
import { CAMP_T, HOUR_K, hour, campHeight, brink } from './campland.js';
import { WL, VIL, water, road, wood, fields, PLOT } from './farshape.js';

// where the middle of it lies in the far country's own measure, and how much higher everything counts here: the water is at nought
export const OX = 25, OZ = 310, OY = -WL, HALF = 256, EDGE = 236;
export const toFar = (x, z) => [x + OX, z + OZ], fromFar = (x, z) => [x - OX, z - OZ];
export const VILLAGE = [VIL[0][0] - OX, VIL[0][1] - OZ, VIL[0][2]], BELL = [-144 - OX, 394 - OZ];
export const DEEP = -1.18; // nobody is ever out of their depth
// how far inside the valley a place is: under nought it belongs to the far picture. The wall of the Camp is one side of it
export const inside = (x, z) => { const X = x + OX, Z = z + OZ; return Math.min(249 - Math.max(Math.abs(x), Math.abs(z)), Math.hypot(X, Z) - brink(Math.atan2(X, Z)) - 44); };
let raw = null; const far = () => { if (!raw) { raw = campHeight(7); raw.far = 1; } return raw; }; export const farRaw = far;
// levelled a little: the green in the village, and the meadow where she comes down
export const GREEN = [VILLAGE[0] - 3, VILLAGE[1] - 2, 17], LAND = [31, -86], SPIT = [-167, 11], FOLD = [150, -44];
// the far houses, so that each stands on a level step of its own
let flats = []; export const level = (homes) => { flats = homes.filter(e => e.length > 4 || e[2] > 5).map(e => [...fromFar(e[0], e[1]), e[2] === 9 ? 9 : 6.6]); };
// ways that people have trodden and the far country is too far off to show: to the water, to the fold, to the bell, and a ride along the river
export const PATHS = [[[31, -97], [33, -86], [36, -77]], [[-174, -66], [-172, -48], [-171, -24], [-168, -6], [-167, 11]], [[180, -128], [181, -110], [176, -84], [166, -64], [157, -52]], [[40, -80], [70, -70], [104, -64], [136, -52], [148, -53]]];
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const path = (x, z) => { let d = 99; for (const p of PATHS) for (let i = 1; i < p.length; i++) d = Math.min(d, seg(x, z, p[i - 1], p[i])); return d + 1.3 + 0.5 * noise2(x * 0.11, z * 0.11, 77); };
export function valeHeight() { const f = far(); const at = (x, z) => f(x + OX, z + OZ) + OY, fl = [[GREEN[0], GREEN[1], GREEN[2]], [LAND[0], LAND[1], 13], [FOLD[0], FOLD[1], 11], ...flats].map(e => [...e, Math.max(0.5, at(e[0], e[1]))]), hits = [];
  // only the few that are near are asked
  const net = new Map(); for (const e of fl) { const R = e[2] * 2; for (let i = Math.floor((e[0] - R) / 16); i <= Math.floor((e[0] + R) / 16); i++) for (let j = Math.floor((e[1] - R) / 16); j <= Math.floor((e[1] + R) / 16); j++) { const k = i * 1000 + j; (net.get(k) || net.set(k, []).get(k)).push(e); } } const none = hits;
  return (x, z) => { let h = at(x, z); for (const [a, b, r, y] of net.get(Math.floor(x / 16) * 1000 + Math.floor(z / 16)) || none) { const d = Math.hypot(x - a, z - b); if (d < r * 2) h = lerp(h, y, smooth(r * 2, r * 0.8, d) * 0.9); }
    if (h > 0.05 && Math.abs(x) < 262 && Math.abs(z) < 262) h += 0.10 * noise2(x * 0.17, z * 0.17, 61) + 0.22 * fbm2(x * 0.045, z * 0.045, 2, 62) * smooth(0.05, 1.2, h);
    if (h >= 0.05) return h; return Math.max(DEEP, h * 0.55 - 0.02); }; }

export const VU = { uVa: { value: null }, uVb: { value: null }, uCrop: { value: 1 } };
export const VALE_T = { ...CAMP_T, vu: VU, name: 'The Vale', line: 'The land below', hf: valeHeight, water: 0, waterC: [0x1b5f78, 0x7cc4bc], relief: 'plain', amp: 0, reach: HALF, rim: 1e4, fog: [0.0011, 0.0125, 38, 0.3], grass: { a: 0x2f5a28, b: 0xa8b850, d: 1, h: 0.5 }, sow: (s, k) => sow(s, k) };
Object.defineProperty(THEATRES, 'vale', { value: VALE_T }); // whoever goes through the lands does not find it
const OWN = ['name', 'line', 'hf', 'water', 'waterC', 'fog', 'grass', 'relief', 'reach', 'rim', 'sow'];
export function valeHour(i, j = i, t = 0) { const h = hour(HOUR_K[i], HOUR_K[j], t); for (const k of OWN) h[k] = VALE_T[k]; const n = lerp(i === 4 ? 1 : 0, j === 4 ? 1 : 0, t), d = lerp(i === 0 ? 1 : 0, j === 0 ? 1 : 0, t); h.fog = [0.0011 + 0.0006 * n + 0.0016 * d, 0.0125, 38 - 8 * d, 0.3]; return h; }

// ---- the map the ground and the grass are painted from. One corner to a metre
// A: how far to the road (32 m), wood, field, trodden and paved.  B: inside() (64 m each way), how far to the water (32 m each way), gravel, garden
const MN = 512; let map = null;
export const paved = (x, z) => { const d = Math.hypot(x - GREEN[0], z - GREEN[1]), R = Math.hypot(x - VILLAGE[0], z - VILLAGE[1]), r = road(x + OX, z + OZ); return Math.max(smooth(15.5, 12, d + 2.5 * noise2(x * 0.16, z * 0.16, 71)), smooth(4.2, 2.6, r) * smooth(74, 60, R)); };
export function chart(stand, homes) { if (map) return map; const A = new Uint8Array(MN * MN * 4), B = new Uint8Array(MN * MN * 4), q = [0, 1, 0, 0, 0], b = (v) => clamp(v) * 255;
  // the farland is asked at every second corner and the ones between are drawn out of those: nobody can tell, and it is four times as quick
  const M2 = MN / 2 + 1, W = new Float32Array(M2 * M2), F = new Float32Array(M2 * M2), D = new Float32Array(M2 * M2), S = new Float32Array(M2 * M2); for (let j = 0; j < M2; j++) for (let i = 0; i < M2; i++) { const x = i * 2 - HALF, z = j * 2 - HALF, X = x + OX, Z = z + OZ, o = i + j * M2; S[o] = inside(x, z); D[o] = water(X, Z); if (S[o] < -16) continue; stand(X, Z, q); F[o] = fields(X, Z, q[1]); W[o] = wood(X, Z, q[0], q[1], F[o]); }
  const get = (T, i, j) => { const a = i >> 1, c = j >> 1, u = (i & 1) / 2, v = (j & 1) / 2, o = a + c * M2; return (T[o] * (1 - u) + T[o + 1] * u) * (1 - v) + (T[o + M2] * (1 - u) + T[o + M2 + 1] * u) * v; };
  const yard = new Float32Array(MN * MN); for (const e of homes) { const [hx, hz] = fromFar(e[0], e[1]), r = e.length > 4 ? 8.5 : 11; for (let j = Math.max(0, Math.floor(hz - r + HALF)); j < Math.min(MN, hz + r + HALF); j++) for (let i = Math.max(0, Math.floor(hx - r + HALF)); i < Math.min(MN, hx + r + HALF); i++) { const o = i + j * MN; yard[o] = Math.max(yard[o], smooth(r, r - 3.5, Math.hypot(i + 0.5 - HALF - hx, j + 0.5 - HALF - hz))); } }
  for (let j = 0; j < MN; j++) for (let i = 0; i < MN; i++) { const x = i + 0.5 - HALF, z = j + 0.5 - HALF, o = (i + j * MN) * 4, s = get(S, i, j); B[o] = b(s / 128 + 0.5); if (s < -14) continue; const w = get(D, i, j), y = yard[i + j * MN]; A[o] = b(Math.min(road(x + OX, z + OZ), path(x, z)) / 32); A[o + 1] = b(get(W, i, j)); A[o + 2] = b(get(F, i, j) * (1 - y)); A[o + 3] = b(Math.max(paved(x, z), y * 0.55)); B[o + 1] = b(w / 64 + 0.5); B[o + 2] = b(smooth(0.1, 0.45, noise2(x * 0.021, z * 0.021, 73))); B[o + 3] = b(y); }
  return map = { A, B }; }
const tex = (d) => { const t = new THREE.DataTexture(d, MN, MN); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
export function chartOn(m) { chartOff(); VU.uVa.value = tex(m.A); VU.uVb.value = tex(m.B); }
export function chartOff() { VU.uVa.value?.dispose(); VU.uVb.value?.dispose(); VU.uVa.value = VU.uVb.value = null; }
// the same map, asked from here
const pick = (T, k) => (x, z) => { if (!map) return 0; const i = clamp(Math.floor(x + HALF), 0, MN - 1), j = clamp(Math.floor(z + HALF), 0, MN - 1); return map[T][(i + j * MN) * 4 + k] / 255; };
export const roadAt = (x, z) => pick('A', 0)(x, z) * 32, woodAt = pick('A', 1), fieldAt = pick('A', 2), waterAt = (x, z) => (pick('B', 1)(x, z) - 0.5) * 64;

// ---- the paint. world.js gives its own ground and its own blade; these lines go in where the ground has its first colour and where a blade learns how high it is
const HEAD = `uniform sampler2D uVa,uVb; uniform float uCrop; const vec2 VO=vec2(${OX}.,${OZ}.); float PT; ${PLOT.replace('float t=step(.45,hi(id,2u));', 'float t=step(.45,hi(id,2u)); PT=t;')}`;
const PAINTED = ` vec4 va=texture(uVa,q/${MN}.+.5),ve=texture(uVb,q/${MN}.+.5); if(ve.r*128.-64.<-7.)discard; vec3 vN2=vec3(0.); float vGrain=1.;
 { vec2 fq=q+VO; float rd=va.r*32.+(m2-.5)*1.1,wo=va.g,fi=va.b,pv=va.a,sd=ve.g*64.-32.,sf=smoothstep(70.,14.,vD),far=1.-sf;
  float M0=nz(fq*.0061).x,M1=nz(vec2(fq.x*.8+fq.y*.6,fq.y*.8-fq.x*.6)*.0207).y,M3=nz(fq*.00137+.6).w,M2=nz(fq*.087+.3).z,d0=nz(q*.83).z,d1=nz(q*2.7+.3).x;
  vec3 c=mix(g0,g2,smoothstep(.40,.60,M0*.6+M1*.4)); c=mix(c,vec3(.47,.42,.15),smoothstep(.50,.64,M3+(M1-.5)*.35)*.62*smoothstep(4.,40.,sd)); c=mix(c,g3*.8,smoothstep(.60,.68,M1*.6+M2*.4)*.5); c=mix(c,vec3(.24,.42,.13),smoothstep(34.,8.,sd)*.55); c*=.80+.42*M2; c*=.86+.22*d0+.10*(d1-.5);
  float on=step(.42,fi+(M1-.5)*.3)*(1.-smoothstep(.1,.5,pv));
  if(on>.5){ float ed; vec4 pl=plot(fq,ed); float k=pl.x; vec2 dir=PT>.5?vec2(-.47,.88):vec2(.88,.47); float wd=smoothstep(.2,.8,abs(fract(pl.y/3.6)-.5)*2.),f1=pl.y/.78,fu=abs(fract(f1)-.5)*2.,row=0.; vec3 e;
   if(k<.24){ e=mix(vec3(.30,.215,.085),vec3(.56,.43,.13)*(.86+.24*wd),far*.8+.2); if(pl.z>.62)e=mix(e,vec3(.62,.07,.035),smoothstep(.62,.68,nz(fq*.39).y*.6+nz(fq*.021+k).x*.4)*far*.8); }
   else if(k<.44){ vec3 s=vec3(.235,.150,.085)*(.8+.4*d0); if(pl.z>.5){ float d2=abs(fract(pl.w/3.6)-.5)*2.; e=mix(s,mix(vec3(.17,.33,.10),vec3(.30,.42,.24),step(.75,pl.z)),smoothstep(.75,.35,length(vec2(d2,wd*2.-1.)*.9))); } else { row=1.; e=mix(s,vec3(.20,.32,.08),mix(.55,smoothstep(.35,.75,fu),sf)); } }
   else if(k<.58){ row=1.; e=vec3(.255,.160,.092)*(.72+.5*mix(.5,fu,sf))*(.82+.3*d0); }
   else if(k<.72){ e=vec3(.60,.50,.16)*(.80+.24*mix(.5,fu,sf))*(.8+.3*d0); e=mix(e,vec3(.30,.20,.11),smoothstep(.5,.75,d1)*.45*sf); }
   else if(k<.88){ e=mix(g0,g2,k*4.-3.)*(.86+.2*d0); }
   else if(k<.94){ row=1.; e=mix(vec3(.26,.19,.12)*(.8+.4*d0),vec3(.40,.26,.42),mix(.7,smoothstep(.3,.7,fu),sf)); }
   else { e=mix(vec3(.20,.30,.09),vec3(.34,.40,.13),wd)*(.85+.3*d0); }
   vN2=vec3(dir.x,0.,dir.y)*(fract(f1)<.5?-1.:1.)*row*.42*smoothstep(46.,9.,vD); e*=.80+.40*M2; e=mix(e,e*vec3(1.12,.98,.8),smoothstep(.5,.7,nz(fq*.019+k).x)*.6); float he=smoothstep(2.6,1.2,ed+(M2-.5)*2.); e=mix(e,mix(g0*.7,vec3(.14,.17,.06),.5),he*.75); c=mix(c,e,.94); }
  // under trees: needles and old leaves
  { float w=smoothstep(.36,.60,wo+(M1-.5)*.35)*(1.-on); vec3 e=mix(vec3(.115,.105,.045),vec3(.23,.165,.085),smoothstep(.35,.7,d0*.6+m2*.5)); e=mix(e,vec3(.085,.15,.045),smoothstep(.48,.62,m1*.6+M2*.5)); c=mix(c,e,w*.86); }
  // the shore, and the beach where there is one
  { float s=smoothstep(3.4,.9,sd+(M1-.5)*3.)*smoothstep(1.9,.9,vH-uWater+(m2-.5)*.6); float pb=smoothstep(.42,.75,nz(q*1.5).y*.5+d1*.5); vec3 e=mix(vec3(.50,.42,.28),mix(vec3(.36,.33,.31),vec3(.55,.50,.45),d1),pb*.75)*(.72+.4*d0); c=mix(c,e,s*.94); vGrain=1.; }
  // what feet and wheels have made
  { float r=smoothstep(3.0,2.1,rd+(M2-.5)*.9),rt=smoothstep(.34,.12,abs(abs(rd)-1.05)); vec3 e=vec3(.52,.40,.255)*(.74+.42*d0)*(.92+.16*d1); e=mix(e,vec3(.60,.52,.42),smoothstep(.70,.78,nz(q*1.9+.2).w)*.6*sf); e=mix(e,vec3(.33,.245,.15),rt*.55*sf); e=mix(e,mix(g0,g2,d0)*.85,smoothstep(.55,.1,abs(rd))*.62*smoothstep(.38,.6,m2)*sf); c=mix(c,e,r*.95);
   float ps=smoothstep(.30,.62,pv+(m2-.5)*.34); if(ps>.01){ vec2 b=q*mat2(.92,.39,-.39,.92)*1.55; b.x+=step(.5,fract(floor(b.y)*.5))*.5; vec2 id=floor(b),kq=abs(fract(b+(vec2(h21(id),h21(id+4.))-.5)*.16)-.5); float j=smoothstep(.36,.47,max(kq.x,kq.y)); vec3 s=mix(vec3(.37,.335,.32),vec3(.56,.49,.41),h21(id+2.))*(.82+.3*d0); s=mix(s,vec3(.23,.21,.13),j*mix(.45,.85,sf)); float cb=smoothstep(.62,.86,pv+(m1-.5)*.3); e=mix(vec3(.47,.37,.25)*(.76+.4*d0),s,cb); c=mix(c,e,ps*.95); vN2+=vec3(h21(id+7.)-.5,0.,h21(id+9.)-.5)*.16*cb*ps*sf; } }
  alb=mix(c,alb,cl*smoothstep(.24,.34,sl)); }
 vec3 nn=normalize(n+vN2);`;
// what stands on it: how high and how thick, and its two colours
const STEM = ` float vh=1.; vec3 vga=ga,vgb=gb; { vec4 va=texture(uVa,p/${MN}.+.5),ve=texture(uVb,p/${MN}.+.5); vec2 fq=p+VO; float M1=nz(vec2(fq.x*.8+fq.y*.6,fq.y*.8-fq.x*.6)*.0207).y,M0=nz(fq*.0061).x,M3=nz(fq*.00137+.6).w,sd=ve.g*64.-32.,rd=va.r*32.; float r2=fract(r0*7.3+r1);
  vga=mix(vga,vga*vec3(1.25,1.05,.8),smoothstep(.45,.65,M0)); { float dry=smoothstep(.50,.64,M3+(M1-.5)*.35)*smoothstep(4.,40.,sd); vga=mix(vga,vec3(.20,.18,.05),dry*.6); vgb=mix(vgb,vec3(.72,.60,.22),dry*.7); } { float lush=smoothstep(26.,6.,sd); vgb=mix(vgb,vec3(.36,.56,.16),lush*.6); vh*=1.+.5*lush; }
  float on=step(.42,va.b+(M1-.5)*.3)*(1.-smoothstep(.1,.5,va.a)); if(on>.5&&uCrop>.5){ float ed; vec4 pl=plot(fq,ed); float k=pl.x,fu=abs(fract(pl.y/.78)-.5)*2.,in_=smoothstep(1.2,2.4,ed);
   if(k<.24){ vh=mix(1.,1.95,in_); vga=mix(vga,vec3(.34,.22,.05),in_); vgb=mix(vgb,vec3(.86,.62,.19),in_); }
   else if(k<.44){ if(pl.z>.5){ vh=mix(1.,.5,in_); } else { keep*=mix(1.,step(.45,fu),in_); vh=mix(1.,.95,in_); vga=mix(vga,vec3(.07,.17,.04),in_); vgb=mix(vgb,vec3(.40,.60,.16),in_); } }
   else if(k<.58){ keep*=mix(1.,step(.94,r2),in_); vh=mix(1.,.45,in_); }
   else if(k<.72){ keep*=mix(1.,step(.25,r2),in_); vh=mix(1.,.36,in_); vga=mix(vga,vec3(.34,.25,.09),in_); vgb=mix(vgb,vec3(.82,.67,.27),in_); }
   else if(k<.88){ vh=mix(1.,.55,in_); }
   else if(k<.94){ keep*=mix(1.,step(.34,fu),in_); vh=mix(1.,1.0,in_); vga=mix(vga,vec3(.14,.20,.12),in_); vgb=mix(vgb,vec3(.52,.33,.70),in_); }
   else { vh=mix(1.,1.25,in_); vga=mix(vga,vec3(.10,.25,.05),in_); vgb=mix(vgb,vec3(.50,.72,.20),in_); } }
  { float w=smoothstep(.36,.60,va.g+(M1-.5)*.35)*(1.-on); keep*=1.-w*step(.32,r2); vga=mix(vga,vec3(.05,.12,.04),w); vgb=mix(vgb,vec3(.26,.38,.12),w); }
  keep*=smoothstep(2.1,3.4,rd+(r1-.5)*1.4+step(.86,r0)*1.4*step(rd,.7))*smoothstep(.46,.16,va.a+(r1-.5)*.3)*smoothstep(.5,1.6,sd+(r0-.5)*1.6)*step(0.,ve.r-.5); }
`;
const swap = (s, a, b, all) => { if (!s.includes(a)) throw new Error('vale: the ground has changed, nowhere to put: ' + a.slice(0, 40)); return all ? s.replaceAll(a, b) : s.replace(a, () => b); };
// k: 'g' ground, 'b' blade, 'f' what the blade's own colour does (for flowers: which kind grows where)
export function sow(s, k) {
  if (k === 'g') { s = swap(s, 'void main(){ oV=vec4(0.);', HEAD + 'void main(){ oV=vec4(0.);'); s = swap(s, ' vec3 nn=n;', PAINTED); return swap(s, 'if(gd>16.&&gd<420.', 'if(gd<-1.'); }
  if (k === 'b') { s = swap(s, 'void main(){ vec2 aO;', HEAD + 'void main(){ vec2 aO;'); s = swap(s, ' float t=position.y; float bed=', STEM + ' float t=position.y; float bed='); s = swap(s, 'float L=uHt*', 'float L=uHt*vh*'); return swap(s, 'mix(ga,gb,', 'mix(vga,vgb,', 1); }
  if (k === 'f') { s = swap(s, 'uniform vec3 uFl;', 'uniform vec3 uFl; vec3 kind(vec2 q){ float ki=nz((q+vec2(' + OX + '.,' + OZ + '.))*.0061+.8).y; return ki<.45?vec3(.92,.90,.82):ki<.52?vec3(.95,.68,.12):ki<.58?vec3(.80,.20,.24):vec3(.40,.38,.86); }'); return swap(s, 'mix(uFl,mix(uFl,vec3(1.),.6)', 'mix(kind(vW.xz),mix(kind(vW.xz),vec3(1.),.6)'); }
  return s; }
