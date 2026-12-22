import {View} from './view.mjs';
import {bondUI} from './bond-ui.mjs';
import {personalities,games,logFor,pat,addTrust} from './bond.mjs';
import {ic,button as btn,round,nameOf,Sound} from './ui.mjs';
import {skinColors,hairColors,dressColors} from './models.mjs';
import {trails} from './scenery.mjs';
import {SAVE,R3_SAVE,R2_SAVE,LEGACY_SAVE,chapters,friends,powers,fresh,restore,cleared,unlocked,walkable,route,finish,buy,ready,taskCount,places} from './rules.mjs';
import {expedition} from './expedition.mjs';
import {ruins} from './vaults.mjs';
import {relics,canInvoke,invoke,encounter,intent,playTurn,record,skillInfo,usable,actions,sigils,perks,traits,difficulties,chestCount,boons,newRun,runBattle,advanceRun,campOptions,prepareNext} from './combat.mjs';
import {rescue,blocked,canStep,step,undo,shortest,circuit,flow,spin,wireHint} from './contracts.mjs';
const $=selector=>document.querySelector(selector);
const canvas=$('#world'),hud=$('#screen'),overlay=$('#modal'),targets=$('#target'),stick=$('#joystick');
const PREFS='forest_guardian_settings_v1';
function read(key){try{return localStorage.getItem(key);}catch{return null;}}
const settings={sound:true,music:true,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,low:false,zoom:1,tier:1};
try{
  const old=JSON.parse(read(PREFS));
  for(const k of ['sound','music','calm','low'])if(typeof old?.[k]==='boolean')settings[k]=old[k];
  if([0,1,2].includes(old?.zoom))settings.zoom=old.zoom;
  if([0,1].includes(old?.tier))settings.tier=old.tier;
}catch{}
function storePrefs(){try{localStorage.setItem(PREFS,JSON.stringify(settings));}catch{}}
const sound=new Sound(settings);
const prior=restore(read(SAVE))||restore(read(R3_SAVE))||restore(read(R2_SAVE))||restore(read(LEGACY_SAVE));
let pendingRestore=null,vault,lake,view,state=prior||fresh(),active=!!prior,mode='',closing=null;
let fightTier=1,lastResult=null,bonusRound=0,loadoutBack='close',run=null;
let toastTimer,positionTimer=0,pending=null,path=[],selected=null,keys=new Set(),touch=null,axis=null;
let outfit,firstDress,battle,opponent,busy=false,mini=null,after=null;

