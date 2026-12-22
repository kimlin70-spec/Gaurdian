/** Adventure state, map geometry, progression and pathfinding. */
import {validPlaybook} from './bond.mjs';
import {ruins} from './vaults.mjs';
export const LEGACY_SAVE='forest_guardian_3d_v1';
export const R2_SAVE='forest_guardian_3d_v2';
export const R3_SAVE='forest_guardian_3d_v3';
export const SAVE='forest_guardian_3d_v4';
export const taskCount=mask=>Number(!!(mask&1))+Number(!!(mask&2))+Number(!!(mask&4));
export const friends = {
  guide:['반디','light'], rabbit:['토끼','heal'], deer:['사슴','guard'],
  penguin:['펭귄','guard'], owl:['올빼미','light'], frog:['개구리','heal'],
  otter:['수달','strike'], panda:['레서판다','strike'], goat:['산양','guard'],
  cat:['고양이','light'], bat:['박쥐','strike'], milkku:['밀꾸','cheer']
};
export const powers = {
  light:['공명','집중을 3 회복하고 균형을 2 깎는다.'],
  heal:['재생','체력을 회복하고 중독과 화상을 해제한다.'],
  guard:['철벽','이번 공격을 차단하고 균형을 2 깎는다.'],
  strike:['협공','높은 피해를 주고 균형을 1 깎는다.'],
  cheer:['응원','체력을 회복하고 집중을 2 얻으며 이번 공격을 차단한다.']
};
export const chapters = [
  {name:'초록숲', wild:'rabbit', hurt:'deer', boss:'bear', title:'수호곰', spell:'땅 울리기',
   greeting:'왕궁에선 안개가 성 밖에서 왔다고 했지. 그런데 발자국은 성문에서 시작해.',
   ending:'안을 지키려면 바깥의 빛이 필요하다고 했어. 그 말에 내가 첫 제단을 열었지.',
   clue:'두 번째 제단은 북쪽 설원에 있다.', bridge:3, points:[[-5,5],[6,3],[-5,-6],[3,-10],[-9,0],[9,-8]]},
  {name:'눈 내린 숲', wild:'penguin', hurt:'owl', boss:'wolf', title:'얼음 늑대', spell:'눈보라',
   greeting:'얼음 밑에 빛이 흐른다. 다섯 숲에서 모여 성을 향하는 물길이야.',
   ending:'성벽이 밝아질수록 숲의 이름이 하나씩 사라졌어. 나도 내 이름을 잊었지.',
   clue:'늪에 잠긴 기록을 찾아.', bridge:-4, points:[[6,4],[-7,-6],[0,1],[4,-9],[10,0],[-10,-10]]},
  {name:'안개 늪', wild:'frog', hurt:'otter', boss:'croc', title:'늪지 악어', spell:'소용돌이',
   greeting:'연못을 들여다봐. 우리가 잃어버린 기억이 여기 모여 있어.',
   ending:'검은 안개는 성벽이 쓰고 버린 기억이야. 흘러갈 곳이 없어 우리에게 들러붙었지.',
   clue:'산 너머에는 성벽을 만든 자가 있다.', bridge:5, points:[[-6,-6],[-6,4],[8,2],[2,-10],[10,-8],[-10,8]]},
  {name:'불타는 산', wild:'panda', hurt:'goat', boss:'dragon', title:'불꽃 용', spell:'불꽃 숨결',
   greeting:'용이 지키는 용광로에서 네 팔찌와 같은 문양을 봤어. 누가 우리를 여기로 이끈 걸까?',
   ending:'팔찌를 만든 건 나야. 성벽으로 흘러가는 힘을 되돌릴 수 있어. 다만 그 대가를 치러야 해.',
   clue:'왕이 기다리고 있다.', bridge:-3, points:[[7,-6],[-7,3],[4,5],[-4,-10],[-10,-7],[10,7]]},
  {name:'마왕의 성', wild:'cat', hurt:'bat', boss:'king', title:'검은 안개 왕', spell:'어둠의 파도',
   greeting:'성벽이 무너지면 도시는 추위에 노출돼. 하지만 성벽이 남으면 숲부터 사라지겠지.',
   ending:'한 세대만 버티려 만든 성벽이었다. 그게 백 년이 됐지. 네가 마지막 수호자다.',
   clue:'이제 빛을 어디로 보낼지 선택해.', bridge:0, points:[[-6,4],[7,-6],[-7,-6],[0,-11],[8,3],[-10,-10]]}
];
export function fresh() {
  return {version:4, playbook:{}, vaultBest:chapters.map(()=>0), crowns:0, relic:0, sigil:0, records:{}, bestRun:0, endings:0, stage:0, position:[0,9], progress:chapters.map(()=>0), stars:0, wand:0,
    coat:0, look:[0,1,1,1,3], companion:'guide', bonds:{guide:1}, garden:0, greeted:0, intro:false};
}
export const cleared = (s,i=s.stage)=>i>=0 && !!(s.progress[i]&8);
export const unlocked = (s,i)=>i===-1 || (i>=0 && i<chapters.length && (!i || cleared(s,i-1)));
export function restore(raw) {
  try {
    const s=JSON.parse(raw);
    const ints=(a,n,max)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=max);
    if(![1,2,3,4].includes(s?.version) || !ints(s.progress,5,63) || !ints(s.look,5,3) ||
       !ints([s.wand,s.coat,s.garden],3,3) || !ints([s.stars,s.greeted],2,100000) ||
       !Number.isInteger(s.stage) || !unlocked(s,s.stage) || typeof s.companion!=='string' || !Object.hasOwn(friends,s.companion) ||
       !s.bonds?.guide || !s.bonds[s.companion] ||
       !Object.entries(s.bonds).every(([id,v])=>Object.hasOwn(friends,id)&&ints([v],1,5)&&v>0)) return null;
    for(let i=0;i<s.progress.length;i++){
      const flags=s.progress[i];
      if((flags && !unlocked(s,i)) || ((flags&8) && taskCount(flags)<2))return null;
      if(((flags&1)&&!s.bonds[chapters[i].wild]) || ((flags&2)&&!s.bonds[chapters[i].hurt]))return null;
    }
    if(s.version===1)Object.assign(s,{version:2,sigil:0,records:{},endings:0});
    if(s.version===2)Object.assign(s,{version:3,vaultBest:chapters.map(()=>0),crowns:0,relic:0});
    if(s.version===3)Object.assign(s,{version:4,playbook:{}});
    if(!validPlaybook(s))return null;
    if(!ints(s.vaultBest,5,100)||!ints([s.crowns],1,31)||!ints([s.relic],1,5)||
       (s.relic&&!s.vaultBest[s.relic-1])||s.vaultBest.some((turns,i)=>(turns&&!unlocked(s,i))||(!turns&&(s.crowns&(1<<i)))))return null;
    s.bestRun??=0;
    if(!ints([s.bestRun],1,99999)||!ints([s.sigil],1,4)||!ints([s.endings],1,7)||!s.records||typeof s.records!=='object'||Array.isArray(s.records)||
      !Object.entries(s.records).every(([k,v])=>/^[0-4]-[012]$/.test(k)&&ints(v,3,99999)))return null;
    if(!Array.isArray(s.position)||s.position.length!==2||!s.position.every(Number.isFinite)||
       !walkable(s.stage,...s.position)) s.position=[0,9];
    s.intro=!!s.intro;
    return Object.fromEntries(Object.keys(fresh()).map(k=>[k,s[k]]));
  } catch { return null; }
}
export function places(stage) {
  if(stage===-1) return [
    {type:'home',name:'우리 집',x:-6,z:2},{type:'smith',name:'별 공방',x:6,z:2},
    {type:'fountain',name:'소원 분수',x:0,z:-2},{type:'palace',name:'왕궁',x:0,z:-9},
    {type:'pet',name:'친구 쉼터',x:7,z:-6},{type:'garden',name:'꽃 정원',x:-7,z:-6}
  ];
  const c=chapters[stage];
  const [vx,vz]=ruins[stage].entry;
  return c.points.map(([x,z],i)=>({x,z,i,type:['wild','hurt','rune','boss','chest','chest'][i],
    id:[c.wild,c.hurt,null,c.boss][i],name:[friends[c.wild][0],friends[c.hurt][0],'기억의 제단',c.title,'유물함','유물함'][i]})).concat({x:vx,z:vz,i:6,type:'vault',name:'유적'});
}
export const ready=(s)=> taskCount(s.progress[s.stage])>=2;
export const rescued=(s,p)=>s.stage>=0 && (p.type==='vault'?!!s.vaultBest[s.stage]:!!(s.progress[s.stage]&(1<<p.i)));
export function finish(s,place) {
  if(s.stage<0||!Number.isInteger(place.i)||place.i<0||place.i>=6||rescued(s,place)||(place.i===3&&!ready(s)))return 0;
  s.progress[s.stage]|=1<<place.i;
  if(place.i<2){s.bonds[place.id]=1;}
  const prize=[12,10,12,28,15,15][place.i];
  s.stars+=prize;
  return prize;
}
export function buy(s,item) {
  if(!['wand','coat','garden'].includes(item))return false;
  const cost=[20,40,60][s[item]];
  if(cost===undefined || s.stars<cost)return false;
  s.stars-=cost;s[item]++;return true;
}
// A half-unit navigation grid. The river can only be crossed on the wooden span.
// Positions shared by the scenery and route planner.
export const groves=[
  [[-7.8,8.4],[-5.8,10.4],[5.7,9.6],[8.4,6.7],[-3.6,1.1],[9,.3],[-9,-8],[.1,-6.5],[7,-5.5]],
  [[-7.1,7.5],[-4.4,10.8],[5.4,8.5],[8.3,6.8],[-8.9,1.3],[5.1,.1],[-1,-8.5],[7.4,-6.5],[9.7,-9]],
  [[-7.5,7.2],[6.1,9.2],[9.4,6.1],[-8.3,0],[.1,2.1],[-9.1,-7.6],[-2.2,-9],[8,-5.2]],
  [[-5.6,8.6],[-9.5,5.3],[7,10.3],[7.6,1.3],[-8.1,-4.9],[-.4,-6.5],[3.6,-10],[9.4,-9.8]],
  [[-5.7,9],[5.7,9],[-9,1],[9,1],[-3,1],[3,1],[-3.6,-9],[3.6,-9],[-9,-6],[10,-7]]
];
const town=places(-1);
export function walkable(stage,x,z) {
  if(Math.abs(x)>11.5||Math.abs(z)>11.5)return false;
  if(stage===-1)return !town.slice(0,4).some(p=>Math.hypot(x-p.x,z-p.z)<(p.type==='fountain'?1.6:2.05));
  if(Math.abs(z+2)<1.5 && Math.abs(x-chapters[stage].bridge)>1.25)return false;
  return !groves[stage].some(([gx,gz])=>(x-gx)**2+(z-gz)**2<.89);
}
export function route(stage,start,end,radius=0) {
  // Choose the nearest reachable tile, including when the player taps water or a building.
  const key=(x,z)=>(x+24)*49+z+24, point=k=>[(Math.floor(k/49)-24)/2,(k%49-24)/2];
  const queue=[],prev=new Int16Array(49*49).fill(-1);
  let best=key(Math.round(start[0]*2),Math.round(start[1]*2)),score=Infinity;
  queue.push(best);prev[best]=-2;
  for(let i=0;i<queue.length;i++){
    const k=queue[i], [x,z]=point(k), dist=Math.hypot(end[0]-x,end[1]-z);
    if(dist<score){score=dist;best=k;}
    if(score<=radius)break;
    for(const [dx,dz] of [[0,-.5],[.5,0],[0,.5],[-.5,0],[.5,.5],[-.5,.5],[.5,-.5],[-.5,-.5]]){
      const n=key((x+dx)*2,(z+dz)*2);
      if(prev[n]!==-1||!walkable(stage,x+dx,z+dz))continue;
      if(dx&&dz&&(!walkable(stage,x+dx,z)||!walkable(stage,x,z+dz)))continue;
      queue.push(n);prev[n]=k;
    }
  }
  const path=[];
  for(let k=best;prev[k]>=0;k=prev[k])path.push(point(k));
  return path.reverse();
}
