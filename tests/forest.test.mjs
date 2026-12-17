import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  fresh,restore,chapters,places,walkable,route,ready,finish,cleared,unlocked,
  encounter,intent,playTurn,buy,friends
} from '../forest/rules.mjs';

test('all destinations reachable from spawn and one another, without walking through water',()=>{
  for(let stage=-1;stage<chapters.length;stage++){
    const sites=places(stage);
    const radius=stage<0?2.752:1.512;
    let start=[0,9];
    for(const first of sites){
      const dest=[first.x,first.z];
      start=route(stage,start,dest,radius).at(-1)??start;
      assert.ok(Math.hypot(start[0]-first.x,start[1]-first.z)<=radius);
      for(const {x,z} of sites){
        const steps=route(stage,start,[x,z],radius);
        let last=start;
        for(const step of steps){
          assert.ok(walkable(stage,...step));
          assert.ok(Math.hypot(last[0]-step[0],last[1]-step[1])<.71);
          last=step;
        }
        assert.ok(Math.hypot(last[0]-x,last[1]-z)<=radius);
      }
    }
  }
});
test('gate, one-time rewards, recruiting and all five chapter transitions',()=>{
  let s=fresh();
  for(let i=0;i<5;i++){
    s.stage=i;
    assert.equal(unlocked(s,i),true);
    assert.equal(unlocked(s,i+1),false);
    const sites=places(i);
    for(const k of [4,1,2,5,0]){
      assert.equal(ready(s),false);
      assert.equal(finish(s,sites[3]),0);
      assert.ok(finish(s,sites[k])>0);
      assert.equal(finish(s,sites[k]),0);
    }
    assert.equal(s.companion,chapters[i].wild);
    assert.equal(ready(s),true);
    assert.ok(finish(s,sites[3])>0);
    assert.equal(finish(s,sites[3]),0);
    assert.ok(cleared(s));
    assert.equal(s.progress[i],63);
    s=restore(JSON.stringify(s));
    assert.ok(s);
  }
  assert.equal(Object.keys(s.bonds).length,11);
  assert.equal(s.stars,460);
});
test('each encounter can be purified without gear or grinding with every helper',()=>{
  for(let i=0;i<5;i++)for(const boss of [false,true])for(const companion in friends){
    const s=fresh();s.stage=i;s.companion=companion;s.bonds[companion]=1;
    const b=encounter(s,boss);
    assert.equal(playTurn(b,'purify'),null);
    for(let turns=0;turns<18 && !b.over;turns++){
      const move=b.mist<=b.limit?'purify':intent(b).type===2?'shield':b.energy>=3?'star':'light';
      const r=playTurn(b,move);
      assert.ok(r);
      if(move==='shield')assert.equal(r.taken,0);
      assert.ok(b.energy>=0&&b.energy<=4);
    }
    assert.equal(b.over,'win',i+' '+companion);
    assert.equal(playTurn(b,'purify'),null);
  }
});
test('no illegal spells, spending below zero or penalties on defeat',()=>{
  const s=fresh(),b=encounter(s,true);
  assert.equal(buy(s,'coat'),false);
  assert.equal(playTurn(b,'star'),null);
  assert.equal(playTurn(b,'heal'),null);
  const before=structuredClone(s);
  b.hp=1;playTurn(b,'light');
  assert.equal(b.over,'retry');
  assert.deepEqual(s,before);
  s.stars=120;
  for(let i=0;i<3;i++)assert.ok(buy(s,'wand'));
  assert.equal(s.stars,0);
  assert.equal(buy(s,'wand'),false);
  assert.ok(encounter(s).hit>b.hit);
});
test('invalid records cannot strand the player or overwrite a classic save',()=>{
  for(const bad of ['','null','[','{"version":1}',JSON.stringify({...fresh(),stage:4}),
    JSON.stringify({...fresh(),companion:'unknown'})])assert.equal(restore(bad),null);
  const s=fresh();
  s.position=[3,0];assert.deepEqual(restore(JSON.stringify(s)),s);
  s.position=[0,-2];assert.deepEqual(restore(JSON.stringify(s)).position,[0,9]);
});