function toast(msg,ms=2260){
  clearTimeout(toastTimer);$('#toast').innerHTML=msg;$('#toast').classList.add('show');
  toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),ms);
}
function save(){
  active=true;
  try{localStorage.setItem(SAVE,JSON.stringify(state));}
  catch{toast('진행 기록을 저장하지 못했습니다. 현재 창에서는 계속 플레이할 수 있습니다.',4200);}
}
function stop(){
  keys.clear();touch=null;axis=null;stick.hidden=true;path=[];pending=null;
  if(view){view.walk=0;if(view.marker)view.marker.visible=false;}
}
function hide(){
  closing=null;overlay.innerHTML='';after=null;mini=null;
}
function pop(title,content,back='close',cls=''){
  stop();$('#toast').classList.remove('show');closing=back;
  const replace=overlay.childElementCount>0;
  const scroll=overlay.querySelector('.puzzlebox')?.scrollTop||0;
  overlay.innerHTML=`<div class="veil${replace?' replace':''}"><section class="paper ${cls}" role="dialog" aria-label="${title}" aria-modal="true">
    <header><h2>${title}</h2>${back?round(back,'x','닫기'):''}</header>${content}</section></div>`;
  if(scroll&&overlay.querySelector('.puzzlebox'))overlay.querySelector('.puzzlebox').scrollTop=scroll;
}
function setMode(next,target,sceneState=state){
  stop();hide();mode=next;document.body.dataset.scene=mode;targets.innerHTML='';hud.innerHTML='';selected=null;
  $('#toast').classList.remove('show');view.load(mode,sceneState,target);
}
function speech(who,message,next,label='계속'){
  stop();$('#toast').classList.remove('show');closing=null;after=next;
  overlay.innerHTML=`<div class="veil speech"><section class="paper dialogue" role="dialog">
    <b>${ic('leaf')} ${who}</b><p>${message}</p>${btn('next',label+ic('right'),'btn gold')}</section></div>`;
}
const stars=()=>`<span class="currency">${ic('star')} ${state.stars}</span>`;
const saveTitle=()=>nameOf(state,chapters);
function title(){
  setMode('title');titleUI();
}
function titleUI(){
  hud.innerHTML=`<div class="safe"><div class="topright">${round('toggle:sound',settings.sound?'sound':'mute','소리')}${round('options','gear','설정')}</div>
    <div class="opening"><div class="crest">${ic('leaf')}</div>
    <div class="kicker">FOREST GUARDIAN</div><h1>숲의 수호자</h1><p class="subtitle">별빛 호숫가</p>
    ${btn('start',(active?'이어서 플레이':'여정 시작')+ic('right'),'btn gold start')}
    ${active?btn('new','새 여정','textlink'):''}</div>
    <div class="edition">FOREST GUARDIAN &nbsp; / &nbsp; R4</div></div>`;
}
function choices(key,labels,selected){
  return `<div class="segments">${labels.map((v,k)=>btn(key+':'+k,v,k===selected?'chosen':'')).join('')}</div>`;
}
function options(){
  const toggle=(id,label)=>btn('toggle:'+id,label+`<i class="switch ${settings[id]?'on':''}">${settings[id]?'켜짐':'꺼짐'}</i>`,'row');
  pop('설정',`<div class="stack">
    <div class="row setting">시야 거리 ${choices('zoom',['근접','광각','전경'],settings.zoom)}</div>
    <div class="row setting">전투 난이도 ${choices('tier',difficulties.slice(0,2),settings.tier)}</div>
    ${toggle('sound','전체 소리')}${toggle('music','배경 음악')}
    ${toggle('calm','화면 움직임 줄이기')}${toggle('low','저사양 모드')}</div>
    <div class="actions">${mode==='field'?btn('dress','외형 변경')+btn('title','저장 후 나가기','btn gold'):''}
    ${btn('records','기록 관리')}<a class="classic" href="classic.html">도트판 열기 ↗</a></div>`);
}
function saves(){
  pendingRestore=null;
  pop('기록 관리',`<p>백업 파일을 보관하면 다른 브라우저나 새 버전에서 모험을 이어갈 수 있습니다.</p>
    <p class="note">${active?saveTitle()+' · 수호자 '+state.progress.filter(x=>x&8).length+'/5 · 유적 '+state.vaultBest.filter(Boolean).length+'/5':'저장된 여정 없음'}</p>
    <div class="actions">${btn('backup','백업 저장','btn green',!active)+btn('selectFile','백업 불러오기','btn gold')}</div>
    <input id="restoreFile" type="file" accept=".json,application/json" hidden>
    <p class="note">이 기기의 기록만 사용합니다. 진행 중인 전투와 유적, 놀이는 저장되지 않습니다.</p>`,'options');
  const picker=$('#restoreFile');
  picker.addEventListener('change',async()=>{
    const file=picker.files?.[0];if(!file)return;
    let candidate;
    try{if(file.size<=65536)candidate=restore(await file.text());}catch{}
    if(!picker.isConnected)return;
    if(!candidate){picker.value='';toast('올바른 숲의 수호자 기록 파일을 선택하세요.');return;}
    pendingRestore=candidate;
    pop('이 기록을 불러올까요?',`<p>${nameOf(candidate,chapters)} · 동료 ${Object.keys(candidate.bonds).length}명 · 유적 ${candidate.vaultBest.filter(Boolean).length}/5</p>
      <p class="note">${active?'현재 R4 기록이 이 파일의 내용으로 교체됩니다.':'불러오면 이 브라우저에 진행 상황이 저장됩니다.'}</p>
      <div class="actions">${btn('records','취소')+btn('restore','불러오기','btn gold')}</div>`,'records');
  });
}
function backup(){
  if(!active)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;
  a.download='Forest_Guardian_R4_'+new Date().toISOString().slice(0,19).replace(/[-:]/g,'')+'.json';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function dressing(first){
  firstDress=first;
  const preview=first?fresh():state;
  outfit=[...preview.look];setMode('dress',null,preview);dressUI();
}
function dressUI(){
  const sets=[skinColors,hairColors,dressColors,['단발','긴 머리','양갈래','올림머리'],['꽃','리본','왕관','별']];
  const names=['피부','머리색','옷 색','머리','장식'];
  hud.innerHTML=`<div class="safe"><section class="paper wardrobe"><header><h2>그레이스 · 외형</h2>${round('cancelDress','x','뒤로')}</header>
    ${sets.map((list,i)=>`<div class="row"><span>${names[i]}</span><div class="choices">${i<3?list.map((c,k)=>`<button aria-label="${names[i]} ${k+1}" aria-pressed="${outfit[i]===k}" style="background:${c}" data-do="look:${i}:${k}">${outfit[i]===k?ic('check'):''}</button>`).join(''):
      round('look:'+i+':'+(outfit[i]+3)%4,'left','이전 '+names[i])+`<strong>${list[outfit[i]]}</strong>`+round('look:'+i+':'+(outfit[i]+1)%4,'right','다음 '+names[i])}</div></div>`).join('')}
    ${btn('wear',(firstDress?'탐사 시작':'변경 적용')+ic('right'),'btn gold wide')}</section></div>`;
}
function go(stage,loc=[0,9]){
  if(!unlocked(state,stage))return;
  state.stage=stage;state.position=loc;field();
}
function field(){
  run=null;setMode('field');fieldUI();
  const i=state.stage;
  if(i>=0&&!(state.greeted&(1<<i))){
    state.greeted|=1<<i;
    speech('반디',chapters[i].greeting,()=>missions(),'임무 선택');
  }
  save();
}
const taskNames=['추적','구조','해독','수호자전','유물함','유물함'];
function missions(){
  if(state.stage<0){map();return;}
  const i=state.stage,c=chapters[i];
  const rows=view.nodes.slice(0,4).map((n,k)=>{
    const label=k===3?c.title:n.name;
    return btn('walk:'+k,`<span class="num">${n.done?ic('check'):'0'+(k+1)}</span>
      <span>${taskNames[k]} · ${label}<small>${k===3?(n.done?'전투 기록 · 재도전':ready(state)?'진입 가능 · '+traits[i]:'세 임무 중 두 개 완료 시 진입'):perks[k].split(' · ')[1]}</small></span>${ic('right')}`,'mission '+(n.done?'sealed':''),k===3&&!ready(state));
  }).join('');
  pop(c.name,`<p class="subline">원하는 임무 두 개를 마치면 수호자와 싸울 수 있다. 세 번째 임무의 효과도 중첩된다.</p>
    <div class="stack">${rows}
      ${btn('walk:6',`<span class="num">${ic('ruin')}</span><span>유적 · ${ruins[i].name}<small>${state.vaultBest[i]?'최고 '+state.vaultBest[i]+'턴'+(state.crowns&(1<<i)?' · 금빛 문장':''):'선택 탐사 · '+relics[i+1][0]+' 획득'}</small></span>${ic('right')}`,'mission portal')}</div><div class="actions">${btn('loadout','전투 준비')}${btn('map',ic('map')+'지도','btn green')}${runLink()}</div>`);
}
function fieldUI(){
  const i=state.stage,count=taskCount(state.progress[i]);
  const goal=i<0?'지역 이동':cleared(state)?'기록과 재도전':ready(state)?'수호자전 개방':'임무 선택 · '+count+'/2';
  hud.innerHTML=`<div class="safe">
    <div class="topleft"><button class="quest" data-do="missions">
      <small>${i<0?'BASE CAMP':'CHAPTER 0'+(i+1)} </small>
      <span>${saveTitle()} ${ic('right')}</span><em>${goal}</em></button></div>
    <div class="topright">${btn('shop',stars(),'pill cash')}${round('map','map','지도')}${round('options','gear','설정')}</div>
    <div class="bottomleft">${btn(i<0?'map':'village',ic(i<0?'map':'home')+(i<0?'지역 이동':'마을'),'pill')}
    ${btn('lens',['근접','광각','전경'][settings.zoom],'pill lens')}</div>
    <div class="bottomright">${btn('loadout',ic('wand')+'전투 준비','pill load')}${btn('party',ic('paw')+friends[state.companion][0],'pill')}</div>
    <div class="near"></div></div>`;
  targets.innerHTML=view.nodes.map((n,k)=>btn('walk:'+k,
    ic(n.done?'check':n.type==='vault'?'ruin':n.type==='hurt'?'heal':n.type==='chest'?'star':n.type==='rune'?'crystal':n.type==='boss'?'spark':i===-1?'home':'paw')+n.name,
    'label '+(n.done?'done':n.type==='vault'?'seal':n.type==='boss'?'boss':''))).join('');
  selected=null;project();
}
function loadout(back='close'){
  loadoutBack=back;
  const level=chestCount(state);
  pop('전투 준비',`<button class="relic-row" data-do="relics">${ic('relic')} <span>유물 · ${state.relic?relics[state.relic][0]:'선택'} <small>${state.vaultBest.filter(Boolean).length}/5</small></span>${ic('right')}</button><p class="summary">${ic('crystal')}각인 선택 · 유물함 ${level}/10</p>
    <div class="stack">${sigils.map(([name,desc,need],k)=>btn('sigil:'+k,
      `<span>${name} ${k===state.sigil?'· 장착':level<need?'· 유물함 '+need+'개 필요':''}<small>${desc}</small></span>${ic(k===state.sigil?'check':'right')}`,'mission '+(k===state.sigil?'selected':''),level<need)).join('')}</div>
    <div class="actions">${btn('gearShop','장비 강화')+btn('allies','동료 교체')+btn(back,'완료','btn gold')}</div>`,back);
}
function relicList(){
  const rows=ruins.map((r,k)=>{
    const owned=state.vaultBest[k],equipped=state.relic===k+1;
    return btn('equip:'+(k+1),`<span>${relics[k+1][0]} ${equipped?'· 장착':owned?'': '· 미획득'}
      <small>${owned?relics[k+1][1]:chapters[k].name+' · '+r.name+' 돌파'}</small>
      ${owned?`<small>${(state.crowns&(1<<k))?ic('star'):''} ${r.name} · ${owned}턴</small>`:''}</span>${ic(equipped?'check':owned?'right':'ruin')}`,
      'mission '+(equipped?'selected':''),!owned);
  }).join('');
  pop('유물 보관함',`<p class="subline">유물 한 개를 장착할 수 있습니다. 전투마다 한 번, 턴 소모 없이 사용합니다.</p>
    <div class="stack">${rows}</div><div class="actions">${btn('equip:0','장착 해제','btn',!state.relic)+btn('loadoutReturn','돌아가기','btn gold')}</div>`,'loadoutReturn');
}
function useRelic(){
  if(mode!=='battle'||busy||overlay.childElementCount||!invoke(battle))return;
  view.burst(view.hero.root.position.x,1.12,.37,battle.relic);
  sound.notes([64,71,76,83],.072,.49);
  battleUI(relics[battle.relic][0]+' 발동 · 턴 소모 없음');
}
function project(){
  const [x,z]=state.position;
  let near=null,distance=Infinity;
  view.nodes.forEach((n,k)=>{
    const [u,v,depth]=view.screen(n.x,n.y,n.z),label=targets.children[k],d=Math.hypot(n.x-x,n.z-z);
    const underMenu=v<112&&(u<236||u>view.w-204);
    const visible=depth<1&&u>49&&u<view.w-49&&v>(underMenu?18:47)&&v<view.h-28;
    label.hidden=!visible;
    if(visible)label.style.transform=`translate(${Math.round(u)}px,${Math.round(underMenu?Math.max(v,view.w<620?146:133):v)}px) translate(-50%,-100%)`;
    if(d<(state.stage===-1?3:1.84)&&d<distance){near=n;distance=d;}
  });
  if(selected!==near){
    selected=near;
    $('.near').innerHTML=near?btn('interact',near.name+ic('right'),'btn gold'):'';
  }
}
function navigate(n,point){
  if(mode!=='field'||overlay.childElementCount)return;
  stop();
  const goal=n?[n.x,n.z]:point;if(!goal)return;
  path=route(state.stage,state.position,goal,n?(state.stage===-1?2.752:1.512):0);
  pending=n;
  if(!path.length){arrive();return;}
  view.marker.position.set(path.at(-1)[0],.168,path.at(-1)[1]);view.marker.visible=true;
}
function arrive(){
  const n=pending;stop();save();
  if(!n)return;
  const [x,z]=state.position;
  if(Math.hypot(x-n.x,z-n.z)>(state.stage<0?3.27:1.964)){toast('목표에 더 가까이 접근하세요.');return;}
  view.hero.root.rotation.y=Math.atan2(n.x-x,n.z-z);
  interact(n);
}
function turn(o,dx,dz,dt){
  const a=Math.atan2(dx,dz)-o.rotation.y;
  o.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*15);
}
function movement(dt){
  const pos=state.position,hero=view.hero.root,pet=view.pet.root;
  let dx=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
  let dz=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
  if(axis)[dx,dz]=axis;
  const manual=!!dx||!!dz;
  if(!manual&&path.length){dx=path[0][0]-pos[0];dz=path[0][1]-pos[1];}
  const d=Math.hypot(dx,dz),step=dt*5.43;
  view.walk=(manual||path.length)?1:0;
  if(view.walk){
    const f=d===0?0:manual?step/d:Math.min(1,step/d);
    const tx=pos[0]+dx*f,tz=pos[1]+dz*f;
    if(!manual||walkable(state.stage,tx,pos[1]))pos[0]=tx;
    if(!manual||walkable(state.stage,pos[0],tz))pos[1]=tz;
    if(d>.001)turn(hero,dx,dz,dt);
    if(!manual&&d<=step){path.shift();if(!path.length){arrive();if(view.hero?.root!==hero)return;}}
    positionTimer+=dt;if(positionTimer>1.5){save();positionTimer=0;}
  }
  hero.position.set(pos[0],state.stage>=0&&Math.abs(pos[1]+2)<2.026?.149:.022,pos[1]);
  const px=pos[0]-pet.position.x,pz=pos[1]-pet.position.z,dist=Math.hypot(px,pz);
  if(dist>1.217){
    const f=Math.min(1,dt*7.251)*(dist-1.199)/dist;
    pet.position.x+=px*f;pet.position.z+=pz*f;
    turn(pet,px,pz,dt);
  }
  pet.position.y=hero.position.y;
}
function map(){
  const i=state.stage,screen=v=>50+v*3.74;
  const span=chapters[i]?.bridge;
  const local=`<div class="minimap area${i}"><svg viewBox="0 0 100 100" preserveAspectRatio="none">
    ${i<0?'':`<path stroke="#59bcc9" stroke-width="10" d="M0 42.5H100"/><path stroke="#ba7743" stroke-width="10" d="M${screen(span)} 35v15"/>`}
    ${trails(i).map(line=>`<polyline fill="none" stroke="#f4d999" stroke-width="4" stroke-linecap="round" points="${line.map(([x,z])=>[screen(x),screen(z)].join(',')).join(' ')}"/>`).join('')}</svg>
    ${view.nodes.map((n,k)=>`<button style="left:${screen(n.x)}%;top:${screen(n.z)}%" data-do="walk:${k}" class="pin ${n.done?'done':''}">${ic(n.done?'check':n.type==='vault'?'ruin':n.type==='chest'?'star':i===-1?'home':'paw')}${n.name}</button>`).join('')}
    <i style="left:${screen(state.position[0])}%;top:${screen(state.position[1])}%"></i></div>`;
  const destinations=[-1,0,1,2,3,4].map(k=>btn('travel:'+k,
    (k===-1?ic('home'):ic(cleared(state,k)?'check':'leaf'))+(k===-1?'숲 마을':chapters[k].name)+(k===i?' · 여기':''),'dest '+(k===i?'chosen':''),!unlocked(state,k))).join('');
  pop('포레스티아 지도',`<div class="atlas">${local}<div class="destinations">${destinations}</div></div><p class="note">표식을 선택하면 해당 장소까지 자동 이동합니다.</p>${cleared(state,4)?`<div class="actions">${runLink()}</div>`:''}`,'close','big');
}
function shop(back='close'){
  const info=[['wand','빛의 지팡이','기본 위력 +3','wand'],['coat','수호 망토','최대 체력 +8','shield'],['garden','마을 꽃 정원','화단 · 등불 · 꽃나무','leaf']];
  pop('장비 공방',`<p class="summary">${stars()}<span>숲에서 모은 별가루</span></p>
    ${info.map(([id,label,hint,icon])=>{
      const n=state[id],cost=[20,40,60][n];
      return `<div class="row upgrade">${ic(icon)}<div>${label} · ${n}/3<small>${hint}</small></div>
        ${btn('buy:'+id,cost?ic('star')+cost:'완성','pill gold',!cost||state.stars<cost)}</div>`;
    }).join('')}<div class="actions">${back==='loadoutReturn'?btn(back,'편성으로 복귀','btn green'):btn('dress','외형 변경','btn green')}</div>`,back);
}
function party(id=state.companion,back='close'){
  const {bonds}=state,level=bonds[id],power=powers[friends[id][1]];
  const favorite=games[personalities[id][0]].name;
  pop('동료 편성',`<div class="collection">${Object.keys(friends).map(k=>btn('friend:'+k,
    (bonds[k]?friends[k][0]:'?')+(k===state.companion?' '+ic('check'):''),'friend '+(k===id?'chosen':''),!bonds[k])).join('')}</div>
    <div class="petinfo"><h3>${friends[id][0]} · 친밀도 ${level}/5</h3>
    <b>${power[0]}</b> <span>${power[1]}</span>
    <p class="friend-note">${ic('heart')} ${favorite} 선호　·　${level===5?'동료 기술 대기 3턴':'다음 단계 '+logFor(state,id).xp+'/100'}</p></div>
    ${btn('lake:'+id,ic('paw')+'함께 놀기'+ic('right'),'btn gold lake-entry')}
    <div class="actions party-other">${btn('play:'+id,'회로 훈련','pill',level>=5)+btn('take:'+id,id===state.companion?'동행 중':'동료 선택','pill green',id===state.companion)}</div>`,back);
}
function room(){
  setMode('room');
  if(state.bonds.milkku)view.healAt=view.t-.7;
  hud.innerHTML=`<div class="safe"><div class="topleft">${btn('village',ic('left')+'마을로','pill')}</div>
    <div class="roomaction actions">${state.bonds.milkku?btn('lake:milkku','함께 놀기','btn green'):''}${btn(state.bonds.milkku?'cuddle':'bed',state.bonds.milkku?'밀꾸 쓰다듬기':'침대 밑 살펴보기','btn gold')}</div></div>`;
}

