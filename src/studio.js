// Small pictures of real pieces: lit, inked, cut out, and kept.
import * as THREE from 'three';
import { G, solidMat, Pass, palTex } from './gfx.js';
import { v3, hex } from './util.js';
const INK = `precision highp float; in vec2 uv0; out vec4 o; uniform sampler2D tC,tN; uniform vec2 px;
vec3 tone(vec3 x){ x*=.62; float m=max(x.r,max(x.g,x.b)); x=mix(x,vec3(m),smoothstep(1.2,9.,m)*.75); x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); x=pow(x,vec3(1./2.2)); float l=dot(x,vec3(.25,.65,.1)); return mix(vec3(l),x,1.12); }
void main(){ vec4 m=texture(tN,uv0); vec3 c=vec3(0.); float n=0.; for(int i=0;i<4;i++){ vec2 u=uv0+(vec2(float(i&1),float(i>>1))-.5)*px*.5; if(texture(tN,u).w>0.){c+=tone(texture(tC,u).rgb);n+=1.;} } if(n>0.)c/=n;
 float cov=n/4.,ink=0.,near=0.; for(int i=0;i<12;i++){ float a=float(i)*.5236; vec2 d=vec2(cos(a),sin(a))*px; vec4 q=texture(tN,uv0+d*1.1); if(texture(tN,uv0+d*1.9).w>0.)near+=1.; if(m.w>0.){ if(q.w<=0.)ink+=.25; else { ink=max(ink,smoothstep(.035,.09,abs(1./q.w-1./m.w)*m.w)*step(m.w,q.w+.002)); ink=max(ink,smoothstep(.45,.95,1.-dot(q.xyz,m.xyz))*.85); } } }
 float out1=clamp(near/5.,0.,1.); float a=max(cov,out1); c=mix(vec3(.105,.06,.075),c,cov*(1.-clamp(ink,0.,1.)*.92)); o=vec4(c,a); }`;
let S = null;
class Studio {
  constructor(gfx) { this.r = gfx.r; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(24, 1, 0.05, 30); this.size = 0; this.pool = new Map(); this.pass = new Pass(INK, { tC: { value: null }, tN: { value: null }, px: { value: new THREE.Vector2() } }); this.z = Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 1)); }
  _size(n) { if (this.size === n) return; this.size = n; this.a?.dispose(); this.b?.dispose(); this.a = new THREE.WebGLRenderTarget(n * 2, n * 2, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true }); this.b = new THREE.WebGLRenderTarget(n, n, { type: THREE.UnsignedByteType, depthBuffer: false }); this.buf = new Uint8Array(n * n * 4); }
  mat(row, cloth) { const k = row + (cloth ? 'c' : ''); let m = this.pool.get(k); if (!m) { m = solidMat({ inst: false, cloth: !!cloth, kiln: -1, row }); this.pool.set(k, m); } return m; }
  // items: { g: geometry, m: Matrix4, row, cloth }. eye, at: world points. Returns a canvas
  shot(items, eye, at, { fov = 24, size = 176, up } = {}) { const r = this.r; this._size(size); const sv = {}, put = (k, v) => { sv[k] = G[k].value; G[k].value = v; }; const f = v3().subVectors(at, eye).normalize(), rt = v3().crossVectors(f, v3(0, 1, 0)).normalize(); const sun = v3().copy(f).multiplyScalar(-0.75).addScaledVector(rt, 0.55).add(v3(0, 0.75, 0)).normalize();
    put('uSun', sun); put('uSunC', hex(0xfff0dc).multiplyScalar(1.75)); put('uSkyC', hex(0xc9a6a0).multiplyScalar(0.78)); put('uGndC', hex(0x7a4a44).multiplyScalar(0.7)); put('uShadow', 0); put('uEnvK', 0); put('uL', this.z); put('uCam', eye); put('uWater', -999); put('uTime', 1);
    const c = this.cam; c.fov = fov; const far = eye.distanceTo(at); c.near = Math.max(0.05, far * 0.02); c.far = Math.max(30, far * 4); c.position.copy(eye); c.up.copy(up || v3(0, 1, 0)); c.lookAt(at); c.updateProjectionMatrix(); c.updateMatrixWorld(); const l = []; for (const it of items) { if (!it?.g) continue; const m = new THREE.Mesh(it.g, this.mat(it.row, it.cloth)); m.frustumCulled = false; m.matrixAutoUpdate = false; if (it.m) m.matrix.copy(it.m); this.scene.add(m); l.push(m); } palTex.needsUpdate = true;
    const old = r.getRenderTarget(); r.setRenderTarget(this.a); r.setClearColor(0, 0); r.clear(true, true, false); r.render(this.scene, c); this.pass.u.tC.value = this.a.textures[0]; this.pass.u.tN.value = this.a.textures[1]; this.pass.u.px.value.set(1 / size, 1 / size); this.pass.draw(r, this.b); r.readRenderTargetPixels(this.b, 0, 0, size, size, this.buf); r.setRenderTarget(old); for (const m of l) this.scene.remove(m); for (const k in sv) G[k].value = sv[k];
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'), im = x.createImageData(size, size), w = size * 4; for (let y = 0; y < size; y++) im.data.set(this.buf.subarray((size - 1 - y) * w, (size - y) * w), y * w); x.putImageData(im, 0, 0); return cv; }
}
export const studio = (gfx) => S || (S = new Studio(gfx));
