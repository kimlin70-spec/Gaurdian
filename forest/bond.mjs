// Each companion has a preferred game, a physical response and a memory at trust level five.
export const personalities={
  guide: [0,'반디가 눈을 가늘게 뜨고 손바닥에 턱을 얹는다.','갈림길마다 먼저 달려가던 반디가 이젠 속도를 맞춘다. 두 발자국이 나란히 이어진다.'],
  rabbit:[1,'토끼가 긴 귀를 접고 손등에 코를 댄다.','처음 만난 나무 아래, 토끼가 숨겨 둔 씨앗을 하나 건넸다. 이듬해 같은 자리에 두 그루가 자랐다.'],
  deer:  [2,'사슴이 고개를 숙이고 조용히 숨을 내쉰다.','사슴이 이끄는 길 끝에 작은 샘이 있었다. 발자국 하나 없는 곳에 우리의 그림자가 비쳤다.'],
  penguin:[1,'펭귄이 날개를 펴고 발을 번갈아 구른다.','빙판을 건널 때마다 펭귄은 먼저 건너가 기다린다. 오늘은 한쪽 날개를 내밀었다.'],
  owl:   [2,'올빼미가 깃털을 부풀리고 눈을 감는다.','올빼미가 밤새 외운 노래를 들려줬다. 잊었던 숲의 이름이 그 세 음 안에 있었다.'],
  frog:  [2,'개구리가 손끝에 맞춰 낮은 소리를 낸다.','비 오던 날, 개구리가 처음으로 내 휘파람에 답했다. 이젠 어디서든 그 소리를 구별할 수 있다.'],
  otter: [0,'수달이 조약돌 하나를 손바닥 위에 놓는다.','수달이 아끼는 돌을 내 주머니에 넣었다. 돌아갈 곳이 있다는 표시라며 강물에 나머지 하나를 띄웠다.'],
  panda: [0,'레서판다가 꼬리로 손목을 감싼다.','재가 내리던 밤, 레서판다가 마지막 열매를 반으로 갈랐다. 손에 쥔 쪽이 조금 더 컸다.'],
  goat:  [1,'산양이 이마를 가볍게 밀어 온다.','바람이 몰아칠 때마다 산양이 몸으로 길을 막았다. 뒤늦게 발밑의 갈라진 바위를 보았다.'],
  cat:   [1,'고양이가 천천히 눈을 깜빡이며 뺨을 비빈다.','무너진 성벽 위에서 고양이가 자리를 비켜 줬다. 둘이 앉기에 딱 알맞은 만큼만.'],
  bat:   [2,'박쥐가 날개를 접고 작은 울음으로 답한다.','어둠 속에서 박쥐가 보내는 신호가 달라졌다. 앞에 길이 있다는 소리와 내가 곁에 있다는 소리.'],
  milkku:[0,'밀꾸가 배를 보이고 꼬리로 바닥을 두드린다.','현관에 놓인 신발 한 짝을 찾았다. 밀꾸가 베개로 삼고 잠들어 있어, 오늘은 조금 늦게 떠나기로 했다.']
};
export const games=[
  {name:'원반 캐치',icon:'disc',total:6,goal:4,tag:'타이밍',help:'움직이는 고리가 동물의 발밑에서 금빛이 되면 원반을 던지세요.'},
  {name:'별빛 질주',icon:'wind',total:12,goal:8,tag:'순발력',help:'세 길을 오가며 별을 모으세요. 보랏빛 가시를 만나면 잠시 발이 묶입니다.'},
  {name:'숲의 메아리',icon:'music',total:12,goal:8,tag:'기억력',help:'동물이 들려준 순서대로 수정을 누르세요. 3음, 4음, 5음으로 길어집니다.'}
];
export const levelName=['','첫 만남','관심','신뢰','우정','평생의 동료'];
export const noteNames=['달','별','잎'];
export const pitches=[62,66,71];
export function validPlaybook(s){
  return !!s.playbook && typeof s.playbook==='object'&&!Array.isArray(s.playbook)&&
    Object.entries(s.playbook).every(([id,v])=>Object.hasOwn(s.bonds,id)&&v&&
      Number.isInteger(v.xp)&&v.xp>=0&&v.xp<100&&(s.bonds[id]<5||!v.xp)&&
      Number.isInteger(v.patted)&&v.patted>=0&&v.patted<=s.bonds[id]&&
      Array.isArray(v.best)&&v.best.length===3&&v.best.every((x,k)=>Number.isInteger(x)&&x>=0&&x<=games[k].total));
}
export const logFor=(s,id)=>s.playbook[id]??{xp:0,patted:0,best:[0,0,0]};
export function addTrust(s,id,n){
  if(!Object.hasOwn(s.bonds,id)||!Number.isInteger(n)||n<0)return null;
  const before=s.bonds[id],log=s.playbook[id]=logFor(s,id);
  const earned=Math.min(n,100*(5-before)-log.xp);
  log.xp+=earned;
  s.bonds[id]+=Math.floor(log.xp/100);log.xp%=100;
  return {before,level:s.bonds[id],xp:log.xp,earned};
}
// Any companion can respond repeatedly. Only the first pat per level earns points.
export function pat(s,id){
  if(!Object.hasOwn(s.bonds,id))return null;
  const log=s.playbook[id]=logFor(s,id),reward=log.patted!==s.bonds[id]?10:0;
  log.patted=s.bonds[id];
  return addTrust(s,id,reward);
}
export function settle(s,b){
  if(!b||b.phase!=='done'||b.paid||!Object.hasOwn(s.bonds,b.id))return null;
  const {kind,id,hits}=b,{goal,total}=games[kind];
  if(b.count!==total||!Number.isInteger(hits)||hits<0||hits>total)return null;
  b.paid=true;
  const log=s.playbook[id]=logFor(s,id);
  const improved=hits>log.best[kind];
  if(improved)log.best[kind]=hits;
  const won=hits>=goal,base=won?100:Math.floor(60*hits/goal);
  const bonus=hits&&kind===personalities[id][0]?25:0;
  const reward=addTrust(s,id,base+bonus);
  return {...reward,won,improved,best:log.best[kind],bonus:Math.max(0,reward.earned-base)};
}