function interact(n){
  if(n.type==='vault'){vault.help();return;}
  if(n.type==='home'){room();return;}
  if(n.type==='smith'||n.type==='garden'){shop();return;}
  if(n.type==='pet'){party();return;}
  if(n.type==='palace'){
    if(cleared(state,4)){ending();return;}
    speech('왕궁 기록관',`회수한 보석은 ${state.progress.filter(m=>m&8).length}개. 제단에 새겨진 기록을 모두 읽으면 성벽의 힘을 되돌릴 방법을 알 수 있을 거야.`,()=>map(),'지도');return;
  }
  if(n.type==='fountain'){puzzle('wish');return;}
  if(n.type==='boss'){
    if(!ready(state)){missions();return;}
    fightTier=settings.tier;brief(n);return;
  }
  if(n.done){
    if(n.id){party(n.id);return;}
    toast(n.type==='chest'?'회수한 유물함입니다.':'해독한 제단입니다.');return;
  }
  if(n.type==='chest'){
    const amount=finish(state,n);field();view.burst(n.x,1,n.z);sound.notes([72,76,79,84]);
    const unlocked=sigils.find(t=>t[2]===chestCount(state));
    toast(ic('star')+' +'+amount+(unlocked?' · 각인 해금  '+unlocked[0]:' · 유물함 '+chestCount(state)+'/10'));return;
  }
  if(n.type==='hurt'||n.type==='rune'){puzzle(n.type,n);return;}
  fightTier=settings.tier;brief(n);
}
function reward(n){
  const prize=finish(state,n);
  field();view.burst(n.x,1,n.z);sound.notes([67,72,76,79,84],.108,.53);
  if(n.type==='boss'){conclusion(prize);return;}
  const msg=n.id?`${n.name} 합류 · ${powers[friends[n.id][1]][0]}<br>${powers[friends[n.id][1]][1]}`:
    '기억을 복구했다. 남은 제단 '+state.progress.filter(x=>!(x&4)).length+'개.';
  speech(taskNames[n.i]+' 완료',`${msg}<br>${ic('star')} +${prize}　${perks[n.i].split(' · ')[1]}`,()=>{},'계속');
}
function conclusion(prize){
  const c=chapters[state.stage],last=state.stage===4;
  speech(c.title,`${c.ending}<br>${ic('star')} +${prize}　${c.clue}`,()=>{
    if(last){ending();return;}
    pop('통로 개방',`<p>${chapters[state.stage+1].name} · 진입 가능</p><div class="actions">
      ${btn('close','여기 남기')+btn('village','마을')+btn('travel:'+(state.stage+1),'다음 지역','btn gold')}</div>`);
  },'계속');
}
const paths=[
  ['성벽을 유지한다','성으로 빛을 보낸다. 숲이 감당할 수 있도록 도시의 불빛을 줄인다.','긴 겨울이 끝날 때까지 도시는 하루 두 시간만 불을 밝혔다. 보름달이 뜨는 밤마다 그레이스는 숲에서 잃어버린 이름을 하나씩 되찾았다.'],
  ['성벽을 허문다','기억을 숲에 돌려준다. 성은 더 이상 추위를 막을 수 없다.','성벽이 사라진 자리에 첫눈이 쌓였다. 성을 떠난 사람들이 숲의 빈터에 집을 지었다. 반디는 그날 처음으로 자신의 진짜 이름을 기억했다.'],
  ['흐름을 되돌린다','팔찌를 제단에 남겨 도시와 숲을 하나의 순환으로 잇는다.','다섯 물길이 방향을 바꿨다. 여름에는 숲이 성을 식혔고 겨울에는 도시의 온기가 나무를 감쌌다. 손목의 빛은 사라졌지만, 그레이스는 이제 혼자가 아니었다.']
];
function ending(){
  const missing=state.progress.filter(mask=>!(mask&4)).length;
  pop('마지막 선택',`<p class="subline">성벽의 동력이 끊어지기까지 한 번의 기회가 남았다.</p><div class="stack">
    ${paths.map(([name,hint],k)=>btn('ending:'+k,`<span>${name} ${state.endings&(1<<k)?'· 기록됨':''}<small>${k===2&&missing?'제단 '+missing+'곳을 더 해독해야 한다.':hint}</small></span>${ic('right')}`,'mission',k===2&&!!missing)).join('')}
    </div><p class="note">엔딩 후 왕궁에서 다른 결말을 확인할 수 있습니다.</p>`);
}
function festival(k){
  if(!cleared(state,4)||!paths[k]||(k===2&&!state.progress.every(m=>m&4)))return;
  state.endings|=1<<k;save();setMode('festival');
  sound.notes([60,64,67,72,76,79,84],.076,.727,.142);
  hud.innerHTML=`<div class="safe"><div class="festival"><div class="kicker">EPILOGUE　0${k+1}</div><h2>${paths[k][0]}</h2></div>
    <div class="roomaction">${btn('epilogue:'+k,'후일담'+ic('right'),'btn gold')}</div></div>`;
}
function epilogue(k){
  pop('포레스티아의 수호자',`<p>${paths[k][2]}</p>
    <p class="note">동료 ${Object.keys(state.bonds).length}/12 · 유물함 ${chestCount(state)}/10 · 결말 ${taskCount(state.endings)}/3</p>
    <div class="actions">${btn('title','처음 화면')+runLink()+btn('village','마을로 복귀','btn gold')}</div>`,null);
}

