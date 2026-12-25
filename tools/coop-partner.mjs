/**
 * Local playtest only. Starts an isolated room and plays the guest through a
 * second real client while the host is present. No changes to the game build.
 * Run node tools/coop-partner.mjs [--check]. Close with Ctrl+C.
 */
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { friendsServer } from './friends-server.mjs';

guard(chromium);
const check = process.argv.includes('--check');
const room = friendsServer('127.0.0.1', { erebus:true });
room.server.listen(0,'127.0.0.1');
await once(room.server,'listening');
const {host} = room.links();
const origin = new URL(host).origin;
const sockets = new Set();
let browser, closed = false, timer, idle;
const errors = [];
const report = msg => { errors.push(msg); console.error(msg); };
const launch = () => chromium.launch({channel:'chrome', headless:true, args:[
  '--mute-audio','--disable-background-networking','--disable-background-timer-throttling',
  '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows',
]});
async function client(app,url) {
  const page = await app.newPage({ viewport:{width:720,height:405},serviceWorkers:'block' });
  await page.route('**/*',r=> r.request().url().startsWith(origin+'/') || /^(blob|data):/.test(r.request().url()) ? r.continue() : r.abort());
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setFocusEmulationEnabled',{ enabled:true });
  page.on('pageerror',e=>report(e.message));
  const response = await page.goto(url+'&q=performance&nosound&nopad',{ waitUntil:'domcontentloaded' });
  if (!response.ok()) throw Error('client HTTP '+response.status());
  return page;
}

// Aim only through the guest camera. Walk, cast, guard and rescue via ordinary
// browser inputs. Leave the shared Time cooldown entirely to the human.
function think() {
  const g=window.lab, c=g?.coop;
  if (!g?.ready || !c || c.seat !== 1) return {phase:'loading'};
  if (!window.enteredPartner) return {phase:'begin'};
  const {data,frames}=c, self=data.players.find(p=>p.seat===1);
  const s={phase:data.phase,hp:self?.hp,boss:g.bossHud.boss,keys:[],locked:!!document.pointerLockElement};
  if (s.phase!=='fight' || !(s.hp>0) || !s.locked) {
    window.partnerPlan=null;
    return s;
  }
  const w=g.walker, f=w.feet, n=g.nightFight;
  const now=performance.now()/1000;
  const plan=window.partnerPlan??={start:now,chain:0,shoot:0,guard:0,release:0,jump:0};
  const age=now-plan.start;
  const host=frames[0]?.p;
  const down=host && data.players.some(p=>p.seat===0 && p.hp===0);
  const point=n?n.me:g.titan.chest;
  const x=down?host[0]:point.x, z=down?host[2]:point.z;
  const y=down?host[1]+1.5:point.y+(n?1.15*n.rules.tall*n.size:0);
  const dx=x-f.x,dz=z-f.z, distance=Math.hypot(dx,dz);
  if (![distance,y].every(Number.isFinite)) return s;
  const yaw=Math.atan2(dx,dz), diff=yaw-w.yaw;
  w.yaw+=Math.max(-.55,Math.min(.55,Math.atan2(Math.sin(diff),Math.cos(diff))));
  w.pitch=Math.atan2(f.y+1.66-y,Math.max(.5,distance));
  if (down) {
    if (distance>2.1 && Math.cos(w.yaw-yaw)>.7) {
      s.keys.push('KeyW');
      if (distance>10) s.keys.push('ShiftLeft');
      if (now>plan.jump && w.grounded && distance>4 && Math.hypot(w.vel.x,w.vel.z)<.5) {
        plan.jump=now+2; s.keys.push('Space');
      }
    }
    if (distance<3.6) s.keys.push('KeyF');
    return s;
  }
  if (n && (!n.met || !n.me.shown || ['away','enter','dead','final','ended'].includes(n.state))) return s;
  const far=n?27:36, near=n?12:20;
  if (distance>far) s.keys.push('KeyW');
  else if (distance<near) s.keys.push('KeyS');
  if (age%6<2.6 && distance<far+6) s.keys.push(age%12<6?'KeyD':'KeyA');
  if (n && data.target===1 && n.doing && now>plan.guard && n.guard.have>0) {
    plan.guard=now+3.9; plan.release=now+1.4;
  }
  if (now<plan.release) { s.guard=true; return s; }
  if (!n && g.titanFight.ring?.on && w.grounded && now>plan.jump) {
    plan.jump=now+1.3; s.keys.push('Space');
  }
  if (now<plan.shoot || Math.cos(w.yaw-yaw)<.97) return s;
  const chain=n && now>plan.chain && !n.bound.on && g.spells.waitOf('chains')<=0;
  const key=chain?'chains':'vermilion';
  if (g.spells.cast.key!==key) {s.pick=chain?'Digit4':'Digit3';return s;}
  if (g.spells.waitOf(key)>0) return s;
  s.cast=true;
  if (chain) plan.chain=now+4;
  plan.shoot=now + (chain ? .6 : .28);
  return s;
}

