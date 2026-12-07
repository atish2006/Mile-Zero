import {AIR_PAD,AIR_ACCESS_RECT} from './world-layout.mjs';

const S={shell:0xded8c9,gold:0xb28c5a,edge:0xd6b37d,glass:0x344c60,
 glowglass:0x6e8b9b,steel:0x48545d,dark:0x293139,black:0x1c252c};
function studio(T) {
 const materials=new Map();
 function add(p,shape,col,x=0,y=0,z=0){
  if(!materials.has(col))materials.set(col,new T.MeshStandardMaterial({color:col,roughness:.53,metalness:col===S.edge?.37:.06}));
  const m=new T.Mesh(shape,materials.get(col));m.position.set(x,y,z);p.add(m);return m;
 }
 const box=(p,w,h,d,col,x,y,z)=>add(p,new T.BoxGeometry(w,h,d),col,x,y,z);
 const cylinder=(p,a,b,h,col,x,y,z,n=12)=>add(p,new T.CylinderGeometry(a,b,h,n),col,x,y,z);
 const oval=(p,a,b,c,col,x,y,z)=>{const m=add(p,new T.SphereGeometry(1,12,8),col,x,y,z);m.scale.set(a,b,c);return m;};
 function rod(p,a,b,r,col,n=8){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),m=A.clone().add(B).multiplyScalar(.5);
  const part=cylinder(p,r,r,v.length(),col,m.x,m.y,m.z,n);
  part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return part;
 }
 function indexed(p,points,faces,col){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));geo.setIndex(faces);geo.computeVertexNormals();return add(p,geo,col);
 }
 return {add,box,cylinder,oval,rod,indexed};
}
const crossSections=[
 // z, half width, centre elevation, height
 [-3.05,.23,1.19,.19],[-2.81,.59,1.25,.43],[-2.54,.83,1.40,.62],[-2.23,1.01,1.51,.79],
 [-1.81,1.12,1.60,.91],[-1.30,1.24,1.64,1.00],[-.76,1.30,1.67,1.05],[-.08,1.30,1.66,1.03],
 [.62,1.25,1.62,1.02],[1.20,1.16,1.61,.96],[1.72,.98,1.62,.80],[2.24,.69,1.67,.58],[2.59,.37,1.71,.38],[2.80,.25,1.77,.24]
];
function cabin(t,z,raise=0){
 let i=crossSections.findIndex(r=>r[0]>=z);if(i<=0)i=i<0?crossSections.length-1:1;
 const a=crossSections[i-1],b=crossSections[i],k=Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0])));
 const mix=i=>a[i]+(b[i]-a[i])*k;
 const x=Math.sin(t),y=Math.cos(t);
 return [x*(mix(1)+raise),mix(2)+y*(mix(3)+raise),z];
}
export function buildHelicopter(T,scene){
 const root=new T.Group();root.name='Ivory helicopter';scene.add(root);
 const craft=new T.Group();root.add(craft);
 const {add,box,cylinder,oval,rod,indexed}=studio(T);
 const zs=crossSections.map(r=>r[0]),sections=26;
 const points=zs.flatMap(z=>Array.from({length:sections+1},(_,i)=>cabin(-Math.PI+i*2*Math.PI/sections,z)));
 const shell=[],belly=[];
 for(let j=0;j<zs.length-1;j++)for(let i=0;i<sections;i++){
  const a=j*(sections+1)+i,b=a+sections+1;
  const target=(i<4||i>21)?belly:shell;target.push(a,b,a+1,a+1,b,b+1);
 }
 const ends=zs.length*(sections+1);points.push([0,1.19,-3.05],[0,1.77,2.80]);
 for(let i=0;i<sections;i++){
  shell.push(ends,i,i+1);
  const q=(zs.length-1)*(sections+1)+i;shell.push(ends+1,q+1,q);
 }
 indexed(craft,points,shell,S.shell);indexed(craft,points,belly,S.steel);
 function skin(z0,z1,start,end,offset,col){
  const pts=[],is=[],n=7,k=7;
  for(let i=0;i<=n;i++){
   const t=i/n,z=z0+(z1-z0)*t;
   for(let j=0;j<=k;j++){const u=j/k;pts.push(cabin(start(t)+(end(t)-start(t))*u,z,offset));}
  }
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=i*(k+1)+j;is.push(a,a+k+1,a+1,a+1,a+k+1,a+k+2);}
  const m=indexed(craft,pts,is,col);m.userData.depthBias=.076;return m;
 }
 // Swept panoramic windshield and gold border, then the left and right side glass.
 skin(-2.90,-.97,t=>-.69-t*.30,t=>.69+t*.30,.033,S.gold);
 skin(-2.845,-1.015,t=>-.65-t*.29,t=>.65+t*.29,.041,S.glass);
 skin(-2.64,-1.075,t=>.10+t*.19,t=>.15+t*.20,.045,S.glowglass);
 skin(-2.84,-1.01,()=>-.019,()=>.020,.052,S.steel);
 skin(-2.10,-.73,()=>-1.63,()=>-.91,.049,S.glass);
 skin(-2.10,-.73,()=>.91,()=>1.63,.049,S.glass);
 for(const side of [-1,1]){
  const a=side>0?1.61:-1.705,b=side>0?1.705:-1.61;
  skin(-2.75,2.49,()=>a,()=>b,.031,S.gold);
 }
 const doors=[];
 for(const s of [-1,1]){
  box(craft,.046,.97,1.14,S.black,s*1.285,1.54,.03);
  const door=new T.Group();door.position.set(s*1.309,1.54,.035);craft.add(door);
  box(door,.061,1.02,1.24,S.gold,0,0,0);
  box(door,.071,.95,1.17,S.shell,s*.018,0,0);
  box(door,.091,.610,1.00,S.glass,s*.043,.113,-.015);
  box(door,.10,.020,.29,S.dark,s*.068,-.247,-.34);
  doors.push({door,side:s});
  oval(craft,.043,.18,.28,S.gold,s*1.245,1.32,1.05);
  for(let i=0;i<4;i++)box(craft,.054,.035,.32-i*.038,S.edge,s*1.249,1.22+i*.056,1.04);
  // Landing skid, elbow, cross tubes and gear braces.
  const skid=[[s*1.05,.127,-2.63],[s*1.12,.041,-2.23],[s*1.13,.047,2.14],[s*1.12,.123,2.36]];
  for(let i=1;i<skid.length;i++)rod(craft,skid[i-1],skid[i],.079,S.dark);
  for(const z of [-1.50,1.14])rod(craft,[s*.61,.84,z],[s*1.12,.12,z],.074,S.steel);
  for(const z of [-1.52,1.14])rod(craft,[0,.51,z],[s*1.12,.31,z],.060,S.dark);
  // Engine nacelles and exhaust ports.
  oval(craft,.35,.28,.88,S.shell,s*.68,2.57,.48);
  oval(craft,.24,.20,.32,S.black,s*.69,2.59,-.30);
  for(let j=0;j<3;j++)box(craft,.29,.033,.043,S.steel,s*.69,2.52+j*.064,-.565);
  oval(craft,.14,.075,.125,s<0?0xae463c:0x4b9272,s*1.09,2.47,1.01);
 }
 // Rising tail boom, swept fin, ducted tail fan and stabilizer surfaces.
 const boom=cylinder(craft,.14,.42,3.78,S.steel,0,2.02,4.04,8);boom.rotation.x=1.42;
 const vein=[[0,2.06,4.98],[0,3.14,5.34],[0,4.18,5.82],[0,4.05,6.25],[0,2.20,6.38],[0,1.41,6.20]];
 const fin=vein.map(([x,y,z])=>[x-.085,y,z]).concat(vein.map(([x,y,z])=>[x+.085,y,z]));
 indexed(craft,fin,[0,1,5,1,2,3,1,3,4,1,4,5,6,11,7,7,9,8,7,10,9,7,11,10,1,0,6,1,6,7,2,8,3,3,8,9],S.steel);
 const duct=add(craft,new T.TorusGeometry(.491,.102,7,22),S.steel,0,2.53,6.28);duct.rotation.y=Math.PI/2;
 for(const s of [-1,1]){
  const rim=add(craft,new T.TorusGeometry(.497,.023,5,22),S.gold,s*.092,2.53,6.28);rim.rotation.y=Math.PI/2;
  box(craft,1.39,.098,.48,S.steel,s*.61,2.20,4.59).rotation.z=s*.07;
  for(let i=0;i<3;i++)box(craft,.024,.070,.225,S.gold,s*.10,3.70-i*.099,5.91);
 }
 const tail=new T.Group();tail.position.set(.008,2.53,6.28);craft.add(tail);
 const fanHub=cylinder(tail,.12,.12,.17,S.gold,0,0,0);fanHub.rotation.z=Math.PI/2;
 for(let i=0;i<6;i++){
  const spoke=new T.Group();spoke.rotation.x=i*Math.PI/3;tail.add(spoke);
  box(spoke,.057,.091,.321,S.dark,0,0,.225);
 }
 const rotor=new T.Group();rotor.position.set(0,3.20,-.03);craft.add(rotor);
 cylinder(craft,.12,.18,.58,S.black,0,2.97,-.03);
 cylinder(rotor,.30,.39,.14,S.steel,0,0,0);
 oval(rotor,.32,.090,.32,S.shell,0,.106,0);
 for(let i=0;i<4;i++){
  const blade=new T.Group();blade.rotation.y=i*Math.PI/2;rotor.add(blade);
  rod(blade,[0,0,.19],[0,0,1.18],.047,S.gold);
  box(blade,.29,.043,4.08,S.steel,0,.014,3.06);
  box(blade,.29,.044,.48,S.edge,0,.014,5.27);
  oval(blade,.145,.023,.24,S.edge,0,.014,5.50);
 }
 return {root,craft,rotor,tail,doors};
}

