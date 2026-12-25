// Erebus snapshots describe the fight, never the render tree. The original
// controllers animate between samples. A shield, parry or missed projectile
// belongs to the player looking at it, never to the host's copy of that player.
import { Vector3 } from 'three';

const number = v => Number.isFinite(v) && Math.abs(v) < 1e6;
const round = n => Math.round(n * 1e4) / 1e4;
const xyz = p => [round(p.x), round(p.y), round(p.z)];
const vec = (a, size = 3) => Array.isArray(a) && a.length === size && a.every(number);
const vec3 = a => new Vector3().fromArray(a);
const pick = (list, s) => typeof s === 'string' && list.includes(s);
const states = 'away enter float cast spent down held bound pulled last turn fall dead final ended'.split(' ');
const attacks = 'flick bolt wave dive hunt blink reap moon collapse fall'.split(' ');
const clips = ['standing react death backward','beast roar','beast crawl','beast leap','beast swipe'];

// Each group has its own fixed wire layout. Only these keys are touched on
// receipt, and vectors keep their local identity. No mesh, callback, camera,
// canvas, terrain job or other arbitrary object can enter a snapshot.
function layout(fields, axes = '') {
  const keys = fields.split(' '), vectors = axes ? axes.split(' ') : [];
  function write(obj) {
    const a = keys.map(k => typeof obj[k] === 'number' ? round(obj[k]) : obj[k] ?? null);
    for (const k of vectors) a.push(obj[k] ? xyz(obj[k]) : null);
    return a;
  }
  function check(a) {
    return Array.isArray(a) && a.length === keys.length + vectors.length && a.every((v,i) =>
      v === null || (i < keys.length ? number(v) || typeof v === 'boolean' ||
      (typeof v === 'string' && /^[A-Za-z ]{0,24}$/.test(v)) : vec(v)));
  }
  function read(obj, a) {
    for (let i=0; i<keys.length; i++) if (a[i] !== null) obj[keys[i]] = a[i];
    for (let i=0; i<vectors.length; i++) {
      const p = a[keys.length+i];
      if (p) (obj[vectors[i]] ??= new Vector3()).fromArray(p);
    }
    return obj;
  }
  return { write, read, check };
}

const body = layout('x y z yaw vx vz lift want side turn bob shown grounded');
const skyState = layout('k slide fire grow moonless hollow ray flare');
const arrival = layout('on set pale bleed move swell climb eyes grow drain written giant stood folded len hx hz', 'from P dir side');
const animation = layout('arm pitch tilt');
const movement = layout('dart t vx vz h');
const moonState = layout('phase t R big flyT answer sunT', 'C G from');
const eclipse = layout('t Rs Rbig sun moon seed Rm great', 'P from');
const beam = layout('on hot', 'P v laid');
const shadow = layout('on t spent safe', 'P from top');
const collapse = layout('phase grip closing held age since real turned Rh R0 power dark shake pace white fov blur shockR shockP gone cx cy cz gx gy gz');
const shard = layout('x z R open off sunk t secs spin turn tilt', 'n from');
const hazard = layout('kind x z t locked wide tell follows i drop rod great walk lastOf big dmg');
const comet = layout('life big dmg speed','p dir v');
const wave = layout('x z dx dz s wide tall');
const attack = layout('kind stage t n taken breaks answer until sent st cyc step cool sw passes how feint call roared wheels stuck gl gl2 told dx dz tx ty tz fx fz fl ox oz off offx offz ran swung landed smashed hit had beat bt left roll flip swept rocks met R R0 edge up0 x0 z0','at eye to C P from');
const background = layout('t stage more next until');
const bgTypes = ['ray','stars','hole','corona'];
const aux = layout('state t rest wait part ended met entered fallen stageTop kick circle reach weight pressed awayT');
const auxKeys = ['pose','sky','arr','beast','fly','moon','core'];
const auxLayout = [body,skyState,arrival,animation,movement,moonState,aux];
const marksAllowed = ['sign','bolt','star','rock'];

