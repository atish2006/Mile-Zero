import {DEFAULT_OUTFIT,outfitById} from './economy.mjs';
import {makeBurger} from './burger-model.mjs';
import {BENCH_TOP} from './park.mjs';
import {startGait,advanceGait,solveLeg,UPPER_LEG,LOWER_LEG,ANKLE_HEIGHT,HIP_WIDTH,WALK_SPEED,RUN_SPEED} from './leg-gait.mjs';

// Original low-poly rig from the supplied three-view streetwear reference.
// Local forward is -Z. Both renderers draw the same faceted geometry.
export function makeStreetDriver(T){
 const root=new T.Group();root.name='Driver';
 const rig=new T.Group();root.add(rig);
 const c={cotton:0xefefed,collar:0xd4d5d3,skin:0xc38e6c,ear:0xad7558,
  eyes:0x342929,hair:0x17191f,lock:0x242630,glove:0x20252c,sleeve:0x181a21,
  denim:0x333734,waist:0x2a2e2c,shoe:0xeceeea,sole:0xb9c0bb};
 const mats=new Map();
 function mesh(p,geo,color,x=0,y=0,z=0){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,flatShading:true,roughness:.9}));
  const m=new T.Mesh(geo,mats.get(color));m.position.set(x,y,z);p.add(m);return m;
 }
 function group(p,name,x=0,y=0,z=0){
  const q=new T.Group();q.name=name;q.position.set(x,y,z);p.add(q);return q;
 }
 function chip(p,color,x,y,z,w,h,d){
  const m=mesh(p,new T.IcosahedronGeometry(1,0),color,x,y,z);m.scale.set(w,h,d);return m;
 }
 function box(p,color,x,y,z,w,h,d){return mesh(p,new T.BoxGeometry(w,h,d),color,x,y,z);}
 // Octagonal cross-sections with paired planes at the front and back.
 function shape(p,color,rows){
  const a=[],idx=[];
  for(const [y,w,d,x=0,z=0] of rows)for(let k=0;k<8;k++){
   const t=(k+.5)*Math.PI/4;a.push(x+Math.sin(t)*w,y,z-Math.cos(t)*d);
  }
  for(let k=0;k<8;k++){
   const j=(k+1)%8;
   for(let row=1;row<rows.length;row++){
    const lo=(row-1)*8,hi=row*8;
    idx.push(lo+k,hi+k,hi+j,lo+k,hi+j,lo+j);
   }
  }
  const top=(rows.length-1)*8;
  for(let i=1;i<7;i++)idx.push(0,i,i+1,top,top+i+1,top+i);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(idx);
  const flat=g.toNonIndexed();flat.computeVertexNormals();return mesh(p,flat,color);
 }
 function taper(p,color,a,b,r1,r2,sides=6){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),mid=A.clone().add(B).multiplyScalar(.5);
  const m=mesh(p,new T.CylinderGeometry(r2,r1,v.length(),sides),color,...mid.toArray());
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;
 }
 const pelvis=group(rig,'Hips');
 shape(pelvis,c.waist,[[-.078,.194,.103],[-.029,.222,.131],[.103,.205,.121]]);
 const upper=group(pelvis,'Shirt');
 shape(upper,c.cotton,[[.073,.205,.122],[.197,.201,.124],[.30,.226,.141],[.417,.253,.135],[.473,.174,.116],[.497,.093,.081]]);
 taper(upper,c.skin,[0,.473,-.003],[0,.565,-.009],.074,.064,8);
 taper(upper,c.collar,[0,.481,-.004],[0,.503,-.008],.095,.089,8);
 const head=group(upper,'Face',0,.56,-.013);
 shape(head,c.skin,[[0,.046,.060,0,-.040],[.035,.090,.090,0,-.013],[.115,.105,.105],[.192,.108,.108,0,.007],[.243,.078,.077,0,.017]]);
 for(const s of [-1,1]){
  chip(head,c.skin,s*.104,.103,.007,.029,.050,.030);
  chip(head,c.ear,s*.118,.106,-.004,.011,.025,.016);
  const eye=box(head,c.eyes,s*.045,.132,-.097,.045,.006,.006);eye.rotation.z=s*.045;
  const brow=box(head,c.ear,s*.046,.151,-.099,.049,.010,.006);brow.rotation.z=s*.10;
 }
 chip(head,c.skin,0,.103,-.107,.026,.036,.035);
 box(head,c.ear,0,.048,-.095,.039,.005,.006);
 const hair=group(head,'Swept black hair');
 shape(hair,c.hair,[[.113,.106,.070,0,.045],[.175,.121,.104,-.004,.025],[.226,.126,.116,-.006,.009],[.260,.098,.088,.001,.015],[.279,.051,.049,.021,.023]]);
 taper(hair,c.hair,[-.090,.224,-.066],[-.103,.119,-.031],.054,.005);
 taper(hair,c.hair,[.091,.224,-.045],[.109,.131,-.041],.046,.006);
 for(const [n,x] of [-.081,-.049,-.014,.020,.057].entries()){
  const y=.222+.030*Math.sin(n*.60);
  taper(hair,n%2?c.lock:c.hair,[x,y-.017,-.088],[x+.073,y+.068,.020+n*.008],.051,.002,5);
 }
 taper(hair,c.lock,[-.002,.243,.041],[.046,.296,.112],.055,.001,5);
 taper(hair,c.hair,[.063,.230,.061],[.115,.239,.133],.054,.001,5);
 const arms=[],legs=[];
 for(const s of [-1,1]){
  const label=s<0?'Left':'Right';
  const arm=group(upper,label+' shoulder',s*.217,.411,0);
  const fore=group(arm,label+' elbow',0,-.252,0);
  taper(arm,c.cotton,[0,.028,0],[0,-.106,0],.087,.069,8);
  taper(arm,c.skin,[0,-.107,0],[0,-.123,0],.065,.062,8);
  taper(arm,c.sleeve,[0,-.123,0],[0,-.250,0],.062,.049,8);
  chip(fore,c.sleeve,0,0,0,.053,.067,.048);
  taper(fore,c.sleeve,[0,.006,0],[0,-.204,-.006],.049,.034,8);
  taper(fore,c.skin,[0,-.200,-.006],[0,-.220,-.008],.034,.030,8);
  chip(fore,c.glove,0,-.250,-.010,.036,.060,.031);
  for(let i=0;i<4;i++)chip(fore,c.skin,(i-1.5)*.014,-.289+Math.abs(i-1)*.005,-.009,.009,.027,.011);
  chip(fore,c.skin,-s*.033,-.250,-.024,.012,.026,.012);
  arms.push({arm,fore});
  const thigh=group(rig,label+' hip'),shank=group(rig,label+' knee'),shoe=group(rig,label+' ankle');
  legs.push({side:s,thigh,shank,shoe});
  shape(thigh,c.denim,[[-UPPER_LEG,.062,.067],[-.279,.075,.083],[-.076,.095,.103],[.040,.098,.103]]);
  chip(shank,c.denim,0,0,0,.061,.069,.062);
  shape(shank,c.denim,[[-LOWER_LEG+.025,.042,.047],[-.255,.052,.061],[-.110,.061,.065],[.015,.061,.064]]);
  taper(shoe,c.skin,[0,.008,0],[0,.031,0],.041,.036);
  shape(shoe,c.sole,[[-ANKLE_HEIGHT,.067,.133,0,-.055],[-.050,.073,.137,0,-.055]]);
  shape(shoe,c.shoe,[[-.052,.071,.135,0,-.056],[-.019,.066,.120,0,-.051],[.012,.053,.085,0,-.029],[.019,.050,.055]]);
  for(let i=0;i<3;i++)box(shoe,c.sole,0,-.002-i*.010,-.067-i*.022,.055,.005,.010);
 }
 // Fitting-room variants share the body rig but use distinct layers and materials.
 const accessory={};
 const trimMat=new T.MeshStandardMaterial({color:0xe2be93,roughness:.82});
 function element(parent,geo,x,y,z){
  const piece=new T.Mesh(geo,trimMat);piece.position.set(x,y,z);parent.add(piece);return piece;
 }
 for(const type of ['zip','hood','track','suit']){
  const layer=new T.Group();layer.name='Outfit trim / '+type;upper.add(layer);accessory[type]=layer;
  if(type==='suit'){
   for(const side of [-1,1]){
    const lapel=element(layer,new T.BoxGeometry(.074,.286,.023),side*.063,.326,-.132);
    lapel.rotation.z=side*.37;
   }
   element(layer,new T.BoxGeometry(.044,.263,.025),0,.339,-.157);
  }else{
   element(layer,new T.BoxGeometry(.020,.289,.022),0,.294,-.139);
   for(const side of [-1,1]){
    const w=type==='track'?.115:.096;
    const detail=element(layer,new T.BoxGeometry(w,.021,.025),side*.106,type==='track'?.35:.173,-.136);
    detail.rotation.z=side*(type==='track'?.09:.37);
   }
   if(type==='hood'){
    const Hood=chip(layer,c.cotton,0,.472,.089,.155,.105,.107);
    Hood.name='Hood';
    for(const side of [-1,1])element(layer,new T.BoxGeometry(.016,.143,.020),side*.055,.381,-.138);
   }
  }
 }
 let worn=null;
 function dress(id=DEFAULT_OUTFIT){
  const o=outfitById(id)||outfitById(DEFAULT_OUTFIT);
  if(worn===o.id)return;
  worn=o.id;
  for(const [base,color] of [[c.cotton,o.top],[c.sleeve,o.inner],[c.collar,o.accent],[c.denim,o.pants],[c.waist,o.pants],[c.shoe,o.shoes]]){
   mats.get(base)?.color.setHex(color);
  }
  trimMat.color.setHex(o.accent);
  for(const [type,layer] of Object.entries(accessory))layer.visible=type===o.kind;
  root.userData.outfit=o.id;
 }
 dress();
 const meal=makeBurger(T);
 meal.position.set(-.015,-.252,-.061);
 arms[1].fore.add(meal);meal.visible=false;
 let gait=startGait(),lastX=null,lastZ=null,trackZ=0,wasWalking=false;
 function resetStride(){
  gait=startGait();lastX=lastZ=null;trackZ=0;wasWalking=false;
 }
 const down=new T.Vector3(0,-1,0),axis=new T.Vector3();
 function segment(part,from,to){
  part.position.set(...from);
  axis.set(to[0]-from[0],to[1]-from[1],to[2]-from[2]).normalize();
  part.quaternion.setFromUnitVectors(down,axis);
 }
 function pose(dt,player,x=0,z=0,onPlant){
  const sitting=player.seatedBlend||0,speed=player.speed||0,crouch=player.crouch||0,walking=player.mode==='foot'&&!crouch;
  // Drive cadence by actual travel, but step along a virtual straight track.
  // Turning rotates the whole character, never the knees or feet independently.
  const distance=lastX===null?0:Math.hypot(x-lastX,z-lastZ);
  if(!walking||!wasWalking||distance>RUN_SPEED*dt+.025)resetStride();
  else{
   trackZ-=distance;
   advanceGait(gait,0,trackZ,0,speed,dt,onPlant);
  }
  lastX=x;lastZ=z;wasWalking=walking;
  const run=Math.max(0,Math.min(1,(speed-WALK_SPEED)/(RUN_SPEED-WALK_SPEED))),gain=walking?gait.moving:0,p=gait.phase;
  const smooth=1-Math.exp(-14*dt);
  const turn=(obj,target,key='x')=>obj.rotation[key]+=(target-obj.rotation[key])*smooth;
  const reach=UPPER_LEG+LOWER_LEG-.0045;
  const ankles=gait.feet.map((f,i)=>{
   const fore=f.z-trackZ-.485*sitting,height=ANKLE_HEIGHT+f.y;
   return {goal:[legs[i].side*HIP_WIDTH,height,fore],hipCap:height+Math.sqrt(Math.max(.25,reach*reach-fore*fore))};
  });
  // Use the tallest reachable pelvis for the planted foot, rather than squatting through every step.
  const standingHeight=Math.min(ANKLE_HEIGHT+reach-.003-.045*run,ankles[0].hipCap,ankles[1].hipCap)-.59*crouch;
  const seatedHeight=BENCH_TOP+.078-.049;
  const hipHeight=standingHeight+(seatedHeight-standingHeight)*sitting;
  pelvis.position.y=hipHeight;
  const bites=player.burgerBites||0,lift=player.biteLift||0;
  meal.visible=bites>0;
  meal.scale.setScalar(bites===3?.81:bites===2?.68:.51);
  meal.rotation.x=-(sitting?.94:1.17)-lift*.83;
  for(let i=0;i<2;i++){
   const {side,thigh,shank,shoe}=legs[i],f=gait.feet[i],{arm,fore}=arms[i];
   const {hip,knee,ankle}=solveLeg([side*HIP_WIDTH,hipHeight,0],ankles[i].goal);
   segment(thigh,hip,knee);segment(shank,knee,ankle);
   shoe.position.set(...ankle);
   const swing=gait.swing?.i===i?Math.sin(gait.swing.t*Math.PI*2):0;
   shoe.rotation.x=swing*Math.min(.085+.07*run,f.y/.20);
   const swingArm=Math.cos(p-i*Math.PI);
   if(i===1&&bites>0){
    turn(arm,(sitting?.62:.56)+lift*.54);
    turn(arm,-.20-lift*.17,'z');
    turn(fore,(sitting?.36:.61)+lift*.63);
    continue;
   }
   turn(arm,-swingArm*gain*(.23+.17*run)-crouch*.24+sitting*.66);
   turn(arm,side*(.105+.03*gain),'z');
   turn(fore,-.065-gain*(.065+.36*run+Math.max(0,swingArm)*.10)-crouch*.22+sitting*.42);
  }
  turn(upper,Math.sin(p)*gain*.044,'y');
  turn(upper,.027*gain+.10*run+.16*crouch+.075*sitting);
  turn(head,-.024*gain-.08*run+.11*lift);
 }
 pose(0,{mode:'foot'});
 return {root,pose,resetStride,dress};
}
