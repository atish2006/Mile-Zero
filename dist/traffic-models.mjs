import {PARKED_CARS} from './traffic.mjs';

// Low-poly silhouettes modeled from the reference: no textures or third-party assets.
export function buildTrafficScene(T,scene,state){
 const bodyCache=new Map(),mats=new Map();
 const up=new T.Vector3(0,1,0),mat=(color)=>{if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,flatShading:true,roughness:.8}));return mats.get(color);};
 const bucket=(parts,color,geo)=>{if(!parts.has(color))parts.set(color,[]);parts.get(color).push(geo);};
 function box(parts,color,x,y,z,w,h,d,rx=0){
  const g=new T.BoxGeometry(w,h,d);if(rx)g.rotateX(rx);g.translate(x,y,z);bucket(parts,color,g);
 }
 function wedge(parts,color,b,t){
  // Lower and upper rings run front-left, front-right, rear-right, rear-left.
  const a=[...b,...t].flat(),g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));
  g.setIndex([0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]);
  const f=g.toNonIndexed();f.computeVertexNormals();g.dispose();bucket(parts,color,f);
 }
 const ring=(w,y,front,back)=>[[-w,y,front],[w,y,front],[w,y,back],[-w,y,back]];
 function solid(parts,color,lo,hi){wedge(parts,color,ring(...lo),ring(...hi));}
 function panel(parts,color,verts){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([verts[0],verts[1],verts[2],verts[0],verts[2],verts[3]].flat(),3));g.computeVertexNormals();bucket(parts,color,g);
 }
 const lerp=(a,b,t)=>a+(b-a)*t;
 function rod(parts,color,a,b,r){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),dir=B.clone().sub(A),mid=A.clone().lerp(B,.5);
  const g=new T.CylinderGeometry(r,r,dir.length(),5);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()));g.translate(mid.x,mid.y,mid.z);bucket(parts,color,g);
 }
 function merged(parts){
  const meshes=[];
  for(const [color,src] of parts){
   const pos=[],norm=[];
   for(const g of src){
    const flat=g.index?g.toNonIndexed():g;
    for(const n of flat.attributes.position.array)pos.push(n);
    for(const n of flat.attributes.normal.array)norm.push(n);
    if(flat!==g)flat.dispose();
    g.dispose();
   }
   const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
   out.computeBoundingSphere();meshes.push([out,mat(color)]);
  }
  return meshes;
 }
 const trim=0x303640,glass=0x354454,softglass=0x536672,chrome=0xbac1bc,headlight=0xffdda1;
 function buildBody(a){
  const key=a.kind+':'+a.color;if(bodyCache.has(key))return bodyCache.get(key);
  const p=new Map(),tint=a.color,{kind,w,l,h,r}=a,F=-l/2+.105,B=l/2-.08,W=w/2,Y=2*r-.045;
  const heavy=kind==='flatbed'||kind==='tow',van=['courier','scoop','shuttle'].includes(kind);
  // Chassis, lower painted body and beefier separate running boards on utility vehicles.
  solid(p,tint,[W*.86,r*.88,F+.09,B-.03],[W*.96,Y,F,B]);
  box(p,trim,0,r*.91,F+.004,w*.95,r*.32,.17);
  box(p,trim,0,r*.93,B+.014,w*.95,r*.32,.15);
  box(p,0xc9ccc0,0,r*.92,B+.096,.34,.13,.015);
  const cab={hatch:[-.29,l*.32,.33,l*.20],wagon:[-.31,l*.43,.35,l*.35],jeep:[-.42,l*.42,.38,l*.37],shuttle:[-.44,l*.43,.29,l*.37],courier:[-.29,l*.43,.27,l*.38],scoop:[-.30,l*.43,.31,l*.38],flatbed:[-1.60,-.24,.23,-.34],tow:[-.74,.40,.37,.30]}[kind];
  const floor=Y+.065,cabF=cab[0]-(van?.65:0),cabB=cab[1],topF=cabF+cab[2],topB=cab[3],roof=h-(kind==='scoop'?.35:0);
  const lo=W*(heavy?.91:.94),hi=W*(heavy?.85:.885),roofColor=kind==='jeep'?new T.Color(tint).multiplyScalar(.74).getHex():tint;
  if(van)solid(p,tint,[W*.96,Y-.12,F,B],[W*.96,floor+.08,F+.20,B]);
  else solid(p,tint,[W*.88,Y-.02,F+.01,cabF+.13],[lo,Y+.095,F+.21,cabF+.15]);
  solid(p,tint,[lo,floor,cabF,cabB],[hi,roof,topF,topB]);
  box(p,roofColor,0,roof-.008,(topF+topB)/2,2*hi+.034,.033,topB-topF+.027);
  // Windshield sits on the slope; narrow pillars and rear/side window divisions stay visible.
  for(const [a0,a1,at,ab,rear] of [[cabF,topF,.88,.28,false],[cabB,topB,.86,.27,true]]){
   if(rear&&(kind==='courier'||kind==='scoop'||heavy))continue;
   const dz=rear?.014:-.014;
   const v=t=>[lerp(lo,hi,t)*.87,lerp(floor,roof,t),lerp(a0,a1,t)+dz];
   const [x0,y0,z0]=v(ab),[x1,y1,z1]=v(at);
   let face=[[-x0,y0,z0],[-x1,y1,z1],[x1,y1,z1],[x0,y0,z0]];
   panel(p,glass,rear?face.reverse():face);
  }
  const bands=heavy?[[.12,.87]]:kind==='courier'?[[.07,.37]]:kind==='scoop'?[[.08,.32],[.48,.92]]:[[.08,.49],[.54,.90]];
  for(const s of [-1,1]){
   for(const [j,[u0,u1]] of bands.entries()){
    const v=(t,u)=>[s*(lerp(lo,hi,t)+.012),lerp(floor,roof,t),lerp(lerp(cabF,cabB,u),lerp(topF,topB,u),t)];
    let face=[v(.35,u0),v(.87,u0),v(.87,u1),v(.35,u1)];
    panel(p,j===0?glass:softglass,s>0?face:face.reverse());
    box(p,trim,s*(lo+.012),floor+.14,lerp(cabF,cabB,u1-.05),.023,.046,.16);
   }
   box(p,trim,s*(W-.015),floor+.21,cabF+.15,.205,.115,.15);
   box(p,tint,s*(W+.079),floor+.23,cabF+.15,.103,.13,.15);
   box(p,headlight,s*W*.69,Y-.025,F-.013,W*.34,.15,.06);
   box(p,0xf3a460,s*W*.87,Y-.034,F-.013,.071,.119,.061);
   box(p,0x862e35,s*W*.75,Y-.02,B+.018,W*.33,.157,.058);
   if(kind==='jeep'||heavy)box(p,trim,s*W*.95,r*.8,(cabF+B)*.5,.12,.09,Math.min(l*.73,2.24));
  }
  if(kind==='jeep'){
   box(p,chrome,0,Y-.09,F-.047,w*.53,.43,.048);
   for(let i=-3;i<=3;i++)box(p,trim,i*w*.068,Y-.091,F-.076,.062,.34,.020);
   const g=new T.CylinderGeometry(r*.84,r*.84,.19,10);g.rotateX(Math.PI/2);g.translate(0,roof*.49,B+.115);bucket(p,trim,g);
  }else{
   box(p,trim,0,Y-.087,F-.020,w*.43,.22,.06);
   for(let i=-1;i<=1;i++)box(p,chrome,0,Y-.09+i*.066,F-.055,w*.39,.025,.016);
  }
  box(p,chrome,0,r*.92,F-.095,.31,.108,.018);
  if(kind==='flatbed'||kind==='tow'){
   const zc=(B+cabB)/2,d=B-cabB;
   box(p,trim,0,Y+.040,zc,w*.91,.16,d);
   for(const s of [-1,1]){
    box(p,tint,s*W*.91,Y+.16,zc,.11,.27,d);
    if(kind==='flatbed')for(const z of [cabB+.19,B-.18]){
     box(p,0x52504a,s*W*.79,Y+.48,z,.075,.83,.09);
    }
   }
   if(kind==='flatbed'){
    for(let i=0;i<3;i++)box(p,0xb38952,(i-1)*.42,Y+.27,zc,.38,.32,d-.27);
    box(p,0xc79b60,0,Y+.56,zc,.40,.29,d-.42);
    for(const z of [zc-d*.25,zc+d*.25])box(p,trim,0,Y+.715,z,1.27,.018,.09);
   }else{
    rod(p,chrome,[-.39,Y+.15,cabB+.35],[0,Y+.99,B-.16],.070);
    rod(p,chrome,[.39,Y+.15,cabB+.35],[0,Y+.99,B-.16],.070);
    rod(p,trim,[0,Y+.99,B-.16],[0,Y+.31,B-.15],.027);
    box(p,0xffb742,0,roof+.045,(topF+topB)/2,.27,.12,.21);
   }
  }
  if(kind==='courier'||kind==='scoop'||kind==='shuttle'){
   const stripe=kind==='scoop'?0x32a598:kind==='courier'?0x627eaa:0x805b38;
   for(const s of [-1,1]){
    box(p,stripe,s*W*.964,Y-.045,(F+B)*.5,.035,.114,B-F-.36);
    if(kind==='courier'){
     box(p,0x526a8d,s*(lo+.028),roof-.51,cabB-.83,.022,.36,1.18);
     const x=s*(lo+.043);
     rod(p,0xd0dded,[x,roof-.45,cabB-1.29],[x,roof-.60,cabB-.82],.022);
     rod(p,0xd0dded,[x,roof-.60,cabB-.82],[x,roof-.45,cabB-.36],.022);
    }
    if(kind==='scoop'){
     const x=s*(lo+.033);box(p,trim,x,roof*.60,cabB-.84,.023,.07,1.36);
     for(let i=0;i<3;i++){
      const z=cabB-1.13+i*.26;
      box(p,[0xdf829b,0xe9b45f,0xa58ec9][i],x,roof*.50,z,.041,.119,.14);
      box(p,0xb78453,x,roof*.50-.090,z,.036,.071,.077);
     }
    }
   }
   if(kind==='scoop'){
    box(p,0xab8058,0,roof+.085,.66,.25,.23,.22,-.36);
    box(p,0xf388ad,0,roof+.24,.60,.39,.26,.32,-.41);
    box(p,0xffb5cb,0,roof+.322,.581,.36,.085,.30,-.41);
   }
  }
  const result=merged(p);bodyCache.set(key,result);return result;
 }
 const tyres=new Map();
 function tyre(a){
  if(tyres.has(a.r))return tyres.get(a.r);
  const p=new Map(),r=a.r,w=r*.57;
  const add=(c,g)=>{g.rotateZ(Math.PI/2);bucket(p,c,g);};
  add(0x21232a,new T.CylinderGeometry(r,r,w,8));
  add(0x7d8585,new T.CylinderGeometry(r*.66,r*.66,w+.014,8));
  for(const s of [-1,1]){
   const cap=new T.CircleGeometry(r*.24,6);cap.rotateY(s*Math.PI/2);cap.translate(s*(w/2+.017),0,0);bucket(p,chrome,cap);
   for(let i=0;i<3;i++){
    const spin=i*Math.PI/3,g=new T.PlaneGeometry(.035,r*1.13);g.rotateY(s*Math.PI/2);g.rotateX(spin);g.translate(s*(w/2+.011),0,0);bucket(p,trim,g);
   }
  }
  const result=merged(p);tyres.set(r,result);return result;
 }
 function boxMesh(color,w,h,d,x,y,z,p){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);p.add(m);return m;
 }
 const shade=new T.MeshBasicMaterial({color:0x394642,transparent:true,opacity:.30,depthWrite:false});
 const shadowGeo=new T.CircleGeometry(1,12).rotateX(-Math.PI/2);
 function create(a,parked=false){
  const root=new T.Group();root.name=(parked?'Parked ':'Traffic ')+a.kind;scene.add(root);
  const shadow=new T.Mesh(shadowGeo,shade);shadow.position.y=-.009;shadow.scale.set(a.w*.66,1,a.l*.56);shadow.userData.depthBias=.10;root.add(shadow);
  for(const [g,m] of buildBody(a))root.add(new T.Mesh(g,m));
  const brakes=[],wheels=[];
  for(const s of [-1,1]){
   for(const [i,z] of [-a.l*.30,a.l*.28,...(a.kind==='flatbed'?[a.l*.39]:[])].entries()){
    const pivot=new T.Group();pivot.position.set(s*(a.w/2-a.r*.21),a.r,z);root.add(pivot);
    const spin=new T.Group();pivot.add(spin);
    for(const [g,m] of tyre(a))spin.add(new T.Mesh(g,m));
    wheels.push({pivot,spin,front:i===0});
   }
   if(!parked)brakes.push(boxMesh(0xff5040,a.w*.16,.143,.023,s*a.w*.375,2*a.r-.065,a.l/2-.021,root));
  }
  return {root,brakes,wheels};
 }
 const parked=PARKED_CARS.map(a=>{
  const m=create(a,true);m.root.position.set(a.x,.035,a.z);m.root.rotation.y=a.yaw;
  // Short, marked pull-outs read as deliberate parking, not abandoned cars on the grass.
  const bay=new T.Group();bay.position.set(a.x,.008,a.z);bay.rotation.y=a.yaw;scene.add(bay);
  const flat=(color,w,l,x,z,y)=>boxMesh(color,w,.008,l,x,y,z,bay);
  flat(0x646967,a.w+.62,a.l+.78,0,0,0);
  for(const s of [-1,1])flat(0xc6c4aa,.067,a.l+.76,s*(a.w*.5+.26),0,.008);
  flat(0xd5c692,a.w+.50,.075,0,a.l*.5+.34,.008);
  for(const mesh of bay.children){mesh.userData.groundPriority=920;mesh.userData.depthBias=.04;}
  return {m,a,bay};
 });
 const models=state.cars.map(a=>create(a));
 function sync(cars,cam){
  const close=(x,z)=>!cam||(x-cam.x)**2+(z-cam.z)**2<Math.max(92,100+cam.y*.65)**2;
  for(const {m,a,bay} of parked)m.root.visible=bay.visible=close(a.x,a.z);
  for(let i=0;i<cars.length;i++){
   const a=cars[i],m=models[i];m.root.visible=close(a.x,a.z);if(!m.root.visible)continue;
   m.root.position.set(a.x,.035,a.z);m.root.rotation.y=a.yaw;
   for(const b of m.brakes)b.visible=a.brake;
   for(const w of m.wheels){if(w.front)w.pivot.rotation.y=a.steer;w.spin.rotation.x=a.wheel;}
  }
 }
 sync(state.cars);
 return {sync,models,parked};
}
