import {ANKLE_HEIGHT,UPPER_LEG,LOWER_LEG,solveLeg} from './leg-gait.mjs';
import {WALK_ROUTES,WEST_CROSSING} from './pedestrians.mjs';

const SKIN=[0xefb796,0xcea17f,0xb9805d,0x93583d,0x714633];
const HAIR=[0x343037,0x241c21,0x57352e,0x924e36,0xe6e0d4,0x5a3d2c];
const shoes=[0xe9e5de,0x373a46,0x82553c,0xdbad66];
// outfit, trousers, skin, hair color, haircut, garment, bag, stature, build
const LOOKS=[
 [0xe4ded5,0x347572,0,3,'bun','tee','pack',.977,.87],
 [0x366e68,0x3c424d,2,1,'crop','shirt','pack',1.049,1.12],
 [0xd6954b,0x393645,3,0,'cap','jacket','satchel',.939,.92],
 [0x6f807c,0x2d424d,1,4,'crop','jacket','satchel',1.028,1.07],
 [0xbb5e57,0x333e4c,0,1,'curly','tee','none',.945,.84],
 [0x6f5c80,0x434863,1,0,'cap','tee','pack',.969,.96],
 [0xebe3d8,0x735864,2,2,'long','shirt','tote',.970,.89],
 [0x62768e,0x363846,4,0,'crop','jacket','brief',1.073,1.02],
 [0xc0a47a,0x666671,3,4,'crop','shirt','none',1.017,1.15],
 [0xeeb65b,0x40434f,2,1,'bun','coat','pack',.916,.92],
 [0xd7dce1,0xa36158,1,3,'cap','tee','tote',1.011,.87],
 [0xad4f52,0x6c4b65,0,2,'long','dress','satchel',.958,.89],
 [0x49887d,0xd8d2bf,4,1,'bun','dress','tote',.937,.90],
 [0x824a4e,0x476e6c,1,0,'crop','shirt','pack',1.066,1.10],
 [0xd1a66d,0x58495c,3,1,'curly','tee','brief',.977,1.04],
 [0xdb785c,0x4c5d85,0,5,'long','jacket','pack',1.022,.93],
 [0xe9e0ca,0x435456,2,1,'cap','shirt','tote',.974,.93],
 [0x52778d,0x647269,1,4,'crop','coat','none',1.021,1.01],
 [0xa78d9f,0x525b59,4,0,'bun','shirt','satchel',.948,.91],
 [0xd7d5c8,0x575f5b,1,5,'cap','jacket','brief',1.055,1.03],
];