function puzzle(type,n=null,id=null){
  const stage=n?state.stage:(bonusRound++%5);
  mini={type,n,id,stage,back:closing,board:type==='hurt'?rescue(stage):circuit(stage,n?0:bonusRound),hint:-1};
  drawPuzzle();
}
function wire(mask){
  const segments=['M24 24V0','M24 24H48','M24 24V48','M24 24H0'];
  return `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="${segments.filter((v,j)=>mask&(1<<j)).join(' ')}" stroke="currentColor" stroke-width="4"/><circle cx="24" cy="24" r="5" fill="currentColor"/></svg>`;
}
function drawPuzzle(){
  const {type,board:m,n,id,hint}=mini;
  const rescueMode=type==='hurt',connect=rescueMode?null:flow(m);
  const title=rescueMode?n.name+' 구조':type==='play'?friends[id][0]+' · 회로 훈련':type==='wish'?'분수 회로':'기억의 제단';
  const body=Array.from(m.cells,(cell,k)=>{
    const classes=['cell'];
    let label='',accessible='',disabled=false;
    if(rescueMode){
      const closed=cell===blocked(m),available=canStep(m,k);
      const hazard='ab'.includes(cell);
      if(k===m.at){label=ic('aim');classes.push('current');accessible='현재 위치';}
      else if(closed){label=ic('x');classes.push('closed');accessible='다음 턴 위험';}
      else if(hazard){label='◷';classes.push('open');accessible='통과 가능';}
      else if(cell==='#'){classes.push('wall');disabled=true;accessible='벽';}
      else if(cell==='K'&&!m.kit){label=ic('heal');classes.push('kit');accessible='약품';}
      else if(cell==='E'){label=ic('paw');classes.push('exit');accessible='구조 지점';}
      else{label='·';accessible='이동';}
      if(available&&k!==m.at)classes.push('reachable');
    }else{
      label=wire(cell);accessible='회전';
      if(connect.seen.has(k))classes.push('live');
      if(k===m.start)classes.push('source');
      if(k===m.end)classes.push('sink');
    }
    if(hint===k)classes.push('suggest');
    return `<button aria-label="${accessible} ${k+1}" class="${classes.join(' ')}" data-do="cell:${k}" ${disabled?'disabled':''}>${label}</button>`;
  }).join('');
  const detail=rescueMode?`<p>${ic('aim')}에서 출발해 약품 ${ic('heal')}을 확보한 뒤 ${ic('paw')}까지 이동하세요.</p>
    <p>한 턴에 상하좌우 한 칸 이동합니다. 붉은 ×는 진입 금지입니다. 한 턴마다 ×와 ◷가 바뀝니다.</p>
    <b>남은 턴 ${m.limit-m.steps}　·　약품 ${m.kit?'확보':'미확보'}</b>`:
    `<p>조각을 누르면 시계 방향으로 90° 회전합니다. 왼쪽 입력부터 오른쪽 출구까지 연결하세요.</p>
      <p>전력이 흐르는 선은 청록색으로 표시됩니다. 모든 칸을 사용할 필요는 없습니다.</p><b>회전 ${m.turns}회</b>`;
  pop(title,`<div class="puzzle"><div class="board ${rescueMode?'rescue':'circuit'}" style="--w:${m.w}">${body}</div>
    <div class="instructions">${detail}<div class="actions">${rescueMode?
      btn('cell:'+m.at,'대기','pill',!canStep(m,m.at))+btn('undo','한 수 전','pill',!m.steps):''}
      ${btn('resetBoard','초기화','pill')+btn('hint','힌트','pill green')}</div></div></div>`,'close','big puzzlebox');
}
function solveStep(k){
  if(!mini)return;
  const {type,board:m,n,id,back}=mini;
  mini.hint=-1;
  if(type==='hurt'&&!canStep(m,k)){
    toast(m.steps>=m.limit?'남은 턴 없음 · 한 수 전 또는 초기화':'인접한 안전 칸을 선택하세요.');return;
  }
  const win=type==='hurt'?step(m,k):spin(m,k);
  sound.notes([55+(k%7)*2],.055,.28);
  if(!win){drawPuzzle();return;}
  hide();
  if(n){reward(n);return;}
  if(type==='play'){
    addTrust(state,id,100);
    save();party(id,back);toast('친밀도 한 단계 상승');
  }else{
    state.stars+=5;save();fieldUI();view.burst(0,2,-2);toast('회로 복구 · '+ic('star')+' +5');
  }
}
function puzzleHint(){
  const m=mini.board;
  mini.hint=mini.type==='hurt'?shortest(m)[0]:wireHint(m);
  drawPuzzle();
  if(mini.hint===undefined)toast('남은 턴으로는 도달 불가 · 한 수 전으로 돌아가세요.');
  else if(mini.type==='hurt'&&mini.hint===m.at)toast('이번 턴은 대기하세요.');
  else toast(mini.type==='hurt'?'금색 칸으로 이동하세요.':'금색 칸을 한 번 돌리세요.');
}

