import {chapters,friends,powers} from './rules.mjs';

export const difficulties=['이야기','전술','심연'];
export const sigils=[
  ['파수꾼','강공 방어 시 반격 위력 2배',0],
  ['유리칼','위력 +28% · 최대 체력 −22%',0],
  ['해류','집중 +2로 시작 · 방어 시 집중 추가 +1',0],
  ['사냥꾼','균형 붕괴 시 집중 +2 · 노출 배율 2.2배',2],
  ['불사조','치명상을 입으면 체력 35%로 부활 · 전투당 1회',5]
];
export const chestCount=s=>s.progress.reduce((n,m)=>n+Number(!!(m&16))+Number(!!(m&32)),0);
export const perks=['추적 · 보스의 시작 안개 −15%','구조 · 보스전 회복약 +1','해독 · 보스 균형 상한 −1'];
export const traits=[
  '바위 갑옷은 다음 피해를 절반으로 줄인다. 파쇄로 벗겨낼 수 있다.',
  '빙결에 맞으면 집중을 2 잃는다. 방어하거나 균형을 무너뜨려라.',
  '독니에 맞으면 3턴 동안 추가 피해를 받는다. 회복약으로 해독할 수 있다.',
  '불길에 맞으면 2턴 동안 화상을 입는다. 후반에는 강공이 더 자주 온다.',
  '거울은 피해의 45%를 반사한다. 균형을 깨거나 회복할 기회로 삼아라.'
];
export const relics=[
  ['장착 안 함','유적을 돌파하면 유물을 하나씩 얻습니다.'],
  ['생명의 잎','최대 체력의 30%를 회복하고 중독과 화상을 해제한다.'],
  ['서리의 종','이번 적 행동을 봉인한다. 이미 걸린 상태 이상과 잠식 피해는 유지된다.'],
  ['물안개 렌즈','갑옷을 벗기고 이번 공격에 노출 보너스를 적용한다.'],
  ['불씨','체력 10을 소모하고 집중을 4 얻는다.'],
  ['쌍둥이 거울','동료 기술의 대기 시간을 없애고 집중을 2 얻는다.']
];
// Relics are a free action before a regular command, at most once per encounter.
export function canInvoke(b){
  if(!b.relic||b.spent||b.over||b.mist<=b.limit)return false;
  return [false,b.hp<b.max||!!b.ticks,true,!b.exposed||b.armor,
    b.hp>10&&b.energy<6,!!b.cooldown||b.energy<6][b.relic];
}
export function invoke(b){
  if(!canInvoke(b))return false;
  b.spent=true;
  switch(b.relic){
    case 1:b.hp=Math.min(b.max,b.hp+Math.ceil(b.max*.3));b.ticks=0;b.ailment='';break;
    case 2:b.frozen=true;break;
    case 3:b.armor=false;b.exposed=true;break;
    case 4:b.hp-=10;b.energy=Math.min(b.energy+4,6);break;
    case 5:b.cooldown=0;b.energy=Math.min(b.energy+2,6);break;
  }
  return true;
}
export const actions=['light','break','star','shield','bond','heal'];
const names={light:'일격',break:'파쇄',star:'성운참',shield:'방어',heal:'회복약',purify:'정화'};
const patterns=[['ahwah','hawaah'],['fhaca','hffach'],['pahca','phapch'],['bahca','hbhach'],['mfhac','mhpmbh']];
const enemyNames={a:'기습',h:'강공',w:'바위 갑옷',c:'빈틈',p:'독니',b:'화염',f:'빙결',m:'거울 반사'};
const cap=(v,max)=>Math.max(0,Math.min(v,max));

export function encounter(s,boss=false,tier=1){
  const i=s.stage, bond=s.bonds[s.companion],power=friends[s.companion][1],flags=boss?s.progress[i]:0;
  const sigil=chestCount(s)>=sigils[s.sigil][2]?s.sigil:0;
  const max=Math.round((61+i*5+s.coat*8)*(sigil===1?.78:1)*(tier===0?1.25:1));
  const total=Math.round((boss?155+i*70+(i>=2?20:0):64+i*19)*[.66,1,1.32][tier]*(flags&1?.85:1));
  const balance=(boss?4+Number(i>=2):3)+Number(tier===2)-Number(!!(flags&4));
  const relic=s.relic&&s.vaultBest[s.relic-1]?s.relic:0;
  return {i,boss,tier,relic,spent:false,frozen:false,companion:s.companion,bond,power,sigil,max,hp:max,hit:Math.round((11+i*2+s.wand*3)*(sigil===1?1.28:1)),
    mist:total,total,limit:Math.ceil(total*.12),balance,stability:balance,exposed:false,armor:false,
    energy:2+(sigil===2?2:0),potions:1+Number(!!(flags&2))+Number(!tier),cooldown:0,
    turn:0,phase:0,index:0,ailment:'',ticks:0,revived:false,over:'',breaks:0,used:0};
}

