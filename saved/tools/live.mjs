import { createRequire } from 'node:module'; const { chromium } = createRequire('/')('playwright');
const S=process.env.S+'/shots/';
export async function L(q='',w=1280,h=720,dsf=1,base=process.env.BASE||'https://longwong377.github.io/saber2/wolfnote/'){
 const b=await chromium.launch({proxy:process.env.HTTPS_PROXY&&base.startsWith('https')?{server:process.env.HTTPS_PROXY}:undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dsf,ignoreHTTPSErrors:true}); const p=await c.newPage(); const errs=[];
 p.on('pageerror',e=>{errs.push(String(e.stack).slice(0,300))}); p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,300))});
 const t0=Date.now(); await p.goto(base+'?test&'+q); await p.waitForFunction('window.READY&&app.state==="menu"&&app.ui.cur',null,{timeout:240000}); const load=Date.now()-t0; await p.waitForTimeout(1500);
 const ev=async(f,a)=>{try{await p.waitForFunction(()=>!window.app||!app.busy||!(app.fade>=.98),null,{timeout:90000,polling:100}).catch(()=>console.log('STILL DARK'));return await p.evaluate(f,a)}catch(e){console.log('EV',String(e.stack||e).slice(0,400))}};
 const sh=async(n)=>{await ev(()=>{const G=app.gfx,gl=G.r.getContext();G.r.setRenderTarget(null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))});await p.screenshot({path:S+n+'.png',timeout:120000})};
 const hook=()=>ev(()=>{window.WOLF_HALT=1; window.adv=(s,f)=>{const n=Math.max(1,Math.round(s*60));for(let i=0;i<n;i++){f?.(i);const r=app.gfx.render;if(i<n-(window.REAL||1))app.gfx.render=(d)=>{for(const f of app.gfx.pre)f(app.gfx.r,d)};app.frame(1/60);app.gfx.render=r;}};
 window.near=(d=1e9)=>app.g.fighters.filter(f=>f.team===1&&!f.dead).sort((a,b)=>a.pos.distanceTo(app.g.P.pos)-b.pos.distanceTo(app.g.P.pos))[0];
 window.press=(a,s=.05)=>{app.input.hit.add(a);adv(s)};
 window.bot=(s,o={})=>adv(s,(i)=>{const g=app.g,p=g.P;if(!p||p.away||p.dead)return;const f=near();const m=o.goal?.()||f?.pos;app.input.my=0;if(!m)return;const dx=m.x-p.pos.x,dz=m.z-p.pos.z;p.ay=Math.atan2(dx,dz);const d=Math.hypot(dx,dz);app.input.my=d>(o.goal?1:2)?1:0;if((d<3||(f&&f.pos.distanceTo(p.pos)<4))&&i%12===0)app.input.hit.add('attack');if(i%50===25&&o.pow)app.input.hit.add(['shout','thunder','drill','pull'][(i/50|0)%4]);if(o.god){p.hp=p.maxhp;p.br=p.maxbr}});
 const I=app.input,o=I.frame.bind(I);I.frame=(dt)=>{const x=I.mx,y=I.my;o(dt);I.mx=x;I.my=y}});
 const start=async(o,th,...r)=>{await ev(([o,th])=>{app.startMode(o,th)},[o,th]);await ev(()=>adv(.6));await p.waitForTimeout(700);await ev(()=>adv(1))};
 return {p,b,ev,sh,hook,start,errs,load,close:()=>b.close()}; }
