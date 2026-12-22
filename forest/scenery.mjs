import {group,oval,rock,tube,branch,gem,pack,box,ring,star,flower} from './models.mjs';
import {chapters,places,walkable,groves} from './rules.mjs';

export const palettes=[
 // turf, shadow, mid, light, path, water, sky, mist, bloom, stone
 ['#639267','#113945','#23695d','#83b461','#d1ac7b','#228693','#5dc9f8','#fff9c3','#ff7064','#94b4a6'],
 ['#e7f7ff','#27648c','#4896a3','#a2d5e6','#abcde4','#5ebded','#72b9ec','#ffe4ed','#85a0fa','#799ab9'],
 ['#608d7c','#123e55','#297678','#7fae77','#bea876','#347998','#8f91ec','#ffd9ff','#ec77d1','#7996aa'],
 ['#ba6f4c','#713652','#a33b28','#f09935','#dba072','#ff642c','#f59162','#fff7af','#ff4c3c','#926062'],
 ['#716899','#2e254e','#4e4485','#ad79af','#c0adca','#654dd1','#4a448e','#ebc4f7','#ffc341','#706691']
];
export function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
const wood='#8a4a30',bark='#633327',amber='#ffb82e',cream='#fff3c8',teal='#178478',lit='!#fff4ae';
function pine(g,p,x,z,h,snow=false){
  const o=group(g,x,0,z);o.scale.setScalar(h);
  tube(o,bark,0,.225,0,.046,.074,.45,7);
  for(let j=0;j<3;j++){
    const r=.312-.054*j,y=.381+j*.203;
    tube(o,p[1+j],0,y,0,.009,r,.488,9);
    if(snow)tube(o,'#edfaff',0,y+.062,0,.006,r*.899,.404,9);
  }
}
function canopy(g,p,x,z,h,rd,large=false){
  const o=group(g,x,0,z);o.scale.setScalar(h);
  tube(o,wood,0,.342,0,.049,.104,.712,9);
  for(let i=0;i<4;i++){
    const a=i*1.57+.71;
    branch(o,bark,[.201*Math.cos(a),.002,.201*Math.sin(a)],[0,.199,0],.041,.075,6);
    branch(o,wood,[0,.354,0],[.254*Math.cos(a),.697,.254*Math.sin(a)],.063,.019,7);
  }
  for(let i=0;i<(large?13:6);i++){
    const a=i*2.43,r=i===0?0:.265+rd()*.077;
    const x=Math.sin(a)*r,z=Math.cos(a)*r,y=i===0?1:.586+rd()*.305;
    const color=p[i===0?3:y>.737?2:1];
    if(large)oval(o,color,x,y,z,.323,.283,.332);
    else rock(o,color,x,y,z,.351,.327,.337,a);
    if(large)for(let j=0;j<4;j++)rock(o,p[2+j%2],x+rd()*.35-.17,y+.169,z+.171,.152,.141,.114,a);
  }
}
function bush(g,p,x,z,r,rd){
  for(let i=0;i<4;i++)rock(g,p[1+i%3],x+r*(rd()-.5),r*(.24+i*.065),z+r*(rd()-.5),r*.648,r*.587,r*.529,i);
}
function mushroom(g,x,z,r,c='#fa4d37'){
  const o=group(g,x,0,z);o.scale.setScalar(r);
  tube(o,cream,0,.403,0,.157,.25,.754,9);
  oval(o,cream,0,.596,0,.511,.136,.493);
  oval(o,c,0,.741,0,.553,.367,.547);
  for(let i=0;i<5;i++){
    const a=i*1.257;
    oval(o,cream,.383*Math.cos(a),.942,.383*Math.sin(a),.101,.069,.101);
  }
  oval(o,cream,.043,1.09,0,.12,.043,.112);
}
function fence(g,x,z,len,a=0){
  const o=group(g,x,0,z);o.rotation.y=a;
  for(let i=0;i<=len;i++){
    box(o,'#bf773e',i,.45,0,.18,.95,.175);
    tube(o,'#f3ae5e',i,.98,0,.04,.157,.144,4).rotation.y=.785;
  }
  for(const y of [.33,.72])box(o,'#d78b48',len/2,y,.022,len+.23,.185,.129);
}
function lantern(g,x,z,h=1.78){
  const o=group(g,x,0,z);
  tube(o,bark,0,h/2,0,.061,.107,h);
  tube(o,wood,0,h,0,.233,.155,.126,6);
  tube(o,lit,0,h+.229,0,.201,.178,.352,6);
  tube(o,teal,0,h+.497,0,.055,.318,.226,6);
  gem(o,amber,0,h+.663,0,.068);
  for(const s of [-1,1])box(o,bark,s*.154,h+.204,.112,.034,.422,.031);
}
function castle(g,x,z,r,night=false){
  const o=group(g,x,0,z);o.scale.setScalar(r);
  const wall=night?'#ad97d7':'#fff4cb',roof=night?'#573376':'#237c96';
  box(o,wall,0,1.227,0,3.91,2.554,1.958);
  for(const [x,y,z,r] of [[0,4.18,-.4,.897],[-1.92,2.712,.659,.636],[1.92,2.712,.659,.636],[-1.339,3.26,-.752,.532],[1.339,3.26,-.752,.532]]){
    tube(o,wall,x,y/2,z,r,r*1.058,y,12);
    tube(o,'#f5b86e',x,y,z,r*1.113,r*1.103,.29);
    tube(o,roof,x,y+r*1.33,z,.035,r*1.264,r*2.59,12);
    const v=y+r*2.642;
    oval(o,amber,x,v,z,.105);
    branch(o,bark,[x,v,z],[x,v+.753,z],.023);
    box(o,'#fd5963',x+.301,v+.538,z,.61,.307,.047);
    for(const s of [-1,1]){
      box(o,'#535d89',x+s*r*.416,y-.539,z+r*.909,.171,.439,.068);
      oval(o,'#535d89',x+s*r*.416,y-.332,z+r*.909,.086,.136,.042);
    }
  }
  box(o,bark,0,.649,1,1.16,1.384,.105);
  oval(o,bark,0,1.323,1,.583,.55,.061);
  star(o,amber,0,2.184,1.117,.27);
}
function cabin(g,x,z,red){
  const o=group(g,x,0,z);o.rotation.y=red?.205:-.205;
  const roof=red?'#df5640':teal;
  box(o,cream,0,1,0,3.765,2.016,2.736);
  for(const s of [-1,1]){
    box(o,wood,s*1.81,1,1.365,.212,2.066,.157);
    box(o,wood,s*1.111,1.24,1.399,.903,.973,.104);
    box(o,lit,s*1.111,1.252,1.468,.747,.812,.073);
    for(const j of [0,1])box(o,wood,s*1.11,1.253,1.51,j?.058:.792,j?.806:.06,.052);
    box(o,wood,s*1.111,.781,1.561,1.005,.243,.289);
    for(let i=0;i<3;i++)flower(o,s*1.111+(i-1)*.29,.997,1.708,.136,i===1?'#ff7470':amber);
  }
  box(o,wood,0,2.022,0,4.429,.241,3.244);
  for(let i=0;i<5;i++)tube(o,roof,0,2.245+i*.315,0,2.729-i*.511,3.302-i*.511,.447,4).rotation.y=.785;
  box(o,bark,0,.761,1.431,1.063,1.51,.183);
  oval(o,bark,0,1.47,1.437,.535,.49,.093);
  star(o,amber,0,1.402,1.555,.222);oval(o,amber,.344,.796,1.544,.085);
  box(o,'#ae735b',1.193,3.292,-.527,.558,1.91,.61);
  box(o,wood,1.193,4.208,-.527,.709,.24,.742);
}
export function bed(g){
  box(g,wood,0,.347,0,3.14,.266,1.639);
  for(const s of [-1,1]){
    for(const e of [-1,1])tube(g,wood,s*1.433,.451,e*.696,.095,.113,.89);
    box(g,wood,s*1.466,.667,0,.125,.473,1.466);
  }
  box(g,cream,0,.564,0,2.8,.264,1.5);
  box(g,'#ef6e67',.314,.63,0,2.07,.244,1.552);
  oval(g,cream,-.978,.729,0,.384,.173,.67);
  for(let i=0;i<4;i++)star(g,amber,i*.42-.377,.655,.793,.096);
}
export function landmark(g,type,done=false){
  if(type==='chest'){
    box(g,wood,0,.378,0,1.194,.653,.781);box(g,amber,0,.751,0,1.235,.111,.822);
    for(const s of [-1,1])box(g,amber,s*.441,.421,0,.134,.809,.824);
    const lid=group(g,0,.809,-.392);lid.rotation.x=done?-1.37:0;
    box(lid,'#c36d34',0,.075,.386,1.16,.231,.775);
    star(g,amber,0,.648,.459,.215);
  }else if(type==='rune'){
    for(let j=0;j<3;j++)tube(g,j===1?teal:'#ffe3a0',0,.104+j*.195,0,1-j*.153,1-j*.153,.213,8);
    ring(g,amber,0,1.388,0,.724,.067);
    gem(g,done?'!#beff9e':'#27e4d3',0,1.419,0,.421,.623);
    for(const s of [-1,1])gem(g,amber,s*.702,1.466,0,.108,.212);
  }else if(type==='fountain'){
    tube(g,'#f6cfa2',0,.255,0,1.676,1.883,.507,18);
    tube(g,'#4adaf4',0,.532,0,1.592,1.592,.078,22);
    tube(g,cream,0,.935,0,.21,.421,.867);
    tube(g,cream,0,1.443,0,.86,.392,.336);
    tube(g,'#4adaf4',0,1.636,0,.78,.78,.076);
    for(let i=0;i<8;i++){
      const a=i*.785;
      branch(g,'#91f5ff',[Math.sin(a)*.7,1.633,Math.cos(a)*.7],[Math.sin(a)*1.156,.524,Math.cos(a)*1.156],.065);
    }
    gem(g,'!#fff79f',0,2.18,0,.33,.606);
  }
}
function townScene(g,s,rd,p){
  cabin(g,-6,2,true);cabin(g,6,2,false);castle(g,0,-9,1.32);
  landmark(group(g,0,0,-2),'fountain');
  for(const [x,z] of [[-3,4],[3,4],[-4,-7],[4,-7],[-10,3],[10,3]])lantern(g,x,z);
  for(const x of [-10,4])fence(g,x,-9,6);
  for(let i=0;i<8+s.garden*10;i++){
    const x=-7+rd()*5-2.5,z=-6+rd()*3-1.5;
    flower(g,x,.402,z,.252,[cream,'#ff6685',amber][i%3]);
    branch(g,p[1],[x,0,z],[x,.4,z],.037);
  }
  if(s.garden>0)fence(g,-10,-8,5);
  if(s.garden>1)for(const x of [-10,-5])lantern(g,x,-6);
  if(s.garden>2)canopy(g,[p[0],'#c74767','#f489a5','#ffb590'],-9,-8,4.4,rd,true);
  for(const x of [6,8]){
    box(g,wood,x,.415,-7,1.7,.167,.56);
    for(const sign of [-1,1])box(g,bark,x+sign*.6,.211,-7,.149,.43,.433);
  }
}
function path(g,p,a,b,r=.92){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),steps=Math.ceil(len/.71);
  for(let i=0;i<=steps;i++){
    const t=i/steps;
    const o=tube(g,p[4],a[0]+t*dx,.006+(i%7)*.00063,a[1]+t*dz,r,r,.012,10);o.rotation.y=i*.85;
  }
}
export function trails(i){
  const c=chapters[i];
  if(!c)return [[[0,12],[0,1],[-6,4]],[[0,2],[6,4]],[[0,1],[-3,-2],[0,-6],[0,-8]],[[0,1],[3,-2],[0,-6]],[[6,-6],[-6,-6]]];
  const lower=[[0,9],[c.bridge,.38]],upper=[[c.bridge,-4],c.points[3]];
  const paths=[lower,upper,[[0,12],[0,9]]];
  for(const a of c.points.slice(0,3))paths.push([a[1]>-2?lower[1]:upper[0],a]);
  return paths;
}
function grove(g,p,i,x,z,k,rd){
  const h=2.48+rd()*.73;
  const base=['#507d50','#cee7f7','#49746c','#984f3d','#584b77'][i];
  const patch=tube(g,base,x,.009,z,1.637,1.66,.026,11);
  patch.scale.z*=.78;patch.rotation.y=.4*k;
  if(i===0){
    if(k%3===0)pine(g,p,x,z,h);
    else canopy(g,p,x,z,h*.907,rd);
    mushroom(g,x+.84,z+.438,.48);
    bush(g,p,x-.544,z+.27,.71,rd);
  }else if(i===1){
    pine(g,p,x,z,h*1.08,true);
    for(let j=0;j<3;j++)gem(g,j%2?'#4cbae5':'#a6eeff',x+.28*j-.81,.303,z+.58,.228,.437+rd()*.56);
    oval(g,'#f9feff',x+.55,.146,z+.55,.496,.275,.356);
  }else if(i===2){
    tube(g,p[5],x,.028,z,1.319,1.2,.023,14).scale.z*=.76;
    mushroom(g,x,z,h*.72,'#9580ff');
    mushroom(g,x+.699,z+.14,.926,'#ff83ae');
    for(let j=0;j<3;j++){
      const px=x-.56+j*.477;
      tube(g,'#77cc85',px,.064,z+.481,.334,.3,.044,9);
      if(j%2===0)flower(g,px,.216,z+.487,.245,p[8]);
    }
  }else if(i===3){
    rock(g,p[9],x,.245,z,1.144,.794,1.047,k);
    for(let j=0;j<3;j++){
      const f=gem(g,j%2?'#fc593c':'#ffb229',x+.4*j-.37,.826,z,.368,j%2?1.476:.931);
      f.rotation.z=(1-j)*.484;
    }
    gem(g,lit,x,2.548,z,.096,.211);
  }else{
    for(let j=0;j<2;j++)box(g,p[9],x,.136+j*.214,z,1.72-j*.387,.255,1.72-j*.387);
    tube(g,p[1],x,1.246,z,.387,.492,1.506,9);
    tube(g,amber,x,1.973,z,.573,.48,.179,9);
    gem(g,'#ec7efc',x,2.418,z,.344,.514);
    for(const sign of [-1,1])gem(g,'#d777da',x+sign*.733,.483,z,.138,.343);
  }
}
function wornStones(g,p,i){
  // Keep this seed independent so the patches never move trees or encounter sites.
  const rd=random(91+i),{x:vx,z:vz}=places(i)[6];
  const tawny=['#bb986d','#8eb2d1','#ae956b','#b46544','#9488a6'][i];
  const pale=['#dfc195','#ddf5ff','#d6c093','#ebbb8c','#d1c9d9'][i];
  for(const pts of trails(i)){
    for(let j=1;j<pts.length;j++){
      const [x,z]=pts[j-1],dx=pts[j][0]-x,dz=pts[j][1]-z,len=Math.hypot(dx,dz);
      for(let k=.41;k<len;k+=rd()*.46+.29){
        const side=rd()<.5?1:-1,off=(.69+rd()*.23)*side;
        const px=x+(dx*k+dz*off)/len,pz=z+(dz*k-dx*off)/len;
        const r=.048+rd()*.097;
        const pebble=tube(g,rd()<.73?tawny:pale,px,.016,pz,r,r,.008,6);
        pebble.scale.z*=.56;pebble.rotation.y=rd()*3;
        if(rd()<.23)rock(g,p[9],px+side*.146,.037,pz,.092,.061,.079,rd()*3);
      }
    }
  }
  const floor=tube(g,'#4b5962',vx,.018,vz,1.356,1.415,.035,12);
  floor.scale.z*=.752;
  for(const radius of [.81,1.24]){
    ring(g,'#d4ad6e',vx,.039,vz,radius,.017,Math.PI/2).scale.y*=.746;
  }
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    box(g,j%3?'#8a9b95':'#e2bd81',vx+Math.sin(a),.044,vz+.744*Math.cos(a),.063,.013,.149,a);
  }
  for(let j=0;j<5;j++){
    const f=(j+.3)/5;
    const stone=tube(g,j%2?p[9]:'#9da799',vx*(1-f),.021,vz+(9-vz)*f,.367,.395,.037,7);
    stone.scale.z*=.71;stone.rotation.y=j*2.395;
  }
}
function terrain(g,s,p,rd){
  const i=s.stage,c=chapters[i];
  if(c){
    box(g,p[0],0,-.54,16.72,90,1.08,34.6);
    box(g,p[0],0,-.54,-29.39,90,1.08,52);
    box(g,p[5],0,-.292,-2,87,.22,3);
    for(let j=0;j<83;j++){
      const x=rd()*50-25,z=-2+rd()*2.5-1.25;
      if(Math.abs(x-c.bridge)<1.58)continue;
      box(g,i===3?'!#ffdb46':'!#afffff',x,-.173,z,.09+rd()*.479,.023,.039);
      if(i===2&&j%3===0)tube(g,p[3],x,-.135,z,.33,.32,.072,8);
    }
    for(let j=0;j<12;j++)box(g,j%3?'#d88c4d':'#e9a158',c.bridge,.046,-3.86+j*.334,3.062,.172,.313);
    for(const sign of [-1,1]){
      const x=c.bridge+sign*1.48;
      for(const z of [-3.873,-2,-.116]){tube(g,wood,x,.377,z,.105,.13,1.068,8);tube(g,amber,x,.845,z,.12,.12,.094);}
      box(g,wood,x,.648,-2,.136,.146,3.905);
    }
  }else{
    box(g,p[0],0,-.55,0,90,1.1,90);townScene(g,s,rd,p);
  }
  for(const pts of trails(i))for(let j=1;j<pts.length;j++)path(g,p,pts[j-1],pts[j]);
  if(c)wornStones(g,p,i);
  for(let j=0;j<154;j++){
    const a=j*2.39996,x=(17.68+rd()*6)*Math.sign(Math.cos(a)),z=rd()*49-24.5;
    const top=j%2===0;
    const px=top?z:x,pz=top?x:z;
    if(pz>12&&Math.abs(px)<14)continue;
    if(i===3||i===4)rock(g,p[9],px,.16,pz,3.1,2.166+rd()*5,3.1,j);
    else pine(g,p,px,pz,4.08+rd()*6.36,i===1);
  }
  for(let j=0;j<82;j++){
    const side=j%4,r=13.978+rd()*2.6,b=rd()*31-15.5;
    const x=side<2?b:side===2?r:-r,z=side===0?-r:side===1?r:b;
    if(z>12&&Math.abs(x)<13.5){
      bush(g,p,x,z,.93,rd);continue;
    }
    if(i===4||i===3) {
      if(j%4===0)gem(g,p[8],x,1.32,z,1.284,3.304);
      else rock(g,p[9],x,.81,z,2.91,2+rd()*3.136,2.194,j);
    }else if(j%3||i===1)pine(g,p,x,z,3.491+rd()*4.492,i===1);
    else canopy(g,p,x,z,3.939+rd()*1.381,rd);
    bush(g,p,x*.916,z*.916,1.326,rd);
  }
  const sites=places(i);
  if(c)groves[i].forEach(([x,z],k)=>grove(g,p,i,x,z,k,rd));
  else{
    for(const sign of [-1,1]){
      // The low flower beds are decorative and can be walked through.
      for(const d of [4,9])lantern(g,d*sign,7.54,1.346);
      for(let j=0;j<15;j++)flower(g,(4.126+j*.342)*sign,.239,7.937,.215,j%2?amber:'#fd7282');
    }
  }
  for(let j=0;j<284;j++){
    const x=rd()*24-12,z=rd()*24-12;
    if(!walkable(i,x,z)||(i>=0 && Math.abs(z+2)<1.99)||sites.some(o=>Math.hypot(x-o.x,z-o.z)<1.58))continue;
    if(i>=0&&trails(i).some(line=>line.slice(1).some(([bx,bz],k)=>{
      const [ax,az]=line[k],vx=bx-ax,vz=bz-az;
      const t=Math.min(1,Math.max(0,((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz)));
      return Math.hypot(x-ax-t*vx,z-az-t*vz)<1.069;
    })))continue;
    if(j%11===0)bush(g,p,x,z,.56,rd);
    else if(j%13===0&&i<=2)mushroom(g,x,z,.478,p[8]);
    else if(j%13===0)gem(g,i===4?'#dd93f8':'#ffe25e',x,.236,z,.124,.331);
    else if(j%4===0)rock(g,p[9],x,.039,z,.249,.163,.212);
    else if(j%6===0)flower(g,x,.246,z,.193,j%12===0?p[8]:cream);
    else for(let k=-1;k<=1;k++)rock(g,p[3],x+k*.089,.109,z,.073,.143+rd()*.155,.061);
  }
  if(c){
    const [x,z]=c.points[3];
    if(s.progress[i]&8){
      for(let k=0;k<13;k++){
        const a=k*.483,x1=x+Math.cos(a)*1.85,z1=z+Math.sin(a)*1.51;
        flower(g,x1,.437,z1,.263,k%2===0?'#ffc428':cream);
        branch(g,p[1],[x1,0,z1],[x1,.39,z1],.031);
      }
    }
    for(const sign of [-1,1]){
      const sx=x+sign*2.173;
      tube(g,p[9],sx,1.26,z-.722,.441,.585,2.601,7);
      tube(g,amber,sx,2.453,z-.722,.554,.554,.154,7);
      gem(g,s.progress[i]&8?'!#ffff92':'#d782ff',sx,3.036,z-.722,.436,.679);
      lantern(g,c.bridge+sign*2.133,-.081,1.061);
    }
  }
}
// Layered hills, water, trees and a castle seen from the story and encounter cameras.
function vista(g,p,rd,i,title,fight){
  for(let j=0;j<15;j++){
    const x=(j-7)*4.57;
    rock(g,j%2?'#73b5b4':'#669caa',x,-2.54,-21-rd()*3,7.331,4.51+rd()*4.942,6.5,j);
    oval(g,p[1],x,-3.02,-15.8-rd()*1.626,6.125,3.41+rd()*2.999,4.17);
    if(!title&&j%2===0)for(let k=0;k<4;k++)oval(g,'!#fff9e6',x+1.24*k,6.331+rd()*1.423,-18,2.218,.554+rd(),1.27);
  }
  box(g,p[5],0,-.656,-9,80,.69,18);
  box(g,p[0],0,-.562,-15.2,70,1,15);
  if(title||i===4)castle(g,title?.44:0,-13,title?1.034:1.343,i===4);
  if(title){
    oval(g,'!#fff0c2',3.55,5.58,-15.6,1.597,1.597,.37);
    ring(g,'!#fad2aa',3.55,5.58,-15.6,1.865,.019);
    for(let i=0;i<98;i++){
      const y=3.49+rd()*6.878,x=rd()*26-13;
      gem(g,'!#fff0d1',x,y,-14,.023,.061);
    }
  }
  for(let j=0;j<41;j++){
    const x=rd()*39-19.5,z=rd()*-4-7.719;
    if(title&&Math.abs(x)<3.9)continue;
    pine(g,p,x,z,1.999+rd()*3.401,i===1);
  }
  for(let j=0;j<90;j++)
    box(g,i===3?'!#ffe889':'!#c6fff9',rd()*25-12.5,-.297,-3.23-rd()*4.34,.131+rd()*.936,.014,.042);
  box(g,p[0],0,-.53,5.36,55,1.06,16.96);
  for(let j=0;j<45;j++){
    const x=rd()*26-13;
    rock(g,p[0],x,-.281,-2.468-rd()*.723,1.427,.35,.872,j);
    if(Math.abs(x)>3.25)bush(g,p,x,-2.626,1.015,rd);
  }
  for(const s of [-1,1]){
    for(let j=0;j<5;j++){
      const x=s*((title?6.493:6.592)+rd()*3.904),z=rd()*5.15-4.192;
      if(i===1||i===4)pine(g,p,x,z,5.86+rd()*3,i===1);
      else canopy(g,p,x,z,4.314+rd()*2.773,rd,j<2);
    }
    fence(g,s<0?-6.396:2.474,-2.08,4,s*.091);
    lantern(g,s*3.69,-1.731,1.661);
  }
  if(title){
    for(const s of [-1,1]){
      const x=s*4.981;
      branch(g,bark,[x,0,.32],[x+s*.1,3.721,.127],.521,.34);
      branch(g,wood,[x,1.85,.22],[s*3.472,3.84,.24],.276,.102);
      for(let a=0;a<11;a++){
        const bx=s*(4.467+rd()*3.529),by=4.742+rd()*.825;
        oval(g,p[a%3+1],bx,by,.404+rd(),.979,.683,.889);
        for(let k=0;k<4;k++)rock(g,p[k%3+1],bx+rd()-.5,by-.481,.512+rd(),.349,.238,.364);
      }
      for(let k=0;k<7;k++)bush(g,p,s*(3.213+rd()*1.6),rd()*2.339-1.418,.98,rd);
    }
    path(g,p,[-1.211,-3.147],[.881,.058],.963);
    path(g,p,[.881,.058],[-.113,4.561],1.291);
  }else if(fight){
    const disc=tube(g,'#485167',0,-.025,0,4.51,4.6,.09,48);disc.scale.z*=.584;
    for(const r of [2.95,3.11,4.02,4.32])ring(g,'#ac916b',0,.024,0,r,.016,Math.PI/2).scale.y*=.58;
    for(let j=0;j<36;j++){
      const a=j*Math.PI/18;
      const x=Math.cos(a),z=Math.sin(a)*.58;
      box(g,j%3?'#69758a':'#d7b87a',4.172*x,.026,4.172*z,.119,.009,j%3?.065:.14,-a);
      if(!(j%3))branch(g,'#88929f',[x*3.11,.024,z*3.11],[x*4.02,.024,z*4.02],.012);
    }
    for(const sign of [-1,1]){
      for(let j=0;j<4;j++){
        const x=sign*(.161+j*.207),z=-2.6;
        const h=j===0?1.33:1-j*.167;
        gem(g,'#27384c',x,h*.284,z,.192,h*.673).rotation.z=-sign*j*.108;
        gem(g,'!#88decf',x,.762*h,z+.058,.044,h*.132);
      }
    }
  }else{
    const disc=tube(g,p[4],0,-.025,0,4.51,4.6,.094,48);disc.scale.z*=.584;
    ring(g,cream,0,.034,0,3.548,.041,Math.PI/2).scale.y*=.554;
  }
  if(title){
    for(let i=0;i<17;i++){
      const x=rd()*8-4,z=rd()*.92+1.87;
      if(x>-.81&&x<3.68)continue;
      if(i%6===0)mushroom(g,x,z,.63);
      else if(i%3===0)bush(g,p,x,z,.492,rd);
      else{
        const r=.108+rd()*.149;flower(g,x,r*1.449,z,r,i%2?cream:'#ff8f63');
        for(const s of [-1,1])oval(g,p[2],x+s*r*.537,r*.598,z,r*.421,r*.825,r*.31,-s*.656);
      }
    }
    for(let j=0;j<8;j++)pine(g,p,rd()*4.3-6.312,-9-rd(),1.842+rd()*2.042);
  }
  for(let j=0;j<124;j++){
    const x=rd()*12-6,z=rd()*5.147-2.78;
    if(Math.abs(x)<(title?3.796:3.54)&&z>-1.379&&(title?z<1.938:true))continue;
    const size=.081+rd()*.188;
    if(fight){
      if(Math.hypot(x,z/.584)<4.57)continue;
      rock(g,p[9],x,.018,z,size*1.471,size*1.21,size,j);
      if(j%7===0)gem(g,'#4b356a',x,.161,z,.112,.456).rotation.z=x*.065;
      if(j%9===0)gem(g,'!#ba95ff',x,.126,z,.071,.211);
    }
    else if(j%8===0)mushroom(g,x,z,.325+rd()*.372,i<1?'#f44235':p[8]);
    else if(j%4===0)rock(g,p[9],x,.024,z,size*2.2,size*1.091,size*1.552,j);
    else{
      branch(g,p[1],[x,0,z],[x,size*1.484,z],.027,.017,5);
      flower(g,x,size*1.479,z,size,[cream,p[8],'#ffbf27','#fff6e2'][j%4]);
      for(const sign of [-1,1])oval(g,p[2],x+sign*size*.603,.105,z,.061,size,.061,-sign*.791);
    }
  }
}
export function scenery(scene,s,mode){
  const stage=['field','battle'].includes(mode)?s.stage:0;
  const p=palettes[Math.max(stage,0)],rd=random(704+stage);
  const g=group(scene);
  if(mode==='field')terrain(g,s,p,rd);
  else if(mode==='room'){
    box(g,'#b86b39',0,-.336,0,13,.651,12);
    for(let i=-7;i<=7;i++)box(g,i%2?'#e9af68':'#dd9954',i*.941,0,0,.925,.045,12);
    box(g,'#ffe7b7',0,2,-3,13,5,.254);
    for(let i=-3;i<=3;i++)box(g,wood,i*2,2,-2.794,.181,5,.167);
    box(g,wood,0,.411,-2.792,13,.283,.236);
    box(g,'!#ade9f3',0,2.214,-2.721,2.878,2.118,.103);
    for(const s of [-1,1])box(g,'#df5067',s*1.606,2.186,-2.602,.554,2.558,.238);
    box(g,wood,0,2.21,-2.603,.094,2.148,.135);box(g,wood,0,2.205,-2.603,2.871,.1,.141);
    bed(group(g,0,.019,-.62));tube(g,'#3eaf91',0,.047,.127,2.621,2.621,.031,40);
    for(const s of [-1,1])lantern(g,s*2.637,-1.451,1.36);
  }else vista(g,p,rd,stage,mode==='title'||mode==='dress',mode==='battle');
  return pack(g);
}