export function intent(b,offset=0){
  const pat=b.boss?patterns[b.i][b.phase]:['aahc','afah','apca','abch','amac'][b.i];
  const move=pat[(b.index+offset)%pat.length];
  const base=(b.boss?11+3*b.i:7+2*b.i)+3*b.phase;
  const multiplier=[.52,1,1.25][b.tier];
  // Stalling with counters alone eventually lets the fog close in.
  const fog=b.boss&&b.tier?Math.max(0,b.turn+offset-(b.tier===2?7:9))*(b.tier===2?8:6):0;
  if(b.frozen&&!offset)return {move:'frozen',name:'빙결 봉인',damage:0,heavy:false,effect:'행동 불가',fog};
  const damage='mwc'.includes(move)?0:Math.round(base*(move==='h'?2:1)*multiplier);
  const name=move==='h'&&b.boss?chapters[b.i].spell:enemyNames[move];
  const effect={m:'45%',f:'집중 −2',w:'피해 반감',p:'중독 3턴',b:'화상 2턴',c:'다음 턴 노출'};
  return {move,damage,name,fog,heavy:move==='h',effect:effect[move]||''};
}
export function usable(b,move){
  if(b.over)return false;
  if(b.mist<=b.limit)return move==='purify';
  if(!actions.includes(move))return false;
  if(move==='break')return b.energy>=2;
  if(move==='star')return b.energy>=4;
  if(move==='bond')return !b.cooldown;
  if(move==='heal')return !!b.potions&&(b.hp<b.max||!!b.ticks);
  return true;
}
export function skillInfo(b,move){
  const details={
    light:'집중 +2 · 균형 −1',break:'집중 −2 · 균형 −3',star:'집중 −4 · 위력 ×3',
    shield:'피해 차단 · 집중 +'+(b.sigil===2?2:1),heal:'체력 45% · '+b.potions+'개',
    bond:b.cooldown?b.cooldown+'턴 대기':{guard:'차단 · 균형 −2',cheer:'차단 · 회복 · 집중 +2',heal:'회복 · 상태 해제',light:'집중 +3 · 균형 −2',strike:'협공 · 균형 −1'}[b.power]
  };
  return [move==='bond'?powers[b.power][0]:names[move],details[move]];
}
export function playTurn(b,move){
  if(!usable(b,move))return null;
  if(move==='purify'){b.mist=0;b.over='win';return {damage:0,taken:0,healing:0};}
  const enemy=intent(b),skill=move==='bond'?b.power:'';
  const block=move==='shield'||skill==='guard'||skill==='cheer';
  const counter=block&&enemy.heavy;
  let mult=0,pressure=0,charge=0,heal=0;
  if(move==='light'){mult=1;pressure=1;charge=2;}
  if(move==='break'){mult=.82;pressure=3;charge=-2;b.armor=false;}
  if(move==='star'){mult=3;charge=-4;}
  if(move==='shield')charge=b.sigil===2?2:1;
  if(move==='heal'){b.used++;b.potions--;heal=Math.ceil(b.max*.45);}
  if(skill){
    b.cooldown=b.bond===5?3:4;
    if(skill==='guard')pressure=2;
    if(skill==='cheer'){charge=2;heal=9+2*b.bond;}
    if(skill==='light'){charge=3;pressure=2;}
    if(skill==='heal')heal=24+b.bond*3;
    if(skill==='strike'){mult=1.9;pressure=1;}
    if(skill!=='strike')mult=.4;
  }
  if(counter){pressure+=2;mult+=b.sigil===0?1.3:.65;}
  if(heal){b.ticks=0;b.ailment='';}
  const dot=b.ticks?Math.round((b.ailment==='화상'?8:5)*[.6,1,1.25][b.tier]):0;
  if(b.ticks&&!--b.ticks)b.ailment='';
  const broken=pressure>=b.stability;
  const vulnerability=b.exposed?(b.sigil===3?2.2:1.85):1;
  const damage=Math.round((b.hit*mult+(skill?b.bond*2:0))*vulnerability*(b.armor?.5:1));
  if(damage)b.armor=false;
  const prior=b.mist;
  // Keep the second pattern playable even after a large first-phase burst.
  const floor=b.boss&&!b.phase?Math.ceil(b.total*.30):1;
  b.mist=Math.max(floor,b.mist-damage);
  if(broken){b.stability=b.balance;b.breaks++;if(b.sigil===3)charge+=2;}
  else b.stability-=pressure;
  b.energy=cap(b.energy+charge,6);
  const interrupted=broken||b.mist<=b.limit;
  b.exposed=broken||enemy.move==='c';
  const landed=!interrupted&&!block;
  const reflected=landed&&enemy.move==='m'?Math.ceil(damage*.45):0;
  const taken=b.mist<=b.limit?0:dot+enemy.fog+(landed?enemy.damage:0)+reflected;
  if(!interrupted&&enemy.move==='w')b.armor=true;
  if(landed&&enemy.move==='f')b.energy=cap(b.energy-2,6);
  if(landed&&enemy.move==='p'){b.ailment='중독';b.ticks=3;}
  if(landed&&enemy.move==='b'){b.ailment='화상';b.ticks=2;}
  const healing=Math.min(heal,b.max-b.hp);
  b.hp=cap(b.hp+healing-taken,b.max);
  b.frozen=false;b.turn++;b.index++;
  if(b.cooldown&&!skill)b.cooldown--;
  let phaseShift=false,revive=false;
  if(!b.phase&&b.boss&&b.mist<=b.total*.5&&b.mist>b.limit){
    b.phase=1;b.index=0;phaseShift=true;
  }
  if(!b.hp){
    if(b.sigil===4&&!b.revived){b.revived=revive=true;b.hp=Math.ceil(b.max*.35);b.ticks=0;b.ailment='';}
    else b.over='retry';
  }
  return {damage:prior-b.mist,taken,healing,broken,reflected,phaseShift,revive,counter};
}
function rating(b){
  return Math.max(0,1330+40*b.i-56*b.turn+Math.round(b.hp/b.max*220)-50*b.used);
}
export function record(s,b){
  if(b.over!=='win'||!b.boss)return null;
  const key=b.i+'-'+b.tier;
  const points=rating(b);
  const rank=points>=1130?'S':points>=930?'A':points>=700?'B':'C';
  const best=!s.records[key]||points>s.records[key][0];
  if(best)s.records[key]=[points,b.turn,Math.round(100*b.hp/b.max)];
  return {points,rank,best};
}