function brief(n){
  opponent=n;
  const boss=n.type==='boss',replay=boss&&n.done;
  const b=encounter(state,boss,fightTier),best=state.records[state.stage+'-'+fightTier];
  const buffs=perks.filter((_,j)=>state.progress[state.stage]&(1<<j)).map(v=>v.split(' · ')[1]);
  const desc=boss?traits[state.stage]:['일격으로 집중을 모으고 파쇄로 균형을 깎는다. 노출된 상대에게 성운참을 쓰면 큰 피해를 입힌다.',traits[1],traits[2],traits[3],traits[4]][state.stage];
  pop(n.name+' · '+(replay?'재도전':boss?'수호자전':'추적전'),`
    <div class="report">
      <div class="row setting">난이도 ${choices('risk',difficulties.slice(0,replay?3:2),fightTier)}</div>
      <p>${desc}</p>
      <div class="briefstats"><span>안개 <b>${b.total}</b></span><span>균형 <b>${b.balance}</b></span><span>체력 <b>${b.max}</b></span></div>
      ${boss?`<small>${buffs.join('　·　')}</small>`:''}
      <p class="kitline">${friends[state.companion][0]}　/　${powers[b.power][0]}　·　${sigils[b.sigil][0]}${b.relic?'　·　'+relics[b.relic][0]:''}</p>
      ${best&&boss?`<small>개인 최고 ${best[0]}점　·　${best[1]}턴　·　남은 체력 ${best[2]}%</small>`:''}
    </div>
    <div class="actions">${btn('manual','공략')+btn('prepare','편성')+btn('fight',replay?'기록 도전':'전투 시작','btn gold')}</div>
    ${replay?`<div class="actions">${btn(state.stage===4?'ending':'travel:'+(state.stage+1),state.stage===4?'결말 선택':'다음 지역','textlink')}</div>`:''}`);
}
function manual(){
  const back=mode==='battle'?'close':'brief';
  pop('전투 수첩',`<div class="manual"><p><b>집중</b>　일격 +2, 방어 +1. 최대 6을 저장한다. 파쇄는 2, 성운참은 4를 쓴다.</p>
    <p><b>균형 붕괴</b>　균형을 0으로 만들면 그 턴의 공격을 끊고 다음 턴에 1.85배 피해를 줄 수 있다. 빈틈을 보인 적도 다음 턴에 노출된다.</p>
    <p><b>반격</b>　강공을 방어하면 피해를 막고 반격하며 균형을 2 깎는다. 중독과 화상 피해는 회복약으로 제거한다.</p>
    <p><b>동료</b>　${powers[friends[state.companion][1]][1]} 친밀도가 높을수록 합동 피해가 증가한다. 현재 기술 대기 시간은 ${state.bonds[state.companion]===5?3:4}턴이다.</p>
    <p><b>유물</b>　${state.relic?relics[state.relic].join(' · '):'유적에서 유물을 획득한 뒤 전투 준비에서 장착할 수 있다.'} 전투마다 한 번, 턴 소모 없이 발동한다.</p>
    <p><b>기록</b>　짧은 턴 수와 높은 잔여 체력이 유리하다. 물약은 개당 50점 감점.</p>
    <p><b>수호자전</b>　안개가 절반 이하가 되면 2페이즈 패턴이 시작된다. 전환 직전에는 안개가 30% 아래로 내려가지 않는다. 다음 행동 예고는 페이즈가 바뀌면 갱신된다.</p>
    <p><b>잠식</b>　전술은 11턴, 심연은 9턴부터 방어로 막을 수 없는 추가 피해가 매 턴 증가한다.</p></div>
    <div class="actions">${btn(back,'돌아가기','btn green')}</div>`,back);
}

