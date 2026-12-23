// The game's own modules, with nothing to draw on: 'three' keeps its maths and loses its renderer.
import { register } from 'node:module';
const three = new URL('../vendor/three/three.module.js', import.meta.url).href;
const quiet = `export * from ${JSON.stringify(three)}; const q = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : q, apply: () => q, set: () => true }); export class WebGLRenderer { constructor() { return new Proxy(this, { get: (t, k) => k in t ? t[k] : k === 'then' ? undefined : k === 'getRenderTarget' ? () => null : q, set: (t, k, v) => { t[k] = v; return true; } }); } }`;
register('data:text/javascript,' + encodeURIComponent(`const Q=${JSON.stringify('data:text/javascript,' + encodeURIComponent(quiet))}; export async function resolve(s,c,n){ if(s==='three') return {url:Q,shortCircuit:true}; return n(s,c); }`));
