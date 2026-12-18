import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
guard(chromium);
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'],
});
const movie = true;
const dir = 'shots/purple-wide';
fs.mkdirSync(dir, { recursive: true });
try {
  const p = await b.newPage({ viewport: { width: movie ? 1920 : 960, height: movie ? 1080 : 540 } });
  const errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log('error', e.stack.slice(0, 480));
  });
  p.on('response', (r) => {
    if (r.status() === 404) console.log('missing', r.url());
  });
  p.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text().slice(0, 200));
      console.log(e.text().slice(0, 420));
    }
  });
  await p.goto((process.argv[2] || 'http://127.0.0.1:5587/') + '?sandbox&hand=purple&capture&nopad&sound=19');
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
  await p.addStyleTag({content:'body > :not(#view),#view > :not(canvas){visibility:hidden!important}'});
  await p.evaluate(()=>{
    lab.third=true;
    lab.teleport(-14,58,-14,-52);
    lab.walker.pitch=.039;
    lab.step(1/60,6);
  });
  for(let i=0;i<1080;i++){
    const info=await p.evaluate(async i=>{
      const l=lab,p=l.purple, V=l.THREE.Vector3;
      if(i===21)l.spells.press();
      if(i===391)l.spells.release();
      // This is a camera for the local recording only. Never change the aim
      // until the projectile has left the staff.
      if(p.phase==='flight'&&!window.shot){
        window.shot={i,origin:p.centre.clone(),eye:l.camera.position.clone(),at:l.camera.getWorldDirection(new V()).multiplyScalar(13).add(l.camera.position)};
      }
      if(window.shot){
        const c=window.shot, t=(i-c.i)/60;
        const smooth=(a,b)=>l.THREE.MathUtils.smoothstep(t,a,b);
        const rise=smooth(.06,1.77), glide=smooth(.8,4.95), settle=smooth(5.13,10.88);
        const eye=c.eye.clone().lerp(new V(-72,49,78),rise);
        eye.z-=116*glide;eye.x+=39*glide;eye.y+=14*glide;
        const target=c.at.clone().lerp(new V(-14,5,51-60*Math.min(t,3.6)),smooth(.04,1.6));
        target.y+=31*glide;
        eye.lerp(new V(49,83,82),settle);
        target.lerp(new V(-14,0,-10),settle);
        l.view(eye.toArray(),target.toArray());
      }
      await l.stepSound(1/60);
      return [p.phase,l.ruin.broken,l.world.woods.trees.filter(x=>x.gone).length];
    },i);
    if(i%60===0)console.log(i,...info);
    await p.screenshot({path:dir+'/f'+String(i).padStart(4,'0')+'.jpg',quality:94});
  }
  const {wav,peak}=await p.evaluate(()=>lab.sound.finish());
  fs.writeFileSync(dir+'/shot.wav',Buffer.from(wav,'base64'));
  console.log('peak',peak);
  assert(peak>0&&peak<1);
  assert.deepEqual(errors,[]);
} finally {await b.close();}
