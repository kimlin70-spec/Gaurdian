/** Adventure state, map geometry and pure, deterministic encounter rules. */
export const SAVE = 'forest_guardian_3d_v1';
export const friends = {
  guide:['반디','light'], rabbit:['토끼','heal'], deer:['사슴','guard'],
  penguin:['펭귄','guard'], owl:['올빼미','light'], frog:['개구리','heal'],
  otter:['수달','strike'], panda:['레서판다','strike'], goat:['산양','guard'],
  cat:['고양이','light'], bat:['박쥐','strike'], milkku:['밀꾸','cheer']
};
export const powers = {
  light:['빛 모으기','시작할 때 빛을 더 모아 줘요.'],
  heal:['꽃잎 치료','두 턴마다 하트를 회복해요.'],
  guard:['든든한 등','받는 피해를 줄여 줘요.'],
  strike:['함께 공격','빛을 쏠 때 안개를 더 걷어 내요.'],
  cheer:['멍멍 응원','방어할 때마다 하트를 회복해요.']
};
export const chapters = [
  {name:'초록숲', wild:'rabbit', hurt:'deer', boss:'bear', title:'수호곰', spell:'땅 울리기',
   greeting:'내가 준 팔찌로 검은 안개를 걷어 내자! 먼저 토끼와 사슴을 구해 줘.',
   ending:'작은 발자국 소리가 다시 들려. 내 친구들을 구해 줘서 고마워!',
   clue:'눈 내린 숲에서 울음소리가 들려.', bridge:3, points:[[-5,5],[6,3],[-5,-6],[3,-10],[-9,0],[9,-8]]},
  {name:'눈 내린 숲', wild:'penguin', hurt:'owl', boss:'wolf', title:'얼음 늑대', spell:'눈보라',
   greeting:'눈 속에 작은 발자국이 있네. 얼음 늑대가 숨긴 별을 찾아보자!',
   ending:'눈보라 속에서 길을 잃었어. 네 빛이 길을 비춰 줬어.',
   clue:'안개 늪의 연꽃이 빛을 잃었어.', bridge:-4, points:[[6,4],[-7,-6],[0,1],[4,-9],[10,0],[-10,-10]]},
  {name:'안개 늪', wild:'frog', hurt:'otter', boss:'croc', title:'늪지 악어', spell:'소용돌이',
   greeting:'보랏빛 안개 때문에 수달이 넘어졌대. 연꽃 사이를 살펴봐!',
   ending:'늪의 노랫소리를 잊고 있었어. 이제 개구리들과 합창할 수 있겠구나.',
   clue:'불타는 산으로 날아간 불씨를 따라가자!', bridge:5, points:[[-6,-6],[-6,4],[8,2],[2,-10],[10,-8],[-10,8]]},
  {name:'불타는 산', wild:'panda', hurt:'goat', boss:'dragon', title:'불꽃 용', spell:'불꽃 숨결',
   greeting:'불꽃 용이 악몽을 꾸고 있어. 강한 숨결이 오면 방어해서 빛을 모아!',
   ending:'따뜻한 모닥불을 피우려던 건데… 이젠 불을 다룰 수 있어!',
   clue:'마지막 보석이 마왕의 성에 있어.', bridge:-3, points:[[7,-6],[-7,3],[4,5],[-4,-10],[-10,-7],[10,7]]},
  {name:'마왕의 성', wild:'cat', hurt:'bat', boss:'king', title:'검은 안개 왕', spell:'어둠의 파도',
   greeting:'안개 왕도 외로웠던 걸까? 팔찌의 빛으로 마음을 열어 주자.',
   ending:'혼자 있는 게 무서워서 안개로 성을 둘러쌌어. 내 곁에도 친구가 있었구나.',
   clue:'포레스티아에 다시 햇살이 비쳐요!', bridge:0, points:[[-6,4],[7,-6],[-7,-6],[0,-11],[8,3],[-10,-10]]}
];
export function fresh() {
  return {version:1, stage:0, position:[0,9], progress:chapters.map(()=>0), stars:0, wand:0,
    coat:0, look:[0,0,0,0,0], companion:'guide', bonds:{guide:1}, garden:0, greeted:0, intro:false};
}
export const cleared = (s,i=s.stage)=>i>=0 && !!(s.progress[i]&8);
export const unlocked = (s,i)=>i===-1 || (i>=0 && i<chapters.length && (!i || cleared(s,i-1)));
export function restore(raw) {
  try {
    const s=JSON.parse(raw);
    const ints=(a,n,max)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=max);
    if(s?.version!==1 || !ints(s.progress,5,63) || !ints(s.look,5,3) ||
       !ints([s.wand,s.coat,s.garden],3,3) || !ints([s.stars,s.greeted],2,100000) ||
       !Number.isInteger(s.stage) || !unlocked(s,s.stage) || !Object.hasOwn(friends,s.companion) ||
       !s.bonds?.guide || !s.bonds[s.companion] ||
       !Object.entries(s.bonds).every(([id,v])=>Object.hasOwn(friends,id)&&ints([v],1,5)&&v>0)) return null;
    for(let i=0;i<s.progress.length;i++){
      const flags=s.progress[i];
      if((flags && !unlocked(s,i)) || ((flags&8) && (flags&7)!==7))return null;
      if(((flags&1)&&!s.bonds[chapters[i].wild]) || ((flags&2)&&!s.bonds[chapters[i].hurt]))return null;
    }
    if(!Array.isArray(s.position)||s.position.length!==2||!s.position.every(Number.isFinite)||
       !walkable(s.stage,...s.position)) s.position=[0,9];
    return s;
  } catch { return null; }
}
export function places(stage) {
  if(stage===-1) return [
    {type:'home',name:'우리 집',x:-6,z:2},{type:'smith',name:'별 공방',x:6,z:2},
    {type:'fountain',name:'소원 분수',x:0,z:-2},{type:'palace',name:'왕궁',x:0,z:-9},
    {type:'pet',name:'친구 쉼터',x:7,z:-6},{type:'garden',name:'꽃 정원',x:-7,z:-6}
  ];
  const c=chapters[stage];
  return c.points.map(([x,z],i)=>({x,z,i,type:['wild','hurt','rune','boss','chest','chest'][i],
    id:[c.wild,c.hurt,null,c.boss][i],name:[friends[c.wild][0],friends[c.hurt][0],'빛의 제단',c.title,'별 상자','별 상자'][i]}));
}
export const ready=(s)=> (s.progress[s.stage]&7)===7;
export const rescued=(s,p)=>s.stage>=0 && !!(s.progress[s.stage]&(1<<p.i));
export function finish(s,place) {
  if(s.stage<0||!Number.isInteger(place.i)||place.i<0||place.i>=6||rescued(s,place)||(place.i===3&&!ready(s)))return 0;
  s.progress[s.stage]|=1<<place.i;
  if(place.i<2){s.bonds[place.id]=1;s.companion=place.id;}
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
export function encounter(s,boss=false) {
  const i=s.stage, bond=s.bonds[s.companion], power=friends[s.companion][1];
  const hp=35+i*5+s.coat*8;
  const mist=boss?65+21*i:32+13*i;
  return {i,boss,power,bond,hp,max:hp,mist,total:mist,turn:0,hit:10+2*i+3*s.wand,
    energy:power==='light'?Math.min(4,1+bond):1,potions:2,limit:Math.ceil(mist*.2),over:''};
}
export function intent(b) {
  const pattern=b.boss?[[1,2,0,1],[2,1,0,2,1],[1,2,1,2,0],[2,1,2,0,2],[2,1,2,2,0,1]][b.i]:[1,0,2];
  const type=pattern[b.turn%pattern.length];
  const power=(b.boss?6:4)+b.i*2;
  return {type,damage:type?Math.max(1,power*type-(b.power==='guard'?1+b.bond:0)):0,
    name:type===2?(b.boss?chapters[b.i].spell:'힘껏 밀기'):type?'안개 바람':'숨 고르기'};
}
export function playTurn(b,move) {
  if(b.over||!['light','star','shield','heal','purify'].includes(move))return null;
  const enemy=intent(b);
  if(move==='purify'){
    if(b.mist>b.limit)return null;
    b.mist=0;b.over='win';return {damage:0,taken:0,healing:0};
  }
  if(b.mist<=b.limit || (move==='star'&&b.energy<3) || (move==='heal'&&(!b.potions||b.hp===b.max)))return null;
  const before=b.hp, fog=b.mist;
  if(move==='heal'){b.potions--;b.hp=Math.min(b.max,b.hp+Math.ceil(b.max*.55));}
  if(move==='light'||move==='star')b.mist-=b.hit*(move==='star'?2.7:1)+(b.power==='strike'?b.bond+2:0);
  if(move==='shield'){
    if(enemy.type===2)b.mist-=Math.round(b.hit*.75);
    if(b.power==='cheer')b.hp=Math.min(b.max,b.hp+b.bond+3);
  }
  b.mist=Math.max(1,Math.round(b.mist));
  b.energy=Math.min(4,b.energy+(move==='star'?-3:move==='shield'?2:1));
  b.turn++;
  if(b.power==='heal'&&b.turn%2===0)b.hp=Math.min(b.max,b.hp+b.bond+2);
  // Never punish a successful rescue. The purification window cannot close.
  const taken=(move==='shield'||b.mist<=b.limit)?0:enemy.damage;
  const healing=b.hp-before;
  b.hp=Math.max(0,b.hp-taken);
  if(!b.hp)b.over='retry';
  return {damage:fog-b.mist,taken,healing};
}