function runLink(){
  return cleared(state,4)?btn('trial','수호자 연전','btn gold'):'';
}
function showRun(){
  const r=newRun(state);if(!r)return;
  if(mode==='festival')field();
  pop('수호자 연전',`<p class="summary">심연 · 다섯 전투　${state.bestRun?'최고 '+state.bestRun+'점':''}</p>
    <p>체력과 회복약을 유지하며 다섯 수호자를 상대합니다. 전투 사이에는 회복 또는 강화 효과를 하나 선택할 수 있습니다.</p>
    <div class="briefstats"><span>체력 <b>${r.max}</b></span><span>회복약 <b>${r.potions}</b></span></div>
    <p class="note">${friends[state.companion][0]} · ${sigils[runBattle(state,r).sigil][0]}　/　각 지역의 추적과 해독 효과가 적용됩니다. 세 지역 이상 구조 시 회복약이 한 개 추가됩니다.</p>
    <p class="note">실패하거나 창을 닫으면 연전은 처음부터 시작합니다. 모험 진행도는 유지됩니다.</p>
    <div class="actions">${btn('runKit','전투 준비')+btn('runStart','연전 시작','btn gold')}</div>`);
}
function startRound(){
  opponent=places(run.stage)[3];
  setMode('battle',opponent,{...state,stage:run.stage});
  battle=runBattle(state,run);busy=false;
  battleUI(traits[run.stage]);
}
function resolveRound(){
  if(!advanceRun(run,battle)){
    const {stage,points}=run;
    field();
    pop('연전 종료',`<p>${stage}승 · ${points}점　/　${opponent.name}에서 중단</p>
      <p class="note">${traits[stage]}</p><div class="actions">${btn('close','필드로')+btn('trial','다시 도전','btn gold')}</div>`);
    return;
  }
  const {stage,hp,max,potions,points,turns}=run;
  if(!run.camp){
    const best=points>state.bestRun;
    if(best)state.bestRun=points;
    field();
    pop('수호자 연전 완주',`<div class="ranking"><strong>5승</strong><div>${points}점　${best?'최고 기록':''}<small>${turns}턴 · 남은 체력 ${hp}/${max} · 회복약 ${potions}개</small></div></div>
      <div class="actions">${btn('close','필드로')+btn('trial','다시 도전','btn gold')}</div>`);
    return;
  }
  pop(`연전 ${stage}/5 · ${points}점`,`<p class="summary">체력 ${hp}/${max}　·　회복약 ${potions}개</p>
    <p>다음 상대　${chapters[stage].title}</p><p class="note">${traits[stage]}</p>
    <div class="stack">${campOptions(run).map(k=>btn('boon:'+k,`<span>${boons[k][0]}<small>${boons[k][1]}</small></span>${ic('right')}`,'mission')).join('')}</div>
    <div class="actions">${btn('quitRun','연전 중단','textlink')}</div>`,null);
}
function startBattle(){
  hide();setMode('battle',opponent);battle=encounter(state,opponent.type==='boss',fightTier);busy=false;battleUI();
}
function meter(value,max,kind){
  return `<div class="meter ${kind}"><span style="width:${100*value/max}%"></span></div>`;
}
function battleUI(message=''){
  const b=battle,enemy=intent(b),can=b.mist<=b.limit;
  const command=(key,j)=>{
    const [name,hint]=skillInfo(b,key),legal=usable(b,key);
    const preview=legal?playTurn({...b},key):null;
    const icon=['wand','crystal','spark','shield','paw','heal'][j];
    const note=preview?.broken?'행동 차단':preview?.damage?'피해 '+preview.damage:preview?.healing?'회복 '+preview.healing:'';
    return btn('turn:'+key,`<span class="commandName">${ic(icon)}${name}</span><small>${hint}</small><em>${note||(!legal?'사용 불가':enemy.heavy&&key==='shield'?'강공 반격':'방어')}</em>`,'cmd '+key,busy||!legal);
  };
  const status=[b.armor?'갑옷':'',b.exposed?'노출 ×'+(b.sigil===3?'2.2':'1.85'):''].filter(Boolean).join(' ');
  const tell=enemy.name+(enemy.damage?' −'+enemy.damage:'')+(enemy.effect?' · '+enemy.effect:'')+(enemy.fog?' · 잠식 −'+enemy.fog:'');
  const forecast=intent(b,1);
  const tip=can?'정화 범위 도달':b.over?'전투 종료':b.exposed?'노출 상태 · 이번 턴 피해 증가':
    enemy.heavy?'강공 예고 · 방어 시 반격':enemy.move==='m'?'거울 반사 · 균형을 깨거나 방어하라':
    b.stability<=3&&b.energy>=2?'파쇄로 이번 행동을 끊을 수 있다.':'균형을 무너뜨리면 다음 공격이 강화된다.';
  hud.innerHTML=`<div class="safe fight">
    <div class="status hero"><div><span>그레이스</span><small>${b.hp} / ${b.max}</small></div>${meter(b.hp,b.max,'life')}
      <div class="energy">집중　${Array.from({length:6},(_,k)=>`<i class="${k<b.energy?'charged':''}"></i>`).join('')} <small>${b.energy}/6</small></div>
      <small>${b.ticks?b.ailment+' · '+b.ticks+'턴':friends[b.companion][0]+' · '+sigils[b.sigil][0]}</small></div>
    ${b.relic?btn('invoke',ic('relic')+relics[b.relic][0]+(b.spent?' · 사용함':''),'relic-action pill',busy||!canInvoke(b)):''}
    <div class="status enemy"><div><span>${opponent.name}</span><small>${b.mist} / ${b.total}</small></div>${meter(b.mist,b.total,'mist')}
      <div class="energy">균형　${Array.from({length:b.balance},(_,k)=>`<i class="${k<b.stability?'charged':''}"></i>`).join('')} <small>${b.stability}/${b.balance}</small></div>
      <small>${status||'정화 기준 '+b.limit+' 이하'}</small></div>
    <div class="phase"><b>TURN　${String(b.turn+1).padStart(2,'0')}</b><span>${run?'연전 '+(b.i+1)+'/5':difficulties[b.tier]} ${b.boss?' · '+(b.phase+1)+'페이즈':''}</span></div>
    <div class="escape">${btn('retreat','후퇴','pill',busy)}${btn('manual','공략','pill',busy)}</div>
    <div class="telegraph ${enemy.heavy?'danger':''}">${can?'안개 소멸 직전':'적 행동　'+tell}
      ${can?'':`<small>다음　${forecast.name}${!enemy.fog&&forecast.fog?' · 잠식 시작':''}</small>`}</div>
    <div class="commands"><div class="battletext">${message||tip}</div><div class="actions">${can?btn('turn:purify',ic('spark')+'정화','btn gold purify',busy):actions.map(command).join('')}</div></div></div>`;
}
function act(move){
  if(mode!=='battle'||busy||overlay.childElementCount)return;
  const result=playTurn(battle,move);if(!result)return;
  const {damage,taken,healing,phaseShift,revive,broken,counter}=result;busy=true;
  view.attack={kind:move,t:view.t,counter:taken>0,phaseShift};
  const msg=[broken?'균형 붕괴':counter?'반격':'',damage?'안개 −'+damage:'',healing?'회복 +'+healing:'',
    taken?'체력 −'+taken:move==='shield'?'방어 성공':'',revive?'불사조 발동':phaseShift?'2페이즈':''].filter(Boolean).join('　·　');
  battleUI(move==='purify'?'정화 중':msg);
  sound.notes(move==='purify'?[60,67,72,76,79,84]:move==='shield'?[48,55]:broken?[62,69,74,81]:[60,67,72]);
  view.castFx(move);
  setTimeout(()=>{
    if(mode!=='battle')return;
    busy=false;
    if(run&&battle.over){resolveRound();return;}
    if(battle.over==='win'){
      if(!battle.boss){reward(opponent);return;}
      lastResult=record(state,battle);
      const replay=opponent.done,prize=finish(state,opponent);
      field();
      const {rank,points,best}=lastResult;
      pop(opponent.name+' · 정화 완료',`<div class="ranking"><strong>${rank}</strong>
        <div>${points}점　${best?'개인 최고':''}<small>${difficulties[battle.tier]} · ${battle.turn}턴 · 균형 붕괴 ${battle.breaks}회</small></div></div>
        <p class="note">${prize?ic('star')+' +'+prize+'　·　심연 난이도 해금':'기록 도전 · 최초 보상 수령 완료'}</p>
        <div class="actions">${btn(replay?'close':'conclude:'+prize,replay?'필드로':'계속','btn gold')}</div>`,null);
    }else if(battle.over==='retry')pop('전투 실패',`<p>${battle.turn}턴 · 남은 안개 ${battle.mist}</p>
      <p class="note">${battle.boss?traits[state.stage]:'파쇄로 적 행동을 끊고, 노출된 턴에 성운참을 사용하세요.'}</p>
      <div class="actions">${btn('retreat','후퇴')+btn('retry','다시 도전','btn gold')}</div>`,null);
    else battleUI();
  },settings.calm?320:move==='purify'?930:680);
}
function action(text){
  const [cmd,arg,sub]=text.split(':'),i=Number(arg);
  if(cmd.startsWith('lake')){
    lake.command(cmd,arg,mode==='room'?'room':closing||'close');return;
  }
  if(cmd!=='cell'&&cmd!=='turn'&&cmd!=='step')sound.notes([75],.039,.104);
  switch(cmd){
    case 'enter':case 'step':case 'prev':case 'via':case 'resetVault':case 'vaultHelp':
    case 'leaveVault':case 'outside':case 'equipExit':vault.action(cmd,i);break;
    case 'start': if(active)field();else dressing(true);break;
    case 'new': pop('새 여정 시작',`<p>탐사를 시작하면 현재 3D 진행 기록이 새 기록으로 교체됩니다. 도트판 기록은 유지됩니다.</p>
      <div class="actions">${btn('close','취소')+btn('restart','새 모험','btn gold')}</div>`);break;
    case 'restart': dressing(true);break;
    case 'options': options();break;
    case 'records':saves();break;
    case 'backup':backup();break;
    case 'selectFile':$('#restoreFile').click();break;
    case 'restore':
      if(pendingRestore){state=pendingRestore;pendingRestore=null;field();}
      break;
    case 'missions':missions();break;
    case 'zoom':settings.zoom=i;storePrefs();view.resize();if(mode==='field')fieldUI();options();break;
    case 'lens':settings.zoom=(settings.zoom+1)%3;storePrefs();view.resize();fieldUI();break;
    case 'tier':settings.tier=i;storePrefs();options();break;
    case 'loadout':loadout(overlay.childElementCount?'missions':'close');break;
    case 'loadoutReturn':loadout(loadoutBack);break;
    case 'gearShop':shop('loadoutReturn');break;
    case 'allies':party(state.companion,'loadoutReturn');break;
    case 'relics':relicList();break;
    case 'equip':
      if(i===0||state.vaultBest[i-1]){state.relic=i;save();if(view.hero)view.replaceHero(state.look);loadout(loadoutBack);}
      break;
    case 'invoke':useRelic();break;
    case 'sigil':if(chestCount(state)>=sigils[i][2]){state.sigil=i;save();loadout(loadoutBack);}break;
    case 'toggle':
      settings[arg]=!settings[arg];
      storePrefs();
      if(arg==='sound'&&settings.sound)sound.notes([76,79]);
      view.resize();if(mode==='title')titleUI();if(overlay.childElementCount)options();break;
    case 'close': hide();break;
    case 'next': {const cb=after;hide();cb?.();break;}
    case 'title': if(mode==='field')save();title();break;
    case 'dress': dressing(false);break;
    case 'cancelDress': if(firstDress)title();else field();break;
    case 'look': outfit[i]=Number(sub);view.replaceHero(outfit);dressUI();break;
    case 'wear':
      if(firstDress)state=fresh();state.look=outfit;
      if(firstDress){
        state.intro=true;save();
        speech('반디','그레이스, 네 팔찌가 빛난 날부터 숲에서 이름이 사라지고 있어. 마지막 기록이 지워지기 전에 다섯 수호자를 찾아야 해.',()=>field(),'초록숲 진입');
      }else field();break;
    case 'walk':hide();navigate(view.nodes[i]);break;
    case 'interact':if(selected){stop();interact(selected);}break;
    case 'village':go(-1);break;
    case 'map':map();break;
    case 'travel':if(state.stage===i)hide();else go(i);break;
    case 'shop':shop();break;
    case 'buy':if(buy(state,arg)){save();if(arg==='garden'&&state.stage===-1)view.load('field',state);fieldUI();shop(closing);toast('강화 완료');}break;
    case 'party':party();break;
    case 'friend':if(state.bonds[arg])party(arg,closing);break;
    case 'play':puzzle('play',null,arg);break;
    case 'take': if(state.bonds[arg]){state.companion=arg;const back=closing;field();if(back==='loadoutReturn')loadout(loadoutBack);toast(friends[arg][0]+' · 동료 편성 완료');}break;
    case 'bed':
      if(!(state.progress[0]&3)){toast('초록숲에서 동료를 구한 뒤 돌아오세요.');break;}
      if(!state.bonds.milkku){
        state.bonds.milkku=1;state.companion='milkku';save();
        view.healAt=view.t;view.burst(0,1,.9);sound.notes([72,79,84]);
        speech('밀꾸 합류','침대 밑에 숨어 있던 밀꾸가 먼저 현관으로 달려간다. 유대기 응원은 체력과 집중을 회복하고 적의 공격을 막는다.',()=>room(),'동행');
      }break;
    case 'cuddle':{
      const r=pat(state,'milkku');if(r?.earned)save();
      view.burst(0,1,1.19);sound.notes([76,79]);toast(personalities.milkku[1]+(r?.earned?'　친밀도 +10':''));break;
    }
    case 'cell': solveStep(i);break;
    case 'undo': undo(mini.board);mini.hint=-1;drawPuzzle();break;
    case 'hint': puzzleHint();break;
    case 'resetBoard':mini.board=mini.type==='hurt'?rescue(mini.stage):circuit(mini.stage,mini.n?0:bonusRound);mini.hint=-1;drawPuzzle();break;
    case 'brief':brief(opponent);break;
    case 'risk':fightTier=i;brief(opponent);break;
    case 'manual':manual();break;
    case 'prepare':loadout('brief');break;
    case 'fight':startBattle();break;
    case 'turn':act(arg);break;
    case 'trial':showRun();break;
    case 'runKit':loadout('trial');break;
    case 'runStart':run=newRun(state);if(run)startRound();break;
    case 'boon':if(run&&prepareNext(run,i))startRound();break;
    case 'quitRun':field();break;
    case 'retreat':
      if(!busy&&run)pop('연전을 중단할까요?',`<p>현재 연전의 진행 상황이 사라집니다.</p>
        <div class="actions">${btn('quitRun','중단')+btn('close','계속 싸우기','btn gold')}</div>`);
      else if(!busy)field();
      break;
    case 'retry':startBattle();break;
    case 'conclude':hide();conclusion(i);break;
    case 'ending':if(arg===undefined)ending();else festival(i);break;
    case 'epilogue':epilogue(i);break;
  }
}

