const glyphs={
 pause:'<path d="M7 4v16m10-16v16" stroke-width="4"/>',
 disc:'<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-27 12 12)"/><ellipse cx="12" cy="12" rx="6" ry="2" transform="rotate(-27 12 12)"/><path d="M3 6h4M2 9h2"/>',
 wind:'<path d="M3 7h9a2.5 2.5 0 1 0-2.5-2.5M2 12h18a2.4 2.4 0 1 0-2.4-2.4M5 17h9a2.6 2.6 0 1 1-2.6 2.6"/>',
 moon:'<path d="M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12Z" fill="#92e2ff"/>',
 ruin:'<path d="M3 21h18M5 21V9l7-6 7 6v12M8 21v-9l4-4 4 4v9" stroke="#ffd795"/><path d="m12 12 2 3-2 3-2-3z" fill="#74e1d8"/>',
 undo:'<path d="M9 4 3 10l6 6M3 10h10c7 0 8 3 8 10"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.1"/>',
 reset:'<path d="M4 4v6h6M4 10a8 8 0 1 1 1 7"/>',
 relic:'<path d="m12 2 7 10-7 10-7-10zM12 7l3 5-3 5-3-5zM2 12h3m14 0h3" stroke="#ffd28b"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 10l5 5m0-5-5 5"/>',
 gear:'<path d="M10 2h4l.7 2.6 2 .9 2.4-1.2 2.2 3.6-1.9 1.8.3 2.4 2 1.6-1.6 3.7-2.6-.4-1.8 1.6-.2 2.7H9.3L8.6 19l-2-1.5-2.5.4-1.9-3.7L4 12.4V10L2.1 8l2.6-3.5 2.5 1 2.2-.9z"/><circle cx="12" cy="12" r="3.2"/>',
 next:'<path d="M7 4l10 8-10 8z" fill="currentColor"/>',x:'<path d="M5 5l14 14M5 19 19 5"/>',
 left:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>',
 star:'<path fill="#ffd34c" stroke="#a55b21" d="M12 2l3 6.4 7 .9-5 5 .9 7-5.9-3.1-6.3 3.1 1-7-5-5.1 7.1-.9z"/><path stroke="#fff9c7" d="m11 10 1-2"/>',
 heart:'<path fill="#ff6973" stroke="#a93945" d="M12 21C-9 8 7-1 12 7 17-1 33 8 12 21Z"/>',
 crystal:'<path fill="#82ebdc" stroke="#1b7977" d="M5 8l7-7 7 7-7 15z"/><path stroke="#218b84" d="M5 8h14m-7 0v13"/>',
 wand:'<path d="m4 21 9-9m2-10 2 4 5 .8-3.4 3.4.5 4.7-4.1-2.1-4.4 2.1.8-4.7L8 7l5-.8z" fill="#ffdf69"/>',
 shield:'<path d="M12 2l9 4v6q-1 7-9 10-8-3-9-10V6Z" fill="#83ceef"/><path d="m8 12 3 3 5-6"/>',
 heal:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="#ff7c72"/>',
 bag:'<path d="M9 6V4a3 2 0 0 1 6 0v2M4 12q0-7 8-7t8 7v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M8 21v-6h8v6M9 10h6"/>',
 map:'<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3z" fill="#ffdb8e"/><path d="M9 2v17m6-14v17"/>',
 paw:'<g fill="currentColor" stroke="none"><ellipse cx="4.3" cy="9.6" rx="2.2" ry="3.2"/><ellipse cx="9.1" cy="5.7" rx="2.2" ry="3.3"/><ellipse cx="14.9" cy="5.7" rx="2.2" ry="3.3"/><ellipse cx="19.8" cy="9.6" rx="2.2" ry="3.2"/><path d="M12 11C7 11 1 21 8 21q4-1 8 0c7 0 1-10-4-10"/></g>',
 check:'<path d="M4 12l5 5L20 6" stroke-width="3"/>',
 home:'<path d="M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9" fill="#ffd28a"/>',
 leaf:'<path d="M5 19C0 2 13 6 21 3c2 17-10 18-16 16Zm-2 3L16 9" fill="#93d458"/>',
 aim:'<path d="M3 11 21 3l-8 18-2-8z" fill="#ffca45"/>',
 music:'<path d="M8 18V5l12-3v14M8 9l12-3"/><ellipse cx="5" cy="18" rx="3" ry="2" fill="currentColor"/><ellipse cx="17" cy="16" rx="3" ry="2" fill="currentColor"/>',
 spark:'<path d="M10 3q.5 9 8 10-7.5.5-8 9-1-8.5-8-9 7-1 8-10zM19 2v6m-3-3h6" fill="#ffdb59"/>'
};
export const ic=name=>`<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">${glyphs[name]||''}</svg>`;
export const button=(action,label,cls='btn',disabled=false)=>`<button class="${cls}" data-do="${action}" ${disabled?'disabled':''}>${label}</button>`;
export const round=(action,icon,title)=>`<button class="round" data-do="${action}" aria-label="${title}" title="${title}">${ic(icon)}</button>`;
export const nameOf=(s,chapters)=>s.stage<0?'숲 마을':chapters[s.stage].name;
export class Sound {
  constructor(settings){this.s=settings;this.beat=0;}
  unlock(){
    try{
      if(!this.ctx){
        this.ctx=new (window.AudioContext||window.webkitAudioContext)();
        this.timer=setInterval(()=>this.music(),467);
      }
      if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
    }catch{}
  }
  notes(arr,volume=.085,length=.271,step=.093){
    if(!this.ctx||!this.s.sound||document.hidden)return;
    const ctx=this.ctx;
    arr.forEach((pitch,i)=>{
      const t=ctx.currentTime+i*step,osc=ctx.createOscillator(),amp=ctx.createGain();
      osc.type='sine';osc.frequency.value=440*2**((pitch-69)/12);
      amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(volume,t+.017);
      amp.gain.exponentialRampToValueAtTime(.0001,t+length);
      osc.connect(amp);amp.connect(ctx.destination);osc.start(t);osc.stop(t+length+.03);
    });
  }
  music(){
    if(this.listening||!this.s.music||!this.s.sound||document.hidden)return;
    const n=this.beat++%32;
    if(n%4===0){const root=[38,34,41,36,38,34,43,45][n/4];this.notes([root,root+7],.042,1.976,.38);}
    const mel=[62,0,69,0,65,64,0,62,60,0,65,0,67,0,0,0,62,0,69,72,70,0,69,0,67,0,65,0,64,0,61,0][n];
    if(mel)this.notes([mel],.027,1.69);
  }
}
