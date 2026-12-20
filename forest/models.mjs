import * as T from '../vendor/three.module.min.js';

const shapes=new Map(), paint=new Map();
const colored=new T.MeshLambertMaterial({vertexColors:true});
const luminous=new T.MeshBasicMaterial({vertexColors:true});
export function group(parent,x=0,y=0,z=0){
  const o=new T.Group();if(parent)parent.add(o);o.position.set(x,y,z);return o;
}
function primitive(parent,type,build,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  if(!shapes.has(type))shapes.set(type,build());
  if(!paint.has(c)){
    const lit=typeof c==='string'&&c[0]==='!';
    paint.set(c,lit?new T.MeshBasicMaterial({color:c.slice(1)}):new T.MeshLambertMaterial({color:c}));
  }
  const o=new T.Mesh(shapes.get(type),paint.get(c));
  o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(w,h,d);parent.add(o);return o;
}
export const oval=(p,c,x,y,z,w,h=w,d=w,rz=0,rx=0)=>primitive(p,'oval',()=>new T.SphereGeometry(1,14,10),c,x,y,z,w,h,d,rx,0,rz);
export const rock=(p,c,x,y,z,w,h=w,d=w,ry=0)=>primitive(p,'rock',()=>new T.DodecahedronGeometry(1),c,x,y,z,w,h,d,0,ry);
export const box=(p,c,x,y,z,w,h,d,ry=0,rz=0)=>primitive(p,'box',()=>new T.BoxGeometry(),c,x,y,z,w,h,d,0,ry,rz);
export const tube=(p,c,x,y,z,top,base,h,n=12)=>primitive(p,'tube'+n+':'+top/base,()=>new T.CylinderGeometry(top/base,1,1,n),c,x,y,z,base,h,base);
export const ring=(p,c,x,y,z,r,t,rx=0)=>primitive(p,'ring'+t/r,()=>new T.TorusGeometry(1,t/r,7,24),c,x,y,z,r,r,r,rx);
export const gem=(p,c,x,y,z,r,h=r*1.5)=>primitive(p,'gem',()=>new T.OctahedronGeometry(1),c,x,y,z,r,h,r);
export function branch(p,c,a,b,r,r2=r,n=9){
  const from=new T.Vector3(...a),to=new T.Vector3(...b),m=from.clone().lerp(to,.5);
  const o=tube(p,c,m.x,m.y,m.z,r2,r,from.distanceTo(to),n);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.sub(from).normalize());return o;
}
export function star(p,c,x,y,z,r){
  return primitive(p,'star',()=>{
    const s=new T.Shape();
    for(let i=0;i<10;i++){
      const a=Math.PI*.2*i,t=i%2?.5:.94;
      s[i?'lineTo':'moveTo'](Math.sin(a)*t,Math.cos(a)*t);
    }
    s.closePath();return new T.ExtrudeGeometry(s,{depth:.15,bevelSegments:1,bevelThickness:.09,bevelSize:.07});
  },c,x,y,z,r,r,r);
}
// Pack decorations and each moving limb into indexed, vertex-coloured batches.
// Primitive buffers are shared. Only the merged geometry belongs to this scene.
export function pack(root) {
  const batches=[[],[]];
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert();
  root.traverse(o=>{if(o.isMesh)batches[o.material.isMeshBasicMaterial?1:0].push(o);});
  root.clear();
  batches.forEach((list,k)=>{
    if(!list.length)return;
    let count=0,inds=0;
    for(const o of list){const g=o.geometry;count+=g.attributes.position.count;inds+=g.index?.count??g.attributes.position.count;}
    const pos=new Float32Array(count*3),norm=new Float32Array(count*3),rgb=new Float32Array(count*3);
    const idx=count>65535?new Uint32Array(inds):new Uint16Array(inds);
    let off=0,ix=0;
    const m=new T.Matrix4(),n=new T.Matrix3(),v=new T.Vector3();
    for(const o of list){
      const {attributes:a,index}=o.geometry;
      const color=o.material.color;
      m.multiplyMatrices(inv,o.matrixWorld);n.getNormalMatrix(m);
      for(let j=0;j<a.position.count;j++){
        const i=(off+j)*3;
        v.fromBufferAttribute(a.position,j).applyMatrix4(m).toArray(pos,i);
        v.fromBufferAttribute(a.normal,j).applyNormalMatrix(n).toArray(norm,i);
        const f=k?1:.94+.06*v.y;
        rgb[i]=color.r*f;rgb[i+1]=color.g*f;rgb[i+2]=color.b*f;
      }
      for(let j=0;j<(index?.count??a.position.count);j++)idx[ix++]=off+(index?index.array[j]:j);
      off+=a.position.count;
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(norm,3));
    geo.setAttribute('color',new T.BufferAttribute(rgb,3));geo.setIndex(new T.BufferAttribute(idx,1));
    const mesh=new T.Mesh(geo,k?luminous:colored);mesh.castShadow=!k;mesh.receiveShadow=!k;mesh.userData.packed=true;
    root.add(mesh);
  });
  return root;
}
export function disposeModel(root){
  root.traverse(o=>{if(o.userData.packed)o.geometry.dispose();});
  root.removeFromParent();
}
const cream='#fff4d5',gold='#ffb82f',ink='#341d32',rose='#f57b72',green='#168271';
export function flower(p,x,y,z,r,c=cream){
  for(let i=0;i<5;i++){
    const a=i*1.257;
    oval(p,c,x+Math.sin(a)*r*.6,y+Math.cos(a)*r*.6,z,r*.4,r*.51,r*.26,-a);
  }
  oval(p,gold,x,y,z+r*.18,r*.44,r*.44,r*.27);
}
export function smile(p,y,z,size){
  const o=group(p,0,y,z);o.scale.setScalar(size);
  for(const s of [-1,1]){
    branch(o,ink,[0,0,0],[s*.045,.009,-.002],.012);
    branch(o,ink,[s*.045,.009,-.002],[s*.077,.042,-.005],.012,.009);
  }
}
export function eyes(p,x,y,z,r,blue=false){
  for(const s of [-1,1]){
    const eye=group(p,x*s,y,z);eye.rotation.y=s*.25;
    oval(eye,ink,0,0,0,r,r*1.39,r*.56);
    if(blue){
      oval(eye,'#356691',0,-r*.4,r*.2,r*.9,r*.93,r*.43);
      oval(eye,'#242037',0,r*.09,r*.35,r*.76,r*1.05,r*.34);
      branch(eye,ink,[s*r*.2,r*.98,0],[s*r*1.26,r*1.4,0],r*.21,r*.09);
    }
    oval(eye,'!#fffcf3',-r*.28,r*.53,r*.58,r*.33,r*.37,r*.19);
    oval(eye,'!#fff7df',r*.34,-r*.58,r*.58,r*.14,r*.14,r*.1);
    oval(eye,rose,s*r*.87,-r*1.46,-r*.39,r*.91,r*.38,r*.26);
  }
}
export const skinColors=['#ffce9f','#df986b','#9b5940','#ffe0bf'];
export const hairColors=['#663129','#231b2d','#ffc358','#b6423c'];
export const dressColors=['#ae344b','#127975','#524b9e','#dc7034'];
export function heroine(parent,look){
  const root=group(parent),body=group(root),suit=group(body),head=group(body,0,1.786,0);
  head.scale.setScalar(.739);
  const [skin,hair,dress]=[skinColors[look[0]],hairColors[look[1]],dressColors[look[2]]];
  const limbs=[],arms=[];
  for(const sign of [-1,1]){
    const leg=group(root,sign*.16,.74,0);limbs.push(leg);leg.scale.set(.94,1.18,.94);
    oval(leg,'#223042',0,-.24,0,.122,.29,.124);
    tube(leg,'#432b30',0,-.416,0,.15,.135,.23);
    tube(leg,'#b35b31',0,-.342,0,.16,.16,.075);
    oval(leg,'#8d402a',0,-.49,.05,.149,.124,.211);
    oval(leg,'#472437',0,-.563,.06,.15,.052,.205);
    oval(leg,gold,sign*.13,-.416,.07,.039);
    const arm=group(body,sign*.31,1.16,0);arms.push(arm);
    oval(arm,'#283347',0,-.156,0,.123,.25,.132);
    oval(arm,dress,0,-.035,0,.175,.146,.185);
    tube(arm,gold,0,-.087,0,.168,.171,.026);
    tube(arm,'#693c30',0,-.303,0,.132,.114,.19);
    tube(arm,gold,0,-.395,0,.125,.123,.087);
    oval(arm,skin,0,-.48,0,.122,.132,.114);
    arm.rotation.z=sign*.24;
  }
  const wand=group(arms[1],.05,-.45,.09);
  wand.rotation.z=-.39;
  tube(wand,'#7b3924',0,.02,0,.041,.034,1.36);
  for(const y of [-.61,.494,.59])tube(wand,gold,0,y,0,.067,.058,.069);
  ring(wand,gold,0,.81,0,.193,.026);
  gem(wand,gold,0,.83,0,.12,.32);
  gem(wand,'!#97ffdc',0,.82,.006,.16,.238);
  for(const s of [-1,1])branch(wand,gold,[0,.49,0],[s*.244,.835,0],.037,.006);
  tube(suit,'#20293c',0,1.05,0,.296,.24,.45);
  tube(suit,'#172336',0,.698,0,.31,.437,.29,22);
  tube(suit,dress,0,.781,0,.273,.459,.311,22);
  tube(suit,gold,0,.635,0,.456,.461,.023,22);
  tube(suit,'#63372b',0,.93,0,.302,.323,.128,18);
  for(const s of [-1,1]){
    oval(suit,dress,s*.15,1.21,-.16,.271,.18,.28);
    oval(suit,dress,s*.137,.875,-.342,.299,.546,.127,s*.236,-.32);
    oval(suit,'#67382b',s*.34,.88,.075,.117,.122,.137);
    box(suit,gold,s*.349,.909,.207,.089,.043,.018);
  }
  box(suit,'#885839',-.046,1.067,.262,.103,.413,.048,0,-.76);
  tube(suit,dress,0,1.287,0,.313,.407,.151,22);
  tube(suit,gold,0,1.217,0,.406,.412,.028,22);
  gem(suit,gold,0,1.208,.406,.095,.133);
  gem(suit,'!#80edd6',0,1.207,.45,.065,.089);
  box(suit,gold,0,.931,.325,.176,.12,.033);
  box(suit,'#56352c',0,.931,.343,.121,.071,.018);
  oval(head,hair,0,.035,-.107,.763,.763,.694);
  oval(head,skin,0,-.074,.055,.663,.605,.604);
  for(const s of [-1,1]){
    oval(head,skin,s*.624,-.153,.085,.117,.133,.108);
    oval(head,gold,s*.68,-.264,.127,.046);
    oval(head,hair,s*.59,.01,.207,.131,.418,.185,s*.18);
    oval(head,hair,s*.537,-.22,-.047,.23,.392,.408,-s*.18);
    if(look[3]===1)oval(head,hair,s*.34,-.375,-.34,.404,.73,.357,s*.15);
    if(look[3]===2){
      oval(head,dress,s*.699,-.137,-.113,.15,.148,.162);
      oval(head,hair,s*.86,-.328,-.183,.25,.38,.256,s*.47);
    }
  }
  if(look[3]===3){
    oval(head,dress,0,.65,-.21,.312,.155,.32);
    oval(head,hair,0,.81,-.31,.365,.317,.354);
  }
  oval(head,hair,-.24,.38,.376,.462,.267,.217,.65);
  oval(head,hair,.295,.374,.375,.392,.289,.205,-.75);
  oval(head,hair,-.077,.418,.45,.224,.345,.173,-.58);
  eyes(head,.243,-.122,.611,.073,true);smile(head,-.342,.607,.83);
  for(const s of [-1,1])branch(head,hair,[s*.159,.032,.642],[s*.34,.064,.566],.018,.012);
  if(look[4]===0){
    oval(head,'#72c639',.51,.51,.446,.078,.184,.064,-.5);
    oval(head,'#259150',.636,.371,.417,.083,.186,.06,-1.22);
    flower(head,.501,.302,.553,.16);
  }
  if(look[4]===1)for(const s of [-1,1])oval(head,dress,s*.2,.713,-.02,.231,.166,.13,s*.45);
  if(look[4]===2){
    tube(head,gold,0,.713,.02,.352,.276,.219);
    for(let i=0;i<6;i++)gem(head,gold,Math.sin(i*Math.PI/3)*.31,.82,.02+Math.cos(i*Math.PI/3)*.31,.084,.169);
    gem(head,'#17e4d5',0,.771,.36,.079);
  }
  if(look[4]===3){star(head,gold,-.47,.282,.551,.18);star(head,cream,-.338,.414,.54,.083);}
  [suit,head,...limbs,...arms].forEach(pack);
  return {root,body,head,update(t,walk=0,cast=0){
    const step=Math.sin(t*11)*walk;
    body.position.y=.115+.026*Math.sin(t*2.9)+Math.abs(step)*.078;
    body.rotation.x=.085*walk;head.rotation.z=.034*Math.sin(t*1.95)+.046*step;
    head.rotation.y=.064*Math.sin(t*1.42)*(1-walk);
    limbs.forEach((leg,i)=>{leg.rotation.x=step*(i?1:-1)*.68;});
    arms[0].rotation.x=step*.56-.08;
    arms[1].rotation.x=-.25-step*.27-cast*1.25;
    arms[1].rotation.z=.23+.058*Math.sin(t*2.1)+cast*.34;
  }};
}
