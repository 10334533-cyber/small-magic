// Round transitions on the same two live LAN browsers. Speed up combat by
// applying hits via the same hooks that accept spell collisions, leaving the
// boss's original gates, targeting, attacks and ending in control.
import { runBossCheck } from './coop-browser.mjs';
import assert from 'node:assert/strict';

await runBossCheck('night', async ({ leader, friend, check, each, step, rematch, maxBoss }) => {
  step('Leave an attempt while a guest reads the spellbook');
  await friend.keyboard.press('Tab');
  await friend.waitForFunction(() => lab.book.shown);
  await friend.keyboard.press('Tab');
  await friend.waitForFunction(() => !lab.book.shown);
  await friend.keyboard.press('Tab');
  await friend.waitForFunction(() => lab.book.shown);
  await leader.keyboard.press('KeyP');
  await leader.locator('#lobby [data-do=endAttempt]').click();
  await leader.locator('#lobby [data-do=confirmLobby]').click();
  await check(() => !lab.book.shown && !lab.menu.shown && lab.coop.data.phase === 'waiting' &&
    lab.coop.data.players.every(p => p.ready) && lab.coop.data.players.length === 2);

  step('Wipe the party and rematch with the same seats');
  const start = async () => {
    await leader.keyboard.press('Enter');
    await check(() => lab.coop.inFight && lab.coop.data.players.every(p => p.hp === 100));
  };
  await start();
  await each(p => p.evaluate(() => lab.nightFight.guard.hit(600,'moon')));
  await check(() => lab.coop.data.phase === 'lost' && lab.coop.data.players.every(p => p.hp === 0));
  await rematch();
  await start();
  if (!process.argv.includes('--phases')) return;
  // Both wizards stand still for the timeline check. We already verified
  // the wipe above. Reduce incoming damage only in these test pages so
  // the stationary characters survive Moonfall and see the last phase.
  await each(p => p.evaluate(() => { lab.nightFight.rules.hits = .005; }));
  const wait = fn => each(p => p.waitForFunction(fn,null,{timeout:70000}));
  step('Move to the second phase with guest spell impacts');
  await wait(() => lab.nightFight.met && lab.nightFight.state === 'float');
  const deal = async (points, count=1) => friend.evaluate(([d,n]) => {
    for (let i=0;i<n;i++) lab.coop.harm(d,'cleave',lab.walker.feet);
  },[points,count]);
  await deal(275,2);
  await wait(() => lab.nightFight.part === 2);
  await deal(275,2);
  await check(() => lab.bossHud.boss > 0 && lab.coop.data.phase === 'fight');
  step('Wait for Collapse without skipping the second phase');
  await wait(() => lab.nightFight.holeMine);
  step('Observe Moonfall on both screens');
  await wait(() => lab.nightFight.state === 'fall');
  await wait(() => lab.nightFight.part === 3 && !['fall','turn'].includes(lab.nightFight.state));
  step('Force the Black Sun threshold and wait for the beam');
  await deal(300,2);
  await wait(() => lab.nightFight.rayBurns);
  step('Wait for the damage floor to lift');
  await wait(() => lab.nightFight.floor <= 1);
  step('Guest prompts the false ending, then lands the final blow');
  await deal(250);
  await wait(() => lab.nightFight.falls === 'lies' && lab.coop.data.phase === 'fight');
  await wait(() => lab.nightFight.falls === 'frenzy');
  await deal(240);
  await wait(() => lab.coop.data.phase === 'won');
  for (const hp of await each(p => p.evaluate(() => lab.bossHud.boss))) assert.equal(hp,0);
  await rematch();
  await check(hp=>lab.bossHud.boss===hp,maxBoss);
});
