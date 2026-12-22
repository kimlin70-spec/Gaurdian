import {group,heroine,pack,oval,rock,box,tube,ring,gem,star,branch} from './models.mjs';
import {random} from './scenery.mjs';
import {catchTrack} from './bond.mjs';

const pi=Math.PI,turn=2*pi;
const brass='#d8a960',navy='#172838',cyan='!#72ffde',amber='!#ffcf78';
const colors=['!#7ce7fe','!#ffd278','!#b8f690'];
const clamp=f=>Math.min(1,Math.max(0,f));
const smooth=f=>clamp(f)**2*(3-2*clamp(f));
function pine(g,x,z,h,k){
  const a=group(g,x,-.23,z);a.scale.setScalar(h);
  tube(a,'#433239',0,.25,0,.034,.067,.57,7);
  for(let j=0;j<4;j++){
    const color=[['#132e3a','#19444c','#26625b','#47866d'],['#17283e','#254056','#386273','#54897d']][k%2][j];
    const r=.271-j*.04;
    tube(a,color,0,.393+.16*j,0,.006,r,.442-j*.026,8).rotation.y=k*.87+j;
  }
}
function lamp(g,x,z,h){
  const o=group(g,x,0,z);
  tube(o,navy,0,h*.37,0,.093,.16,h*.82,6);
  tube(o,brass,0,h*.77,0,.225,.16,.115,6);
  tube(o,'!#ffe798',0,h*.77+.236,0,.144,.157,.381,6);
  for(let i=0;i<4;i++)box(o,navy,Math.sin(i*pi/2)*.163,h*.77+.238,Math.cos(i*pi/2)*.163,.021,.421,.024);
  tube(o,navy,0,h*.77+.499,0,.027,.267,.217,6);
  gem(o,brass,0,h*.77+.646,0,.038,.084);
}
function lake(g,run){
  const rd=random(937);
  const end=run?-23:-10;
  oval(g,'!#fff1c3',-2.45,4.14,end-3,1.62,1.62,.22);
  ring(g,'!#fed58f',-2.45,4.14,end-3,1.84,.017);
  box(g,'#206176',0,-.41,0,84,.446,71);
  for(let i=0;i<98;i++){
    const z=rd()*(end+1)-1,x=(rd()-.5)*33;
    box(g,rd()>.8?'!#ffcd8b':'#4b99a1',x,-.172,z,.28+rd()*.98,.016,.036);
  }
  for(let i=0;i<22;i++){
    const x=i*2.4-26;
    rock(g,'#384567',x,-.142,end-rd()*5-6,4.22,rd()*5+1.89,2.18,i);
    if(x< -6||x>1){
      rock(g,'#132f40',x,-.36,end-.8,2.15,.543,1.47,i);
      pine(g,x,end-.8,2+rd()*3,i);
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<(run?36:24);i++){
      const z=end+rd()*(6-end),x=side*((run?5.6:6.2)+rd()*5.9);
      rock(g,'#1c4147',x,-.23,z,1.76,.23+rd()*.666,1.8,i);
      pine(g,x,z,2.2+rd()*4,i);
    }
    for(let j=0;j<41;j++){
      const z=rd()*(end-3)+4,x=side*((run?3.95:5.61)+rd()*1.63);
      rock(g,j%2?'#334955':'#213745',x,-.01,z,.57,.126+rd()*.665,.57,j);
      if(j%4===0)gem(g,'#53b3ba',x,.319,z,.178,.21+rd()*.615).rotation.z=rd()-.54;
    }
  }
  if(run)return;
  const base=tube(g,'#264953',0,-.256,0,7.284,7.6,.48,36);base.scale.z*=.725;
  for(let i=0;i<62;i++){
    const a=i*2.4,x=6.448*Math.sin(a),z=4.58*Math.cos(a);
    if(z>3.62&&Math.abs(x)<2.42)continue;
    const r=rd()*.42+.129;
    rock(g,i%2?'#27505a':'#377d73',x,.018,z,r*1.46,r,r*1.16,a);
    if(i%3===0)gem(g,i%2?cyan:amber,x,.488,z,.057,.166);
  }
  for(const side of [-1,1]){
    lamp(g,side*4.589,-2.407,1.232);
    lamp(g,side*4.374,2.179,.766);
    lamp(g,side*2.635,-3.66,.74);
  }
}
function platform(g,r,color,base='#33475d'){
  tube(g,navy,0,-.046,0,r,r+.152,.136,48);
  tube(g,base,0,.039,0,r*.943,r*.97,.072,48);
  for(const f of [.796,.925,.973])ring(g,f===.925?color:brass,0,.078,0,r*f,.015,pi/2);
  for(let i=0;i<32;i++){
    const a=i*pi/16;
    box(g,i%4?brass:color,r*.858*Math.sin(a),.079,r*.858*Math.cos(a),i%4?.036:.081,.013,r*(i%4?.032:.109),a);
  }
}
function trail(g){
  box(g,'#25394c',0,-.174,-9,7.414,.416,31);
  for(const x of [-3.46,-1.107,1.107,3.46]){
    box(g,Math.abs(x)>3?brass:'#72a8ac',x,.047,-9,.055,.018,31);
    if(Math.abs(x)>3)box(g,navy,x,.107,-9,.215,.176,31);
  }
  for(const side of [-1,1]){
    for(let j=0;j<7;j++)lamp(g,side*3.54,3.4-j*4,.91);
    for(let i=0;i<3;i++){
      const x=side*3.72,z=-5-i*7;
      box(g,brass,x,2,z,.066,4.16,.066);
      gem(g,amber,x,4.162,z,.102,.153);
      box(g,'#1a7979',x+side*.396,3.03,z,.695,1.87,.041);
      gem(g,'#e8b56b',x+side*.396,3.19,z+.036,.166,.381);
    }
  }
  for(let i=0;i<7;i++){
    const z=-17.3+i*.17;
    ring(g,i%2?brass:'#416771',0,.07,z,3.59,.099);
  }
  ring(g,cyan,0,.07,-16.17,3.55,.041);
  for(let i=0;i<3;i++)ring(g,i===1?amber:'#9f9172',(i-1)*2.2,.078,1.92,.765,.033,pi/2);
}
function arc(g,color,r){
  for(let j=0;j<14;j++){
    const a=j*pi/7;
    gem(g,j%2?brass:color,Math.sin(a)*r,Math.cos(a)*r,0,j%2?.033:.057,.123).rotation.z=-a;
  }
  ring(g,brass,0,0,0,r,.018);ring(g,color,0,0,0,r*.893,.011);
}

