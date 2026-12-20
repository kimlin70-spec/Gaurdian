// Rescue maps. Timed gates change colour after each turn, including a wait.
const maps=[
  ['S..#E','.#a#.','K#.b.','...#.','##..#'],
  ['S#..K','a#.#.','..b#.','.#.a.','..#E#'],
  ['S..b.#','.#.#.K','a#a##.','.#..b.','..#.#a','#b..#E'],
  ['#K.#.E','.#a#b#','b..#..','.#b##a','.#..a.','S..#..'],
  ['S#...E','a#b##a','..a.#.','###b#.','K.a.b.','..#.#.']
];
export function rescue(stage){
  const cells=maps[stage].join(''),w=maps[stage].length;
  const m={stage,cells,w,at:cells.indexOf('S'),steps:0,kit:false,history:[],limit:99};
  m.limit=shortest(m).length+2;
  return m;
}
export function canStep(m,k){
  if(m.steps>=m.limit||k<0||k>=m.cells.length||!Number.isInteger(k))return false;
  const d=Math.abs((m.at%m.w)-(k%m.w))+Math.abs(Math.floor(m.at/m.w)-Math.floor(k/m.w));
  return d<=1&&m.cells[k]!=='#'&&m.cells[k]!==blocked(m);
}
export const blocked=m=>m.steps%2?'b':'a';
export function step(m,k){
  if(!canStep(m,k))return false;
  m.history.push([m.at,m.kit]);m.at=k;m.steps++;m.kit||=m.cells[k]==='K';
  return m.kit&&m.cells[k]==='E';
}
export function undo(m){
  if(!m.steps)return;
  [m.at,m.kit]=m.history.pop();m.steps--;
}
// Breadth-first search over position, kit possession and turn parity for optional hints.
export function shortest(m){
  const q=[{...m,path:[]}],seen=new Set();
  for(let j=0;j<q.length;j++){
    const cur=q[j],k=cur.at,key=[k,cur.kit,cur.steps%2].join();
    if(seen.has(key))continue;
    seen.add(key);
    if(cur.cells[k]==='E'&&cur.kit)return cur.path;
    for(const next of [k-m.w,k+1,k+m.w,k-1,k]){
      if(canStep(cur,next))q.push({...cur,at:next,steps:cur.steps+1,kit:cur.kit||m.cells[next]==='K',path:[...cur.path,next]});
    }
  }
  return [];
}
// Compass bits N,E,S,W. The guaranteed route can be bypassed by other valid connections.
const courses=[
  [0,1,5,6,7,11,15],
  [4,8,9,5,6,10,14,15],
  [0,5,6,11,16,17,12,13,8,9],
  [15,16,11,6,7,2,3,8,13,12,17,22,23,24],
  [10,5,0,1,6,7,12,11,16,21,22,17,18,13,8,9,14]
];
export const rotate=mask=>((mask<<1)&15)|(mask>>3);
export function circuit(stage,extra=0){
  const w=stage<2?4:5,path=courses[stage],dirs=[-w,1,w,-1];
  let seed=127+stage+extra*33;
  const pick=n=>{seed=(seed*16807)%2147483647;return seed%n;};
  const solved=Array.from({length:w*w},()=>[3,6,9,12,5,10,7,11][pick(8)]);
  path.forEach((k,j)=>{
    const a=dirs.indexOf((path[j-1]??(k-1))-k);
    const b=dirs.indexOf((path[j+1]??(k+1))-k);
    solved[k]=(1<<a)|(1<<b);
  });
  const cells=solved.map(mask=>{
    for(let i=pick(4);i>0;i--)mask=rotate(mask);
    return mask;
  });
  const m={stage,w,path,solved,cells,start:path[0],end:path.at(-1),turns:0};
  if(flow(m).win)cells[m.start]=rotate(solved[m.start]);
  return m;
}
export function flow(m){
  const {cells,w,start,end}=m;
  const seen=new Set(cells[start]&8?[start]:[]);
  for(const k of seen){
    [-w,1,w,-1].forEach((delta,d)=>{
      if(d===1&&k%w===w-1||d===3&&k%w===0)return;
      if((cells[k]&(1<<d))&&(cells[k+delta]&(1<<((d+2)%4))))seen.add(k+delta);
    });
  }
  return {seen,win:seen.has(end)&&!!(cells[end]&2)};
}
export function spin(m,k){
  if(!Number.isInteger(k)||k<0||k>=m.cells.length)return false;
  m.cells[k]=rotate(m.cells[k]);m.turns++;
  return flow(m).win;
}
export const wireHint=m=>m.path.find(k=>m.solved[k]!==m.cells[k]);
