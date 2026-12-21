// node tools/sandbox-auto-check.mjs --port=5564 [--mode=burst|busy|desktop|quiet|small|medium|manual|hidden|display]
// Local regression. For burst, inject a delay *only* into the first 10
// one-pixel probe reads. Busy keeps the delay until the cover is gone.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { guard } from './no-pointer-lock.mjs';
const {values:{port,mode}}=parseArgs({options:{port:{type:'string',default:'5564'},mode:{type:'string',default:'burst'}}});
assert(Number.isInteger(+port) && +port >= 1024 && +port <= 65535);
assert(['burst','busy','desktop','quiet','small','medium','manual','hidden','display'].includes(mode));
const base = 'http://127.0.0.1:' + port;
guard(chromium);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-networking']});
try {
  for (const map of ['meadow','bellwater']) {
    const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:mode==='display'?2:1,serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
    await p.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===base || u.protocol==='data:'?r.continue():r.abort()});
    await p.routeWebSocket('**/*',ws=>ws.close());
    await p.addInitScript(mode=>{
      for(const key of ['small-magic.grade','small-magic.bellwater.grade'])localStorage.setItem(key,'low');
      if(mode==='small'||mode==='medium')Object.defineProperty(navigator,'deviceMemory',{value:mode==='small'?2:4,configurable:true});
      if(mode==='hidden')Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});
      if(mode==='display')localStorage.setItem('small-magic.settings',JSON.stringify({quality:'high'}));
      if(mode==='manual')localStorage.setItem('small-magic.settings',JSON.stringify({quality:'medium'}));
      const proto=WebGL2RenderingContext.prototype, read=proto.readPixels;
      // Keep exercising the timing path on the developer's desktop. Also
      // exercise fast hardware with a stalled readback and immediate entry.
      const get=proto.getParameter;
      if (['busy','burst','hidden','desktop'].includes(mode)) proto.getParameter=function(k) {
        if(k===0x9246)return mode==='desktop'?'ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 Direct3D11)':'Generic renderer';
        return get.call(this,k);
      };
      window.testReads=0;
      proto.readPixels=function(x,y,w,h,format,type,pixels,...rest) {
        const out=read.call(this,x,y,w,h,format,type,pixels,...rest);
        if(x===0 && y===0 && w===1 && h===1 && pixels?.byteLength===4) {
          window.testReads++;
          // Simulate a GPU that only stalls at 4K. Auto should be able to
          // keep the High materials and discard the extra pixels.
          if(mode==='display' && this.drawingBufferWidth===3840){
            const until=performance.now()+18;
            while(performance.now()<until) { /* full-resolution probe */ }
          }
          if(!window.lab?.ready && (mode==='desktop'||mode==='busy'||(mode==='burst'&&testReads<=10))) {
            const end=performance.now()+29;
            while(performance.now()<end) { /* simulate a busy first measurement */ }
          }
        }
        return out;
      };
    },mode);
    await p.goto(base+'/?sandbox&nopad&map='+map);
    await p.waitForFunction(()=>window.lab?.ready&&lab.menu,null,{timeout:120000});
    const state=()=>p.evaluate(()=>({
      map:lab.vale?'bellwater':'meadow', tier:lab.grade.name, auto:lab.grade.auto, probes:lab.probes,
      casts:lab.air.uniforms.uRiftCount.value, reads:window.testReads, retry:lab.timings.qualityRetry,
      gl:lab.renderer.getContext().getError(),
      size:[lab.renderer.domElement.width,lab.renderer.domElement.height],
      detail:[lab.grade.shadow,lab.grade.samples,lab.grade.grass,lab.grade.leaves],
    }));
    async function checkArchitecture() {
      if(map !== 'bellwater') return;
      const status=await p.evaluate(()=>{
        return {tier:lab.grade.name, fine:lab.vale.architectureDetail?.value};
      });
      assert.equal(status.fine,status.tier!=='low','Building shader and quality disagree');
    }
    if(mode==='hidden'){
      assert.deepEqual((await state()).probes,[]);
      await p.evaluate(()=>{delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))});
      await p.waitForFunction(()=>lab.probes.length>0,null,{timeout:25000});
    }
    const first=await state();
    assert.equal(first.map,map);
    assert.equal(first.casts,0);
    assert.equal(first.gl,0);
    await checkArchitecture();
    if(mode==='display'){
      assert.equal(first.tier,'high');
      assert.equal(first.auto,false);
      assert.deepEqual(first.size,map==='bellwater'?[3840,2160]:[2880,1620]);
      assert.deepEqual(first.detail,[4096,4,1,1]);
    } else if(mode==='manual'){
      assert.equal(first.tier,'medium');
      assert.equal(first.auto,false);
      assert.equal(first.probes.length,0);
    } else {
      assert(first.auto);
      if(mode==='small'){
        assert.equal(first.tier,'low');
        assert.equal(first.probes.length,0);
        assert.equal(first.reads,0);
      }
      if(mode==='medium')assert.equal(first.probes[0]?.[0],'medium');
      if(mode==='busy')assert.equal(first.tier,'low');
      if(mode==='desktop'){assert.equal(first.tier,'high');assert.equal(first.reads,0)}
      if(mode==='burst' && first.probes[0]?.[0]==='high'){
        assert(first.retry?.[0]>=29);
        if(first.retry[1]<=11.5)assert.equal(first.tier,'high');
      }
    }
    if (mode === 'busy') {
      await p.waitForFunction(() => lab.timings.coverCost != null, null, {timeout:6000});
      const recovered = await state();
      if (recovered.probes.at(-1)?.[0] === 'high' && recovered.probes.at(-1)[1] <= 11.5)
        assert.equal(recovered.tier, 'high');
      console.log('After cover', map, recovered.tier, JSON.stringify(recovered.probes));
    }
    await p.mouse.click(900,455);
    await p.waitForTimeout(1000);
    await p.keyboard.press('p');
    await p.locator('[data-do="settings"]:visible').first().click();
    for(let i=0;i<5;i++){
      await p.locator('[data-do="quality"]:visible').first().click();
      await p.waitForTimeout(130);
      await checkArchitecture();
      if(await p.evaluate(()=>lab.grade.auto && !document.querySelector('[data-do="restartQuality"]')))break;
    }
    if(mode==='display'){
      const auto=await state();
      assert(auto.auto);
      if(map==='bellwater' && auto.tier==='high'){
        assert.deepEqual(auto.size,[2560,1440]);
        assert.deepEqual(auto.detail,first.detail);
      }
      const high=map==='bellwater'?[3840,2160]:[2880,1620];
      await p.locator('[data-do="quality"]:visible').first().click();
      assert.equal(await p.locator('[data-do="restartQuality"]:visible').count(),1);
      assert.equal((await state()).auto,true,'Pending Performance must not reset the world');
      for(const [tier,size] of [['low',[1440,810]],['medium',[1920,1080]],['high',high],['auto',null]]){
        await p.locator('[data-do="quality"]:visible').first().click();
        await p.waitForTimeout(150);
        const selected=await state();
        assert.equal(selected.auto?'auto':selected.tier,tier);
        if(size)assert.deepEqual(selected.size,size);
        if(tier==='high')assert.deepEqual(selected.detail,first.detail);
        await checkArchitecture();
      }
    }
    const again=await state();
    assert(again.auto);
    if(mode==='small'){assert.equal(again.tier,'low');assert.equal(again.reads,first.reads)}
    if(first.auto)assert.equal(first.probes[0]?.[0],again.probes[first.probes.length]?.[0]);
    if(mode==='burst'||mode==='desktop')assert.equal(first.tier,again.tier,'Cold spike affected startup');
    assert.equal(again.gl,0);
    assert.deepEqual(errors,[]);
    console.log(mode,map,'launch',first.tier,JSON.stringify(first.probes),'retry',first.retry??'-','menu',again.tier,JSON.stringify(again.probes.slice(first.probes.length)));
    await p.close();
  }
} finally {await browser.close()}
