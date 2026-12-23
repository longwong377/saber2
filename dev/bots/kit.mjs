// Drives the real game in a browser with no graphics card. K(name) -> { ev, p, sh, start, close }; in the page: adv(seconds), bot(seconds), near(), until(), press(action). Pictures land in .shots/
import { open } from '../../tools/shot.mjs'; import { mkdirSync } from 'node:fs'; const S='.shots/'; mkdirSync(S,{recursive:true});
export async function K(name,q='',w=960,h=540){ const port=9000+Math.floor(Math.random()*900); const t=await open('/index.play.html?test&t=saffron&seed=12'+q,{w,h,port}); const p=t.p; await p.waitForFunction('window.READY&&app.state==="menu"&&app.ui.cur',null,{timeout:120000}); let n=0; const files=[];
 const sh=async()=>{const f=S+`${name}_${String(n++).padStart(2,'0')}.png`;files.push(f);await p.screenshot({path:f})};
 const ev=async(f,a)=>{try{return await p.evaluate(f,a)}catch(e){console.log(String(e.stack||e).slice(0,420))}};
 await ev(()=>{window.WOLF_HALT=1; window.adv=(s,f)=>{const n=Math.max(1,Math.round(s*60));for(let i=0;i<n;i++){f?.(i);const r=app.gfx.render;if(i<n-1)app.gfx.render=(d)=>{for(const f of app.gfx.pre)f(app.gfx.r,d)};app.frame(1/60);app.gfx.render=r;}};

 window.until=(c,max=20,f)=>{const r=app.gfx.render;app.gfx.render=(d)=>{for(const q of app.gfx.pre)q(app.gfx.r,d)};let i=0;const n=max*60;for(;i<n&&!c();i++){f?.(i);app.frame(1/60)}app.gfx.render=r;app.frame(1/60);return i<n};
 window.press=(a,s=.05)=>{app.input.hit.add(a);adv(s)}; window.near=(d=1e9)=>app.g.fighters.filter(f=>f.team===1&&!f.dead).sort((a,b)=>a.pos.distanceTo(app.g.P.pos)-b.pos.distanceTo(app.g.P.pos))[0];
 // a passable player: turns to the nearest foe, swings, dodges now and then
 window.bot=(s,o={})=>adv(s,(i)=>{const g=app.g,p=g.P;if(!p||p.away||p.dead)return;const f=near();const m=o.goal?.()||f?.pos;app.input.my=0;if(!m)return;const dx=m.x-p.pos.x,dz=m.z-p.pos.z;p.ay=Math.atan2(dx,dz);const d=Math.hypot(dx,dz);app.input.my=d>(o.goal?1:2)?1:0;if((d<3||(f&&f.pos.distanceTo(p.pos)<4))&&i%12===0)app.input.hit.add('attack');if(i%50===25&&o.pow)app.input.hit.add(['shout','thunder','drill','pull'][(i/50|0)%4]);if(o.god){p.hp=p.maxhp;p.br=p.maxbr}});
 window.fakeIn=()=>{const I=app.input,o=I.frame.bind(I);I.frame=(dt)=>{const x=I.mx,y=I.my;o(dt);I.mx=x;I.my=y}}; fakeIn(); });
 return {t,p,ev,sh,files,start:async(o,th)=>{await ev(([o,th])=>{app.startMode(o,th)},[o,th]);await ev(()=>adv(.6));await p.waitForTimeout(500);await ev(()=>adv(1))}, close:()=>t.close()}; }