// An expedition has its own transient state. No map changes or normal boss rewards.
export const boons=[
  ['야영','최대 체력의 35%를 즉시 회복한다.'],
  ['단련','남은 전투에서 기본 위력이 2 증가한다.'],
  ['선제 준비','남은 전투의 시작 집중이 1 증가한다.'],
  ['보급','회복약을 한 개 보충한다.'],
  ['과부하','현재 체력 15를 소모해 남은 전투의 기본 위력을 4 높인다.']
];
export function newRun(s){
  if(!s.progress.every(mask=>mask&8))return null;
  const max=encounter({...s,stage:4},true,2).max;
  return {stage:0,max,hp:max,potions:1+Number(s.progress.filter(m=>m&2).length>=3),
    bonus:0,focus:0,points:0,turns:0,camp:false};
}
export function runBattle(s,r){
  const b=encounter({...s,stage:r.stage},true,2);
  b.max=r.max;b.hp=r.hp;b.potions=r.potions;b.hit+=r.bonus;
  b.energy=Math.min(6,b.energy+r.focus);
  return b;
}
export function advanceRun(r,b){
  if(b.i!==r.stage||b.over!=='win'||!b.boss||b.tier!==2||r.camp)return false;
  r.stage++;r.hp=b.hp;r.potions=b.potions;r.turns+=b.turn;r.points+=rating(b);
  r.camp=r.stage<chapters.length;
  return true;
}
export function campOptions(r){
  if(!r.camp)return [];
  const aid=r.hp<r.max?0:3;
  return [aid,1,r.stage%2===1||r.hp<=15?2:4];
}
export function prepareNext(r,k){
  if(!campOptions(r).includes(k))return false;
  if(k===0)r.hp=Math.min(r.max,r.hp+Math.ceil(.35*r.max));
  if(k===1)r.bonus+=2;
  if(k===2)r.focus++;
  if(k===3)r.potions++;
  if(k===4){r.hp-=15;r.bonus+=4;}
  r.camp=false;
  return true;
}
