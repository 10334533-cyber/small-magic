// Live frame-pacing checks. Serve an untouched sandbox build separately for comparison:
// node tools/sandbox-bench.mjs --ports=5566,5564 --grade=high --out=shots/high.json
// --phases=districts walks one representative view in each Bellwater district.
// One browser at a time, no replay steps, no unbounded frame rate and no real pointer capture.
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { createPerf, summarizeFrames } from '../src/vale/perf.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';

const {values:args}=parseArgs({options:Object.fromEntries(
  ['ports','grade','size','dpr','out','phases','cpu','cache','gpu','runs','seconds','site','view'].map(k=>[k,{type:'string'}])
)});
const ports=(args.ports??'5563').split(',').map(Number), grade=args.grade??'high';
const [width,height]=(args.size??'1920x1080').split('x').map(Number), dpr=Number(args.dpr??1);
const dest=args.out??'shots/bench.json', rate=Number(args.cpu??1), runs=Number(args.runs??1);
const districts={
  bellbridge:'merchant', copper:'cataract', academy:'college', cider:'orchard',
  saltwind:'customs', hushwood:'footbridge', star:'observatory', inn:'tavern',
};
const phases=(args.phases??'idle,walk,explosion,purple').split(',').flatMap(k=>k==='districts'?Object.keys(districts):[k]);
const seconds=Number(args.seconds??4);
function check(ok,msg){if(!ok)throw Error(msg)}
check(ports.every(n=>Number.isInteger(n)&&n>=1024&&n<=65535),'port');
check(['auto','high','medium','low','performance'].includes(grade),'grade');
check(dpr>0 && dpr<=3 && width>=480 && width<=3840 && height>=270 && height<=2160,'dimensions');
check(runs%1===0&&runs>0&&runs<=10&&rate>=1&&rate<=10&&seconds>0&&seconds<=30,'duration or CPU throttle');
check(phases.every(k=>Object.hasOwn(districts,k)||['idle','walk','explosion','purple','rift','town'].includes(k)),'phase');
check(dest.toLowerCase().endsWith('.json'),'Use a .json output');
const result={when:new Date().toISOString(),grade,width,height,dpr,phases,rate,runs,pages:[],errors:[],warnings:[]};
mkdirSync(dirname(dest),{recursive:true});
const save=()=>writeFileSync(dest, JSON.stringify(result));
guard(chromium);
const browser=await chromium.launch({
  ...(process.env.CHROME?{executablePath:process.env.CHROME}:{channel:'chrome'}),headless:true,
  args:['--ignore-gpu-blocklist','--enable-gpu','--enable-unsafe-webgpu','--mute-audio','--disable-background-networking','--disable-component-update','--disable-sync',
    ...(process.platform==='win32'?['--use-angle=d3d11']:[])]
});
try{
  for(let i=0;i<runs;i++)for(const port of (i%2?ports.slice().reverse():ports)){
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,serviceWorkers:'block'});
    const url=new URL('http://127.0.0.1:'+port+'/?sandbox&nopad');
    if(grade!=='auto')url.searchParams.set('q',grade);
    if(args.site)url.searchParams.set('site',args.site);
    if(args.view)url.searchParams.set('view',args.view);
    await context.route('**/*', r=>{const u=new URL(r.request().url());return u.origin===url.origin||u.protocol==='data:'?r.continue():r.abort()});
    await context.routeWebSocket('**/*',ws=>ws.close());
    if(args.cache)await context.addInitScript(v=>{for(const key of ['small-magic.grade','small-magic.bellwater.grade'])localStorage.setItem(key,v)},args.cache);
    if(args.gpu==='degraded')await context.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined,configurable:true}));
    const p=await context.newPage();
    p.on('pageerror',e=>result.errors.push(port+': '+(e.stack??e.message)));
    p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text());else if(m.type()==='warning')result.warnings.push(m.text())});
    const client=await context.newCDPSession(p);
    const t=Date.now();
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.lab?.ready,null,{timeout:120000});
    const first=Date.now()-t;
    await p.addScriptTag({content:'window.benchProbe='+createPerf.toString()+';window.benchSummary='+summarizeFrames.toString()});
    const init=await p.evaluate(()=>{
      const l=window.lab,{renderer,input,post,ruin,world,grade}=l;
      const gl=renderer.getContext(), debug=gl.getExtension('WEBGL_debug_renderer_info');
      // Identical boundary on both builds. Bellwater's built-in probe is off.
      const probe=window.benchProbe({...l,destruction:l.vale?.destruction},window.benchSummary);
      const read=input.read, render=post.render;
      input.read=function(...a){probe.begin();return read.apply(this,a)};
      post.render=function(...a){probe.render();const value=render.apply(this,a);probe.end();return value};
      const blank=read.call(input,1/60);
      const state=window.benchState={probe,down:false,walk:false,reset:false,t:0};
      l.setInput(()=>{
        const {down,reset,walk,t}=state;
        state.reset=false;
        const moving=walk?Math.sin((performance.now()-t)*.0032):0;
        return {...blank,look:{x:walk?.0045*moving:0,y:0},move:{x:moving*.52,y:0},cast:down,pick:0,reset};
      });
      return {map:l.vale?'Bellwater':'Meadow',grade:grade.name,auto:grade.auto,probes:l.probes,
        size:[gl.drawingBufferWidth,gl.drawingBufferHeight],gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,
        native:!!ruin?.structure&&!ruin?.fallback,solver:ruin?.count,ready:l.timings,trees:world.trees.length};
    });
    console.log(port,init.map,init.grade,init.size.join('x'),'native='+init.native,'load',first);
    const row={...init,port,url:url.href,first,samples:[]};result.pages.push(row);save();
    check(init.native||args.gpu==='degraded','Native solver unavailable');
    await p.mouse.click(width*.51,height*.5);
    await p.waitForTimeout(1200);
    if(rate>1)await client.send('Emulation.setCPUThrottlingRate',{rate});
    for(const phase of phases){
      const shot=await p.evaluate(async ({phase,seconds,view})=>{
        const l=window.lab,{spells,ruin,walker,vale,world}=l,st=window.benchState,{probe}=st;
        const frame=()=>new Promise(requestAnimationFrame), pause=ms=>new Promise(r=>setTimeout(r,ms));
        const selection={explosion:4,purple:22,rift:23};
        const magic=Object.hasOwn(selection,phase);
        if(phase==='town'&&!vale)return null;
        if(st.dirty){st.reset=true;await frame();await pause(2750);st.dirty=false;}
        if(view){
          if(!vale?.travel(phase,view)||vale.site!==phase)throw Error('Cannot visit '+phase);
        }else if(phase==='town')vale.travel('bellbridge','lantern');
        else if(vale)vale.travel('bellbridge','merchant');
        else walker.place(world.start.x,world.start.z,world.start.yaw);
        if(magic){
          // Both shots cross a local group of native buildings. Match spell
          // gesture, quality, window size and duration. Geometry and hits differ.
          spells.select(selection[phase]);
          if(!vale)walker.place(-16,55,Math.PI-.59);
          else walker.yaw=-1.43;
          walker.pitch=.05;
        }
        await pause(850);
        const f=walker.feet;
        const from=[f.x,f.y,f.z,walker.yaw,walker.pitch];
        const effect=phase==='explosion'?l.blast:l[phase];
        const duration=1000*(magic?Math.max(10,seconds):seconds);
        const peak={broken:0,behind:0,step:0}, stages=[];
        st.t=performance.now();st.down=magic;st.walk=phase==='walk'||!!view;
        probe.reset();probe.start(phase);
        const start=performance.now();
        for(;;){
          await frame();
          const elapsed=performance.now()-start;
          if(magic){
            const state=effect.phase;
            if(stages.at(-1)?.state!==state)stages.push({state,at:Math.round(elapsed)});
            if(state===({explosion:'boom',purple:'pin',rift:'hold'}[phase]))st.down=false;
            const card=ruin?.card;
            peak.broken=Math.max(peak.broken,ruin?.broken??0);
            peak.behind=Math.max(peak.behind,card?.behind??0);
            peak.step=Math.max(peak.step,card?.step??0);
          }
          if(elapsed>=duration&&(!magic||!st.down||elapsed>duration+9000))break;
        }
        const log=probe.stop(true);
        st.walk=st.down=false;st.dirty=magic;
        await probe.settleQueries();
        const end={broken:ruin?.broken,fallen:ruin?.fallen,down:ruin?.treesDown,dug:world.bared,grade:l.grade.name};
        const summary=window.benchSummary(log.rows);
        return {phase,view,from,peak,stages,end,summary,log};
      }, {phase,seconds,view:districts[phase]});
      if(!shot)continue;
      row.samples.push(shot);save();const s=shot.summary, pair=k=>[s[k]?.p50,s[k]?.p95].map(n=>n?.toFixed(2)??'-').join('/');
      console.log(port,phase,Math.round(s.fps),'fps','low-second',s.slowestSecondFps?.toFixed(1),'p95/p99',s.interval.p95.toFixed(1),s.interval.p99.toFixed(1),'cpu',pair('cpu'),'sim',pair('simulation'),'gl',pair('glMs'),'over33',s['over33.4'],'broken',shot.peak.broken,'grade',shot.end.grade);
      if(['explosion','purple','rift'].includes(phase))check(shot.peak.broken>0,'Cast failed in '+phase+': '+JSON.stringify(shot.stages));
    }
    if(rate>1)await client.send('Emulation.setCPUThrottlingRate',{rate:1});
    await context.close();
  }
}finally{await browser.close();save()}
if(result.errors.length){console.error(result.errors.slice(0,3));process.exitCode=1}