document.addEventListener('pointerdown',()=>sound.unlock(),{passive:true});
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-do]');
  if(!el||el.disabled||(overlay.childElementCount&&!overlay.contains(el)))return;
  action(el.dataset.do);
});
for(const type of ['pointerdown','pointerup','pointercancel'])canvas.addEventListener(type,e=>{
  if(mode==='bond')lake.pointer(e);
});
canvas.addEventListener('pointerdown',e=>{
  if(!['field','vault'].includes(mode)||overlay.childElementCount||!e.isPrimary)return;
  stop();touch={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  if(touch?.id!==e.pointerId)return;
  if(mode==='vault')return;
  const dx=e.clientX-touch.x,dy=e.clientY-touch.y,d=Math.hypot(dx,dy);
  if(d<9){if(axis)axis=[0,0];return;}
  axis=[dx/d,dy/d];stick.hidden=false;stick.style.left=touch.x+'px';stick.style.top=touch.y+'px';
  stick.firstElementChild.style.transform=`translate(${dx/d*27}px,${dy/d*27}px)`;
});
canvas.addEventListener('pointerup',e=>{
  if(touch?.id!==e.pointerId)return;
  if(mode==='vault'){
    const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;
    if(overlay.childElementCount)return;
    if(Math.hypot(dx,dy)>18)vault.move(Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0);
    return;
  }
  const moved=axis;stick.hidden=true;touch=null;axis=null;
  if(moved){save();return;}
  const x=e.clientX,y=e.clientY;
  const hit=view.nodes.find(n=>{
    const [px,py]=view.screen(n.x,n.y*.49,n.z);
    return Math.hypot(x-px,y-py)<Math.max(27,view.h*n.y*.029);
  });
  navigate(hit,view.world(x,y));
});
canvas.addEventListener('pointercancel',stop);
window.addEventListener('keydown',e=>{
  sound.unlock();
  if(mode==='bond'&&!overlay.childElementCount){lake.key(e);return;}
  if(e.key==='Escape'){
    if(closing)action(closing);
    else if(!overlay.childElementCount){
      if(mode==='field')options();
      if(mode==='battle'&&!busy)manual();
      if(mode==='dress')action('cancelDress');
      if(mode==='vault')action('leaveVault');
    }
    return;
  }
  if(mode==='vault'&&!overlay.childElementCount&&!e.repeat){
    const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','Space','KeyW','KeyD','KeyS','KeyA'].indexOf(e.code);
    if(d>=0){e.preventDefault();vault.move(d%5);}
    if(e.code==='KeyZ')action('prev');
    if(e.code==='KeyH')action('via');
    return;
  }
  if(mode==='battle'&&!busy&&!overlay.childElementCount&&!e.repeat){
    const move=actions[Number(e.key)-1];if(move)act(move);else if(e.code==='KeyP')act('purify');else if(e.code==='KeyR')useRelic();return;
  }
  if(mode!=='field'||overlay.childElementCount)return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
    e.preventDefault();path=[];pending=null;view.marker.visible=false;keys.add(e.code);
  }else if(!e.repeat){
    if(e.code==='KeyE')action('interact');
    if(e.code==='KeyM')map();
    if(e.code==='KeyQ')missions();
    if(e.code==='KeyZ')action('lens');
  }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{stop();if(mode==='field')save();if(mode==='bond')lake.pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='bond')lake.pause();});
window.addEventListener('pagehide',()=>{if(mode==='field')save();});
window.addEventListener('resize',()=>{view?.resize();if(mode==='vault')vault.project();});
let previous=0;
function loop(now){
  const dt=Math.min(.085,(now-previous)/1000);
  if(dt>=(settings.low?1/31:1/61)){
    previous=now;
    if(mode==='field'&&!overlay.childElementCount)movement(dt);
    if(mode==='bond')lake.tick(dt);
    view.frame(dt);
    if(mode==='field')project();

  }
  requestAnimationFrame(loop);
}
function failure(){
  $('#loading').hidden=false;
  $('#loading span').textContent='3D 화면을 열 수 없어요. WebGL을 켜고 다시 열어 주세요.';
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(mode==='field')save();failure();});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
try{
  view=new View(canvas,settings);
  lake=bondUI({view,hud,overlay,pop,hide,sound,save,toast,setMode,field,room,party,state:()=>state});
  vault=expedition({view,hud,targets,sound,pop,toast,save,field,setMode,state:()=>state});
  title();$('#loading').hidden=true;requestAnimationFrame(loop);
}catch(error){failure();console.error(error);}
