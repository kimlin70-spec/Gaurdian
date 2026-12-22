import {button as btn,ic,round} from './ui.mjs';
import {friends} from './rules.mjs';
import {personalities,games,levelName,noteNames,pitches,playSession,beginPlay,signal,tickPlay,settle,pat,discAim,logFor} from './bond.mjs';

const icons=['moon','star','leaf'];
const nick=id=>friends[id][0];
const ways=['왼쪽','가운데','오른쪽'];
const hint=['고리가 금빛이 되면 던지세요','별이 오는 길을 선택하세요','불이 들어온 순서를 기억하세요'];
const controls=['화면 터치 또는 스페이스','길 선택 또는 방향키','수정 선택 또는 숫자 1, 2, 3'];
const hearts=(s,id)=>{
  const lv=s.bonds[id],p=logFor(s,id).xp;
  return `<div class="trust-caption"><b>친밀도 ${lv}/5</b><span>${lv===5?'최고 단계':p+' / 100'}</span></div>
    <div class="trust-line">${Array.from({length:5},(_,j)=>`<span><i style="width:${j<lv?100:j===lv?p:0}%"></i></span>`).join('')}</div>`;
};

export function bondUI({view,hud,overlay,pop,hide,sound,save,toast,setMode,field,room,party,state}){
  let b,back,slow=false,drag=null,lastPat=-1;
  const $=sel=>hud.querySelector(sel);

  function hub(id,returnTo=back){
    const s=state();
    if(!Object.hasOwn(s.bonds,id))return;
    back=returnTo;drag=null;
    b={id,kind:-1,phase:'hub'};
    sound.listening=false;setMode('bond',b);
    drawHome();
  }
  function drawHome(){
    const {id}=b,s=state(),lv=s.bonds[id],log=logFor(s,id),[fav,,story]=personalities[id];
    const more=Object.keys(s.bonds).length>1;
    hud.innerHTML=`<div class="safe lakeside">
      <div class="topleft">${round('lakeExit','left','돌아가기')}<div class="lake-title">별빛 호숫가</div></div>
      <div class="lake-pet">
        <div class="lake-name">${more?round('lakePrev','left','이전 동물'):''}
          <div><small>${levelName[lv]}</small><strong>${nick(id)}</strong></div>
          ${more?round('lakeNext','right','다음 동물'):''}</div>
        ${btn('lakePat',ic('paw')+'쓰다듬기'+(lv<5&&log.patted!==lv?' · +10':''),'pill')}
      </div>
      <section class="lake-panel">
        <div class="trust-area">${hearts(s,id)}</div>
        <p class="lake-bio">${lv===5?story:'좋아하는 놀이에서 친밀도를 최대 25 더 얻습니다.'}</p>
        <div class="lake-choices">${games.map((g,k)=>btn('lakeGame:'+k,
          `<span class="lake-icon">${ic(g.icon)}</span>
           <span class="lake-desc"><strong>${g.name}</strong><small>${g.tag}　·　${log.best[k]?'최고 '+log.best[k]+'/'+g.total:'목표 '+g.goal+'/'+g.total}</small></span>
           ${fav===k?`<span class="preferred">${ic('heart')}선호</span>`:''}${ic('right')}`,'lake-choose'+(fav===k?' favorite':''))).join('')}</div>
        <div class="lake-footer">${lv===5?'동료 기술 대기 3턴':'친밀도 5단계에서 동료 기술 대기 1턴 단축'}</div>
      </section></div>`;
  }
  function pet(){
    if(view.t-lastPat<.38)return;
    const {id}=b;
    lastPat=b.pattedAt=view.t;
    const reward=pat(state(),id);
    if(reward.earned){save();drawHome();}
    view.burst(0,1.64,.92,4);sound.notes([69,76,81],.058,.386,.076);
    toast(personalities[id][1]+(reward.earned?'　친밀도 +'+reward.earned:''),1820);
  }
  function leave(){
    const id=b.id;b=null;drag=null;sound.listening=false;
    if(back==='room'){room();return;}
    field();party(id,back);
  }
  function switchPet(dir){
    const all=Object.keys(state().bonds);
    if(all.length>1)hub(all[(all.indexOf(b.id)+dir+all.length)%all.length]);
  }
  function prepare(k){
    if(!games[k])return;
    b=playSession(b.id,k,Math.floor(Math.random()*4294967296),slow);
    drag=null;setMode('bond',b);
    const g=games[k];
    hud.innerHTML=`<div class="safe game-header">
      <div class="topleft">${round('lakeHome','left','호숫가로')}<div class="lake-title">${nick(b.id)}　/　${g.name}</div></div>
      <div class="lake-ready"><strong>${g.total}회 중 ${g.goal}회 성공</strong>
      <p>${g.help}</p>
      <div class="actions">${btn('lakeSpeed',slow?'속도 · 천천히':'속도 · 보통','btn green')}
        ${btn('lakeStart',ic('next')+'시작','btn gold')}</div></div></div>`;
  }
  function start(){
    if(b.phase!=='ready')return;
    const {kind:k}=b,g=games[k];
    beginPlay(b);sound.listening=k===2;
    const pads=k===0?btn('lakeKey:0',ic('disc')+'원반 던지기','catch-key'):
      [0,1,2].map(j=>btn('lakeKey:'+j,`<small>${j+1}</small>${k===2?ic(icons[j])+noteNames[j]:ways[j]}`,'lake-key')).join('');
    hud.innerHTML=`<div class="safe game-header game-live" data-game="${k}">
       <div class="topleft"><div class="lake-title">${g.name}<small>${nick(b.id)} · ${b.slow?'천천히':g.tag}</small></div></div>
       <div class="lake-count"><b></b><span></span></div>
       <div class="topright">${round('lakePause','pause','일시 정지')}</div>
       <div class="lake-events" role="status"></div>
       <div class="lake-controls">
       ${k===2?`<div class="lake-bars"><div class="lake-score"></div>${btn('lakeKey:3',ic('reset')+'다시 듣기','pill')}</div>`:''}
       <div class="lake-cue" aria-live="polite"></div>
       <div class="lake-pads">${pads}</div></div></div>`;
    render();sound.notes([67,74],.064,.234);
  }
  function render(){
    const {kind:k,phase:name,result}=b,box=$('.game-live');
    if(!box)return;
    box.dataset.phase=name;
    const g=games[k];
    box.querySelector('.lake-count b').textContent=b.hits>=g.goal?'목표 달성 · '+b.hits+'회':'성공 '+b.hits+' / '+g.goal;
    box.querySelector('.lake-count span').textContent=k===2?(b.round+1)+'악장 / 3':'남은 기회 '+(g.total-b.count);
    const keys=box.querySelectorAll('.lake-pads button');
    const message=box.querySelector('.lake-cue');
    let label=hint[k];
    if(k===0){
      const good=name==='aim'&&discAim(b).catchable;
      keys[0].disabled=name!=='aim';keys[0].classList.toggle('lit',good);
      if(good)label='지금 던지세요';
      if(name==='flight')label='원반을 따라가는 중';
      if(name==='recover')label=b.count<6?'다음 위치로 이동 중':'마지막 던지기';
    }else if(k===1){
      keys.forEach((key,j)=>{key.classList.toggle('lit',b.lane===j);key.disabled=b.stun>0||name!=='run';});
      if(b.stun>0)label='가시에서 빠져나오는 중';
      if(name==='finish')label='도착';
    }else{
      const listen=name==='listen';
      keys.forEach((key,j)=>{key.disabled=name!=='answer';key.classList.toggle('lit',j===b.lit);});
      const replay=$('[data-do="lakeKey:3"]');replay.disabled=name!=='answer'||b.writes.length>0;
      label=listen?(b.lit===-1?'순서를 기억하세요':noteNames[b.lit]+'　·　'+(b.lit+1)):
        name==='answer'?'같은 순서로 연주하세요':b.round===2?'연주 완료':'다음 악장';
      $('.lake-score').innerHTML=b.tunes[b.round].map((_,i)=>{
        const w=b.writes[i];
        return `<span class="${w?(w.ok?'yes':'no'):listen&&b.index===i+1&&b.lit>=0?'playing':''}">${w?ic(icons[w.n]):i+1}</span>`;
      }).join('');
    }
    message.textContent=label;
    const msg=box.querySelector('.lake-events');
    msg.hidden=!b.feedback;msg.classList.toggle('miss',!result?.hit);
    if(b.feedback)msg.textContent=result.msg+(b.streak>1?'　'+b.streak+'연속':'');
  }
  function feedback(){
    if(b.result.hit){
      if(b.kind!==2)sound.notes([72,Math.min(88,76+b.streak)],.062,.23,.07);
      if(b.kind!==2){
        const {x,y,z}=view.bondStage.pet.root.position;
        view.burst(x,y+1.095,z,5);
      }
    }else sound.notes([46,42],.051,.159);
  }
  function input(k){
    const count=b.count;
    if(!signal(b,k))return;
    if(b.kind===2&&k<3)sound.notes([pitches[k]],.109,.54);
    else if(b.kind===0)sound.notes([59,66],.035,.233,.058);
    if(b.count!==count)feedback();
    render();
  }
  function finish(){
    const s=state(),r=settle(s,b);if(!r)return;
    sound.listening=false;save();
    const {id,kind:k,hits,longest}=b,g=games[k],up=r.level>r.before;
    const label=up?'친밀도 '+r.level+'단계 달성':hits===g.total?'완벽한 호흡':r.won?'목표 달성':'놀이 기록';
    sound.notes(r.won?[62,69,74,78,81]:[66,69],.083,.569,.11);
    hud.innerHTML='';
    const more=r.level===5?personalities[id][2]:hits?personalities[id][1]:'다음에는 시작 전에 속도를 천천히로 바꿔 보세요.';
    pop(label,`<div class="bond-result">
      <div class="lake-medal">${ic(g.icon)}<div>${nick(id)} · ${g.name}<strong>${hits} / ${g.total}</strong></div>
        <div>${r.improved?'최고 기록 갱신':'최고 '+r.best+'회'}<small>${k===0?'정중앙 '+b.perfect+'회':'최대 '+longest+'연속'}</small></div></div>
      <p>${more}</p>
      <b>${r.earned?'친밀도 +'+r.earned+(r.bonus?'　(선호 보너스 +'+r.bonus+' 포함)':''):r.level===5?'평생의 동료 · 동료 기술 대기 3턴':'친밀도 유지'}</b>
      ${hearts(s,id)}
      ${up&&r.level===5?'<p class="note">이 동물의 전투 기술 대기 시간이 4턴에서 3턴으로 줄었습니다.</p>':''}
      <div class="actions">${btn('lakeAgain',ic('reset')+'한 번 더')+btn('lakeHome','호숫가로','btn gold')}</div></div>`,'lakeHome');
  }
  function pause(){
    if(!b||['hub','ready','done'].includes(b.phase)||b.paused)return;
    b.paused=true;drag=null;
    pop('일시 정지',`<div class="manual"><p><b>${games[b.kind].name}</b>　${games[b.kind].help}</p>
      <p>${controls[b.kind]}</p><p class="note">호숫가로 돌아가면 이번 판의 기록은 저장되지 않습니다.</p></div>
      <div class="actions">${btn('lakeHome','호숫가로')+btn('lakeResume','계속하기','btn gold')}</div>`,'lakeResume');
  }
  function tick(dt){
    if(!b||b.paused||['hub','ready','done'].includes(b.phase))return;
    const {phase,lane,lit,count,feedback:msg,stun}=b;
    const litDisc=phase==='aim'&&discAim(b).catchable;
    tickPlay(b,dt);
    if(b.phase==='done'){finish();return;}
    if(b.count!==count)feedback();
    if(b.phase==='listen'&&b.lit>=0&&b.lit!==lit)sound.notes([pitches[b.lit]],.125,.578);
    if(b.phase!==phase||b.count!==count||b.lane!==lane||b.lit!==lit||!!msg!==!!b.feedback||!!stun!==!!b.stun||
       (b.phase==='aim'&&discAim(b).catchable!==litDisc))render();
  }
  function command(cmd,arg,origin){
    if(cmd==='lake'){
      if(Object.hasOwn(state().bonds,arg))hub(arg,origin);
      return;
    }
    if(!b)return;
    switch(cmd){
      case 'lakeHome':hub(b.id);break;
      case 'lakeExit':leave();break;
      case 'lakePrev':switchPet(-1);break;
      case 'lakeNext':switchPet(1);break;
      case 'lakePat':pet();break;
      case 'lakeGame':prepare(Number(arg));break;
      case 'lakeSpeed':slow=b.slow=!b.slow;$('[data-do="lakeSpeed"]').textContent=slow?'속도 · 천천히':'속도 · 보통';break;
      case 'lakeStart':start();break;
      case 'lakeKey':input(Number(arg));break;
      case 'lakePause':pause();break;
      case 'lakeResume':hide();b.paused=false;break;
      case 'lakeAgain':prepare(b.kind);break;
    }
  }
  function key(e){
    if(e.repeat||overlay.childElementCount||!b)return;
    const v=e.code,d=['Digit1','Digit2','Digit3'].indexOf(v);
    const dir=['ArrowLeft','KeyA'].includes(v)?-1:['ArrowRight','KeyD'].includes(v)?1:0;
    if(v==='Escape'){if(b.phase==='hub')leave();else if(b.phase==='ready')hub(b.id);else pause();return;}
    if(v==='Space')e.preventDefault();
    if(b.phase==='hub'){
      if(dir)switchPet(dir);else if(d>=0)prepare(d);else if(v==='Space')pet();
    }else if(b.phase==='ready'){if(v==='Space')start();}
    else if(v==='KeyP')pause();
    else if(b.kind===0&&v==='Space')input(0);
    else if(b.kind===1&&dir)input(Math.max(0,Math.min(2,b.lane+dir)));
    else if(b.kind===2&&v==='KeyR')input(3);
    else if(b.kind!==0&&d>=0)input(d);
  }
  function pointer(e){
    if(!e.isPrimary||!b||overlay.childElementCount)return;
    const {clientX:x,clientY:y}=e;
    if(e.type==='pointerdown'){
      drag={x,y};view.canvas.setPointerCapture(e.pointerId);
      if(b.phase==='aim')input(0);
      if(b.phase==='hub'){
        const [u,v]=view.screen(0,1.14,0);
        const radius=Math.abs(view.screen(1.4,1.14,0)[0]-u);
        if(Math.hypot(x-u,y-v)<radius)pet();
      }
    }else if(e.type==='pointerup'&&drag){
      if(b.phase==='run'){
        const mid=view.screen(0,0,1.92)[0],gap=view.screen(2.2,0,1.92)[0]-mid;
        const lane=Math.abs(x-drag.x)>28?b.lane+Math.sign(x-drag.x):Math.round((x-mid)/gap)+1;
        input(Math.min(2,Math.max(0,lane)));
      }
      if(b.phase==='answer'){
        const j=[-1,0,1].findIndex(i=>{
          const [u,v]=view.screen(i*2.574,1,1.291);
          return Math.hypot(x-u,y-v)<Math.max(24,Math.abs(view.screen(i*2.574+1,1,1.291)[0]-u));
        });
        if(j>=0)input(j);
      }
      drag=null;
    }else if(e.type==='pointercancel')drag=null;
  }
  return {command,tick,key,pointer,pause};
}