export function createNightSync(o) {
  const { me, sky, arr, beast, fly, moon, ray, ecl, cor, fig, bg, pl, fet, fd, col, hole, seen,
    size, echo, lets, marks, markPool, starPool, rockPool, flicks, comets, flickPool, waves,
    shards, shardPool, rules, cue } = o;
  const sample = [me,sky,arr,beast,fly,moon];
  let serial = 0, lastAttack = -1;

  // A low frame rate can jump over a pounce, or replay one after a pose
  // correction. Keep a few recent contacts and let each player test their
  // own position and guard exactly once at the shared moment of impact.
  let packet = 0, lastPacket = -1, lastContact = -1;
  const contacts = [], launched = new Map();
  // The first collision can happen in the very tick a comet is fired, before
  // a regular 20 Hz packet. Keep that swept segment for a few packets.
  function launch(fl) { launched.set(id(fl), { fl, until:packet+4 }); }
  function impact(kind, ...numbers) {
    contacts.push({ until:packet+4, event:[++serial,kind,...numbers.map(round)] });
    if (contacts.length > 36) contacts.shift();
  }
  const ids = new WeakMap();
  function id(object) {
    if (!ids.has(object)) ids.set(object,++serial);
    return ids.get(object);
  }

  function snapshot() {
    const a = o.read();
    packet++;
    while (contacts[0]?.until < packet) contacts.shift();
    const flying = new Map();
    for (const [i,event] of launched) {
      if (event.until < packet) launched.delete(i);
      else flying.set(i,event.fl);
    }
    for(const fl of flicks) flying.set(id(fl),fl);
    const s = {
      packet, contacts:contacts.map(c=>c.event),
      pose: body.write(me), sky: skyState.write(sky), arr: arrival.write(arr),
      beast: animation.write(beast), fly: movement.write(fly), moon: moonState.write(moon),
      core: aux.write(a), clip: beast.clip && [beast.clip[0],round(beast.clip[1])],
      size: round(size.k), seen: [!!seen.hole,!!seen.ray], fallen: [fd.stage,round(fd.t)],
      orbit: lets.map(l=>[round(l.a),round(l.out??0)]),
      fear: [round(o.scare.t),o.scare.count], echo: [echo.kind, round(echo.t)],
      background: bgTypes.map(k => bg[k] && background.write(bg[k])),
      marks: marks.map(m => [id(m), hazard.write(m), m.off?.map(round) ?? [0,0],
        m.kind==='star' ? xyz(m.from) : m.from?.map(round) ?? null]),
      flicks: [...flying].map(([i,fl])=>[i,comet.write(fl),flicks.includes(fl)]),
      waves: waves.map(w => w.on ? wave.write(w) : null),
    };
    if (a.atk) {
      s.a = attack.write(a.atk);
      s.seq = id(a.atk);
      if (a.atk.arc) s.arc = [a.atk.arc.dir,round(a.atk.arc.swept)];
    }
    if (bg.ray) s.ray = beam.write(ray);
    if (bg.corona) s.corona = shadow.write(cor);
    if (col.mine && hole?.busy) s.hole = [round(hole.big),col.choked,collapse.write(hole.memory())];
    if (fig.on) s.fig = [fig.name, fig.set,round(fig.big),round(fig.fade), ...[fig.F,fig.C,fig.O].flatMap(p=>[round(p.x),round(p.z)]),...fig.gone];
    if (fet.on) s.chains = [round(fet.yaw),round(fet.t)];
    if (a.state === 'pulled') s.pull = pl.owner ?? 0;
    if (ecl.on) s.eclipse = eclipse.write(ecl);
    if (shards.length) s.shards = shards.map(sh => shard.write(sh));
    return s;
  }

  // The sender is the selected room host. Still validate the wire shape,
  // including pool limits and the names used to select animation resources.
  function valid(s) {
    if (!s || !Array.isArray(s.contacts) || s.contacts.length>36 ||
        !s.contacts.every(e=>Array.isArray(e) && Number.isSafeInteger(e[0]) && typeof e[1]==='string' && Object.hasOwn(o.contacts,e[1]) &&
          vec(e.slice(2),o.contacts[e[1]].length)) || !auxKeys.every((k,i)=>auxLayout[i].check(s[k])) ||
      !pick(states,s.core[0]) || !Number.isInteger(s.core[4]) || s.core[4]<1 || s.core[4]>3 ||
      !number(s.size) || s.size <= 0 || s.size > 8 || !pick(['idle','form','rise','aloft','flight','meet'],s.moon[0]) ||
      !Array.isArray(s.seen) || !Array.isArray(s.fallen) || !number(s.fallen[1]) ||
      !pick(['','lies','up','frenzy','final','gone','over'],s.fallen[0]) ||
      !Array.isArray(s.echo) || !pick(['','wave','walk','bolt'],s.echo[0]) || !number(s.echo[1]) ||
      !Array.isArray(s.orbit) || s.orbit.length!==lets.length || !s.orbit.every(a=>vec(a,2)) ||
      !vec(s.fear,2) || (s.clip && (!pick(clips,s.clip[0]) || !number(s.clip[1])))) return false;
    if (s.a) {
      if (!Number.isInteger(s.seq) || !attack.check(s.a) || !pick(attacks,s.a[0]) ||
          (s.arc && !vec(s.arc,2))) return false;
      const a = attack.read({},s.a);
      if ((s.core[0]==='fall') !== (a.kind==='fall') || (a.kind==='fall' && !(a.C && a.P && a.from)) ||
          (a.kind==='reap' && !a.at) || (a.eye && !a.to) || (a.kind==='blink' && !a.to)) return false;
    } else if (s.core[0]==='cast' || s.core[0]==='fall') return false;
    if (!Array.isArray(s.background) || s.background.length!==4 || !s.background.every(v=>!v||background.check(v)) ||
        (s.ray && !beam.check(s.ray)) || (s.corona && !shadow.check(s.corona)) ||
        (s.eclipse && !eclipse.check(s.eclipse)) || (s.chains && !vec(s.chains,2)) ||
        (s.hole && (!number(s.hole[0]) || !collapse.check(s.hole[2]) || !pick(['open','shut','burst'],s.hole[2][0]))) ||
        (s.fig && (!Array.isArray(s.fig) || typeof s.fig[0]!=='string' || !Object.hasOwn(o.figures,s.fig[0]) || !vec(s.fig.slice(1),21))) ||
        (s.shards && (!Array.isArray(s.shards) || s.shards.length>shardPool.length || !s.shards.every(v=>shard.check(v)&&vec(v.at(-2))&&vec(v.at(-1)))))) return false;
    if (!Array.isArray(s.marks)||s.marks.length>markPool.length || !s.marks.every(m=>Array.isArray(m)&&Number.isInteger(m[0])&&hazard.check(m[1])&&pick(marksAllowed,m[1][0])&&vec(m[2],2)&&(['star','rock'].includes(m[1][0])?vec(m[3]):true))) return false;
    if (!Array.isArray(s.flicks)||s.flicks.length>flickPool.length+8 || !s.flicks.every(c=>Array.isArray(c)&&Number.isInteger(c[0])&&comet.check(c[1])&&c[1].slice(-3).every(v=>vec(v)))) return false;
    return Array.isArray(s.waves) && s.waves.length===waves.length && s.waves.every(v=>!v||wave.check(v));
  }

  // Local controllers retire projectiles independently on contact. Keep their
  // IDs until the host retires them too, otherwise one bolt could hit again
  // every time a packet arrived. The last few cm of a flight play out locally.
  const seenFlick = new Set(), seenMark = new Set();
  function restoreProjectiles(s) {
    for (const n of seenFlick) if (!s.flicks.some(([i])=>i===n)) seenFlick.delete(n);
    for (const [i,v,active] of s.flicks) {
      if (seenFlick.has(i)) {
        const f = flicks.find(f=>f.serial===i);
        if (f) f.serverAge = v[0];
        continue;
      }
      seenFlick.add(i);
      if (lastContact < 0 && !active) continue;
      const c=o.useComets?comets.take():null, g=o.useComets?null:flickPool.find(x=>!x.visible);
      if (!c && !g) continue;
      const f = comet.read({c,g,serial:i},v);
      if (lastContact >= 0) {
        f.serverAge = f.life;
        const rewind = Math.min(.18,f.life);
        f.life -= rewind;
        f.p.addScaledVector(f.v,-rewind);
      }
      if (g) { g.visible = true; g.scale.setScalar(f.big); g.position.copy(f.p); }
      else c.put(f.p,f.dir,0,.32*f.big);
      cue('flick',{p:f.p});
      flicks.push(f);
    }
    for (const n of seenMark) if (!s.marks.some(([i])=>i===n)) seenMark.delete(n);
    for (let i=marks.length-1; i>=0; i--) {
      const m=marks[i];
      if (s.marks.some(([n])=>m.serial===n)) continue;
      if (m.kind!=='sign' && m.tell-m.t < .15) continue;
      m.mesh.visible=false;
      if (m.star) m.star.visible=false;
      if (m.rock) m.rock.visible=false;
      marks.splice(i,1);
    }
    for (const [n,h,off,from] of s.marks) {
      let m=marks.find(m=>m.serial===n);
      if (!m) {
        if (seenMark.has(n)) continue;
        const mesh=o.markFree();
        if (!mesh) continue;
        seenMark.add(n);
        m={mesh,serial:n};
        if (h[0]==='star') m.star=starPool.find(t=>!marks.some(k=>k.star===t));
        if (h[0]==='rock') m.rock=rockPool.find(t=>!marks.some(k=>k.rock===t));
        marks.push(m);
      }
      const t=m.t;
      hazard.read(m,h);
      if (t>m.t) m.t=t;
      m.off=off;
      if (from) m.from=m.kind==='star'?vec3(from):from;
    }
    s.waves.forEach((a,i)=>{
      const w=waves[i];
      if (!a) return;
      if (!w.on || w.s > a[4]+6) w.hit=false;
      wave.read(w,a);
      w.on=w.mesh.visible=true;
    });
  }

  function restoreSky(s) {
    if (s.fig) {
      const [name,set,big,fade,x,z,cx,cz,ox,oz,...gone]=s.fig;
      if (!fig.on || fig.name!==name) {
        const shape=o.figures[name]();
        Object.assign(fig,{...shape, n:shape.at.length, name, on:true, age:new Float32Array(12)});
        fig.k.fill(0); fig.lk.fill(0);
        cue('starsBegin',{p:o.chest()});
      }
      Object.assign(fig,{big,fade,set:Math.min(fig.n,set),F:{x,z},C:{x:cx,z:cz},O:{x:ox,z:oz}});
      fig.gone.set(gone);
    } else if (fig.on) o.figOut();
    if (s.ray) {
      beam.read(ray,s.ray);
      if (!bg.ray) { ray.bite=0; cue('rayTell',{p:ray.P}); }
      if (s.background[0]?.[1]==='burn' && bg.ray?.stage!=='burn') cue('ray',{p:ray.P,secs:rules.ray.lasts});
    } else if (bg.ray) { o.rayOut(); cue('rayEnd'); }
    if (s.corona) {
      if (!bg.corona) cue('coronaTell',{p:vec3(s.corona[4]),secs:rules.corona.tell});
      shadow.read(cor,s.corona);
    } else if (bg.corona && !cor.spent && cor.t>.92) o.coronaBurns();
    if (hole && s.hole) {
      const sample=collapse.read({},s.hole[2]);
      if (!col.mine) {
        const p=new Vector3(sample.gx,sample.gy,sample.gz);
        hole.his=1; hole.big=s.hole[0]; hole.begin(p,o.chest());
        col.mine=true; col.was='open'; col.swallow=0;
        cue('collapse',{p});
      }
      col.choked=s.hole[1];
      if (sample.phase!==hole.phase || Math.abs(sample.age-hole.memory().age)>.14) hole.recall(sample);
    } else if (hole && col.mine && hole.open) hole.release();
    for (let i=0;i<bgTypes.length;i++) bg[bgTypes[i]]=s.background[i] && background.read({},s.background[i]);
    if (s.eclipse) { ecl.on=true; eclipse.read(ecl,s.eclipse); }
    else if (ecl.on) o.hideEclipse();
  }

  function restoreShards(s) {
    if (!s.shards) return;
    if (shards.length===s.shards.length && shards.every((q,i)=>q.x===s.shards[i][0] && q.z===s.shards[i][1])) return;
    // All participants must walk around the same rocks, including reconnects.
    o.shardsOut();
    s.shards.forEach((a,i)=>shards.push(shard.read({g:shardPool[i],down:false,solid:null},a)));
  }

  function receive(s) {
    if (!Number.isSafeInteger(s?.packet) || s.packet<=lastPacket || !valid(s)) return false;
    lastPacket=s.packet;
    const prev=o.read(), next=aux.read({},s.core);
    const same=lastAttack===s.seq && prev.atk && s.a;
    const a=next.atk=s.a?attack.read({},s.a):null;
    if (a) {
      if (s.arc) a.arc={dir:s.arc[0],swept:s.arc[1]};
      if (same && a.kind==='fall') a.plan=prev.atk.plan;
      if (a.kind==='dive') {
        a.hit=!!(same && prev.atk.hit);
        if (same) {
          a.lastX=prev.atk.lastX ?? me.x;
          a.lastZ=prev.atk.lastZ ?? me.z;
        }
      }
      if (same && a.kind==='hunt') {
        // Crossing a contact keyframe locally must never play the hit twice.
        for (const key of ['hit','had','smashed','landed','gl','gl2','told','swung','roared'])
          if (prev.atk[key] && prev.atk.stage===a.stage) a[key]=true;
      }
    }
    lastAttack=s.seq;
    o.transition(prev,next,s);
    const oldPhase=moon.phase;
    for(let i=0;i<sample.length;i++) {
      if (i===0 && s.fallen[0]==='final' && fd.stage==='final') continue;
      auxLayout[i].read(sample[i],s[auxKeys[i]]);
    }
    if (oldPhase!==moon.phase) {
      if (moon.phase==='idle') o.hideMoon();
      if (moon.phase==='form') cue('moonForm',{p:moon.C});
      if (moon.phase==='flight') cue('moonThrow',{p:moon.C,big:moon.big});
    }
    beast.clip=s.clip;
    [seen.hole,seen.ray]=s.seen;
    size.k=s.size;
    fd.stage=s.fallen[0]; fd.on=!!fd.stage; fd.t=s.fallen[1]; fd.gone=fd.stage==='gone';
    [echo.kind,echo.t]=s.echo;
    if (s.chains) {
      if (!fet.on) o.resumeFetters(...s.chains);
      fet.t=s.chains[1];
    }
    if (Number.isInteger(s.pull) && s.pull>=0 && s.pull<4) pl.owner=s.pull;
    for(let i=0;i<lets.length;i++) [lets[i].a,lets[i].out]=s.orbit[i];
    restoreSky(s);
    restoreProjectiles(s);
    restoreShards(s);
    if (a?.kind==='reap') a.mark=marks.find(m=>m.kind==='sign');
    o.apply(next);
    // A reconnect is a checkpoint. Don't hurt the wizard with old impacts.
    if (lastContact < 0) lastContact=s.contacts.at(-1)?.[0] ?? 0;
    for (const [serial,kind,...args] of s.contacts) if (serial>lastContact) {
      lastContact=serial;
      o.contacts[kind](...args);
    }
    return true;
  }
  function reset() {
    contacts.length=0;
    seenFlick.clear(); seenMark.clear(); launched.clear();
    lastPacket=lastContact=lastAttack=-1;
  }
  return { snapshot, receive, launch, impact, reset };
}