async function drive(page) {
  let held=new Set(), shield=false, fire=false, previous='';
  while (!closed && !page.isClosed()) {
    await sleep(80);
    let s;
    try { s=await page.evaluate(think); }
    catch(e) {
      if (e.message.includes('context was destroyed')) continue;
      throw e;
    }
    if (s.phase==='loading') continue;
    if (s.phase==='begin') {
      for(const k of held) await page.keyboard.up(k);
      held.clear();
      if (shield) await page.mouse.up({button:'right'});
      if (fire) await page.mouse.up();
      shield=fire=false;
      await page.mouse.click(360,202);
      await page.waitForFunction(()=>!!document.pointerLockElement,null,{timeout:8000});
      await page.evaluate(()=>window.enteredPartner=true);
      previous='';
      continue;
    }
    if (previous!==s.phase) {console.log('Partner',s.phase,s.boss); previous=s.phase;}
    const keys=new Set(s.keys);
    for(const k of held) if(!keys.has(k)) await page.keyboard.up(k);
    for(const k of keys) if(!held.has(k)) await page.keyboard.down(k);
    held=keys;
    if (fire) {await page.mouse.up();fire=false;}
    if (!!s.guard!==shield) {
      shield=!!s.guard;
      if(shield) await page.mouse.down({button:'right'}); else await page.mouse.up({button:'right'});
    }
    if (s.phase==='fight' && s.hp>0 && !s.locked) {
      await page.mouse.click(360,202);
    } else if (s.pick) await page.keyboard.press(s.pick);
    else if (s.cast) { await page.mouse.down();fire=true; }
  }
}

let starting=false;
async function join() {
  if (closed || starting || !sockets.size) return;
  starting=true;
  try {
    browser=await launch();
    if (closed || !sockets.size) return;
    const page=await client(browser,room.links().guest);
    await drive(page);
  } catch(e) {
    if (!closed && sockets.size) report(e.message);
  } finally {
    await browser?.close();
    browser=null;
    starting=false;
    if (!closed && sockets.size && errors.length<4) setTimeout(join,1250);
  }
}
room.server.on('upgrade',(req,socket)=>{
  if (!req.url.startsWith(new URL(host).pathname+'link?') || socket.destroyed) return;
  clearTimeout(idle);
  sockets.add(socket);
  socket.once('close',()=>{
    sockets.delete(socket);
    if (!closed && !sockets.size) idle=setTimeout(()=>{if (!sockets.size) void browser?.close();},12000);
  });
  void join();
});
async function stop() {
  closed=true;
  clearTimeout(timer);clearTimeout(idle);
  room.close();
  await browser?.close();
}
process.once('SIGINT',stop); process.once('SIGTERM',stop);
if (!check) {
  timer=setTimeout(stop,8*3600*1000);
  console.log(host);
} else {
  const tester=await launch();
  try {
    const p=await client(tester,host);
    const wait=fn=>p.waitForFunction(fn,null,{timeout:60000});
    async function enter() {
      await wait(()=>window.lab?.ready);
      await p.mouse.click(360,202);
      await wait(()=>lab.coop?.data.players.length===2 && lab.coop.data.players.every(v=>v.ready));
      await p.keyboard.press('Enter');
      await wait(()=>lab.coop.data.phase==='fight');
    }
    await enter();
    // Fixture only. The partner has no access to the host or its controls.
    await p.evaluate(()=>lab.nightFight.guard.hit(600,'moon'));
    await wait(()=>lab.coop.data.players[0].hp===40);
    console.log('PASS rescued host');
    await wait(()=>lab.bossHud.boss<lab.coop.data.maxBoss);
    console.log('PASS guest hit Erebus',await p.evaluate(()=>lab.bossHud.boss));
    const url=new URL(host);url.searchParams.set('boss','sun');
    await p.goto(url.href+'&q=low&nosound&nopad',{waitUntil:'domcontentloaded'});
    await enter();
    await wait(()=>!!lab.titan && lab.bossHud.boss>0 && lab.bossHud.boss<lab.coop.data.maxBoss);
    console.log('PASS guest hit Hyperion',await p.evaluate(()=>lab.bossHud.boss));
    if(errors.length) throw Error(errors.join(', '));
  } finally {await stop();await tester.close();}
}
