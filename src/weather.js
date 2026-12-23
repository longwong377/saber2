// What the sky is doing: rain, snow, ash, dust, drifting seeds. One cloud of specks that wraps round the eye, so it costs one draw however hard it falls.
import * as THREE from 'three';
import { clamp, smooth, Rng, hex } from './util.js';
import { G, COMMON, FOG_GLSL } from './gfx.js';
const KIND = { // box, fall, drift with the wind, size, stretch along travel, sway, how many, brightness, colour (0: take it from the place)
  rain: { box: [26, 15, 26], fall: -17, wind: 3.6, size: 0.0085, st: 0.05, sway: 0, n: 3400, a: 0.42, col: 0xc8dcf0 },
  snow: { box: [30, 14, 30], fall: -1.5, wind: 1.7, size: 0.034, st: 0, sway: 0.5, n: 2600, a: 0.95, col: 0xffffff },
  ash: { box: [32, 15, 32], fall: -0.8, wind: 1.5, size: 0.036, st: 0, sway: 0.7, n: 1500, a: 0.8, col: 0x4a3c40, flat: 1 },
  dust: { box: [34, 9, 34], fall: -0.25, wind: 11, size: 0.013, st: 0.075, sway: 0.4, n: 1500, a: 0.5, col: 0 },
  seed: { box: [30, 9, 30], fall: -0.12, wind: 1.0, size: 0.026, st: 0, sway: 1.1, n: 260, a: 0.9, col: 0xfff6e0 },
};
const VS = COMMON + `in vec4 a; uniform vec3 uBox,uVel,uX; uniform float uSz,uSt; out vec2 l; out float vd,va; out vec3 vw; void main(){ vec3 B=uBox; vec3 s=a.xyz*B+uVel*(.75+.5*a.w)*uX.y; s.xz+=uX.x*vec2(sin(uTime*(.7+a.w)+a.w*40.),cos(uTime*(.5+a.x)+a.y*40.)); vec3 r=mod(s-uCam+B*.5,B)-B*.5; vec3 p=uCam+r; vec3 e=abs(r)/(B*.5); va=1.-smoothstep(.72,1.,max(e.x,max(e.y,e.z))); vec4 v=viewMatrix*vec4(p,1.); float z=uSz*(.6+.8*a.w); if(uSt>0.){ vec3 d=mat3(viewMatrix)*uVel*uSt*(.7+.6*a.x); vec2 D=normalize(d.xy+1e-4),N=vec2(-D.y,D.x); v.xyz+=d*position.x*.5; v.xy+=N*position.y*z; } else { float an=uTime*(a.w-.5)*2.+a.x*6.; v.xy+=vec2(position.x*cos(an)-position.y*sin(an),position.x*sin(an)*(uX.z>.5?.55:1.)+position.y*cos(an))*z; } l=position.xy; vd=-v.z; vw=p; gl_Position=projectionMatrix*v; }`;
const FS = COMMON + FOG_GLSL + `in vec2 l; in float vd,va; in vec3 vw; out vec4 o; uniform sampler2D tN; uniform vec2 uPx; uniform vec4 uC; uniform vec3 uX; void main(){ float z=texture(tN,gl_FragCoord.xy*uPx).w; if(z>0.&&z<vd)discard; float s=smoothstep(1.,.3,length(l*vec2(1.,1.)))*va*uC.a*smoothstep(.25,1.1,vd); vec3 c=uC.rgb*(uSkyC*1.15+uSunC*.32); vec3 rd=normalize(vw-uCam); c=fogIt(c,vw,rd,vd); o=vec4(c*s,s); }`;
export class Weather {
  constructor(gfx, w) {
    this.gfx = gfx; this.w = w; const t = this.t = w.t; this.r = new Rng(w.seed + 77); this.T = 0; this.base = 0; this.next = this.r.r(4, 9); this.fl = 0; this.thunder = null;
    const k = t.wet ? 'rain' : t.sky === 'snow' ? 'snow' : t.sky === 'ash' ? 'ash' : t.front ? 'dust' : t.motes?.[0] === 'snow' ? 'snow' : 'seed'; const K = this.K = KIND[k]; this.kind = k; const q = { low: 0.25, medium: 0.6, high: 1, ultra: 1.4 }[gfx.quality]; const n = Math.round(K.n * q * (t.storm ? 1.5 : 1));
    const g = this.geo = new THREE.InstancedBufferGeometry(), A = new Float32Array(n * 4), r = new Rng(9); for (let i = 0; i < A.length; i++) A[i] = r.f(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('a', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n; const W = t.wind ?? [1, 0.3, 0.6]; const c = K.col ? hex(K.col) : hex(t.ground[2]).lerp(hex(0xffffff), 0.35);
    this.u = { ...gfx.fxU, uBox: { value: new THREE.Vector3(...K.box) }, uVel: { value: new THREE.Vector3(W[0] * W[2] * K.wind, K.fall, W[1] * W[2] * K.wind) }, uX: { value: new THREE.Vector3(K.sway, 0, K.flat ?? 0) }, uSz: { value: K.size }, uSt: { value: K.st }, uC: { value: new THREE.Vector4(c.r, c.g, c.b, K.a) } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -1; gfx.fx.add(this.mesh);
  }
  update(dt, cam) { void cam; this.T += dt; const t = this.t, w = this.w; this.u.uX.value.y = this.T; if (!this.base) { this.base = G.uFog.value.x; this.wz = G.uWind.value.z; }
    if (t.front) { const c = (this.T + 22) % 46; const k = smooth(26, 33, c) * smooth(46, 40, c); if (k > 0.5 && !this.told) { this.told = 1; this.onFront?.(); } if (k < 0.05) this.told = 0; w.front = k; G.uFog.value.x = this.base * (1 + 3.2 * k) + 0.012 * k; G.uWind.value.z = this.wz * (1 + 0.6 * k); this.u.uC.value.w = this.K.a * (0.25 + 1.1 * k); } // the front rolls through, and passes
    if (t.storm) { this.next -= dt; if (this.next <= 0) { this.next = this.r.r(6, 15); this.fl = 0.42; const d = this.r.r(0.5, 2.4); this.boom = d; } if (this.boom > 0) { this.boom -= dt; if (this.boom <= 0) this.thunder?.(); } this.fl = Math.max(0, this.fl - dt); G.uFlash.value = this.fl > 0 ? (this.fl > 0.3 || (this.fl < 0.2 && this.fl > 0.08) ? 1.1 : 0.15) : 0; } }
  draw() {}
  dispose() { this.gfx.fx.remove(this.mesh); this.geo.dispose(); this.mesh.material.dispose(); G.uFlash.value = 0; if (this.base) G.uFog.value.x = this.base; }
}
void clamp;
