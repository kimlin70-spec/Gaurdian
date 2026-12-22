import {group,pack,disposeModel,box,tube,gem,ring,branch,rock,oval} from './models.mjs';
import {ruins,directions,threat,neighbour,landing} from './vaults.mjs';
import {random} from './scenery.mjs';

const scale=1.48,pi=Math.PI;
const gold='#dba357',metal='#203045',stone='#485678';
const colors=[
  ['#446064','#688387','#276c59','#12394a'],
  ['#3e5f87','#618ab3','#8cd8f7','#173659'],
  ['#5a567c','#796f98','#5941ac','#282044'],
  ['#704847','#945851','#f16332','#381a26'],
  ['#4f4b79','#776c95','#6940ab','#1d1a3f']
];
export const roomColor=i=>colors[i][3];

// Segmented keystone arch with inlaid brass and a luminous rotating seal.
export function arch(g,color,open=true){
  const line=open?'!'+color:'#77929f';
  for(const sign of [-1,1]){
    const x=sign*.76;
    box(g,metal,x,.16,0,.56,.32,.76);
    box(g,gold,x,.35,0,.48,.07,.64);
    box(g,stone,x,.84,0,.39,.96,.54);
    box(g,line,x,.86,.274,.047,.79,.026);
    box(g,gold,x,1.36,0,.49,.12,.66);
    gem(g,line,x,.54,.33,.083,.146);
  }
  for(let j=0;j<11;j++){
    const a=(j+.5)*pi/11,x=Math.cos(a)*.76,y=Math.sin(a)*.76+1.415;
    box(g,j===5?gold:j%2?'#566784':'#3c506b',x,y,0,j===5?.53:.39,.221,.565,0,a);
    box(g,line,x,y,.291,.043,.15,.033,0,a);
  }
  const seal=group(g,0,1.091,.02);
  ring(seal,line,0,0,0,.518,.024);
  ring(seal,gold,0,0,0,.423,.012);
  for(let i=0;i<8;i++){
    const a=i*pi/4;
    gem(seal,i%2?line:gold,Math.cos(a)*.514,Math.sin(a)*.514,0,.056,.095).rotation.z=a-pi/2;
  }
  gem(seal,line,0,0,0,.2,.422);
  gem(seal,'!#fff7c9',0,0,.13,.076,.217);
  return seal;
}
function column(g,x,z,h,tint,lit){
  const base=group(g,x,-4.1,z);
  const height=h+4.1;
  tube(base,metal,0,height/2,0,.422,.557,height,8);
  for(const delta of [.24,.62,1.82]){
    tube(base,delta===.62?gold:stone,0,height-delta,0,.56,.56,.118,8);
  }
  box(base,stone,0,height,0,.99,.242,.99,pi/4);
  if(!lit)return;
  tube(base,gold,0,height+.146,0,.511,.377,.212,8);
  gem(base,'!'+tint,0,height+.743,0,.231,.571);
  ring(base,'!'+tint,0,height+.47,0,.39,.016,pi/2);
}
function tile(g,m,k,x,z,rd,p){
  const mark=m.cells[k],frost=mark==='~',tide=mark==='a'||mark==='b';
  const edge=scale-.039;
  box(g,metal,x,-.446,z,edge,.717,edge);
  box(g,p[0],x,-.147,z,edge,.204,edge);
  box(g,frost?'#54bee2':tide?'#1a5e89':(k+Math.floor(k/m.w))%3?p[1]:p[0],x,-.031,z,edge-.046,.089,edge-.046);
  for(const sign of [-1,1]){
    box(g,p[0],x+sign*.589,.017,z,.021,.009,1.202);
    box(g,p[0],x,.017,z+sign*.589,1.202,.009,.021);
    for(const dz of [-.58,.58])box(g,gold,x+sign*.58,.032,z+dz,.05,.024,.05,pi/4);
  }
  if(frost){
    for(let j=0;j<3;j++)box(g,'!#b5f8ff',x+j*.248-.248,.031,z,.045,.024,j===1?1.031:.657,.64);
  }else if(tide){
    for(let j=-1;j<=1;j++){
      const xx=x+j*.278;
      branch(g,'!#6ce0fb',[xx-.14,.044,z+.11],[xx,.044,z-.12],.034);
      branch(g,'!#6ce0fb',[xx,.044,z-.12],[xx+.14,.044,z+.11],.034);
    }
  }else if(mark==='O'){
    for(let j=1;j<=3;j++)ring(g,'!#ca85ff',x,j*.124,z,.57-j*.074,.035,pi/2);
    gem(g,'!#faabff',x,.244,z,.125,.196);
  }else if(mark==='*'){
    tube(g,metal,x,.08,z,.324,.455,.156,8);
    ring(g,'!#f0bd5a',x,.12,z,.416,.038,pi/2);
  }else if(mark==='S'){
    ring(g,'!#8cddff',x,.032,z,.39,.031,pi/2);
  }else if(mark!== 'E'){
    for(let j=0;j<3;j++)box(g,'#abbebc',x+(rd()-.5)*.951,.022,z+(rd()-.5)*.953,.027,.009,.03+rd()*.06,rd()*pi);
  }
  for(let d=0;d<4;d++)if(neighbour(m,k,d)<0){
    const [dx,dz]=directions[d],a=x+dx*.705,b=z+dz*.705;
    box(g,metal,a,.048,b,dx?.066:1.47,.095,dz?.066:1.47);
    box(g,gold,a,.101,b,dx?.048:.984,.015,dz?.048:.984);
    if(rd()<.52)for(let j=0;j<4;j++){
      const tx=a+(dx?0:rd()-.5),tz=b+(dz?0:rd()-.5);
      rock(g,p[2],tx,-.122,tz,.137,.217+rd()*.234,.171,j);
    }
  }
}
function guard(root){
  const g=group(root);
  for(let i=0;i<4;i++){
    const a=i*pi/2;
    gem(g,'#441f46',Math.sin(a)*.331,0,Math.cos(a)*.331,.168,.363);
    gem(g,'!#ff6470',Math.sin(a)*.435,.027,Math.cos(a)*.435,.067,.123);
  }
  gem(g,'#351832',0,.142,0,.443,.593);
  gem(g,'!#ff6a62',0,.37,0,.204,.368);
  for(const s of [-1,1])branch(g,gold,[s*.194,.25,0],[s*.478,.65,.09],.088,.017);
  ring(g,'!#ff8470',0,-.237,0,.385,.019,pi/2);
  return pack(g);
}
function background(g,m,p,tint,rd){
  const wx=m.w*scale/2,wz=m.h*scale/2;
  box(g,p[3],0,-3.989,0,110,.81,110);
  for(let j=0;j<116;j++){
    const x=rd()*36-18,z=rd()*30-15;
    if(Math.abs(x)<wx+.04&&Math.abs(z)<wz+.04)continue;
    const size=.087+rd()*.949;
    rock(g,j%3?p[3]:p[0],x,-3.14,z,size*1.23,size*1.82,size,j);
    if(j%3===0)gem(g,p[2],x+.42,-2.19,z,size*.336,size*1.225);
  }
  for(const sign of [-1,1]){
    for(let j=-1;j<=1;j++){
      column(g,sign*(wx+1.05),j*(wz-.621),j<0?1.9:j===0?.33:-.87,tint,j<=0);
      column(g,j*wx*.83,sign*(wz+1.43),sign<0?.067:-2.74,tint,sign<0&&j!==0);
    }
    for(let j=0;j<21;j++){
      const z=rd()*(wz*2+2)-wz,x=(wx+1.785+rd()*3.71)*sign;
      const height=rd()*3.351;
      rock(g,p[3],x,-2.37,z,.695,height+1.58,.871,j);
      if(m.i===0||m.i===2){
        rock(g,p[2],x,-.89+height,z,.643,.694,.759,j);
        for(let a=0;a<3;a++)rock(g,p[2],x-.297*sign,-1.6+height-a*.42,z,.246,.446,.219);
      }else gem(g,p[2],x,-.86+height,z,.376,1.241);
    }
  }
  for(let j=0;j<4;j++)ring(g,'!'+tint,0,-3.546+j*.016,0,2.98+2.226*j,.018,pi/2);
}
function markX(g,x,z,fire){
  const hue=fire?'!#ff984d':'!#ff6977';
  box(g,fire?'#9d3d24':'#9f3452',x,.043,z,1.309,.031,1.309);
  for(const s of [-1,1]){
    box(g,hue,x,.081,z,.093,.043,.878,s*pi/4);
    box(g,hue,x+s*.637,.076,z,.037,.048,1.29);
    box(g,hue,x,.076,z+s*.637,1.29,.048,.037);
    if(fire)gem(g,'!#ffaf4f',x+s*.453,.185,z-.456,.074,.221);
  }
}
export class VaultScene{
  constructor(root,v,hero,time){
    this.root=root;this.v=v;this.hero=hero;
    const {m}=v,p=colors[m.i],rd=random(1234+m.i),tint=ruins[m.i].color;
    const g=group(root);
    this.coords=Array.from(m.cells,(c,k)=>[(k%m.w-(m.w-1)*.5)*scale,(Math.floor(k/m.w)-(m.h-1)*.5)*scale]);
    background(g,m,p,tint,rd);
    for(const [k,[x,z]] of this.coords.entries()){
      if(m.cells[k]!=='#')tile(g,m,k,x,z,rd,p);
      else if(rd()>.35){
        rock(g,p[0],x,-2.653,z,.611,1.43,.56,k);
        gem(g,p[2],x,-1.722,z,.4,.822);
      }
    }
    const [ex,ez]=this.coords[m.end];
    this.door=group(root,ex,.045,ez-.407);
    this.door.scale.setScalar(.65);
    arch(this.door,tint,false);
    pack(this.door);
    this.exit=group(root,ex,.045,ez-.407);
    this.exit.scale.setScalar(.65);
    arch(this.exit,tint,true);
    pack(this.exit);
    this.prizes=m.gems.map(k=>{
      const [x,z]=this.coords[k],o=group(root,x,.625,z);
      gem(o,'!#ffbd3e',0,0,0,.31,.541);
      gem(o,'!#fffacd',0,.033,0,.227,.627);
      ring(o,'!#fff4a3',0,0,0,.408,.027,.64);
      return pack(o);
    });
    this.sentries=m.patrols.map(()=>guard(root));
    hero.root.scale.setScalar(.619);
    const [x,z]=this.coords[v.at];
    hero.root.position.set(x,.08,z);
    this.indicator=group(root);
    ring(this.indicator,'!#61ffd5',0,.107,0,.558,.045,pi/2);pack(this.indicator);
    pack(g);
    this.update(time);
  }
  update(time,d=-1,hint=-1){
    const {v}=this,{m}=v;
    this.moveTime=time;this.d=d;
    this.from=this.hero.root.position.clone();
    this.before=this.sentries.map(o=>o.position.clone());
    if(this.signals)disposeModel(this.signals);
    const marks=group(this.root);this.signals=marks;
    this.prizes.forEach((o,j)=>o.visible=!(v.mask&(1<<j)));
    this.exit.visible=v.mask===m.full;this.door.visible=!this.exit.visible;
    for(const k of threat(m,v.t)){
      if(m.cells[k]!=='#')markX(marks,...this.coords[k],ruins[m.i].fire);
    }
    for(let j=0;j<4;j++){
      if(!landing(m,v,j))continue;
      const k=neighbour(m,v.at,j),[x,z]=this.coords[k];
      const color=j===hint?'!#ffdc50':'!#7cf7db';
      for(const s of [-1,1]){
        box(marks,color,x+s*.63,.116,z,.045,.035,1.317);
        box(marks,color,x,.116,z+s*.63,1.317,.035,.045);
      }
      if(j===hint)ring(marks,color,x,.181,z,.507,.053,pi/2);
    }
    if(d>=0&&d!==4)this.hero.root.rotation.y=Math.atan2(...directions[d]);
    pack(marks);
  }
  frame(view,t,slow){
    const {v,hero,coords}=this,{m}=v,cam=view.camera;
    const [x,z]=coords[v.at];
    const rate=slow&&this.d>=0?Math.min(1,(t-this.moveTime)/.265):1;
    const f=rate*rate*(3-2*rate),arc=Math.sin(rate*pi);
    const blink=m.cells[v.at]==='O'&&Math.hypot(x-this.from.x,z-this.from.z)>scale*2;
    const u=blink?Number(f>=.5):f;
    hero.root.position.set(this.from.x*(1-u)+x*u,.092+.217*arc,this.from.z*(1-u)+z*u);
    hero.root.scale.setScalar(.619*(blink?1-.91*arc:1));
    this.indicator.position.set(x,0,z);
    view.walk=arc;
    this.sentries.forEach((o,j)=>{
      const patrol=m.patrols[j],k=patrol[v.t%patrol.length];
      const [dx,dz]=coords[k],from=this.before[j];
      o.position.set(from.x*(1-f)+dx*f,.622+Math.sin(t*2.7+j)*.086*slow,from.z*(1-f)+dz*f);
      o.rotation.y=t*.685*slow;
    });
    this.prizes.forEach((o,j)=>{o.rotation.y=t*1.54*slow;o.position.y=.65+.099*Math.sin(t*2.045+j)*slow;});
    const portrait=cam.aspect<1,short=view.h<530;
    const available=Math.max(.52,Math.min(.79,1-(short?134:201)/view.h));
    const height=scale*Math.max((m.w+.55)*1.105/cam.aspect,(m.h*.88+.693)/available);
    cam.fov=24;
    const dist=height*.5/Math.tan(pi/15),angle=portrait?1.12:1.013;
    cam.position.set(0,Math.sin(angle)*dist,Math.cos(angle)*dist);
    cam.lookAt(0,0,.14);
    view.scene.fog.near=dist+1.3;view.scene.fog.far=dist+12.5;
    view.magicLight.position.set(x,.95,z+.445);
  }
}
