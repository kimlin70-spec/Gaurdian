import * as T from '../vendor/three.module.min.js';
import {group,heroine,relicGlow,pack,disposeModel,ring,gem,oval,star} from './models.mjs';
import {BondStage} from './bond-view.mjs';
import {animal} from './animals.mjs';
import {scenery,palettes,landmark,random} from './scenery.mjs';
import {places,rescued} from './rules.mjs';
import {ruins} from './vaults.mjs';
import {arch,roomColor,VaultScene} from './vault-view.mjs';

function texture(draw,w=128,h=w){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}
const sky=palettes.map(p=>texture((ctx,w,h)=>{
  const grad=ctx.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,p[6]);grad.addColorStop(.459,p[7]);grad.addColorStop(1,p[6]);
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
},8,256));
const twilight=texture((ctx,w,h)=>{
  const grad=ctx.createLinearGradient(0,0,0,h);
  for(const [v,c] of [[0,'#071735'],[.32,'#25537b'],[.51,'#ce8a8b'],[.74,'#f1c99e'],[1,'#133c53']])grad.addColorStop(v,c);
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  for(let i=0;i<256;i++){
    ctx.globalAlpha=.46+.45*Math.sin(i*17);ctx.fillStyle='#ffeac7';
    ctx.beginPath();ctx.arc((i*1117)%w,(i*5551)%(h*.48),i%3?.84:1.6,0,Math.PI*2);ctx.fill();
  }
},1536,1024);
// A single transparent plane adds broken sunlight and cool shade across both banks.
const dapple=texture((ctx,w,h)=>{
  const rd=random(614),range=2*Math.PI;
  for(let i=0;i<72;i++){
    const x=rd()*w,y=rd()*h,r=rd()*99+44;
    const grad=ctx.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,i%3?'#082c4656':'#ffffba49');
    grad.addColorStop(1,i%3?'#0d344500':'#ffffc800');
    ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  for(let j=0;j<220;j++){
    const x=rd()*w,y=rd()*h;
    ctx.fillStyle=j%3?'#1935501a':'#ffffc520';
    for(let i=0;i<17;i++){
      const r=rd()*11+1.6;
      ctx.beginPath();ctx.ellipse(x+rd()*76-38,y+rd()*66-33,r,r*.485,-.56+rd()*.47,0,range);ctx.fill();
    }
  }
  ctx.clearRect(0,h*(.5-3.39/36),w,h*(2.81/36));
},1024);
const dappleMat=new T.MeshBasicMaterial({map:dapple,transparent:true,depthWrite:false});
const shade=texture(ctx=>{
  const g=ctx.createRadialGradient(64,64,2,64,64,64);
  g.addColorStop(0,'rgba(14,33,43,.62)');g.addColorStop(.58,'rgba(20,44,50,.28)');g.addColorStop(1,'rgba(26,44,52,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
});
const glow=texture(ctx=>{
  const g=ctx.createRadialGradient(64,64,1,64,64,64);
  g.addColorStop(0,'white');g.addColorStop(.16,'#ffface');g.addColorStop(.39,'#fff68961');g.addColorStop(1,'#fff78800');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
});
const shadowMat=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false});
const shadowGeo=new T.PlaneGeometry(1,1);
const dotMat=new T.SpriteMaterial({map:glow,depthWrite:false,transparent:true,blending:T.AdditiveBlending});
function shadow(g,width){
  const o=new T.Mesh(shadowGeo,shadowMat);o.scale.set(width,width*.8,1);
  o.rotation.x=-Math.PI/2;o.position.y=.036;g.add(o);
}
function corrupt(g){
  for(let i=0;i<7;i++){
    const a=i*2.44;
    gem(g,i%2?'!#e896ff':'#8832b5',Math.cos(a)*.86,.21+i*.228,Math.sin(a)*.81,.052,.113);
  }
  ring(g,'#8830c8',0,.082,0,.76,.061,Math.PI/2);return pack(g);
}
export class View {
  constructor(canvas,settings){
    this.canvas=canvas;this.settings=settings;
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    this.renderer.shadowMap.type=T.PCFShadowMap;
    this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(34,1,.1,83);
    this.ambient=new T.HemisphereLight(0xfffbf6,0xffdbd1,1.94);this.scene.add(this.ambient);
    this.sun=new T.DirectionalLight(0xffedc0,2.05);
    this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);
    this.sun.shadow.bias=-.00045;this.sun.shadow.normalBias=.026;
    const rim=new T.DirectionalLight(0xfff7d6,.73);rim.position.set(2,4,-6);
    this.rim=rim;
    this.scene.add(this.sun,this.sun.target,rim);
    this.magicLight=new T.PointLight(0x75f6ff,0,7);this.scene.add(this.magicLight);
    this.stage=group(this.scene);this.fx=group(this.scene);
    this.ray=new T.Raycaster();this.floor=new T.Plane(new T.Vector3(0,1,0),0);
    this.particles=Array.from({length:46},(_,i)=>{
      const a=new T.Sprite(dotMat);this.fx.add(a);
      return {a,x:Math.sin(i*474)*7,y:((i*117)%43)/8,z:Math.cos(i*11)*4};
    });
    this.t=0;this.focus=new T.Vector3();this.walk=0;this.resize();
  }
  resize(){
    this.w=this.canvas.clientWidth;this.h=this.canvas.clientHeight;
    this.camera.aspect=this.w/this.h;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,this.settings.low?1:1.7,
      Math.sqrt((this.settings.low?750000:2250000)/(this.w*this.h))));
    this.renderer.setSize(this.w,this.h,false);
    this.renderer.shadowMap.enabled=!this.settings.low;
    this.camera.updateProjectionMatrix();
    if(this.mode)this.frame(0);
  }
  addPet(id,x,z,scale=1,angle=0,dark=false){
    const pet=animal(this.stage,id,dark);pet.root.position.set(x,.025,z);pet.root.rotation.y=angle;
    shadow(pet.root,1.45);pet.root.scale.setScalar(scale);this.actors.push(pet);return pet;
  }
  replaceHero(look){
    const old=this.hero;
    this.hero=heroine(this.stage,look,this.data.relic);shadow(this.hero.root,1.82);
    if(old){
      this.hero.root.position.copy(old.root.position);
      this.hero.root.rotation.copy(old.root.rotation);
      this.hero.root.scale.copy(old.root.scale);disposeModel(old.root);
    }
  }
  load(mode,s,target=null){
    disposeModel(this.stage);this.stage=group(this.scene);
    this.bondStage=null;this.vault=null;this.dial=null;this.portals=[];this.mode=mode;this.data=s;this.actors=[];this.nodes=[];this.hero=null;this.pet=null;this.foe=null;
    this.magic=null;this.mist=null;this.surge=null;this.marker=null;this.flash=null;this.walk=0;this.attack=null;this.healAt=null;
    const field=mode==='field',fight=mode==='battle',room=mode==='room',vault=mode==='vault';
    const i=(field||fight||vault)?Math.max(0,s.stage):0;
    this.scene.background=sky[i];this.scene.fog=new T.Fog(palettes[i][7],field?18:8.9,field?39:34);
    const title=mode==='title',camp=mode==='bond',night=title||fight||vault||camp;
    this.ambient.color.set(night?'#a8c5ff':i===4?'#dadfff':'#e1f2ff');
    this.ambient.intensity=title?.65:fight?1.17:1.64;
    this.sun.color.set(title?'#ffc6a1':fight?'#ffd3ac':'#ffedbf');
    this.sun.intensity=title?.53:fight?1.64:1.951;
    this.rim.color.set(night?'#65e5ff':'#b7e1ff');this.rim.intensity=title?2.55:fight?1.58:.85;
    this.magicLight.intensity=title?2.45:0;
    if(night){this.scene.background=twilight;this.scene.fog.color.set(title?'#31536c':'#856982');}
    if(field)this.scene.fog.color.set(['#91c6c8','#c1dfeb','#99afc1','#eea177','#948bb9'][i]);
    const span=field?19:vault?10:7.38;
    Object.assign(this.sun.shadow.camera,{left:-span,right:span,bottom:-span,top:span,near:.5,far:65});
    this.sun.shadow.camera.updateProjectionMatrix();
    if(camp){
      this.ambient.color.set('#cedbff');this.ambient.intensity=1.56;
      this.sun.color.set('#ffd4aa');this.sun.intensity=1.65;
      this.rim.color.set('#6df3ff');this.rim.intensity=1.72;
      this.scene.fog.color.set('#686795');
      this.bondStage=new BondStage(this,target,s);
      this.frame(0);return;
    }
    if(!vault)scenery(this.stage,s,mode);
    if(!room)this.replaceHero(s.look);
    if(vault){
      this.scene.background=new T.Color(roomColor(i));
      this.scene.fog.color.set(roomColor(i));
      this.ambient.color.set('#d5e4ff');this.ambient.intensity=1.36;
      this.sun.color.set('#ffe6cc');this.sun.intensity=1.62;
      this.rim.color.set(ruins[i].color);this.rim.intensity=1.2;
      this.magicLight.intensity=1.64;
      this.vault=new VaultScene(this.stage,target,this.hero,this.t);
    }else if(field){
      if(s.stage>=0){
        const light=new T.Mesh(shadowGeo,dappleMat);light.scale.set(36,36,1);
        light.rotation.x=-Math.PI/2;light.position.y=.028;light.renderOrder=-1;this.stage.add(light);
      }
      const [x,z]=s.position;this.hero.root.position.set(x,.02,z);
      this.focus.set(x,0,z);
      this.pet=this.addPet(s.companion,x-1.04,z+.535,.917);
      for(const place of places(s.stage)){
        const {type,x,z}=place,done=rescued(s,place);
        let actor,o,y=1.62;
        if(s.stage<0){
          y=type==='palace'?3.4:type==='smith'||type==='home'?1.977:2.13;
          if(type==='pet')this.addPet('guide',x,z,1.2,.15);
        }else if(type==='vault'){
          o=group(this.stage,x,.03,z);y=2.7;
          const seal=arch(o,done?'#f8ce69':ruins[i].color);
          seal.removeFromParent();pack(o);o.add(pack(seal));this.portals.push(seal);
          shadow(o,2.93);
        }else if(done&&place.id===s.companion){
          o=group(this.stage,x,0,z);star(o,'#ffcf45',0,.57,0,.432);pack(o);shadow(o,1.2);
        }else if(place.id){
          const boss=type==='boss',scale=boss?1.821:1.096,dark=!done&&type!=='hurt';
          actor=this.addPet(place.id,x,z,scale,(-.5*Math.sign(x)),dark);o=actor.root;y=boss?3.669:2.04;
          if(dark)actor.cloud=corrupt(group(o));
          if(!done&&type==='hurt')actor.head.rotation.x=.237;
        }else{
          o=group(this.stage,x,.021,z);landmark(o,type,done);pack(o);shadow(o,2.4);
          y=type==='rune'?2.728:1.62;
        }
        this.nodes.push({...place,o,actor,y,done});
      }
      this.marker=group(this.stage);ring(this.marker,'!#fff8a8',0,0,0,.431,.057,Math.PI/2);
      pack(this.marker);this.marker.visible=false;
    }else if(mode==='festival'){
      this.hero.root.position.set(0,.053,-.49);
      this.hero.root.scale.setScalar(.96);
      Object.keys(s.bonds).forEach((friend,j)=>{
        const side=j%2?1:-1;
        const slot=Math.floor(j/2);
        const [x,z]=[[.628,1.031],[1.521,1.083],[2.473,.813],[1.083,-.629],[2.058,-.689],[3.052,-.414]][slot];
        this.addPet(friend,side*x,z,slot<3?.737:.957,-side*.28);
      });
      const flags=group(this.stage);
      for(let j=-5;j<=5;j++)star(flags,j%2?'!#fff49d':'#ffb81e',j*.74,2.718+j*j*.031,-1.121,.156);
      pack(flags);
    }else if(fight){
      const boss=target.type==='boss';
      this.hero.root.position.set(-1.933,.033,0);this.hero.root.rotation.y=.944;
      this.pet=this.addPet(s.companion,-3.162,.473,.931,.86);
      this.foe=this.addPet(target.id,2.089,-.219,boss?1.822:1.486,-.887,true);
      this.mist=corrupt(group(this.foe.root));this.foeId=target.id;
      if(boss){
        const surge=group(this.foe.root,0,.784,-.42);
        for(const r of [.766,.857])ring(surge,'!#f977a7',0,0,0,r,.009);
        for(let j=0;j<12;j++){
          const a=j*Math.PI/6;
          gem(surge,j%3?'!#ff97b2':'!#ffca81',Math.sin(a)*.823,Math.cos(a)*.823,0,.04,j%3?.083:.201).rotation.z=-a;
        }
        this.surge=pack(surge);surge.visible=false;
      }
    }else if(room){
      this.pet=this.addPet('milkku',0,-.339,.928,Math.PI);
      const curl=group(this.stage,.536,.16,.369);
      for(let k=0;k<7;k++)oval(curl,'#fff5e5',.144*Math.cos(k*.58-1.5),.137*Math.sin(k*.58-1.5),0,.089);
      this.tail=pack(curl);
    }else{
      if(title){
        const portal=group(this.stage);
        this.dial=arch(portal,'#7affdf');
        this.dial.removeFromParent();pack(portal);portal.add(pack(this.dial));
        this.titlePortal=portal;
      }
      this.pet=this.addPet('guide',0,0);
      this.bunny=this.addPet(s.bonds.milkku?'milkku':'rabbit',0,0);
    }
    this.frame(0);
  }
  burst(x,y,z,relic=0){
    if(this.flash)disposeModel(this.flash);
    this.flash=group(this.stage,x,y,z);
    for(let j=0;j<19;j++){
      const a=j*2.4;
      if(relic)gem(this.flash,j%3?relicGlow[relic]:'!#fffaeb',Math.cos(a),Math.sin(a),Math.cos(a*4),.029+j%4*.013,.134).rotation.z=a-Math.PI/2;
      else star(this.flash,j%3?'!#fff28d':'!#defffe',Math.cos(a),Math.sin(a),Math.cos(a*4),.052+j%4*.026);
    }
    if(relic)for(let i=0;i<2;i++)ring(this.flash,relicGlow[relic],0,0,0,.79+i*.078,.011,i*.258);
    pack(this.flash);this.burstTime=this.t;
  }
  castFx(kind){
    if(this.magic)disposeModel(this.magic);
    const g=this.magic=group(this.stage);
    if(kind==='break'){
      for(let i=0;i<4;i++)ring(g,'!#75ffcf',0,0,0,.92-i*.154,.042).rotation.y=.48+i*.41;
    }else if(kind==='shield'){
      for(let i=0;i<3;i++)ring(g,'!#73f6ff',0,0,0,1.32-i*.127,.039).rotation.y=.718;
    }else if(kind==='bond'){
      for(let i=0;i<7;i++)gem(g,'!#93fff2',Math.sin(i*.897)*.75,Math.cos(i*.897)*.75,0,.113,.285);
    }else if(kind==='heal'){
      for(const a of [-1,1])oval(g,'!#a2ff99',0,0,0,a<0?.14:.49,a<0?.49:.14,.119);
    }else{
      for(let j=0;j<9;j++){
        const a=j*Math.PI*.222;
        star(g,j%2?'!#ffdf4f':'!#fff9b1',Math.sin(a)*.586,Math.cos(a)*.586,0,kind==='star'?.241:.114);
      }
      gem(g,'!#caffef',0,0,0,.229,.472);
    }
    pack(g);this.hitShown=false;
  }
  world(x,y){
    this.ray.setFromCamera({x:x*2/this.w-1,y:1-y*2/this.h},this.camera);
    const a=this.ray.ray.intersectPlane(this.floor,new T.Vector3());return a?[a.x,a.z]:null;
  }
  screen(x,y,z){
    const p=new T.Vector3(x,y,z).project(this.camera);
    return [(p.x+1)*.5*this.w,(1-p.y)*.5*this.h,p.z];
  }
  frame(dt){
    const {camera:cam,mode,data:s}=this;
    this.t+=dt;const t=this.t,slow=this.settings.calm?0:1;
    const a=cam.aspect,narrow=a<.99,field=mode==='field',fight=mode==='battle';
    const hero=this.hero?.root;
    let cast=0,retort=0,aimX=0,aimZ=0;
    if(this.bondStage){
      this.bondStage.frame(this,t,slow);
    }else if(this.vault){
      this.vault.frame(this,t,slow);
    }else if(field){
      for(const dial of this.portals)dial.rotation.z=t*.49*slow;
      const pos=hero.position;
      this.focus.lerp(pos,dt?1-Math.exp(-dt*6):1);
      const d=[1.12,1.45,1.76][this.settings.zoom];
      this.scene.fog.near=d*14.7;this.scene.fog.far=d*25.2;
      cam.fov=narrow?52:44;
      const x=this.focus.x*.91,z=this.focus.z*.89;
      cam.position.set(x,10.1*d,z+9.116*d);
      cam.lookAt(x,0,z-1.25);
      aimX=this.focus.x;aimZ=this.focus.z;
      if(this.marker.visible)this.marker.scale.setScalar(1+Math.sin(t*6)*.14);
      for(const n of this.nodes)if(n.actor?.cloud)n.actor.cloud.rotation.y=t*1.364;
    }else if(fight){
      const elapsed=t-(this.attack?.t??-9);
      cast=Math.sin(Math.PI*Math.min(1,elapsed/.437));
      retort=Math.sin(Math.PI*Math.max(0,Math.min(1,(elapsed-.42)/.379)))*(this.attack?.counter?1:0);
      const dash=this.attack?.kind==='light'?1.867:this.attack?.kind==='star'?.58:0;
      hero.position.x=-1.933+(cast*dash-retort*.229)*slow;
      this.foe.root.position.x=2.089+(cast*.231-retort*1.317)*slow;
      if(this.surge){
        if(this.attack?.phaseShift&&elapsed>.28)this.surge.visible=true;
        this.surge.rotation.z=t*.284*slow;
        this.surge.rotation.y=.69;
      }
      if(this.mist){
        this.mist.rotation.y=t*.81;
        for(const child of this.mist.children)child.position.y=.067*Math.sin(t*3);
      }
      if(this.magic){
        const kind=this.attack.kind;
        const f=Math.min(1,elapsed/.39),stay=kind==='heal'||kind==='shield';
        this.magic.position.set((stay?-1.517:-1.482+f*3.574)*(narrow?.67:1),1.357+(stay?0:Math.sin(f*Math.PI)*.658),.535);
        this.magic.rotation.z=f*Math.PI*1.925;
        if(f===1&&!this.hitShown){
          this.burst((stay?-1.87:2.07)*(narrow?.67:1),1.233,.446);this.hitShown=true;
          if(kind==='purify'){
            const old=this.foe,{position,scale,rotation}=old.root;
            this.foe=this.addPet(this.foeId,position.x,position.z,scale.x,rotation.y);
            this.actors.splice(this.actors.indexOf(old),1);
            this.surge=null;this.mist=null;disposeModel(old.root);
          }
        }
        if(elapsed>.716){disposeModel(this.magic);this.magic=null;}
      }
      cam.fov=37;
      const dist=(narrow?Math.max(10.35,9.53/a):Math.max(11.85,12.85/a))*[.92,1,1.13][this.settings.zoom];
      if(narrow){
        hero.position.x+=.621;this.foe.root.position.x-=.795;
        this.pet.root.position.set(-1.72,.025,1.175);
        this.pet.root.scale.setScalar(.665);
      }else{
        this.pet.root.position.set(-3.162,.025,.473);
        this.pet.root.scale.setScalar(.931);
      }
      this.scene.fog.near=dist+.12;this.scene.fog.far=dist+23;
      cam.position.set(0,narrow?3.7:4.136,dist);
      cam.lookAt(0,.957,0);
    }else if(mode==='festival'){
      const dist=Math.max(11.2,13.83/a);
      cam.fov=35;cam.position.set(0,4.776,dist);cam.lookAt(0,1.186,0);
      this.scene.fog.near=dist+1;this.scene.fog.far=dist+29;
      cast=.532+.468*Math.sin(t*3.298);
      if((!this.flash||this.t-this.burstTime>.89)&&slow)this.burst(Math.sin(t*2)*2.715,2.14,-.591);
    }else if(mode==='room'){
      cam.position.set(0,2.89,Math.max(6.56,7.1/a));cam.lookAt(0,1.069,0);cam.fov=35;
      const f=this.healAt===null?0:Math.min(1,(t-this.healAt)*1.804);
      this.tail.visible=!f && !!(s.progress[0]&3);this.tail.rotation.z=.515*Math.sin(t*6.915);
      this.pet.root.visible=f>0;
      this.pet.root.position.set(f*.27,.062+Math.sin(f*Math.PI)*.714,-.166+1.154*f);
      this.pet.root.rotation.y=Math.PI*(1-f)+Math.sin(t*2)*.193;
    }else{
      const create=mode==='dress';
      cam.fov=narrow?40:33;
      const zoom=narrow?Math.max(9.1,4.98/a):create?9.973:11.4;
      const x=narrow?0:Math.min(3.016,a*1.25);
      if(this.dial){
        this.titlePortal.position.set(x*1.117,.013,-1.177);
        this.titlePortal.scale.setScalar(narrow?1.364:1.532);
        this.dial.rotation.z=t*.174*slow;
      }
      cam.position.set(.095*Math.sin(t*.34)*slow,create?2.24:2.65,zoom);
      cam.lookAt(0,narrow?(create?-.197:2.51):create?1.4:1.75,0);
      hero.position.set(x,.03,narrow?(create?-.34:.83):.314);
      hero.rotation.y=create?-.367+.433*Math.sin(t*.813)*slow:-.42+.097*Math.sin(t*.672)*slow;
      hero.scale.setScalar(create&&!narrow?1.085:.987);
      this.magicLight.position.set(x+.52,1.72,1.9);
      this.scene.fog.near=zoom+.71;this.scene.fog.far=zoom+31;
      this.pet.root.position.set(x-1.17,.019,narrow?1.179:1.032);this.pet.root.rotation.y=.328;
      this.pet.root.scale.setScalar(.942);
      this.bunny.root.position.set(x+1.17,.029,narrow?1.08:.823);
      this.bunny.root.rotation.y=-.534;this.bunny.root.scale.setScalar(.824);
      if(narrow&&a<.62){
        this.pet.root.position.x=-.831;this.bunny.root.position.x=.832;
        this.bunny.root.scale.setScalar(.685);this.pet.root.scale.setScalar(.739);
      }
    }
    this.sun.position.set(aimX-7,13,aimZ+7);this.sun.target.position.set(aimX,0,aimZ);
    if(fight){
      this.magicLight.intensity=cast*8;
      this.magicLight.position.set(this.magic?.position.x||0,1.5,1.5);
    }
    this.hero?.update(t,this.walk,cast);
    if(!this.bondStage)for(const [i,b] of this.actors.entries())b.update(t+i*.622,b===this.pet?this.walk:0,b===this.foe?retort:(b===this.pet&&fight&&this.attack?.kind==='bond')?cast:mode==='festival'?Math.max(0,Math.sin(t*3+i)):0);
    if(this.flash){
      const f=(t-this.burstTime)/.7;
      if(f>1){disposeModel(this.flash);this.flash=null;}
      else{this.flash.scale.setScalar(.337+f*1.36);this.flash.rotation.z=f;this.flash.position.y+=dt;}
    }
    for(const [i,{a:o,x,y,z}] of this.particles.entries()){
      o.position.set(x+aimX+Math.sin(t*.62+i)*.57*slow,(y+t*.236*slow)%5.2,aimZ+z);
      o.scale.setScalar((.11+.087*Math.sin(i+t*1.719))*slow);
    }
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    this.renderer.render(this.scene,cam);
  }
}
