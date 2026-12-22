import {ic,round,button as btn} from './ui.mjs';
import {ruins,landing,neighbour,backStep,startVault,vaultStep,vaultHint,claimVault} from './vaults.mjs';
import {relics} from './combat.mjs';

const names=['위','오른쪽','아래','왼쪽','대기'];
const texts=[
  '낡은 돌문 안쪽에 성벽보다 오래된 숲의 문양이 남아 있다.',
  '기억을 얼려 보관하던 곳이다. 얼음 속에서 아직 종소리가 울린다.',
  '썰물 때만 드러나는 정원이다. 누군가 왕의 명령을 돌에 새겨 두었다.',
  '용의 불이 꺼진 뒤에도 대장간은 스스로 숨을 쉬며 달아오른다.',
  '같은 방 안에 다른 시간이 흐른다. 두 거울 사이에 왕의 마지막 기록이 있다.'
];
const discoveries=[
  '“첫 성벽을 세운 그해 겨울, 숲은 우리에게 온기를 빌려 주었다.”',
  '“봄이 오면 되돌리겠다는 약속을 기록했다. 이 종이 울릴 때마다 한 해가 지난다.”',
  '“성안의 아이들이 오늘 처음 눈을 보았다. 나는 봄이 왔다는 보고서를 불태웠다.”',
  '“용은 제단으로 힘을 되돌리는 팔찌를 만들었다. 왕은 그 설계도를 두 조각으로 나눴다.”',
  '“거울에 비친 그 아이가 내 이름을 물었다. 답하지 못했다. 내가 잊은 첫 번째 이름이었다.”'
];
const stats=(v,s)=>`<div class="briefstats"><span>제한 <b>${v.limit}턴</b></span><span>금빛 문장 <b>${v.goal}턴</b></span><span>최고 <b>${s.vaultBest[v.m.i]?s.vaultBest[v.m.i]+'턴':'—'}</b></span></div>`;
export function expedition({view,hud,targets,sound,pop,toast,save,field,setMode,state}){
  let v;
  function help(inside=false){
    const s=state(),i=s.stage,stage=ruins[i];
    if(!inside)v=startVault(i);
    const [name,desc]=relics[i+1];
    pop(stage.name,`<div class="manual">
      <p class="flavor">${texts[i]}</p>
      <p><b>목표</b>　금빛 수정 ${v.m.gems.length}개를 모두 모아 아치문으로 탈출하세요. 청록색 테두리 칸을 누르거나 화면을 쓸어 한 칸씩 이동합니다.</p>
      <p><b>위험</b>　붉은 ×에는 진입할 수 없습니다. 이동하거나 대기하면 파수꾼과 위험 지대도 한 턴 움직입니다.</p>
      ${i?`<p><b>지형</b>　${stage.hint}</p>`:''}
      ${stats(v,s)}
      <p class="note">힌트 없이 최단 경로로 탈출하면 금빛 문장을 얻습니다.</p>
      <p><b>${ic('relic')} ${name}</b>　${desc}</p></div>
      <div class="actions">${btn(inside?'close':'enter',inside?'계속하기':s.vaultBest[i]?'기록 도전':'유적 진입','btn gold')}</div>`);
  }
  function enter(){
    v=startVault(state().stage);
    setMode('vault',v);
    paint();
  }
  function paint(hint=-1){
    const {m,t,mask,limit}=v;
    const gems=m.gems.filter((_,j)=>mask&(1<<j)).length;
    const possible=names.map((_,d)=>t<limit&&landing(m,v,d));
    const message=hint>=0?(hint===4?'이번에는 한 턴 대기하세요.':names[hint]+' 방향의 금색 칸으로 이동하세요.'):
      t>=limit?'제한 턴이 끝났습니다. 되돌리거나 재시작하세요.':
      !possible.some(Boolean)?'길이 막혔습니다. 한 수 되돌리세요.':
      mask===m.full?'문이 열렸습니다. 빛나는 아치문으로 이동하세요.':
      v.at===m.end?'수정을 모두 모으면 문이 열립니다.':
      t<2&&m.i?ruins[m.i].hint:'금빛 수정을 모두 모아 아치문으로 탈출하세요.';
    hud.innerHTML=`<div class="safe expedition">
      <div class="topleft"><div class="vaultname"><small>RUINS　/　0${m.i+1}</small><strong>${ruins[m.i].name}</strong></div></div>
      <div class="topright">${round('vaultHelp','help','유적 공략')+round('leaveVault','x','유적에서 나가기')}</div>
      <div class="vaultstats"><span>${ic('relic')} 수정 <b>${gems}/${m.gems.length}</b></span><span>남은 턴 <b>${limit-t}</b></span>
        <span>${v.hinted?'힌트 사용':`${ic('star')} ${t}/${v.goal}턴`}</span></div>
      <div class="vaultbar">
        <p aria-live="polite">${message}</p>
        <div class="actions">${btn('prev',ic('undo')+'한 수 전','pill',!t)+btn('step:4','대기','pill '+(hint===4?'gold':'green'),!possible[4])+btn('via','힌트','pill',t>=limit)+btn('resetVault',ic('reset')+'재시작','pill')}</div>
      </div></div>`;
    targets.innerHTML=possible.slice(0,4).map((ok,d)=>ok?`<button class="footstep ${d===hint?'lit':''}" aria-label="${names[d]} 이동" data-do="step:${d}"><span style="transform:rotate(${d*90-90}deg)">${ic('right')}</span></button>`:'').join('');
    project();
  }
  function project(){
    if(!view.vault)return;
    for(const el of targets.children){
      const d=Number(el.dataset.do.split(':')[1]),k=neighbour(v.m,v.at,d);
      const [x,z]=view.vault.coords[k],[a,b]=view.screen(x,.12,z);
      const size=view.screen(x+1.34,.12,z)[0]-a;
      Object.assign(el.style,{width:size+'px',height:size*.84+'px',left:a+'px',top:b+'px'});
    }
  }
  function clear(){
    const s=state(),i=v.m.i;
    const {first,prize,improved,gold}=claimVault(s,v);
    save();
    targets.innerHTML='';hud.innerHTML='';
    const [x,z]=view.vault.coords[v.at];view.burst(x,.436,z);
    sound.notes([62,69,74,76,81,86],.063,.76,.11);
    const finished=v;
    setTimeout(()=>{
      if(v!==finished||!view.vault)return;
      pop(ruins[i].name+' · 돌파',`<div class="ranking"><strong>${v.t}턴</strong>
      <div>${gold?'금빛 문장':improved?'최고 기록':'탈출 성공'}<small>${prize?ic('star')+' +'+prize:'추가 보상 없음'}　·　금빛 문장 ${ruins.filter((_,j)=>s.crowns&(1<<j)).length}/5</small></div></div>
      <p class="flavor">${discoveries[i]}</p>
      <p class="summary">${ic('relic')} ${relics[i+1][0]}　${first?'획득':''}${s.relic===i+1?' · 장착 중':''}</p>
      <p>${relics[i+1][1]}</p>
      <div class="actions">${btn('enter','다시 도전')+(s.relic!==i+1?btn('equipExit','장착 후 복귀','btn green'):'')+btn('outside','필드로','btn gold')}</div>`,null);
    },410);
  }
  function move(d){
    if(!v||v.won)return;
    const prev=v.mask;
    if(!vaultStep(v,d)){toast('이동할 수 없습니다. 청록색 칸을 선택하세요.',1120);return;}
    view.vault.update(view.t,d);
    if(v.won){clear();return;}
    if(v.mask!==prev)sound.notes([69,76,81],.084,.46);
    else sound.notes([d===4?50:59],.043,.17);
    paint();
  }
  function action(cmd,i){
    if(cmd==='enter'){enter();return;}
    if(cmd==='outside'||cmd==='equipExit'){
      if(cmd==='equipExit'&&v.won)state().relic=v.m.i+1;
      v=null;field();return;
    }
    if(!v||v.won)return;
    switch(cmd){
      case 'step':move(i);break;
      case 'prev':if(backStep(v)){view.vault.update(view.t);paint();}break;
      case 'via':{
        const hint=vaultHint(v);
        if(hint<0){toast('남은 턴으로는 탈출할 수 없습니다. 한 수 전으로 돌아가세요.');break;}
        view.vault.update(view.t,-1,hint);paint(hint);break;
      }
      case 'vaultHelp':help(true);break;
      case 'leaveVault':
      case 'resetVault':{
        const reset=cmd==='resetVault';
        pop(reset?'유적을 다시 시작할까요?':'유적에서 나갈까요?',`<p>이번 도전의 이동 기록만 사라집니다. 기존 최고 기록은 유지됩니다.</p>
          <div class="actions">${btn('close','계속하기')+btn(reset?'enter':'outside',reset?'재시작':'나가기','btn gold')}</div>`);
        break;
      }
    }
  }
  return {help,action,move,project};
}
