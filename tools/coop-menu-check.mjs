// Test a LAN invitation end-to-end on two desktop browsers without touching the OS clipboard.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { menuServer } from './coop-menu-server.mjs';

guard(chromium);
const host=process.argv[2]||'127.0.0.1';
const room=menuServer(host);
room.server.listen(0,host);
await once(room.server,'listening');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const pages=[],errors=[];
async function open(url){
  const page=await browser.newPage({ viewport:{width:1152,height:648} });
  pages.push(page);
  page.setDefaultTimeout(60000);
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:true});
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:undefined});
    document.execCommand=method=>{
      if (method==='copy') window.copied=document.activeElement.value;
      return false;
    };
  });
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  page.on('console',m=>{if(m.type()==='error' && !m.location().url.endsWith('favicon.ico')) console.log('error',m.text().slice(0,220),m.location().url.slice(-65));});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  return page;
}
try {
  const base=room.url();
  const a=await open(base);
  console.log('title');
  await a.waitForFunction(()=>window.lab?.ready);
  await a.locator('#lobby [data-do=bosses]').click();
  await a.locator('#bosses.on').waitFor();
  console.log('select Erebus');
  const card='#bosses .card[data-i="1"]';
  if (!await a.locator(card+'.at').count()) await a.locator(card).click();
  await a.locator('#bosses .lv[data-l=normal]').click();
  await a.locator('#bosses .together').click();
  await a.locator('#coop-hud[data-phase=waiting] .cp-copy').click();
  await a.locator('.cp-link:visible').waitFor();
  const link=await a.locator('.cp-link').inputValue();
  assert.equal(link,await a.evaluate(()=>window.copied));
  assert.equal(link,base+'#ROOMAA');
  console.log('open invite');
  const b=await open(link);
  for (const p of [b,a]) {
    await p.waitForFunction(()=>window.lab?.coop?.data.players.length===2 && lab.coop.data.players.every(x=>x.ready));
    assert.deepEqual(await p.evaluate(()=>lab.coop.data.players.map(x=>x.name)),['Rowan','Ember']);
    assert.equal(await p.locator('#cp-title').textContent(),'Erebus');
  }
  console.log('start fight');
  await a.locator('.cp-play').click();
  await b.waitForFunction(()=>lab.coop.data.phase==='fight');
  await b.mouse.click(576,324);
  await b.waitForFunction(()=>!!document.pointerLockElement);
  await b.keyboard.press('Digit3');
  await a.waitForFunction(()=>lab.coop.frames[1]?.hand==='vermilion');
  console.log('guest controls active');
  await a.keyboard.press('p');
  await a.locator('#lobby [data-do=endAttempt]').click();
  await a.locator('#lobby [data-do=confirmLobby]').click();
  await b.locator('#coop-hud[data-phase=waiting] .cp-leave').click();
  await b.locator('#lobby [data-do=bosses]').waitFor();
  await a.waitForFunction(()=>lab.coop.data.players.length===1);
  await a.locator('.cp-leave').click();
  await a.locator('#lobby [data-do=bosses]').waitFor();
  assert.equal(room.mock.rooms.size,0);
  assert.deepEqual(errors,[]);
  assert.deepEqual(room.mock.stats.errors,[]);
  console.log('PASS through leaving to both titles');
} catch(e) {
  for (const p of pages) console.log(await p.evaluate(()=>[location.search,window.lab?.coop?.data,document.body.innerText.slice(0,450)]).catch(()=>null));
  throw e;
} finally {
  await browser.close();
  room.close();
}
