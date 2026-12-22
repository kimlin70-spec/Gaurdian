import {group,oval,tube,branch,gem,pack,star,flower,eyes,smile} from './models.mjs';

const fur={
 guide:['#f88c21','#fff3d0'],rabbit:['#fff5e2','#ffd6c7'],deer:['#bb6439','#ffe5c0'],
 penguin:['#305375','#fffaf1'],owl:['#b5805c','#ffedc6'],frog:['#89db44','#fffba8'],
 otter:['#995638','#ffdc9d'],panda:['#d45323','#ffecd1'],goat:['#fff1c7','#eab481'],
 cat:['#625576','#fff3cd'],bat:['#704696','#b995df'],milkku:['#fff8e8','#f8e3cc'],
 bear:['#af5e33','#ffd59c'],wolf:['#82b7d1','#effdff'],croc:['#34966f','#c0e564'],
 dragon:['#e35535','#ffbd3c'],king:['#4f3277','#bba1ed']
};
const ink='#392031',gold='#ffb733',pink='#ff948b';
export function animal(parent,id,shadow=false){
  const tainted={
    bear:['#543049','#998083'],wolf:['#294168','#a7ccdf'],croc:['#1e4040','#789570'],
    dragon:['#711f3a','#c5774a'],king:['#2c204b','#9376c2']
  };
  const armored=shadow&&Object.hasOwn(tainted,id);
  const [coat,trim]=armored?tainted[id]:fur[id],root=group(parent),body=group(root),trunk=group(body),
    head=group(body,0,.83,0),tail=group(body,0,.37,-.27),feet=[];
  const is=(...ids)=>ids.includes(id);
  const bird=is('penguin','owl'), long=is('croc','dragon'), king=id==='king';
  oval(trunk,coat,0,.382,0,.375,.385,.32);
  oval(trunk,trim,0,.37,.125,.302,.3,.234);
  oval(head,coat,0,.029,0,.535,.456,.446);
  for(const s of [-1,1]){
    const foot=group(root,s*.179,.181,0);feet.push(foot);
    oval(foot,bird?gold:coat,0,-.073,.049,.134,.111,.191);
    oval(trunk,coat,s*.301,.366,.055,.104,.206,.12,s*.383);
    if(is('rabbit')){
      const ear=group(head,s*.217,.282,-.016);ear.rotation.z=-s*.22;
      oval(ear,coat,0,.274,0,.142,.351,.125);
      oval(ear,pink,0,.297,.044,.089,.271,.094);
    }else if(is('guide','cat','wolf','bat')){
      const ear=group(head,s*.34,.323,-.055);ear.rotation.z=-s*.46;
      tube(ear,coat,0,.108,0,.025,.221,.421,9);
      tube(ear,is('wolf')?trim:pink,0,.131,.058,.012,.145,.312,9);
      oval(head,coat,s*.4,-.055,.033,.202,.147,.21,-s*.34);
    }else if(is('deer','goat','dragon')){
      oval(head,coat,s*.469,.157,0,.137,.217,.12,-s*1.094);
      const bone=is('deer')?'#704025':gold;
      branch(head,bone,[s*.27,.293,0],[s*.39,.698,-.095],.087,.024);
      if(is('deer'))branch(head,bone,[s*.319,.478,-.035],[s*.543,.565,-.091],.051,.023);
    }else if(!bird&&!king&&!long){
      oval(head,coat,s*.379,.305,-.036,.178,.18,.14);
      oval(head,is('frog')?trim:pink,s*.38,.335,.053,.113,.109,.055);
    }
    if(bird||is('panda')){
      oval(head,trim,s*.188,0,.317,.236,.274,.119,s*.18);
      if(is('panda'))oval(head,'#682f2a',s*.236,-.06,.4,.111,.137,.061,-s*.52);
    }
    if(is('guide','wolf','cat')){
      oval(head,trim,s*.221,-.154,.292,.291,.163,.119,s*.298);
    }
    if(is('milkku')){
      for(let i=0;i<=5;i++){
        const a=(i+.25)*.482;
        oval(head,coat,s*Math.sin(a)*.45,.044+Math.cos(a)*.416,.058,.19,.18,.234);
        if(i<3)oval(head,coat,s*Math.sin(a)*.36,.086+Math.cos(a)*.298,.265,.145,.142,.145);
      }
      oval(head,coat,s*.495,-.113,0,.155,.254,.192);
      oval(trunk,coat,s*.245,.285,.036,.176,.167,.251);
    }
    if(is('bat','dragon','king')){
      const wing=group(trunk,s*.231,.45,-.147);wing.rotation.z=s*.27;
      for(let j=0;j<3;j++)oval(wing,king?'#321945':coat,s*(.28+.162*j),.016+.059*j,0,.144,.26-.021*j,.067,-s*.543);
    }
  }
  if(!is('frog','king')&&!bird){
    oval(head,is('rabbit','milkku')?'#fff7e6':trim,0,-.127,long?.416:.343,long?.398:.235,long?.173:.155,long?.293:.156);
    if(!long)oval(head,is('rabbit')?pink:ink,0,-.074,.49,.067,.049,.034);
    else for(const s of [-1,1]){
      oval(head,ink,s*.119,-.036,.637,.034,.027,.028);
      tube(head,'#ffffe4',s*.221,-.212,.625,.041,.007,.122,6);
    }
  }else if(bird)tube(head,gold,0,-.097,.444,.069,.01,.14,6);
  if(king){
    oval(head,'#302041',0,-.036,.226,.426,.313,.272);
    tube(trunk,'#4d2260',0,.341,0,.26,.521,.581);
    tube(trunk,gold,0,.09,0,.502,.526,.063);
    gem(trunk,'#ed5c9a',0,.349,.431,.093);
  }
  if(is('bear','king','croc','wolf','dragon')){
    tube(head,gold,0,.473,0,.264,.204,.161);
    for(let i=0;i<5;i++)gem(head,gold,.207*Math.sin(i*1.257),.569,.207*Math.cos(i*1.257),.063,.135);
    gem(head,shadow?'#9025cc':'#31ffc6',0,.499,.251,.067);
  }
  if(armored){
    const plate='#202438',edge='#af7752',crystal='!#ff79be';
    // Broken pieces of the city wall bind each guardian until purification.
    tube(trunk,plate,0,.423,0,.446,.368,.246,9);
    tube(trunk,edge,0,.323,0,.392,.381,.031,9);
    gem(trunk,edge,0,.404,.427,.106,.168);
    gem(trunk,crystal,0,.406,.48,.059,.092);
    for(const s of [-1,1]){
      const shoulder=group(trunk,s*.4,.412,.052);
      shoulder.rotation.z=-s*.394;
      tube(shoulder,plate,0,0,0,.104,.201,.237,7);
      tube(shoulder,edge,0,-.122,0,.209,.22,.034,7);
      gem(shoulder,'#63436c',s*.082,.152,0,.101,.215);
      gem(shoulder,crystal,s*.104,.218,.029,.046,.131);
      const z=king?.511:.44;
      branch(head,plate,[s*.02,.142,z],[s*.383,.254,z-.137],.079,.105,6);
      branch(head,edge,[s*.05,.106,z+.055],[s*.426,.212,z-.067],.018,.031,6);
      gem(head,plate,s*.434,.041,.248,.133,.261).rotation.z=s*.24;
      gem(head,edge,s*.48,.21,.242,.068,.202).rotation.z=-s*.631;
    }
    gem(head,edge,0,.224,.432,.123,.214);
    gem(head,crystal,0,.223,.495,.074,.131);
  }else if(is('guide','rabbit','milkku','bear','wolf','panda','cat')){
    const scarf=is('guide','bear')?'#14856e':is('milkku')?'#2d94cf':'#ed5356';
    tube(trunk,scarf,0,.553,0,.409,.342,.158);
    oval(trunk,scarf,-.271,.399,.203,.112,.24,.055,-.58);
    star(trunk,gold,0,.488,.366,.101);
  }
  if(is('guide','rabbit'))flower(head,.34,.292,.255,.116,is('rabbit')?'#ffbb3a':'#fff5ca');
  if(is('guide','wolf','cat','panda','otter')){
    oval(tail,coat,.255,.087,-.128,.218,.356,.213,-.96);
    oval(tail,coat,.524,.241,-.111,.217,.31,.183,-.642);
    oval(tail,trim,.658,.398,-.123,.178,.217,.171,-.67);
  }else if(is('milkku')){
    for(let j=0;j<8;j++)oval(tail,coat,.438+.154*Math.cos(j*.61-1.64),.179+.167*Math.sin(j*.61-1.64),0,.096);
  }else oval(tail,coat,0,.016,-.072,.152);
  if(king||shadow){
    for(const s of [-1,1]){
      oval(head,shadow?'!#ff86ca':'!#ffe875',s*.202,.027,king?.468:.436,.044,.081,.042,-s*.21);
      if(shadow)oval(head,'#371a4e',s*.205,.124,.42,.111,.03,.033,s*.351);
    }
  }else{
    eyes(head,.211,.016,bird||is('panda')?.44:.407,.057);
  }
  if(!long&&!bird&&!king&&!shadow)smile(head,is('frog')?-.106:-.175,is('frog')?.439:.496,.75);
  [trunk,head,tail,...feet].forEach(pack);
  return {root,body,head,update(t,walk=0,cast=0){
    const hop=Math.abs(Math.sin(t*7))*walk;
    body.position.y=.025*Math.sin(t*3.2)+hop*.173+cast*.153+(is('bat','owl')?.252+.085*Math.sin(t*3.2):0);
    body.rotation.x=cast*.356;
    head.rotation.z=.065*Math.sin(t*1.7);head.rotation.y=.092*Math.sin(t*1.391);
    tail.rotation.z=.186*Math.sin(t*6);
    feet.forEach((leg,i)=>{leg.rotation.x=(i?1:-1)*walk*.64*Math.sin(t*9);leg.position.y=.181+hop*.12;});
  }};
}