export function buildPedestrians(T,scene,state){
 const materials=new Map(),boxes=new Map(),tapers=new Map();
 const box=(w,h,d)=>{
  const k=[w,h,d].join(',');
  if(!boxes.has(k))boxes.set(k,new T.BoxGeometry(w,h,d));
  return boxes.get(k);
 };
 const taper=(a,b,h,n=6)=>{
  const k=[a,b,h,n].join(',');
  if(!tapers.has(k))tapers.set(k,new T.CylinderGeometry(a,b,h,n));
  return tapers.get(k);
 };
 const orb=new T.SphereGeometry(1,7,5);
 const material=color=>{
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,flatShading:true,roughness:.84}));
  return materials.get(color);
 };
 const mesh=(parent,geo,color,x=0,y=0,z=0)=>{
  const m=new T.Mesh(geo,material(color));m.position.set(x,y,z);parent.add(m);return m;
 };
 const cub=(p,c,x,y,z,w,h,d)=>mesh(p,box(w,h,d),c,x,y,z);
 const shape=(p,c,x,y,z,w,h,d)=>{
  const m=mesh(p,orb,c,x,y,z);m.scale.set(w,h,d);return m;
 };
 const cyl=(p,c,x,y,z,r1,r2,h,d=1)=>{const m=mesh(p,taper(r1,r2,h),c,x,y,z);m.scale.z=d;return m;};
 const group=(p,x=0,y=0,z=0)=>{const m=new T.Group();m.position.set(x,y,z);p.add(m);return m;};
 const shadowG=new T.CircleGeometry(1,9).rotateX(-Math.PI/2);
 const shadowM=new T.MeshBasicMaterial({color:0x464c45,transparent:true,opacity:.28,depthWrite:false});
 const darker=(value)=>new T.Color(value).multiplyScalar(.70).getHex();
 const one=(ped)=>{
  const [top,trouser,tone,hue,hair,garment,bag,height,build]=LOOKS[ped.style],skin=SKIN[tone],hcolor=HAIR[hue];
  const accent=darker(top),boot=shoes[(ped.style+tone)%shoes.length];
  const root=group(scene);root.name='Pedestrian '+(ped.id+1);root.scale.set(build,height,1);
  const shadow=new T.Mesh(shadowG,shadowM);shadow.scale.set(.32,1,.27);shadow.position.y=-.008;shadow.userData.depthBias=.09;root.add(shadow);
  const body=group(root),head=group(body,0,.55,0),legs=[],arms=[];
  shape(body,trouser,0,-.012,.012,.212,.12,.128);
  cyl(body,top,0,.295,0,.220,.197,.338,.66);cyl(body,top,0,.132,0,.197,.200,.134,.65);
  shape(body,top,0,.440,0,.207,.061,.126);
  cyl(body,skin,0,.493,-.007,.058,.074,.086,.89);
  if(garment==='jacket'||garment==='coat'){
   cub(body,0xe2d9cb,0,.258,-.117,.11,.323,.015);
   for(const side of [-1,1]){
    const flap=cub(body,accent,side*.075,.307,-.121,.045,.26,.024);flap.rotation.z=side*.17;
    cub(body,accent,side*.137,.147,-.119,.087,.035,.025);
   }
  }else if(garment==='shirt'){
   cub(body,accent,0,.241,-.129,.017,.308,.014);
   cub(body,accent,.090,.322,-.128,.047,.054,.024);
  }else cyl(body,darker(top),0,.090,-.001,.204,.206,.041,.65);
  if(garment==='dress'||garment==='coat'){
   const skirt=garment==='dress';
   cyl(body,top,0,-(skirt?.122:.064),.005,.199,skirt?.248:.217,skirt?.38:.23,.68);
  }
  shape(head,skin,0,.097,0,.103,.132,.092);
  shape(head,skin,0,.071,-.084,.025,.034,.032);
  for(const s of [-1,1]){
   shape(head,skin,s*.098,.081,.006,.019,.036,.022);
   cub(head,0x3b2d2b,s*.040,.122,-.082,.028,.008,.011);
  }
  if(hair==='cap')shape(head,hcolor,0,.137,.018,.102,.064,.088);
  else shape(head,hcolor,0,.170,.015,.112,.095,.096);
  if(hair==='long')shape(head,hcolor,0,.085,.062,.115,.157,.071);
  if(hair==='bun')shape(head,hcolor,0,.225,.084,.060,.062,.055);
  if(hair==='curly')for(const [x,y,z] of [[-.079,.193,.018],[.027,.236,.037],[.085,.200,.045]])shape(head,hcolor,x,y,z,.063,.058,.064);
  if(hair==='cap'){
   cyl(head,top,0,.210,.013,.103,.117,.071,.88);
   const visor=cub(head,accent,0,.190,-.098,.172,.025,.13);visor.rotation.x=.13;
  }
  if([1,6,8,13,17].includes(ped.style))shape(head,hcolor,0,.033,-.038,.080,.056,.065);
  if([0,3,5,10,17].includes(ped.style))for(const s of [-1,1])cub(head,0x303038,s*.042,.129,-.085,.065,.027,.012);
  if(bag==='pack'){
   shape(body,accent,0,.27,.151,.173,.199,.123);
   cub(body,0x575451,0,.271,.255,.153,.089,.034);
   for(const s of [-1,1])cub(body,accent,s*.122,.297,-.112,.032,.277,.026);
  }
  for(const side of [-1,1]){
   const arm=group(body,side*.221,.397,0);arm.rotation.z=side*.13;
   cyl(arm,top,0,-.072,0,.071,.054,.20);
   if(garment==='jacket'||garment==='coat')cyl(arm,top,0,-.246,0,.055,.039,.176);
   else cyl(arm,skin,0,-.246,0,.050,.039,.176);
   shape(arm,skin,0,-.363,-.004,.040,.063,.036);
   if(side===1&&(bag==='brief'||bag==='tote')){
    const hue=[0x7f5342,0x455879,0xa8664f,0x91774b][ped.style%4];
    cub(arm,hue,.047,-.470,.009,.176,.213,.106);
    cub(arm,darker(hue),.047,-.374,.009,.082,.029,.022);
    cub(arm,0xd1b17d,.048,-.459,-.047,.050,.026,.009);
   }
   if(side===1&&bag==='satchel'){
    cub(body,accent,.158,.262,-.123,.028,.399,.019).rotation.z=.53;
    cub(body,accent,.245,.023,.030,.142,.231,.211);
   }
   arms.push(arm);
   const thigh=group(root),shin=group(root),foot=group(root),skirt=garment==='dress';
   cyl(thigh,skirt?skin:trouser,0,-UPPER_LEG*.47,0,.091,.061,UPPER_LEG*1.07);
   cyl(shin,skirt?skin:trouser,0,-LOWER_LEG*.49,0,.063,.043,LOWER_LEG*1.02);
   cub(foot,boot,0,-.034,-.046,.116,.067,.211);
   cub(foot,0x9e9a91,0,-.072,-.051,.122,.016,.225);
   legs.push({thigh,shin,foot,side});
  }
  return {root,body,head,legs,arms,amplitude:0};
 };
 const models=state.people.map(one);
 const axis=new T.Vector3(),DOWN=new T.Vector3(0,-1,0);
 function segment(object,from,to){
  object.position.set(...from);axis.set(to[0]-from[0],to[1]-from[1],to[2]-from[2]).normalize();
  object.quaternion.setFromUnitVectors(DOWN,axis);
 }
 // Continuous walkways at the storefront and park; all other routes use existing sidewalks.
 for(const route of WALK_ROUTES)if(route.path){
  const paved=route.park?0xcab791:0xbeb6a7;
  const y=route.park?.061:.038;const g=group(scene);
  for(let i=1;i<route.points.length;i++){
   const [a,b]=route.points[i-1],[c,d]=route.points[i],l=Math.hypot(c-a,d-b);
   const m=cub(g,paved,(a+c)/2,y,(b+d)/2,route.path,.024,l+.18);
   m.rotation.y=Math.atan2(c-a,d-b);m.userData.groundPriority=548;
  }
 }
 const {x,z,width,halfRoad}=WEST_CROSSING,cross=group(scene,x,0,z);
 for(let i=-2;i<=2;i++){
  const stripe=cub(cross,0xd5d4c5,(width/5)*i,.051,0,.255,.008,halfRoad*2-.68);
  stripe.userData.groundPriority=462;
 }
 function sync(people,cam,dt=1/60){
  for(let i=0;i<people.length;i++){
   const p=people[i],m=models[i],range=cam.y>16?80:66;
   m.root.visible=(cam.x-p.x)**2+(cam.z-p.z)**2<range*range;
   if(!m.root.visible)continue;
   m.root.position.set(p.x,p.route.park?.077:p.route.path?.054:.042,p.z);
   m.root.rotation.y=p.yaw;
   m.amplitude+=(Math.min(1,p.speed/p.pace)-m.amplitude)*(1-Math.exp(-dt*12));
   const phase=p.walk%1,wave=Math.sin(phase*Math.PI*2),a=m.amplitude;
   const targets=m.legs.map(({side},j)=>{
    const q=(phase+j*.5)%1,swing=q>.57,step=swing?(q-.57)/.43:q/.57;
    const fore=(swing?.294-.588*(step*step*(3-2*step)):-.294+.588*step)*a;
    const y=ANKLE_HEIGHT+(swing?Math.sin(Math.PI*step)**1.7*.064*a:0);
    return [side*.112,y,fore];
   });
   const reach=UPPER_LEG+LOWER_LEG-.008;
   const pelvis=Math.min(.947,...targets.map(([,y,z])=>y+Math.sqrt(reach*reach-z*z))) - .014*a;
   m.body.position.y=pelvis;m.body.rotation.y=wave*.059*a;
   m.head.rotation.y=Math.sin(p.walk*.65+p.id)*.12;
   for(let j=0;j<2;j++){
    const l=m.legs[j],goal=targets[j],{hip,knee,ankle}=solveLeg([goal[0],pelvis,0],goal);
    segment(l.thigh,hip,knee);segment(l.shin,knee,ankle);l.foot.position.set(...ankle);
    m.arms[j].rotation.x=-wave*(j===0?1:-1)*a*(j===1&&[4,5,7,10,12,14,16,19].includes(p.style)?.16:.32);
   }
  }
 }
 sync(state.people,{x:0,y:100,z:0});
 return {sync,models};
}
