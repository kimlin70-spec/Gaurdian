/** Pure turn rules for the five optional ruins. Coordinates use row-major cell IDs.
 * A turn advances patrols once, even when ice or a portal moves the player farther.
 */
export const ruins=[
  {
    name:'이끼 낀 회랑',entry:[3.38,7.75],color:'#61efcb',
    hint:'파수꾼이 있는 칸과 다음에 닿을 붉은 칸을 피해 움직이세요.',
    grid:['*..#..E','.#...#.','...#..*','#..#.#.','.#...#.','..S#...'],
    patrols:[[[2,1],[3,1],[4,1],[3,1]]]
  },{
    name:'빙하의 수로',entry:[3.5,5.2],color:'#81d5ff',
    hint:'하늘색 얼음 위에서는 같은 방향으로 미끄러집니다. 돌바닥이나 길 끝에서 멈춥니다.',
    grid:['E#..~~*','.##~.#.','.~~..~.','#~#.#~#','*.~...#','.#.S~..'],
    patrols:[[[4,4],[3,4],[2,4],[3,4]]]
  },{
    name:'잠긴 정원',entry:[-3.6,8.3],color:'#cda4ff',
    hint:'물결 무늬 발판 두 종류가 번갈아 잠깁니다. 이번에 밟을 수 없는 칸에는 붉은 ×가 뜹니다.',
    grid:['..a*...E','.#..#b#.','b#..a...','*a.#.#b#','.#.b.#.*','..#.#.a.','#..S..#.'],
    patrols:[[[2,2],[3,2],[4,2],[5,2],[4,2],[3,2]]]
  },{
    name:'잿빛 용광로',entry:[-2.8,5.6],color:'#ff9948',
    hint:'불길이 왼쪽에서 오른쪽으로 매 턴 한 열씩 번집니다. 불길이 지나간 뒤에 건너세요.',
    grid:['E..#.*..','##...##.','*..##...','.#....#.', '....#..*','.#..##..','...S..#.'],
    patrols:[[[3,3],[4,3],[5,3],[5,2],[5,3],[4,3]]],fire:true
  },{
    name:'두 거울의 방',entry:[3.5,5.4],color:'#ffce70',
    hint:'보랏빛 문에 들어가면 반대쪽 문으로 이동합니다. 양쪽의 위험을 모두 살피세요.',
    grid:['*..#E#..*','.#b...a#.','..#.#.#..','O.#.*.#.O','.#.a.b.#.','..~~#~~..','#..S....#'],
    patrols:[[[3,1],[4,1],[5,1],[5,2],[5,1],[4,1]],[[2,5],[3,5],[2,5],[1,5]]]
  }
];
export const directions=[[0,-1],[1,0],[0,1],[-1,0],[0,0]];
const gcd=(a,b)=>b?gcd(b,a%b):a;
const lcm=(a,b)=>a*b/gcd(a,b);
export function makeMap(i){
  const spec=ruins[i],w=spec.grid[0].length,h=spec.grid.length,cells=spec.grid.join('');
  const indices=char=>Array.from(cells,(c,k)=>c===char?k:-1).filter(k=>k>=0);
  const gems=indices('*'),gates=indices('O'),patrols=spec.patrols.map(p=>p.map(([x,z])=>x+z*w));
  const period=patrols.reduce((p,list)=>lcm(p,list.length),spec.fire?w:cells.includes('a')?2:1);
  const danger=Array.from({length:period},(_,t)=>{
    const blocked=new Set(patrols.flatMap(path=>[path[t%path.length],path[(t+1)%path.length]]));
    for(let k=0;k<cells.length;k++){
      if(cells[k]===(t%2?'a':'b')||spec.fire&&k%w===(t+1)%w)blocked.add(k);
    }
    return blocked;
  });
  return {i,w,h,cells,gems,gates,patrols,danger,period,full:(1<<gems.length)-1,start:cells.indexOf('S'),end:cells.indexOf('E')};
}
const maps=ruins.map((_,i)=>makeMap(i));
export const threat=(m,t)=>m.danger[t%m.period];
export function neighbour(m,at,d){
  if(!Number.isInteger(d)||!directions[d])return -1;
  const [dx,dz]=directions[d],x=at%m.w+dx,z=Math.floor(at/m.w)+dz;
  const k=x+m.w*z;
  return x<0||z<0||x>=m.w||z>=m.h||m.cells[k]==='#'?-1:k;
}
export function landing(m,b,d){
  let k=neighbour(m,b.at,d);
  if(k<0)return null;
  const red=threat(m,b.t);
  if(red.has(k))return null;
  if(d!==4){
    while(m.cells[k]==='~'){
      const next=neighbour(m,k,d);
      if(next<0)break;
      if(red.has(next))return null;
      k=next;
    }
    if(m.cells[k]==='O'){
      k=m.gates[Number(k===m.gates[0])];
      if(red.has(k))return null;
    }
  }
  const gem=m.gems.indexOf(k);
  return {at:k,t:b.t+1,mask:gem<0?b.mask:b.mask|(1<<gem)};
}
export const escaped=(m,b)=>b.at===m.end&&b.mask===m.full;
// BFS keys include the clock so an intentional wait is distinct from standing still.
export function solution(m,start={at:m.start,t:0,mask:0}){
  const q=[start],paths=[[]],seen=new Set();
  for(let j=0;j<q.length;j++){
    const b=q[j];
    if(escaped(m,b))return paths[j];
    const key=(b.at*(m.full+1)+b.mask)*m.period+b.t%m.period;
    if(seen.has(key))continue;
    seen.add(key);
    for(let d=0;d<=4;d++){
      const next=landing(m,b,d);
      if(next){q.push(next);paths.push([...paths[j],d]);}
    }
  }
  return null;
}
const goals=maps.map(m=>solution(m)?.length);
export function startVault(i){
  const m=maps[i],goal=goals[i];
  return {m,goal,limit:goal+6,at:m.start,t:0,mask:0,history:[],hinted:false,won:false};
}
export function vaultStep(v,d){
  if(v.won||v.t>=v.limit)return false;
  const next=landing(v.m,v,d);
  if(!next)return false;
  const {at,t,mask}=v;
  v.history.push({at,t,mask});
  Object.assign(v,next,{won:escaped(v.m,next)});
  return true;
}
export function backStep(v){
  if(v.won||!v.history.length)return false;
  Object.assign(v,v.history.pop());return true;
}
export function vaultHint(v){
  const path=solution(v.m,v);
  if(!path?.length||path.length+v.t>v.limit)return -1;
  v.hinted=true;
  return path[0];
}
export function claimVault(s,v){
  const i=v.m.i;
  if(!v.won||s.stage!==i||!escaped(v.m,v)||v.claimed)return null;
  v.claimed=true;
  const best=s.vaultBest[i],first=!best,improved=first||v.t<best;
  if(improved)s.vaultBest[i]=v.t;
  const gold=v.t===v.goal&&!v.hinted,newGold=gold&&!(s.crowns&(1<<i));
  if(gold)s.crowns|=1<<i;
  const prize=(first?15:0)+(newGold?10:0);
  s.stars+=prize;
  if(!s.relic)s.relic=i+1;
  return {gold,first,prize,improved};
}
