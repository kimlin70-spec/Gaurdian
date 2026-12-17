import {View} from './view.mjs';
import {ic,button as btn,round,sprout,nameOf,Sound} from './ui.mjs';
import {skinColors,hairColors,dressColors} from './models.mjs';
import {trails} from './scenery.mjs';
import {SAVE,chapters,friends,powers,fresh,restore,cleared,unlocked,walkable,route,finish,buy,encounter,intent,playTurn,ready} from './rules.mjs';

const $=selector=>document.querySelector(selector);
const canvas=$('#world'),hud=$('#screen'),overlay=$('#modal'),targets=$('#target'),stick=$('#joystick');
const PREFS='forest_guardian_settings_v1';
function read(key){try{return localStorage.getItem(key);}catch{return null;}}
const settings={sound:true,music:true,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,low:false,far:false};
try{const old=JSON.parse(read(PREFS));for(const k in settings)if(typeof old?.[k]==='boolean')settings[k]=old[k];}catch{}
const sound=new Sound(settings);
let view,state=restore(read(SAVE))||fresh(),active=!!restore(read(SAVE)),mode='',closing=null;
let toastTimer,positionTimer=0,pending=null,path=[],selected=null,keys=new Set(),touch=null,axis=null;
let outfit,firstDress,battle,opponent,busy=false,mini=null,after=null;

