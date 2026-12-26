// What the country under the Camp is painted and built with: its light, and a box of bricks. Used by farland.js and farlife.js.
import * as THREE from 'three';
import { v3, TAU } from './util.js';
import { COMMON } from './gfx.js';

export const UNIT = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], basic = () => ({ glslVersion: THREE.GLSL3 });
// how much of the sun one of the great things keeps from this place
export const BIG = `float big(vec3 p){ float L=length(uSun.xz),tn=uSun.y/max(L,.05),s=1.; vec2 S=uSun.xz/max(L,1e-3); for(int i=0;i<8;i++){ vec4 b=uBig[i]; vec2 c=b.xy-p.xz; float al=dot(c,S),pr=abs(c.x*S.y-c.y*S.x)/b.z; if(al>0.&&pr<1.15) s*=1.-smoothstep(1.12,.84,pr)*smoothstep(b.w+7.,b.w-11.,p.y+al*tn)*smoothstep(1500.,500.,al)*smoothstep(0.,b.z*.8,al); } return mix(1.,s,.88); }`;
export const PAINT = COMMON + `layout(location=0) out vec4 oC; layout(location=1) out vec4 oN; layout(location=2) out vec4 oV; uniform float uDark,uWoke; uniform vec4 uBig[8];
float cloudy(vec2 q){ vec2 w=uWind.xy*uTime; float k=nz(q*.00031-w*.00105).x*.68+nz(q*.00119-w*.0019+.4).y*.32; return 1.-.62*smoothstep(.50,.60,k); }
// the shade of the great things, which goes a long way when the sun is low. uBig: where, how wide, how high its top
${BIG}
vec3 lit(vec3 n,vec3 alb,float ao,float cs){ float nl=dot(n,uSun),l=smoothstep(-.04,.16,nl)*cs,hi=smoothstep(.38,.60,nl)*l; vec3 amb=mix(uGndC,uSkyC,smoothstep(-.7,.8,n.y)); return alb*(amb*(.35+.65*ao)+uSunC*(l*.72+hi*.28)*(.6+.4*ao)); }
`;

// boxes, roofs and round things, put down one after another. With `cake` it keeps them in that many slices round the middle, so that only those in sight are drawn
export class Kit { constructor(cake = 1) { this.b = Array.from({ length: cake }, () => ({ p: [], n: [], c: [], u: [] })); this.at(0, 0, 0); }
  to(x, z) { const n = this.b.length; Object.assign(this, this.b[n < 2 ? 0 : Math.min(n - 1, (Math.atan2(x, z) + Math.PI) / TAU * n | 0)]); return this; }
  at(x, y, z, yaw = 0, s = 1) { this.to(x, z); this.o = [x, y, z]; this.C = Math.cos(yaw); this.S = Math.sin(yaw); this.k = s; return this; }
  w(q) { const [x, y, z] = q, k = this.k; return [this.o[0] + (x * this.C + z * this.S) * k, this.o[1] + y * k, this.o[2] + (z * this.C - x * this.S) * k]; }
  tri(a, b, c, col, e = 0, ua, ub, uc) { const A = this.w(a), B = this.w(b), D = this.w(c), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const g = [Math.sqrt(col.r), Math.sqrt(col.g), Math.sqrt(col.b)]; for (const [q, u, l0] of [[A, ua, a], [B, ub, b], [D, uc, c]]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx * 127, ny * 127, nz * 127, 0); this.c.push(g[0] * 255, g[1] * 255, g[2] * 255, e); this.u.push(...(u || [l0[0] + l0[2], l0[1]])); } }
  quad(a, b, c, d, col, e, u) { this.tri(a, b, c, col, e, u?.[0], u?.[1], u?.[2]); this.tri(a, c, d, col, e, u?.[0], u?.[2], u?.[3]); }
  box(x, y, z, hx, hy, hz, col, e = 0, tp = 1) { const X = hx * tp, Z = hz * tp, y1 = y + hy; const b = [[x + hx, y, z + hz], [x + hx, y, z - hz], [x - hx, y, z - hz], [x - hx, y, z + hz]], t = [[x + X, y1, z + Z], [x + X, y1, z - Z], [x - X, y1, z - Z], [x - X, y1, z + Z]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, L = (i % 2 ? hx : hz) * 2; this.quad(b[i], b[j], t[j], t[i], col, e, [[0, 0], [L, 0], [L, hy], [0, hy]]); } this.quad(t[0], t[1], t[2], t[3], col, e); }
  roof(x, y, z, hx, h, hz, col, wall) { const a = [x - hx, y, z + hz], b = [x + hx, y, z + hz], c = [x + hx, y, z - hz], d = [x - hx, y, z - hz], r = [x, y + h, z + hz * 0.96], s = [x, y + h, z - hz * 0.96], L = Math.hypot(hx, h); this.quad(b, c, s, r, col, 4, [[0, 0], [hz * 2, 0], [hz * 2, L], [0, L]]); this.quad(d, a, r, s, col, 4, [[0, 0], [hz * 2, 0], [hz * 2, L], [0, L]]); this.tri(a, b, r, wall, 0); this.tri(c, d, s, wall, 0); }
  tube(x, y0, y1, z, r0, r1, n, col, e = 0, jag = 0) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, j0 = jag ? Math.sin(i * 2.7) * jag : 0, j1 = jag ? Math.sin((i + 1) % n * 2.7) * jag : 0, q = (t, r, y) => [x + Math.sin(t) * r, y, z + Math.cos(t) * r], w = TAU * r0 / n; if (r1 < 0.01) this.tri(q(a, r0, y0), q(b, r0, y0), [x, y1, z], col, e, [i * w, 0], [i * w + w, 0], [i * w + w / 2, y1 - y0]); else this.quad(q(a, r0, y0), q(b, r0, y0), q(b, r1, y1 + j1), q(a, r1, y1 + j0), col, e, [[i * w, 0], [i * w + w, 0], [i * w + w, y1 - y0 + j1], [i * w, y1 - y0 + j0]]); } }
  geo(i = 0) { const q = this.b[i], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(q.n), 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(q.c.map(Math.round)), 4, true)); g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(q.u), 2)); return g; } }


export const inst = (geo, sets, n) => { const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); for (const [k, a, s] of sets) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(v3(), 1e5); return g; };
export const plainGeo = (p, i, more = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); for (const k in more) g.setAttribute(k, more[k]); g.setIndex(new THREE.BufferAttribute(new (p.length / 3 > 65535 ? Uint32Array : Uint16Array)(i), 1)); return g; };