export class BondStage{
  constructor(view,b,s){
    this.b=b;
    const root=view.stage,g=group(root),k=b.kind;
    this.pet=view.addPet(b.id,0,0);
    this.pet.root.scale.setScalar(k===1?1.05:k===0?1.236:1.34);
    if(s.bonds[b.id]===5){
      const pin=group(this.pet.body,.301,.522,.326);
      gem(pin,brass,0,0,0,.094,.139);
      gem(pin,amber,0,0,.051,.056,.081);pack(pin);
    }
    lake(g,k===1);
    if(k===-1){
      platform(g,2.06,cyan);
      this.halo=group(root,0,1.393,-.826);arc(this.halo,amber,1.74);pack(this.halo);
      for(const sign of [-1,1]){
        lamp(g,sign*2.17,-.81,1.122);
        for(let i=0;i<7;i++)rock(g,i%2?'#25535a':'#267360',sign*(2.117+i*.232),.132,1.619+Math.sin(i)*.607,.457,.24+i*.05,.374,i);
      }
    }
    if(k===0){
      this.hero=heroine(root,s.look,0,true);
      this.hero.root.position.set(-2.64,.018,2.66);
      this.hero.root.scale.setScalar(.767);
      this.disc=group(root);
      tube(this.disc,'#b0612a',0,0,0,.368,.387,.093,24);
      tube(this.disc,amber,0,.048,0,.352,.368,.036,24);
      ring(this.disc,'!#fff8bc',0,.085,0,.269,.016,pi/2);
      star(this.disc,'#814429',0,.076,0,.212).rotation.x=-pi/2;
      pack(this.disc);
      for(let n=0;n<2;n++)box(g,brass,0,.024,-1.85+n*1.96,8.3,.033,.036);
      for(let n=0;n<17;n++)box(g,'#7f9595',n*.5-4,.024,.155,.031,.033,n%2?.13:.296);
      this.pad=group(root);platform(this.pad,1,cyan);pack(this.pad);
      this.guides=[cyan,amber].map(col=>{
        const o=group(root);ring(o,col,0,0,0,.866,.057,pi/2);
        for(const sign of [-1,1])gem(o,col,sign*.919,.17,0,.068,.179);
        return pack(o);
      });
    }
    if(k===1){
      trail(g);
      this.posts=b.gates.map(({star:lane,thorn})=>{
        const o=group(root),x=(lane-1)*2.2,z=(thorn-1)*2.2;
        ring(o,amber,x,.963,0,.698,.026);
        star(o,'!#ffd263',x,.946,0,.554);star(o,'!#fffce0',x,.949,.091,.294);
        ring(o,amber,x,.071,0,.664,.024,pi/2);
        for(let j=-2;j<=2;j++){
          gem(o,'#64216f',z+j*.293,.665,0,.248,.952-Math.abs(j)*.155).rotation.z=-j*.115;
          gem(o,'!#ff6a97',z+j*.293,.881,.156,.071,.36-Math.abs(j)*.081);
        }
        ring(o,'!#ed577e',z,.072,0,.832,.039,pi/2);
        return pack(o);
      });
      this.streaks=Array.from({length:14},()=>{
        const o=group(root);
        box(o,'#456577',0,.044,0,6.847,.013,.031);
        for(const x of [-3.211,3.211])box(o,cyan,x,.065,0,.047,.021,.337);
        return pack(o);
      });
      this.marker=group(root);
      ring(this.marker,cyan,0,0,0,.929,.052,pi/2);pack(this.marker);
    }
    if(k===2){
      const base=group(g,0,0,-1.417);platform(base,1.255,amber);
      this.stones=colors.map((c,i)=>{
        const x=(i-1)*2.574,z=1.291;
        const foot=group(g,x,0,z);platform(foot,.912,c);
        const o=group(root,x,.947,z),shine=group(root,x,.957,z);
        gem(o,['#3183ad','#c8832b','#60aa5c'][i],0,0,0,.398,.818);
        gem(o,c,0,0,.283,.167,.369);
        ring(o,brass,0,0,0,.619,.022,-.684);
        arc(shine,c,.979);
        for(let j=0;j<9;j++){
          const a=turn*j/9;
          gem(shine,c,Math.cos(a)*.649,Math.sin(a)*.622,0,.05,.144);
        }
        return {o:pack(o),shine:pack(shine)};
      });
    }
    pack(g);
  }
  frame(view,t,slow){
    const {b,pet}=this,{camera:cam}=view;
    const a=cam.aspect,k=b.kind,wide=a>=1.07,now=b.time||0;
    let walk=0,jump=0;
    cam.fov=39;
    let dist=Math.max(11.61,12.6/a);
    cam.position.set(0,.499*dist+.4,dist*.866);
    cam.lookAt(0,.48,-.18);
    view.scene.fog.near=dist+3.78;view.scene.fog.far=dist+34;
    view.magicLight.position.set(0,3.198,1.6);
    view.magicLight.intensity=2.971;
    if(k===-1){
      const side=wide?Math.min(a,2.8)*1.308:0;
      dist=wide?8.94:Math.max(12.94,6.1/a);
      const y=wide?1.05:1.156-.167*dist;
      cam.position.set(side,y+dist*.205,dist*.979);
      cam.lookAt(side,y,0);
      const pct=clamp((t-(b.pattedAt??-10))/.89);
      jump=Math.sin(pct*pi);
      pet.root.position.set(0,.104,.016);
      pet.root.rotation.y=.137+Math.sin(t*.8)*.185*slow;
      pet.root.scale.setScalar(1.558);
      this.halo.rotation.z=t*.094*slow;
      view.scene.fog.near=dist+1;view.scene.fog.far=dist+28;
      view.magicLight.intensity=4.85+jump*3;
    }
    if(k===0){
      const aim=catchTrack(b),flight=b.phase==='flight',recovery=b.phase==='recover';
      const f=flight?clamp(b.t/.59):recovery?1:0;
      const x=aim.target+(recovery?(b.spots[b.count]??aim.target)-aim.target:0)*smooth((b.t-.31)/.62);
      this.pad.position.set(x,.01,-.921);
      this.guides.forEach((o,i)=>{
        o.position.set(aim.x,.15,-.921);
        o.visible=(b.phase==='aim'||b.phase==='ready')&&i===Number(!!aim.catchable);
      });
      const caught=aim.catchable&&f>0;
      const hop=caught?(flight?smooth((f-.5)*2):1-smooth(b.t/.342)):0;
      const reach=caught?(aim.x-aim.target)*hop*.671:0;
      pet.root.position.set(x+reach,.089+hop*.512,-.921);
      pet.root.rotation.y=Math.atan2(-2.64-x,3.59);
      walk=recovery&&b.t>.33&&b.count<6?1:0;
      this.hero.root.rotation.y=Math.atan2(aim.x+2.64,-3.58);
      this.hero.update(t,0,flight?Math.sin(pi*Math.min(1,b.t/.43)):0);
      this.disc.visible=!recovery||b.t<.299;
      const height=caught?1.193+hop*.219:.132;
      this.disc.position.set(-2.96+(aim.x+2.96)*f,.935*(1-f)+height*f+6.513*f*(1-f),2.529-3.142*f);
      this.disc.rotation.set(.172,now*14,.184);
    }
    if(k===1){
      dist=Math.max(12.776,11.667/a);
      cam.position.set(0,dist*.471+1,dist*.856);
      cam.lookAt(0,.57,-.62);
      view.scene.fog.near=dist+2;view.scene.fog.far=dist+23;
      this.posts.forEach((o,i)=>{
        const gap=b.gates[i].at-now;
        o.visible=gap>=0&&gap<3.923;
        if(o.visible)o.position.z=1.92-gap*5.5;
      });
      this.streaks.forEach((o,i)=>o.position.z=(now*5.5+i*2)%28-23);
      this.marker.position.set((b.lane-1)*2.2,.093,1.92);
      pet.root.position.set((b.x-1)*2.2,.104,1.92);pet.root.rotation.y=pi+(b.x-b.lane)*.248;
      pet.root.rotation.z=b.stun>0?Math.sin(b.stun*15)*.165:0;
      jump=b.feedback&&b.result?.hit?Math.sin(pi*b.feedback/.7):0;
      walk=b.phase==='run'&&!b.stun?.94:0;
      view.magicLight.position.set(pet.root.position.x,3.42,2.21);
    }
    if(k===2){
      pet.root.position.set(0,.103,-1.417);
      pet.root.rotation.y=b.lit<0?0:(b.lit-1)*.591;
      jump=b.flash>0?Math.sin(b.flash*pi/.45):0;
      this.stones.forEach(({o,shine},i)=>{
        const lit=b.lit===i;
        o.position.y=.95+(lit?.406:.067*Math.sin(t*2.09+i)*slow);
        o.scale.setScalar(lit?1.221:1);shine.visible=lit;
        shine.position.y=o.position.y;shine.rotation.z=t*2*slow;
        if(lit){view.magicLight.position.set(o.position.x,2.7,1.8);view.magicLight.intensity=7;}
      });
    }
    pet.update(b.paused?b.time:t,walk);
    pet.body.position.y+=jump*.196;
    pet.head.rotation.z+=jump*.185;
    if(k===-1)pet.head.rotation.y+=Math.sin(t*.91)*.17*slow;
  }
}