export function buildHelipad(T,scene){
 const {add,box,cylinder,oval,rod}=studio(T), {x,z,radius}=AIR_PAD;
 const a=AIR_ACCESS_RECT;
 box(scene,a.x1-a.x0,.035,a.z1-a.z0,0x465359,x,.019,(a.z0+a.z1)*.5);
 box(scene,10,.039,5.4,0x536160,x+7.7,.023,z+14.1);
 for(const i of [0,1,2])box(scene,.096,.014,4.68,0xe0d8b2,x+4.2+i*2.65,.049,z+14.1);
 cylinder(scene,radius+.31,radius+.49,.146,0x6f786e,x,.045,z,28).userData.groundPriority=390;
 cylinder(scene,radius,radius+.020,.041,0x344651,x,.139,z,32).userData.groundPriority=355;
 const circle=add(scene,new T.RingGeometry(6.69,6.84,48),0xe3bc80,x,.164,z);circle.rotation.x=-Math.PI/2;circle.userData.groundPriority=285;
 for(const side of [-1,1])box(scene,.69,.016,4.70,0xf2dfb3,x+side*1.34,.168,z).userData.groundPriority=284;
 box(scene,2.7,.016,.655,0xf2dfb3,x,.169,z).userData.groundPriority=283;
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,px=x+Math.sin(a)*8.42,pz=z+Math.cos(a)*8.42;
  cylinder(scene,.16,.18,.13,0x263c43,px,.204,pz,6);
  oval(scene,.119,.081,.119,i%3===0?0xffb25e:0x97e7d2,px,.302,pz);
 }
 for(const side of [-1,1])for(let i=0;i<3;i++)box(scene,.09,.013,1.34,0xc3cbb9,x+side*2.88,.042,z+13.5+i*1.58);
 const poleX=x+8.8,poleZ=z-6;
 rod(scene,[poleX,0,poleZ],[poleX,4.05,poleZ],.056,0x7f9188);
 const sock=new T.Group();sock.position.set(poleX,3.8,poleZ);scene.add(sock);
 for(let i=0;i<5;i++){
  const o=cylinder(sock,.254-i*.033,.281-i*.033,.32,i%2?0xffe1ac:0xc96144,.15+i*.315,-i*.034,0,10);
  o.rotation.z=-Math.PI/2-.105;
 }
 const label=document.createElement('canvas');label.width=512;label.height=144;const ctx=label.getContext('2d');
 ctx.fillStyle='#182d35';ctx.fillRect(0,0,512,144);ctx.fillStyle='#ebc484';ctx.fillRect(0,0,512,11);ctx.font='800 50px system-ui';ctx.textAlign='center';ctx.fillText('HELIPAD',256,72);
 ctx.font='600 24px system-ui';ctx.fillStyle='#e6e6d6';ctx.fillText('MILE ZERO AIRFIELD',256,117);
 const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;
 const sign=new T.Sprite(new T.SpriteMaterial({map:tex}));sign.position.set(x+4.9,2.38,z+15);sign.scale.set(4.3,1.21,1);scene.add(sign);
 for(const s of [-1,1])cylinder(scene,.047,.048,1.95,0x62716d,x+4.9+s*1.63,.976,z+15,6);
 return {sock};
}