function toast(msg,ms=2260){
  clearTimeout(toastTimer);$('#toast').innerHTML=msg;$('#toast').classList.add('show');
  toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),ms);
}
function save(){
  active=true;
  try{localStorage.setItem(SAVE,JSON.stringify(state));}
  catch{toast('저장 공간이 부족해요. 이 창에서는 계속할 수 있어요.',4200);}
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
  overlay.innerHTML=`<div class="veil"><section class="paper ${cls}" role="dialog" aria-label="${title}" aria-modal="true">
    <header><h2>${title}</h2>${back?round(back,'x','닫기'):''}</header>${content}</section></div>`;
}
function setMode(next,target){
  stop();hide();mode=next;targets.innerHTML='';hud.innerHTML='';selected=null;
  $('#toast').classList.remove('show');view.load(mode,state,target);
}
function speech(who,message,next,label='좋아!'){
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
  hud.innerHTML=`<div class="safe"><div class="topright">${round('toggle:sound',settings.sound?'sound':'mute','소리')}${round('options','gear','설정')}</div></div>
    <div class="opening"><div class="logo">${sprout}<h1><span>숲</span>의 수호<span>자</span></h1><small>${ic('spark')} FOREST GUARDIAN ${ic('spark')}</small></div>
    ${btn('start',(active?'이어서 하기':'모험 시작')+ic('next'),'btn gold start')}
    ${active?btn('new','새 모험','pill'):''}</div>`;
}
function options(){
  const toggle=(id,label)=>btn('toggle:'+id,label+`<i class="switch ${settings[id]?'on':''}">${settings[id]?'켜짐':'꺼짐'}</i>`,'row');
  pop('설정',`<div class="stack">${toggle('sound','전체 소리')}${toggle('music','배경 음악')}
    ${toggle('calm','화면 움직임 줄이기')}${toggle('low','저사양 모드')}
    ${mode==='field'?toggle('far','멀리 보기'):''}</div>
    <div class="actions">${mode==='field'?btn('dress','꾸미기')+btn('title','저장 후 나가기','btn gold'):''}
    <a class="classic" href="classic.html">도트판 열기 ↗</a></div>`);
}
function dressing(first){
  firstDress=first;outfit=first?fresh().look:[...state.look];setMode('dress');view.replaceHero(outfit);dressUI();
}
function dressUI(){
  const sets=[skinColors,hairColors,dressColors,['단발','긴 머리','양갈래','올림머리'],['꽃','리본','왕관','별']];
  const names=['피부','머리색','옷 색','머리','장식'];
  hud.innerHTML=`<div class="safe"><section class="paper wardrobe"><header><h2>그레이스 꾸미기</h2>${round('cancelDress','x','뒤로')}</header>
    ${sets.map((list,i)=>`<div class="row"><span>${names[i]}</span><div class="choices">${i<3?list.map((c,k)=>`<button aria-label="${names[i]} ${k+1}" aria-pressed="${outfit[i]===k}" style="background:${c}" data-do="look:${i}:${k}">${outfit[i]===k?ic('check'):''}</button>`).join(''):
      round('look:'+i+':'+(outfit[i]+3)%4,'left','이전 '+names[i])+`<strong>${list[outfit[i]]}</strong>`+round('look:'+i+':'+(outfit[i]+1)%4,'right','다음 '+names[i])}</div></div>`).join('')}
    ${btn('wear',(firstDress?'숲으로 출발':'이대로 입기')+ic('right'),'btn gold wide')}</section></div>`;
}
function go(stage,loc=[0,9]){
  if(!unlocked(state,stage))return;
  state.stage=stage;state.position=loc;field();
}
function field(){
  setMode('field');fieldUI();save();
  const i=state.stage;
  if(i>=0&&!(state.greeted&(1<<i))){
    state.greeted|=1<<i;save();
    speech('반디',chapters[i].greeting,()=>toast('땅을 누르면 걷고, 이름표를 누르면 찾아가요.',3900),'출발!');
  }
}
function objective(){
  if(state.stage===-1)return null;
  return view.nodes.slice(0,4).find(n=>!n.done)||view.nodes.find(n=>!n.done);
}
function fieldUI(){
  const i=state.stage,main=objective(),count=view.nodes.slice(0,3).filter(n=>n.done).length;
  const goal=main?[main.name+' 정화하기',main.name+' 치료하기','빛의 제단 깨우기',main.name+' 만나기','별 상자 찾기','별 상자 찾기'][main.i]:
    i===-1?'마을 둘러보기':i===4?'모험의 추억':'다음 숲으로';
  const action=main?'walk:'+main.i:i===-1?'map':i===4?'festival':'travel:'+(i+1);
  hud.innerHTML=`<div class="safe">
    <div class="topleft"><button class="quest" data-do="${action}">
      <small>${ic('leaf')} ${saveTitle()} ${i<0?'':cleared(state)?' · 정화 완료':' · '+count+'/3'}</small>
      <span>${goal} ${ic('aim')}</span></button></div>
    <div class="topright">${btn('shop',stars(),'pill cash')}${round('map','map','지도')}${round('options','gear','설정')}</div>
    <div class="bottomleft">${btn(i<0?'map':'village',ic(i<0?'map':'home')+(i<0?'숲으로':'마을'),'pill')}</div>
    <div class="bottomright">${btn('party',ic('paw')+friends[state.companion][0],'pill')}${round('shop','bag','별 공방')}</div>
    <div class="near"></div></div>`;
  targets.innerHTML=view.nodes.map((n,k)=>btn('walk:'+k,
    ic(n.done?'check':n.type==='hurt'?'heal':n.type==='chest'?'star':n.type==='rune'?'crystal':n.type==='boss'?'spark':i===-1?'home':'paw')+n.name,
    'label '+(n.done?'done':n.type==='boss'?'boss':''))).join('');
  selected=null;project();
}
function project(){
  const [x,z]=state.position;
  let near=null,distance=Infinity;
  view.nodes.forEach((n,k)=>{
    const [u,v,depth]=view.screen(n.x,n.y,n.z),label=targets.children[k],d=Math.hypot(n.x-x,n.z-z);
    const underMenu=v<112&&(u<236||u>view.w-245);
    const visible=depth<1&&u>49&&u<view.w-49&&v>(underMenu?18:47)&&v<view.h-28;
    label.hidden=!visible;
    if(visible)label.style.transform=`translate(${Math.round(u)}px,${Math.round(underMenu?Math.max(v,view.w<620?153:134):v)}px) translate(-50%,-100%)`;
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
  if(Math.hypot(x-n.x,z-n.z)>(state.stage<0?3.27:1.964)){toast('조금 더 가까이 가 볼까?');return;}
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
    ${view.nodes.map((n,k)=>`<button style="left:${screen(n.x)}%;top:${screen(n.z)}%" data-do="walk:${k}" class="pin ${n.done?'done':''}">${ic(n.done?'check':n.type==='chest'?'star':i===-1?'home':'paw')}${n.name}</button>`).join('')}
    <i style="left:${screen(state.position[0])}%;top:${screen(state.position[1])}%"></i></div>`;
  const destinations=[-1,0,1,2,3,4].map(k=>btn('travel:'+k,
    (k===-1?ic('home'):ic(cleared(state,k)?'check':'leaf'))+(k===-1?'숲 마을':chapters[k].name)+(k===i?' · 여기':''),'dest '+(k===i?'chosen':''),!unlocked(state,k))).join('');
  pop('포레스티아 지도',`<div class="atlas">${local}<div class="destinations">${destinations}</div></div><p class="note">장소를 누르면 그레이스가 길을 찾아가요.</p>`,'close','big');
}
function shop(){
  const info=[['wand','빛의 지팡이','빛 쏘기 +3','wand'],['coat','수호 망토','최대 체력 +8','shield'],['garden','마을 꽃 정원','화단 · 등불 · 꽃나무','leaf']];
  pop('별 공방',`<p class="summary">${stars()}<span>숲에서 모은 별가루</span></p>
    ${info.map(([id,label,hint,icon])=>{
      const n=state[id],cost=[20,40,60][n];
      return `<div class="row upgrade">${ic(icon)}<div>${label} · ${n}/3<small>${hint}</small></div>
        ${btn('buy:'+id,cost?ic('star')+cost:'완성','pill gold',!cost||state.stars<cost)}</div>`;
    }).join('')}<div class="actions">${btn('dress','그레이스 꾸미기','btn green')}</div>`);
}
function party(id=state.companion){
  const {bonds}=state,level=bonds[id],power=powers[friends[id][1]];
  pop('친구 쉼터',`<div class="collection">${Object.keys(friends).map(k=>btn('friend:'+k,
    (bonds[k]?friends[k][0]:'?')+(k===state.companion?' '+ic('check'):''),'friend '+(k===id?'chosen':''),!bonds[k])).join('')}</div>
    <div class="petinfo"><h3>${friends[id][0]} ${ic('heart').repeat(level)}</h3>
    <b>${power[0]}</b> <span>${power[1]}</span></div>
    <div class="actions">${btn('play:'+id,'놀아 주기','btn')+btn('take:'+id,id===state.companion?'함께 모험 중':'함께 가기','btn green',id===state.companion)}</div>`);
}
function room(){
  setMode('room');
  if(state.bonds.milkku)view.healAt=view.t-.7;
  hud.innerHTML=`<div class="safe"><div class="topleft">${btn('village',ic('left')+'마을로','pill')}</div>
    <div class="roomaction">${btn(state.bonds.milkku?'cuddle':'bed',state.bonds.milkku?'밀꾸 쓰다듬기':'침대 밑 살펴보기','btn gold')}</div></div>`;
}
function interact(n){
  if(n.type==='home'){room();return;}
  if(n.type==='smith'||n.type==='garden'){shop();return;}
  if(n.type==='pet'){party();return;}
  if(n.type==='palace'){
    const count=chapters.filter((_,k)=>cleared(state,k)).length;
    if(count===5){festival();return;}
    speech('임금님',`지금까지 보석 ${count}개를 찾았구나. 숲마다 세 가지 부탁을 들어주면 수호자를 만날 수 있단다.`,()=>map(),'지도 보기');return;
  }
  if(n.type==='fountain'){puzzle('wish');return;}
  if(n.done){
    if(n.type==='boss'){conclusion();return;}
    if(n.id){party(n.id);return;}
    toast(n.type==='chest'?'이미 연 상자예요.':'제단의 빛이 반짝여요!');return;
  }
  if(n.type==='chest'){
    const amount=finish(state,n);field();view.burst(n.x,1,n.z);sound.notes([72,76,79,84]);toast(ic('star')+' 별가루 +'+amount);return;
  }
  if(n.type==='boss'&&!ready(state)){
    const left=view.nodes.slice(0,3).filter(p=>!p.done).map(p=>p.name).join(' · ');
    speech('반디',`아직 안개가 짙어. 먼저 여기에 가 보자!<br>${left}`,()=>map(),'지도 보기');return;
  }
  if(n.type==='hurt'||n.type==='rune'){puzzle(n.type,n);return;}
  startBattle(n);
}

function reward(n){
  const prize=finish(state,n);
  field();view.burst(n.x,1,n.z);sound.notes([67,72,76,79,84],.108,.53);
  if(n.type==='boss'){conclusion(prize);return;}
  const msg=n.id?`이제 ${n.name} 친구와 함께 걸어요!<br>${powers[friends[n.id][1]][1]}`:'제단에 빛이 돌아왔어요!';
  speech(n.id?'새로운 친구':'빛의 제단',`${msg}<br>${ic('star')} 별가루 +${prize}${ready(state)?'<br>수호자를 만날 수 있어요!':''}`,()=>{},'계속하기');
}
function conclusion(prize=0){
  const c=chapters[state.stage],last=state.stage===4;
  speech(c.title,`${c.ending}<br>${prize?ic('star')+' 별가루 +'+prize+' · ':''}${c.clue}`,()=>{
    if(last){festival();return;}
    pop('숲의 보석을 찾았어요!',`<p>${chapters[state.stage+1].name} 길이 열렸어요.</p>
      <div class="actions">${btn('village','마을로')+btn('travel:'+(state.stage+1),'다음 숲으로','btn gold')}</div>`);
  },last?'다 함께 축제로':'다음');
}
function festival(){
  setMode('festival');
  const all=state.progress.every(mask=>mask===63)&&state.bonds.milkku;
  sound.notes([60,64,67,72,76,79,84],.076,.727,.142);
  hud.innerHTML=`<div class="safe"><div class="festival">
    <h2>${all?'별빛 축제 · 모든 친구와 보물을 찾았어요!':'포레스티아의 수호자'}</h2>
    <p>${ic('crystal').repeat(5)}</p></div>
    <div class="roomaction">${btn('ending','마지막 이야기'+ic('right'),'btn gold')}</div></div>`;
}
function ending(){
  if(mode!=='festival')festival();
  hud.innerHTML='';
  speech('반디','다섯 보석이 모두 빛나고 있어! 검은 안개 왕도 친구가 생겼대. 고마워, 그레이스.',()=>{
    pop('포레스티아의 수호자',`<div class="trophy">${ic('crystal').repeat(5)}</div><p>그레이스는 집으로 돌아왔어요. 팔찌는 아직 따뜻해요. 친구들이 보고 싶을 땐 언제든 숲으로 돌아갈 수 있어요.</p>
      <p class="note">만난 친구 ${Object.keys(state.bonds).length}/12 · 별 상자 ${state.progress.reduce((n,m)=>n+Number(!!(m&16))+Number(!!(m&32)),0)}/10</p>
      <div class="actions">${btn('title','처음 화면')+btn('village','마을에서 더 놀기','btn gold')}</div>`,null);
  },'약속해!');
}
function puzzle(type,n=null,id=null){
  if(type==='hurt'){
    setMode('care',n);
    mini={type,n,healed:new Set()};
    hud.innerHTML=`<div class="safe"><div class="topleft">${btn('leaveCare',ic('left')+'돌아가기','pill')}</div>
      <div class="roomaction"><p class="pill">${n.name}의 아픈 곳 세 군데를 눌러 주세요.</p></div></div>`;
    targets.innerHTML=[0,1,2].map(i=>btn('patch:'+i,ic('heal'),'wound')).join('');
    positionPatches();return;
  }
  const count=type==='rune'?3+Math.floor(state.stage/2):4;
  const seq=Array.from({length:count},()=>Math.floor(Math.random()*4));
  const title=type==='play'?friends[id][0]+'와 노래하기':type==='wish'?'소원 분수':'빛의 제단';
  pop(title,`<p class="note">반짝이는 순서를 기억하고 그대로 눌러요.</p>
    <div class="sequence"></div><div class="bells">${['leaf','star','heart','crystal'].map((kind,k)=>btn('note:'+k,ic(kind),'bell')).join('')}</div>
    <div class="actions">${btn('replay','다시 듣기','pill')}</div>`);
  mini={type,n,id,seq,index:0,serial:0};replay();
}
function positionPatches(){
  [[-.57,1.837,.686],[.481,1.169,.592],[-.365,.458,.62]].forEach(([x,y,z],k)=>{
    const [u,v]=view.screen(x,y,z);
    targets.children[k].style.transform=`translate(${u}px,${v}px) translate(-50%,-50%)`;
  });
}
function replay(){
  const m=mini,serial=++m.serial;
  m.index=0;m.listen=true;
  $('.sequence').textContent='잘 보고 들어 봐요!';
  const lights=[...document.querySelectorAll('.bell')];
  lights.forEach(o=>o.classList.remove('shine'));
  m.seq.forEach((k,i)=>setTimeout(()=>{
    if(mini!==m||serial!==m.serial)return;
    sound.notes([[60,64,67,72][k]],.124,.53);lights[k].classList.add('shine');
    setTimeout(()=>{if(mini===m&&serial===m.serial)lights[k].classList.remove('shine');},461);
  },460+i*673));
  setTimeout(()=>{
    if(mini!==m||serial!==m.serial)return;
    m.listen=false;$('.sequence').textContent='이제 네 차례!  0 / '+m.seq.length;
  },388+m.seq.length*673);
}
function note(k){
  const m=mini;if(!m||m.listen)return;
  sound.notes([[60,64,67,72][k]],.12,.446);
  if(k!==m.seq[m.index]){
    replay();$('.sequence').textContent='괜찮아! 다시 해 보자.';return;
  }
  m.index++;$('.sequence').textContent=`잘했어!  ${m.index} / ${m.seq.length}`;
  if(m.index<m.seq.length)return;
  hide();
  if(m.type==='rune'){reward(m.n);return;}
  if(m.type==='play'){
    const val=state.bonds[m.id];state.bonds[m.id]=Math.min(5,val+1);
    save();party(m.id);toast(val===5?'마음이 통했어요!':'친밀도 +1 '+ic('heart'));
  }else{
    state.stars+=5;save();fieldUI();view.burst(0,2,-2);toast('소원이 이뤄졌어요! '+ic('star')+' +5');
  }
}
function startBattle(n){
  opponent=n;setMode('battle',n);battle=encounter(state,n.type==='boss');busy=false;battleUI();
}
function meter(value,max,kind){
  return `<div class="meter ${kind}"><span style="width:${100*value/max}%"></span></div>`;
}
function battleUI(message=''){
  const b=battle,enemy=intent(b),can=b.mist<=b.limit;
  const command=(key,icon,label,hint,disabled=false)=>
    btn('turn:'+key,ic(icon)+`<span>${label}<small>${hint}</small></span>`,'cmd '+key,busy||disabled);
  hud.innerHTML=`<div class="safe fight">
    <div class="status hero"><div><span>그레이스</span><small>${b.hp}/${b.max}</small></div>${meter(b.hp,b.max,'life')}
      <div class="energy">${[0,1,2,3].map(k=>`<i class="${k<b.energy?'charged':''}">${ic('crystal')}</i>`).join('')}
      <small>${friends[state.companion][0]} · ${powers[b.power][0]}</small></div></div>
    <div class="status enemy"><div><span>${opponent.name}</span><small>안개 ${b.mist}</small></div>${meter(b.mist,b.total,'mist')}
      <div class="forecast ${enemy.type===2?'danger':''}">${can?'정화할 수 있어요!':'다음 · '+enemy.name+(enemy.damage?' −'+enemy.damage:'')}</div></div>
    <div class="escape">${btn('retreat','돌아가기','pill',busy)}</div>
    <div class="commands"><div class="battletext">${message||(can?'팔찌를 빛내서 안개를 걷어 내요!':enemy.type===2?'강한 공격이에요! 방어하면 빛을 돌려줘요.':b.energy>=3?'별빛 마법을 쓸 수 있어요!':'안개를 '+b.limit+' 이하로 줄이면 정화할 수 있어요.')}</div>
    <div class="actions">${can?btn('turn:purify',ic('spark')+'정화하기','btn gold purify',busy):
      command('light','wand','빛 쏘기','빛 +1')+command('star','star','별빛 마법','빛 3 사용',b.energy<3)+
      command('shield','shield','방어','빛 +2')+command('heal','heart','물약','남은 수 '+b.potions,!b.potions||b.hp===b.max)}</div></div></div>`;
}
function act(move){
  if(mode!=='battle'||busy)return;
  const result=playTurn(battle,move);if(!result)return;
  const {damage,taken,healing}=result;busy=true;
  view.attack={kind:move,t:view.t,counter:taken>0};
  battleUI(move==='purify'?'맑은 빛이 퍼지고 있어요!':
    [damage?'안개 −'+damage:'',move==='shield'?'방어 성공':'',healing?'회복 +'+healing:'',taken?'체력 −'+taken:''].filter(Boolean).join('   ·   '));
  sound.notes(move==='purify'?[60,67,72,76,79,84]:move==='shield'?[60,67]:[72,76,79]);
  view.castFx(move);
  setTimeout(()=>{
    if(mode!=='battle')return;
    busy=false;
    if(battle.over==='win')reward(opponent);
    else if(battle.over==='retry')pop('잠시 쉬어 가요',`<p>모은 별과 친구들은 그대로예요. 체력을 모두 채우고 다시 도전해요!</p>
      <div class="actions">${btn('retreat','숲으로')+btn('retry','다시 도전','btn gold')}</div>`,null);
    else battleUI();
  },settings.calm?450:move==='purify'?1130:837);
}
function action(text){
  const [cmd,arg,sub]=text.split(':'),i=Number(arg);
  if(cmd!=='note'&&cmd!=='turn')sound.notes([75],.039,.104);
  switch(cmd){
    case 'start': if(active)field();else dressing(true);break;
    case 'new': pop('새 모험을 시작할까요?',`<p>숲으로 출발하면 기존 3D 모험 기록이 바뀌어요. 도트판 기록은 그대로예요.</p>
      <div class="actions">${btn('close','취소')+btn('restart','새 모험','btn gold')}</div>`);break;
    case 'restart': dressing(true);break;
    case 'options': options();break;
    case 'toggle':
      settings[arg]=!settings[arg];
      try{localStorage.setItem(PREFS,JSON.stringify(settings));}catch{}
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
        speech('반디','공원에서 다친 나를 돌봐 줘서 고마워. 숲의 보석이 널 수호자로 골랐어! 포레스티아로 같이 가자.',()=>field(),'반디와 함께');
      }else field();break;
    case 'walk':hide();navigate(view.nodes[i]);break;
    case 'interact':if(selected){stop();interact(selected);}break;
    case 'village':go(-1);break;
    case 'map':map();break;
    case 'travel':if(state.stage===i)hide();else go(i);break;
    case 'shop':shop();break;
    case 'buy':if(buy(state,arg)){field();shop();toast('완성했어요!');}break;
    case 'party':party();break;
    case 'friend':if(state.bonds[arg])party(arg);break;
    case 'play':puzzle('play',null,arg);break;
    case 'take': if(state.bonds[arg]){state.companion=arg;field();toast(friends[arg][0]+' 친구와 함께 가요!');}break;
    case 'bed':
      if(!(state.progress[0]&3)){toast('초록숲에서 친구를 구한 뒤 다시 와 볼까?');break;}
      if(!state.bonds.milkku){
        state.bonds.milkku=1;state.companion='milkku';save();
        view.healAt=view.t;view.burst(0,1,.9);sound.notes([72,79,84]);
        speech('밀꾸','멍멍! 나도 같이 갈래! 방어할 때마다 힘을 북돋아 줄게.',()=>room(),'같이 가자');
      }break;
    case 'cuddle':view.burst(0,1,1.19);sound.notes([76,79]);toast('밀꾸가 꼬리를 살랑살랑 흔들어요.');break;
    case 'note':note(i);break;
    case 'replay':replay();break;
    case 'patch':
      if(!mini||mini.healed.has(i))break;
      mini.healed.add(i);targets.children[i].classList.add('patched');targets.children[i].innerHTML=ic('check');
      sound.notes([72+i*4,79+i*4]);if(mini.healed.size===3)reward(mini.n);break;
    case 'leaveCare':field();break;
    case 'turn':act(arg);break;
    case 'retreat':if(!busy)field();break;
    case 'retry':startBattle(opponent);break;
    case 'festival':festival();break;
    case 'ending':ending();break;
  }
}

document.addEventListener('pointerdown',()=>sound.unlock(),{passive:true});
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-do]');
  if(!el||el.disabled||(overlay.childElementCount&&!overlay.contains(el)))return;
  action(el.dataset.do);
});
canvas.addEventListener('pointerdown',e=>{
  if(mode!=='field'||overlay.childElementCount||!e.isPrimary)return;
  stop();touch={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  if(touch?.id!==e.pointerId)return;
  const dx=e.clientX-touch.x,dy=e.clientY-touch.y,d=Math.hypot(dx,dy);
  if(d<9){if(axis)axis=[0,0];return;}
  axis=[dx/d,dy/d];stick.hidden=false;stick.style.left=touch.x+'px';stick.style.top=touch.y+'px';
  stick.firstElementChild.style.transform=`translate(${dx/d*27}px,${dy/d*27}px)`;
});
canvas.addEventListener('pointerup',e=>{
  if(touch?.id!==e.pointerId)return;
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
  if(e.key==='Escape'){
    if(closing)action(closing);
    else if(!overlay.childElementCount){
      if(mode==='field')options();
      if(mode==='care')field();
      if(mode==='dress')action('cancelDress');
    }
    return;
  }
  if(mode!=='field'||overlay.childElementCount)return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
    e.preventDefault();path=[];pending=null;view.marker.visible=false;keys.add(e.code);
  }else if(!e.repeat){
    if(e.code==='KeyE')action('interact');
    if(e.code==='KeyM')map();
  }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{stop();if(mode==='field')save();});
window.addEventListener('pagehide',()=>{if(mode==='field')save();});
window.addEventListener('resize',()=>view?.resize());
let previous=0;
function loop(now){
  const dt=Math.min(.085,(now-previous)/1000);
  if(dt>=(settings.low?1/31:1/61)){
    previous=now;
    if(mode==='field'&&!overlay.childElementCount)movement(dt);
    view.frame(dt);
    if(mode==='field')project();
    if(mode==='care')positionPatches();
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
  view=new View(canvas,settings);title();$('#loading').hidden=true;requestAnimationFrame(loop);
}catch(error){failure();console.error(error);}