// All simulation time comes from the active animation loop, never wall-clock timeouts.
// Rebuilding the same seed reproduces a round exactly, including lane and melody choices.
export function playSession(id,kind,seed,slow=false){
  if(!Object.hasOwn(personalities,id)||!Number.isInteger(kind)||!games[kind])return null;
  const who=Object.keys(personalities).indexOf(id);
  let r=seed>>>0;
  const rand=()=>{r=(Math.imul(1664525,r)+1013904223)>>>0;return r/4294967296};
  const b={id,kind,seed,slow,phase:'ready',time:0,t:0,hits:0,count:0,streak:0,longest:0,
    result:null,feedback:0,paused:false,paid:false};
  if(kind===0){
    b.spots=[0,...Array.from({length:5},(_,i)=>(i%2?1:-1)*(.92+rand()*1.9))];
    b.shot=null;b.perfect=0;
  }else if(kind===1){
    b.lane=b.x=1;b.stun=0;
    let star=1;
    b.gates=Array.from({length:12},(_,i)=>{
      if(i>0)star=star===1?(rand()<.5?0:2):rand()<.79?1:star;
      return {star,thorn:(star+1+Math.floor(2*rand()))%3,at:2.4+i*1.52-i*(i-1)*.022};
    });
  }else{
    b.round=0;b.index=0;b.lit=-1;b.flash=0;b.writes=[];
    b.tunes=[3,4,5].map((n,k)=>{
      const a=[(who+k)%3,Math.floor(who/3+k)%3,(who%2+2*k+1)%3];
      if(k>0)for(let i=0;i<n;i++)a[i]=Math.floor(rand()*3);
      if(a.every(n=>n===a[0]))a[1]=(a[0]+1)%3;
      return a;
    });
  }
  return b;
}
function phase(b,name){b.phase=name;b.t=0}
export function beginPlay(b){
  if(b.phase!=='ready')return;
  phase(b,['aim','run','listen'][b.kind]);
}
export function discAim(b){
  const j=Math.min(b.count,5),target=b.spots[j];
  const x=Math.sin((1.24+j*.113)*b.t-1.37+j*1.43)*3.43;
  const error=Math.abs(target-x);
  return {x,target,catchable:error<=.97,perfect:error<=.38};
}
export const catchTrack=(b)=>b.phase==='aim'?discAim(b):b.shot||{target:0,x:-3.36};
function score(b,hit,msg){
  b.count++;b.hits+=Number(hit);
  b.streak=hit?b.streak+1:0;b.longest=Math.max(b.longest,b.streak);
  b.result={hit,msg};b.feedback=.7;
}
function playNote(b,n){b.lit=n;b.flash=.45}
export function signal(b,k){
  if(b.paused)return false;
  if(b.phase==='aim'&&k===0){
    b.shot=discAim(b);phase(b,'flight');return true;
  }
  if(b.phase==='run'&&Number.isInteger(k)&&k>=0&&k<=2&&b.stun<=0){
    b.lane=k;return true;
  }
  if(b.phase==='answer'){
    if(k===3&&b.writes.length===0){
      b.lit=-1;b.index=0;phase(b,'listen');return true;
    }
    if(!Number.isInteger(k)||k<0||k>2)return false;
    const song=b.tunes[b.round],right=song[b.writes.length];
    b.writes.push({n:k,ok:k===right});playNote(b,k);
    score(b,k===right,k===right?'정확해요':'정답은 '+noteNames[right]);
    if(b.writes.length===song.length)phase(b,'recap');
    return true;
  }
  return false;
}
export function tickPlay(b,dt){
  if(b.paused||b.phase==='ready'||b.phase==='done'||!Number.isFinite(dt)||dt<=0)return;
  const step=Math.min(.1,dt)*(b.slow?.72:1);
  b.t+=step;b.time+=step;b.feedback=Math.max(0,b.feedback-step);
  if(b.kind===0){
    if(b.phase==='flight'&&b.t>=.59){
      const hit=b.shot.catchable;
      if(b.shot.perfect)b.perfect++;
      score(b,hit,b.shot.perfect?'정중앙':hit?'캐치 성공':'다음엔 금빛일 때');
      phase(b,'recover');
    }else if(b.phase==='recover'&&b.t>=.93)phase(b,b.count===6?'done':'aim');
  }else if(b.kind===1&&b.phase==='run'){
    b.stun=Math.max(0,b.stun-step);
    const delta=b.lane-b.x;
    b.x+=Math.sign(delta)*Math.min(Math.abs(delta),step*6.8);
    const gate=b.gates[b.count];
    if(b.time>=gate.at){
      const hit=Math.abs(gate.star-b.x)<.49,thorns=Math.abs(gate.thorn-b.x)<.49;
      if(thorns)b.stun=.31;
      score(b,hit,hit?'별 획득':thorns?'가시 충돌':'별을 놓쳤어요');
      if(b.count===12)phase(b,'finish');
    }
  }else if(b.phase==='finish'&&b.t>.74)phase(b,'done');
  if(b.kind===2){
    b.flash=Math.max(0,b.flash-step);
    if(!b.flash)b.lit=-1;
    const song=b.tunes[b.round];
    if(b.phase==='listen'){
      if(b.index<song.length&&b.t>=.52+b.index*.825)playNote(b,song[b.index++]);
      if(b.t>=.52+song.length*.825){b.lit=-1;phase(b,'answer');}
    }else if(b.phase==='recap'&&b.t>=1.08){
      if(b.round===2)phase(b,'done');
      else{b.round++;b.index=0;b.writes=[];phase(b,'listen');}
    }
  }
}
