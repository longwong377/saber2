import { app } from '/home/user/saber2/.claude/worktrees/wip/tools/lab.mjs';
const adv=(s)=>{for(let i=0;i<s*60;i++)app.frame(1/60)};
app.save.taught=1;app.save.best.hunts=3;app.save.pack.men=[];
const r=app.bindRun(app.newRun({}));app.run=r;r.shp='climb';r.stage=1;r.open=4;r.lastT='saffron';
app.launch({o:'cull',t:'saffron',seed:77,stage:1,rw:'verse'});
for(let i=0;i<900&&!(app.g?.mode?.started);i++){adv(.1);await new Promise(z=>setTimeout(z,5))}
console.log('started',app.g.mode.obj,app.g.mode.started);adv(3);const g=app.g,m=g.mode,P=g.P;
for(const f of g.fighters)if(f.team===1)f.hurt(1e6,{kind:'end',dir:{x:0,y:1,z:0}});
m.finish();adv(6);const e=m.exit;console.log('landed',e?.landed,'lt',e?.lt,'constructor',e?.constructor.name);
P.pos.x=e.p.x+1;P.pos.z=e.p.z;const log=[];for(let i=0;i<40;i++){adv(.25);log.push([+(i*.25).toFixed(2),+(e.lt||0).toFixed(2),!!m.leaving,P.away,+Math.hypot(P.pos.x-e.p.x,P.pos.z-e.p.z).toFixed(1)].join('/'));if(m.leaving&&i>8)break}
console.log(log.join('  '));console.log(app.state,app.g===g,m.over);process.exit()
