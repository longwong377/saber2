// When something stands between the eye and you, your own shape is drawn over it in a thin line of bone, so that you never lose yourself.
// Eleven bones as soft rounds, melted into one outline, on a single sheet that faces the eye. It is only drawn where the picture is nearer than you are.
import * as THREE from 'three';
import { COMMON } from './gfx.js';
import { v3 } from './util.js';
const N = 11, S = [[2, 2, 0.15, 0.17], [1, 0, 0.21, 0.19], [3, 5, 0.09, 0.075], [5, 7, 0.075, 0.07], [4, 6, 0.09, 0.075], [6, 8, 0.075, 0.07], [9, 11, 0.13, 0.095], [11, 13, 0.095, 0.075], [10, 12, 0.13, 0.095], [12, 14, 0.095, 0.075], [3, 4, 0.12, 0.12]];
const FS = `uniform sampler2D tN; uniform vec2 uPx; uniform vec4 uA[${N}],uB[${N}]; uniform float uZ,uK,uW; in vec2 q; in vec3 wp; out vec4 o;
void main(){ float z=texture(tN,gl_FragCoord.xy*uPx).w; if(z<=0.) discard; float m=smoothstep(.72,1.05,uZ-z); if(m<.01) discard; /* water in front of your own legs is not something in the way */ if(uW>-99.&&abs(cameraPosition.y+(wp.y-cameraPosition.y)*z/uZ-uW)<.4) discard; float d=9.; for(int i=0;i<${N};i++){ vec2 a=uA[i].xy,b=uB[i].xy-a,p=q-a; float t=clamp(dot(p,b)/max(dot(b,b),1e-5),0.,1.),e=length(p-b*t)-mix(uA[i].z,uB[i].z,t); float h=max(.06-abs(d-e),0.)/.06; d=min(d,e)-h*h*.015; }
 float w=max(fwidth(d),.0005),n=nz(q*3.1).x-.5; d+=n*.02; float l=smoothstep(.026+w,.026-w,abs(d)),k=smoothstep(.062+w,.05,abs(d)),f=smoothstep(w,-w,d); float cov=max(l*.95,f*.13)*m*uK,ink=k*.8*m*uK; o=vec4(vec3(1.55,1.36,1.02)*cov+vec3(.05,.03,.05)*ink*(1.-cov),max(cov,ink)); }`;
const _a = v3(), M4 = new THREE.Matrix4();
const at = (V, m, up) => { const v = _a.setFromMatrixPosition(m); v.y += up; return v.applyMatrix4(V); };
const ball = (B, t, V, m, r, up, Z) => { const v = at(V, m, up), k = Z / Math.max(0.6, -v.z), x = v.x * k, y = v.y * k, R = r * k; t.set(x, y, R, 0); B.x = Math.min(B.x, x - R); B.y = Math.min(B.y, y - R); B.z = Math.max(B.z, x + R); B.w = Math.max(B.w, y + R); };
export class Behind {
  constructor(g) { this.g = g; const fx = g.fx; let m = fx.behind; if (!m) { const u = { ...g.gfx.fxU, uA: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uB: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uZ: { value: 1 }, uK: { value: 0 }, uW: { value: -999 } };
    m = fx.behind = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u, vertexShader: 'uniform vec4 uBox; uniform float uZ; out vec2 q; out vec3 wp; void main(){ q=mix(uBox.xy,uBox.zw,position.xy*.5+.5); wp=cameraPosition+vec3(q,-uZ)*mat3(viewMatrix); gl_Position=projectionMatrix*vec4(q,-uZ,1.); }', fragmentShader: COMMON + FS })); m.material.uniforms.uBox = { value: new THREE.Vector4() }; m.frustumCulled = false; m.renderOrder = 4; g.gfx.fx.add(m); } this.m = m; this.k = 0; }
  draw(dt, p) { const m = this.m, g = this.g; if (!p || p.dead || p.fp || p.mount || p.camOverride || p.hidden || g.camp || g.scene || !p.rig?.mats?.[2]) { m.visible = false; return; }
    const u = m.material.uniforms, cam = g.gfx.cam, V = M4.copy(cam.matrixWorld).invert(), A = p.rig.mats, Z = -at(V, A[0], 0).z; if (!(Z > 1.2 && Z < 14)) { m.visible = false; return; }
    const B = u.uBox.value.set(1e3, 1e3, -1e3, -1e3); for (let i = 0; i < N; i++) { const s = S[i]; ball(B, u.uA.value[i], V, A[s[0]], s[2], i ? 0 : 0.03, Z); ball(B, u.uB.value[i], V, A[s[1]], s[3], i ? 0 : 0.16, Z); } B.x -= 0.12; B.y -= 0.12; B.z += 0.12; B.w += 0.12; if (!Number.isFinite(B.x + B.y + B.z + B.w)) { m.visible = false; return; }
    u.uZ.value = Z; u.uK.value = 1 - Math.min(1, (p.cryW || 0) * 3); u.uW.value = g.w.t.water ?? -999; m.visible = true; }
}
