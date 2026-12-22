import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  fresh,restore,chapters,places,walkable,route,ready,finish,cleared,unlocked,
  SAVE,LEGACY_SAVE,R2_SAVE,R3_SAVE,buy,friends
} from '../forest/rules.mjs';
import {personalities,playSession,discAim,tickPlay,beginPlay,signal,settle,pat,addTrust,logFor} from '../forest/bond.mjs';
import {ruins,makeMap,startVault,solution,landing,backStep,claimVault,threat,vaultStep,vaultHint,neighbour} from '../forest/vaults.mjs';
import {encounter,intent,playTurn,invoke,canInvoke,record,actions,usable,newRun,runBattle,advanceRun,campOptions,prepareNext} from '../forest/combat.mjs';
import {rescue,blocked,canStep,step,undo,shortest,circuit,spin,flow,wireHint} from '../forest/contracts.mjs';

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

test('two missions unlock each guardian. Optional rewards can be recovered after victory',()=>{
  for(const order of [[0,1,2],[1,2,0],[2,0,1]]){
    let s=fresh();
    for(let i=0;i<5;i++){
      const sites=places(i);
      s.stage=i;
      assert.ok(unlocked(s,i));
      assert.equal(unlocked(s,i+1),false);
      for(const k of [4,5,order[0],order[1]]){
        assert.equal(ready(s),false);
        assert.equal(finish(s,sites[3]),0);
        assert.ok(finish(s,sites[k])>0);
        assert.equal(finish(s,sites[k]),0);
      }
      assert.ok(ready(s));
      assert.equal(finish(s,sites[3]),28);
      assert.equal(finish(s,sites[3]),0);
      assert.ok(cleared(s));
      s=restore(JSON.stringify(s));
      assert.ok(s);
      assert.ok(finish(s,sites[order[2]])>0);
      assert.equal(s.companion,'guide');
      assert.equal(s.progress[i],63);
    }
    assert.equal(Object.keys(s.bonds).length,11);
    assert.equal(s.stars,460);
  }
});
test('old 3D progress migrates in memory without resetting cosmetics, bonds or chapter progress',()=>{
  const s=fresh();
  s.look=[2,0,1,2,3];
  for(const k of [0,1,2,3])finish(s,places(0)[k]);
  s.stage=1;s.companion='rabbit';s.bonds.rabbit=3;s.greeted=3;
  const {records,sigil,endings,...old}=s;
  old.version=1;
  const raw=JSON.stringify(old);
  assert.notEqual(SAVE,LEGACY_SAVE);
  assert.deepEqual(restore(raw),s);
  assert.equal(JSON.parse(raw).version,1);
});
test('malformed or inconsistent saves do not strand the player',()=>{
  for(const bad of ['','null','[','{"version":1}',...[
    {stage:4},{companion:'unknown'},{progress:[8,0,0,0,0]},{progress:[1,0,0,0,0]},
    {records:7},{records:{'0-0':[9,-1,100]}},{sigil:5},{endings:8}
  ].map(x=>JSON.stringify({...fresh(),...x}))])assert.equal(restore(bad),null);
  const s=fresh();
  s.position=[3,0];assert.deepEqual(restore(JSON.stringify(s)),s);
  s.position=[0,-2];assert.deepEqual(restore(JSON.stringify(s)).position,[0,9]);
});
test('all five rescue routes require the kit and obey walls, the clock and the step budget',()=>{
  for(let i=0;i<5;i++){
    const m=rescue(i),original=structuredClone(m),path=shortest(m);
    assert.ok(path.length>=8&&path.length===m.limit-2);
    assert.ok(!canStep(m,m.cells.indexOf('#')));
    assert.equal(step(m,-1),false);
    assert.equal(step(m,m.cells.indexOf('E')),false);
    assert.deepEqual(m,original);
    let j=0;
    for(const k of path){
      const prior=blocked(m);
      assert.ok(canStep(m,k));
      assert.equal(step(m,k),++j===path.length);
      assert.notEqual(blocked(m),prior);
    }
    assert.ok(m.kit);
    while(m.steps)undo(m);
    assert.deepEqual(m,original);
    for(let j=0;j<m.limit;j++)step(m,m.at);
    assert.ok(!canStep(m,m.at));assert.deepEqual(shortest(m),[]);
  }
});
test('circuit hints solve every chapter and training variant, including after random rotations',()=>{
  for(let i=0;i<5;i++)for(let seed=0;seed<12;seed++){
    const m=circuit(i,seed);
    assert.equal(flow(m).win,false);
    assert.equal(spin(m,-1),false);
    if(seed)for(let j=0;j<9;j++)spin(m,(j*7+seed)%m.cells.length);
    for(let j=0;j<3*m.cells.length&&!flow(m).win;j++){
      const k=wireHint(m);assert.ok(Number.isInteger(k));spin(m,k);
    }
    assert.ok(flow(m).win);
  }
});
test('mission bonuses and unlocked sigils modify the intended encounter only',()=>{
  const s=fresh(),base=encounter(s,true);
  s.progress[0]=7;
  const boosted=encounter(s,true);
  assert.equal(boosted.total,Math.round(base.total*.85));
  assert.equal(boosted.potions,base.potions+1);
  assert.equal(boosted.balance,base.balance-1);
  assert.deepEqual(encounter(s),encounter(fresh()));
  s.sigil=1;
  assert.ok(encounter(s).hit>base.hit&&encounter(s).max<base.max);
  s.sigil=2;assert.equal(encounter(s).energy,4);
  s.sigil=3;assert.equal(encounter(s).sigil,0);
  s.progress[0]|=48;
  const b=encounter(s);assert.equal(b.sigil,3);
  assert.ok(playTurn(b,'break').broken);assert.equal(b.energy,2);
  s.sigil=4;s.progress[1]=48;s.progress[2]=16;
  const a=encounter(s,true);
  a.hp=1;assert.ok(playTurn(a,'light').revive);assert.ok(a.hp>0);
  a.hp=1;playTurn(a,'light');assert.equal(a.over,'retry');
});
test('damage previews do not mutate battle. Break cancels attacks and exposes the next turn',()=>{
  const b=encounter(fresh()),before=structuredClone(b);
  const prediction=playTurn({...b},'break');
  assert.deepEqual(b,before);
  assert.deepEqual(playTurn(b,'break'),prediction);
  assert.ok(prediction.broken&&b.exposed);
  assert.equal(prediction.taken,0);
  assert.equal(playTurn(b,'light').damage,Math.round(1.85*b.hit));
  assert.equal(b.exposed,false);
  const boss=encounter(fresh(),true);
  playTurn(boss,'light');assert.ok(intent(boss).heavy);
  const counter=playTurn(boss,'shield');
  assert.ok(counter.counter&&counter.damage>0);
  assert.equal(counter.taken,0);
});
test('frost drains focus, poison ticks, healing cleanses, mirrors reflect and armor can be stripped',()=>{
  const s=fresh(),at=stage=>encounter({...s,stage},true);
  const ice=at(1);playTurn(ice,'light');assert.equal(ice.energy,2);
  const toxin=at(2);playTurn(toxin,'light');assert.equal(toxin.ticks,3);
  assert.equal(playTurn(toxin,'shield').taken,5);
  playTurn(toxin,'heal');assert.equal(toxin.ticks,0);
  const king=at(4);assert.ok(playTurn(king,'light').reflected>0);
  const bear=at(0);bear.index=2;playTurn(bear,'shield');assert.ok(bear.armor);
  assert.equal(playTurn(bear,'break').damage,Math.round(.82*bear.hit));assert.ok(!bear.armor);
  const dragon=at(3);playTurn(dragon,'light');assert.equal(dragon.ailment,'화상');
});
test('every companion skill goes on cooldown for four subsequent turns',()=>{
  for(const companion in friends){
    const s=fresh();s.companion=companion;s.bonds[companion]=2;
    const b=encounter(s,true);
    assert.ok(playTurn(b,'bond'));
    for(let i=0;i<4;i++){
      assert.equal(playTurn(b,'bond'),null);
      playTurn(b,'shield');
    }
    assert.equal(usable(b,'bond'),true);
  }
});
test('a large hit still transitions to the second pattern. Endless blocking fails on tactical difficulty',()=>{
  for(let i=0;i<5;i++){
    const s=fresh();s.stage=i;s.wand=s.coat=Math.min(3,i);s.progress[i]=7;
    const boss=encounter(s,true);
    boss.hit=1000;
    assert.ok(playTurn(boss,'light').phaseShift);
    assert.equal(boss.phase,1);assert.ok(boss.mist>boss.limit);
    const turtle=encounter(s,true);
    while(!turtle.over&&turtle.turn<30&&usable(turtle,'shield'))playTurn(turtle,'shield');
    assert.equal(turtle.over,'retry');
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

// Bounded search for a legal winning line, replayed against the actual rules below.
function plan(initial){
  let layer=[{b:initial,path:[]}];
  for(let i=0;i<20;i++){
    const branches=[],seen=new Set();
    for(const {b,path} of layer){
      if(b.mist<=b.limit)return [...path,'purify'];
      for(const action of actions){
        const child={...b};
        if(!playTurn(child,action)||child.over)continue;
        const key=[child.hp,child.energy,child.stability,child.mist,child.exposed,child.cooldown,child.ticks,child.phase,child.index,child.potions,child.revived].join();
        if(seen.has(key))continue;
        seen.add(key);
        const score=child.hp/child.max-3*child.mist/child.total+.14*child.energy+(child.exposed?.52:0)-.03*child.stability-.09*child.ticks;
        branches.push({b:child,path:[...path,action],score});
      }
    }
    layer=branches.sort((a,b)=>b.score-a.score).slice(0,56);
  }
  throw Error('No winning path for '+JSON.stringify(initial));
}

test('all three mission pairs can win all five bosses on every tier with ordinary gear',()=>{
  for(let i=0;i<5;i++)for(const mask of [3,5,6])for(const tier of [0,1,2]){
    const s=fresh();s.stage=i;s.progress[i]=mask;s.wand=s.coat=Math.min(3,i);
    const b=encounter(s,true,tier);
    assert.equal(record(s,b),null);
    for(const move of plan(b)){
      assert.ok(playTurn(b,move));assert.ok(b.energy>=0&&b.energy<=6);
    }
    assert.equal(b.over,'win');assert.equal(b.phase,1);
    assert.equal(playTurn(b,'purify'),null);
    assert.ok(record(s,b).best);
    const copy=structuredClone(s.records);
    assert.equal(record(s,{...b,turn:b.turn+5}).best,false);
    assert.deepEqual(s.records,copy);
  }
});
test('story mode supports a gear-free run with the starting companion',()=>{
  for(let i=0;i<5;i++)for(const boss of [true,false]){
    const s=fresh();s.stage=i;s.progress[i]=6;
    const b=encounter(s,boss,0);
    for(const move of plan(b))assert.ok(playTurn(b,move));
    assert.equal(b.over,'win');
  }
});

test('the gauntlet carries supplies across five wins and never writes story rewards',()=>{
  const s=fresh();
  assert.equal(newRun(s),null);
  for(let i=0;i<5;i++){
    s.stage=i;
    const sites=places(i);
    for(const k of [0,1,2,3,4,5])finish(s,sites[k]);
  }
  s.wand=s.coat=s.sigil=3;
  const before=structuredClone(s);
  const r=newRun(s);
  assert.equal(r.potions,2);
  for(let i=0;i<5;i++){
    const b=runBattle(s,r);
    assert.equal(b.i,i);
    assert.equal(b.hp,r.hp);
    assert.equal(b.potions,r.potions);
    assert.equal(advanceRun(r,b),false);
    for(const move of plan(b))assert.ok(playTurn(b,move));
    assert.equal(advanceRun(r,b),true);
    assert.equal(advanceRun(r,b),false);
    assert.equal(r.hp,b.hp);
    assert.equal(r.potions,b.potions);
    assert.equal(r.camp,i<4);
    if(r.camp){
      assert.equal(campOptions(r).length,3);
      assert.equal(prepareNext(r,9),false);
      assert.ok(prepareNext(r,r.hp<50?0:1));
      assert.equal(prepareNext(r,1),false);
    }
  }
  assert.deepEqual(s,before);
  assert.equal(r.stage,5);
  assert.ok(r.points>0);
  s.bestRun=r.points;
  assert.deepEqual(restore(JSON.stringify(s)),s);
});
test('a camp allows only a single perk and excludes a fatal HP trade',()=>{
  const r={stage:2,camp:true,potions:0,hp:15,max:100,bonus:0,focus:0};
  assert.equal(prepareNext(r,4),false);
  assert.ok(prepareNext(r,0));
  assert.equal(r.hp,50);
  r.camp=true;
  assert.ok(prepareNext(r,4));
  assert.equal(r.hp,35);
  assert.equal(r.bonus,4);
  r.camp=true;r.hp=100;
  assert.ok(prepareNext(r,3));
  assert.equal(r.potions,1);
});

test('all optional ruins have five distinct reachable entrances and solvable turn budgets',()=>{
  for(const [i,r] of ruins.entries()){
    const n=places(i)[6],s=fresh();s.stage=i;
    assert.equal(n.type,'vault');
    assert.equal(finish(s,n),0);assert.equal(ready(s),false);
    assert.ok(walkable(i,n.x,n.z));
    const m=makeMap(i),v=startVault(i),moves=solution(m);
    assert.ok(r.grid.every(row=>row.length===m.w));
    assert.equal(moves.length,v.goal);
    assert.equal(v.limit,v.goal+6);
    assert.ok(m.gems.length>=2);
    assert.equal(new Set(m.patrols.flat()).has(m.start),false);
    for(const path of m.patrols){
      for(let j=0;j<path.length;j++){
        const a=path[j],b=path[(j+1)%path.length];
        assert.ok(m.cells[a]&&m.cells[a]!=='#');
        assert.ok([0,1,2,3].some(d=>neighbour(m,a,d)===b));
      }
    }
    for(const d of moves){
      assert.equal(v.won,false);
      const step=landing(m,v,d);
      assert.ok(!threat(m,v.t).has(step.at));
      assert.ok(vaultStep(v,d));
    }
    assert.ok(v.won);
    assert.equal(v.mask,m.full);
    assert.equal(v.at,m.end);
    assert.equal(vaultStep(v,4),false);
    assert.equal(backStep(v),false);
  }
});
test('ice, moving columns, alternating pools, portal pairs and guard positions affect actual moves',()=>{
  const start=startVault(0);
  assert.equal(vaultStep(start,1),false);assert.equal(start.t,0);
  for(const bad of [5,31,-1,null,'0'])assert.equal(vaultStep(start,bad),false);
  assert.equal(landing(start.m,{at:10,t:0,mask:0},4),null);
  const ice=makeMap(1);assert.equal(landing(ice,{at:3,t:0,mask:0},1).at,6);
  const pools=makeMap(2);
  assert.ok(threat(pools,0).has(16));assert.ok(!threat(pools,1).has(16));
  const forge=makeMap(3);
  assert.ok(threat(forge,0).has(1));assert.ok(threat(forge,1).has(2));
  const mirrors=makeMap(4);
  assert.equal(landing(mirrors,{at:28,t:0,mask:0},3).at,35);
  assert.equal(landing(mirrors,{at:35,t:0,mask:0},4).at,35);
});
test('hints, undo and retries cannot duplicate gold or first-time rewards',()=>{
  const s=fresh(),v=startVault(0);
  assert.equal(claimVault(s,v),null);
  const moves=solution(v.m);
  assert.equal(vaultHint(v),moves[0]);
  assert.ok(vaultStep(v,moves[0]));assert.ok(backStep(v));
  assert.equal(v.at,v.m.start);assert.equal(v.t,0);assert.ok(v.hinted);
  for(const d of moves)vaultStep(v,d);
  assert.equal(claimVault(s,v).prize,15);assert.equal(s.crowns,0);assert.equal(s.relic,1);
  assert.equal(claimVault(s,v),null);
  for(let j=0;j<2;j++){
    const retry=startVault(0);
    for(const d of moves)vaultStep(retry,d);
    assert.equal(claimVault(s,retry).prize,j===0?10:0);
  }
  assert.equal(s.crowns,1);assert.equal(s.stars,25);assert.equal(s.progress[0],0);
  const late=startVault(0);
  for(let j=0;j<late.limit;j++)assert.ok(vaultStep(late,4));
  assert.equal(vaultHint(late),-1);assert.equal(vaultStep(late,0),false);
  assert.ok(backStep(late));
});
test('R2 import keeps the campaign and records, R3 rejects inaccessible or invalid relics',()=>{
  const s=fresh();s.bestRun=6500;s.records={'0-1':[1300,6,98]};
  const {vaultBest,crowns,relic,...older}=s;
  older.version=2;
  const raw=JSON.stringify(older);
  assert.equal(new Set([SAVE,R2_SAVE,LEGACY_SAVE]).size,3);
  assert.deepEqual(restore(raw),s);assert.equal(JSON.parse(raw).version,2);
  for(const invalid of [{companion:['guide']},{relic:1},{vaultBest:[0,0,0,0,18]},{vaultBest:[1]},{crowns:32},{crowns:1}]){
    assert.equal(restore(JSON.stringify({...s,...invalid})),null);
  }
  s.vaultBest[0]=21;s.relic=1;s.crowns=1;
  assert.deepEqual(restore(JSON.stringify(s)),s);
  assert.deepEqual(restore(JSON.stringify({...s,extra:'ignored'})),s);
});
test('relic powers preserve the action for this turn, can be used once, and respect conditions',()=>{
  const s=fresh();s.relic=1;assert.equal(encounter(s).relic,0);
  const battle=relic=>encounter({...s,vaultBest:[21,16,28,38,29],relic},true);
  const leaf=battle(1);
  assert.equal(invoke(leaf),false);
  leaf.hp=1;leaf.ticks=3;leaf.ailment='화상';assert.ok(invoke(leaf));
  assert.equal(leaf.hp,1+Math.ceil(leaf.max*.3));assert.equal(leaf.ticks,0);
  assert.equal(leaf.turn,0);assert.equal(canInvoke(leaf),false);
  const bell=battle(2);bell.index=1;assert.ok(intent(bell).heavy);
  assert.ok(invoke(bell));assert.equal(intent(bell).damage,0);
  assert.equal(playTurn(bell,'light').taken,0);assert.equal(bell.frozen,false);
  assert.equal(intent(bell).move,'w');assert.equal(invoke(bell),false);
  const lens=battle(3);lens.armor=true;invoke(lens);
  assert.equal(playTurn(lens,'light').damage,Math.round(1.85*lens.hit));
  const fire=battle(4);fire.hp=10;assert.equal(invoke(fire),false);
  fire.hp=11;assert.ok(invoke(fire));assert.equal(fire.hp,1);assert.equal(fire.energy,6);
  const mirror=battle(5);playTurn(mirror,'bond');assert.equal(usable(mirror,'bond'),false);
  assert.ok(invoke(mirror));assert.ok(usable(mirror,'bond'));assert.equal(mirror.turn,1);
});

function advancePlay(b,until){
  for(let j=0;j<2000;j++){
    if(until())return;
    tickPlay(b,.05);
  }
  assert.fail('stuck at '+b.phase);
}
function perfectPlay(id,kind,slow=false,seed=4){
  const b=playSession(id,kind,seed,slow);
  beginPlay(b);
  for(let step=0;step<2400&&b.phase!=='done';step++){
    if(b.phase==='aim'&&discAim(b).perfect)assert.ok(signal(b,0));
    if(b.phase==='run')signal(b,b.gates[b.count].star);
    if(b.phase==='answer')signal(b,b.tunes[b.round][b.writes.length]);
    tickPlay(b,.05);
  }
  assert.equal(b.phase,'done');assert.equal(b.hits,kind?12:6);assert.equal(b.longest,b.hits);
  return b;
}
test('all twelve companions can perfect all three games, on either speed',()=>{
  assert.deepEqual(Object.keys(personalities).sort(),Object.keys(friends).sort());
  for(const id of Object.keys(friends))for(const slow of [true,false]){
    for(const k of [0,1,2])for(let j=0;j<7;j++)perfectPlay(id,k,slow,j*31);
  }
});
test('bond gains follow the selected companion, include favorite bonus and settle once',()=>{
  const s=fresh();finish(s,places(0)[0]);
  const b=perfectPlay('rabbit',1);
  assert.equal(settle(s,b).bonus,25);assert.equal(settle(s,b),null);
  assert.equal(s.bonds.guide,1);assert.equal(s.companion,'guide');
  assert.equal(s.bonds.rabbit,2);assert.equal(logFor(s,'rabbit').xp,25);
  assert.equal(settle(s,perfectPlay('rabbit',0)).bonus,0);
  assert.equal(settle(s,perfectPlay('cat',1)),null);
  assert.equal(pat(s,'cat'),null);assert.equal(playSession('other',0,5),null);
  assert.equal(pat(s,'rabbit').earned,10);assert.equal(pat(s,'rabbit').earned,0);
  addTrust(s,'rabbit',500);assert.equal(s.bonds.rabbit,5);
  assert.equal(settle(s,perfectPlay('rabbit',2)).earned,0);
  assert.deepEqual(logFor(s,'rabbit').best,[6,12,12]);assert.equal(s.stars,12);
  assert.deepEqual(restore(JSON.stringify(s)),s);
});
test('paused or unfinished games award nothing. A miss does not reduce trust',()=>{
  const s=fresh(),b=playSession('guide',0,51);
  beginPlay(b);assert.equal(signal(b,0),true);assert.equal(signal(b,0),false);
  b.paused=true;const initial=structuredClone(b);tickPlay(b,10);
  assert.equal(signal(b,0),false);assert.deepEqual(b,initial);assert.equal(settle(s,b),null);
  b.paused=false;
  advancePlay(b,()=>b.phase==='aim');
  assert.equal(b.hits,0);assert.equal(b.count,1);
  for(let i=1;i<6;i++){
    advancePlay(b,()=>b.phase==='aim'&&discAim(b).catchable===(i<3));
    signal(b,0);
  }
  advancePlay(b,()=>b.phase==='done');
  assert.equal(settle(s,b).earned,55);assert.equal(logFor(s,'guide').xp,55);
  assert.equal(s.bonds.guide,1);assert.equal(s.stars,0);
});
test('echo admits input only during answers and replay cannot duplicate notes',()=>{
  const b=playSession('guide',2,5);beginPlay(b);assert.equal(signal(b,1),false);
  advancePlay(b,()=>b.phase==='answer');
  assert.ok(signal(b,3));assert.equal(b.phase,'listen');
  advancePlay(b,()=>b.phase==='answer');
  assert.ok(signal(b,b.tunes[0][0]));assert.equal(signal(b,3),false);
  assert.equal(b.count,1);assert.equal(b.hits,1);
  assert.equal(signal(b,-1),false);assert.equal(signal(b,7),false);
});
test('running lanes stay reachable and a thorn only briefly locks switching',()=>{
  const b=playSession('guide',1,717);
  beginPlay(b);assert.equal(signal(b,33),false);
  for(const [i,g] of b.gates.entries()){
    assert.notEqual(g.star,g.thorn);
    if(i)assert.ok(Math.abs(b.gates[i-1].star-g.star)<=1);
  }
  signal(b,b.gates[0].thorn);
  advancePlay(b,()=>b.count===1);assert.equal(b.hits,0);assert.equal(signal(b,1),false);
  advancePlay(b,()=>!b.stun);assert.ok(signal(b,b.gates[1].star));
  advancePlay(b,()=>b.count===2);assert.equal(b.hits,1);
});
test('v4 reads v3 without losing ranks or relics and validates individual game records',()=>{
  const s=fresh();s.bonds.guide=4;s.relic=1;s.vaultBest[0]=21;s.crowns=1;
  const {playbook,...old}=s;old.version=3;
  assert.equal(new Set([SAVE,R3_SAVE,R2_SAVE,LEGACY_SAVE]).size,4);
  assert.deepEqual(restore(JSON.stringify(old)),s);assert.equal(old.version,3);
  const guide=logFor(s,'guide');
  for(const bad of [null,[],{cat:guide},{guide:{...guide,xp:100}},{guide:{...guide,patted:5}},{guide:{...guide,best:[7,12,12]}}]){
    assert.equal(restore(JSON.stringify({...s,playbook:bad})),null);
  }
});
test('level five shortens the companion cooldown by one turn',()=>{
  for(const lv of [4,5]){
    const s=fresh();s.bonds.guide=lv;const b=encounter(s,true);
    playTurn(b,'bond');assert.equal(b.cooldown,lv===5?3:4);
    for(let j=0;j<3;j++)playTurn(b,'shield');
    assert.equal(usable(b,'bond'),lv===5);
  }
});
