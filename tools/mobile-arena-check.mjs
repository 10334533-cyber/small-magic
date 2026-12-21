// node --test tools/mobile-arena-check.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {fightLand, fightHorizon} from '../src/meadow/mobile-arena.js';

test('mobile meadow has no cracks, T junctions, overlap, or flipped triangles at mixed levels', () => {
  const n = 128, map = { x0: 0, z0: 0, size: n/2 }, terrain = {dugAny:false, dugMap:new Float32Array(n*n)};
  const madeAt = new Float32Array(n*n); madeAt[n*52+112] = 7;
  const land = fightLand(map, n, madeAt, terrain), eye={x:2,z:2}, all = { intersectsBox(){return true} };
  const { mesh,far } = land;
  function verify(){
    const pairs = new Set();
    function edge(a,b){
      if(pairs.delete(b*n*n+a))return;
      assert(!pairs.has(a*n*n+b));
      pairs.add(a*n*n+b);
    }
    let area=0;
    for (const geo of [mesh,far]) for(let i=0;i<geo.instanceCount;i++) {
      const {aTile:t,position:p}=geo.attributes, index=geo.index.array;
      const v = i0=>Math.min(n-1, (t.getX(i)+p.getX(i0)-.25)*2)+Math.min(n-1,(t.getY(i)+p.getZ(i0)-.25)*2)*n;
      for(let k=0;k<index.length;k+=3){
        const a=v(index[k]), b=v(index[k+1]), c=v(index[k+2]);
        if(a===b||b===c||c===a)continue;
        const s=((b/n|0)-(a/n|0))*(c%n-a%n)-(b%n-a%n)*((c/n|0)-(a/n|0));
        assert(s>0);area+=s/2;
        edge(a,b);edge(b,c);edge(c,a);
      }
    }
    assert.equal(area,(n-1)**2);
    for(let i=0;i<n-1;i++){
      edge(i,i+1);
      edge(n*n-n+i+1,n*n-n+i);
      edge(n*(i+1),n*i);
      edge(n*(i+1)-1,n*(i+2)-1);
    }
    assert.equal(pairs.size,0);
  }
  land.update(all,eye);
  assert(mesh.instanceCount && far.instanceCount);
  const before=far.instanceCount;
  verify();
  terrain.dugAny=true;
  terrain.dugMap[n*100+100]=-12;
  land.dirty([50,50,51,51]);land.update(all,eye);
  assert.equal(land.height(50.25,50.25),-12);
  assert.equal(far.instanceCount,before-1);
  verify();
  terrain.dugAny=false; terrain.dugMap.fill(0);
  land.dirty([50,50,51,51]);land.update(all,eye);
  assert.equal(far.instanceCount,before);
  verify();
  land.update(null,eye);
  assert.equal(far.instanceCount,0);
  verify();
  land.update({intersectsBox(){return false}},eye);
  assert.equal(mesh.instanceCount+far.instanceCount,0);
});
test('meadow horizon preserves tree samples and full extent',()=>{
  const g=fightHorizon(), p=g.attributes.position, xs=new Set(), zs=new Set();
  for(let i=0;i<p.count;i++){xs.add(p.getX(i));zs.add(p.getZ(i))}
  for(let a=-348;a<=348;a+=6)assert(xs.has(a)&&zs.has(a));
  for(const x of [-900,900])assert(xs.has(x)&&zs.has(x));
});
