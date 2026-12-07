import {BOAT_DECK,BOAT_LANDING} from './boat-boarding.mjs';
import {addFernwaterBoat} from './fernwater-boat.mjs';
import {BENCHES,BENCH_TOP,PARK_FOUNTAIN,PARK_TREES,STREET_TREES,parkObstacle} from './park.mjs';
import {onCrowdPath} from './pedestrians.mjs';
import {AIR_PAD,AIR_ACCESS_RECT,CITY_BUILDINGS,LOTS,DRIVE_RECTS,ROADS,ROUNDABOUT,PARKS,CITY_PARK,CITY_PARK_PATHS,atCityPark,onCityParkPath,isMainRoad,isDriveway,onAirfield} from './world-layout.mjs';
import {FLORA,OUTCROPS,DOCK_HEIGHT,CITY_GARDENS} from './reserve.mjs';
import {CEDARWOOD,FERNWATER,RESERVE_TRAILS,LAKE_DOCK,atLake,onLakeDock,onReserveTrail} from './world-layout.mjs';
import {addCommercialBlocks} from './city-buildings.mjs';

const ROAD=0x394a50, WALK=0xb0aea0, WOOD=0x765139, GLASS=0x90c4d8;
const SOILS=[0x80a367,0x7c9d60,0x708e57,0x779760];
const dist=(x,z,a,b)=>Math.hypot(x-a,z-b);
const seedRand=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);

export function addNeighborhood(T,scene){
 const normals=new Map(), geometry=new Map(), rng=seedRand(726);
 function mesh(parent,geo,color,x,y,z){
  if(!normals.has(color))normals.set(color,new T.MeshStandardMaterial({color,roughness:.91,flatShading:true}));
  const o=new T.Mesh(geo,normals.get(color));o.position.set(x,y,z);parent.add(o);return o;
 }
 function box(g,w,h,d,x,y,z,color,detail=false){
  const key=[w,h,d,detail].join(':');
  if(!geometry.has(key))geometry.set(key,detail?new T.BoxGeometry(w,h,d,Math.ceil(w/2.1),Math.ceil(h/2.25),Math.ceil(d/2.1)):new T.BoxGeometry(w,h,d));
  return mesh(g,geometry.get(key),color,x,y,z);
 }
 function cyl(g,top,bottom,h,x,y,z,color,n=6){
  const key=['c',top,bottom,h,n].join(':');if(!geometry.has(key))geometry.set(key,new T.CylinderGeometry(top,bottom,h,n));
  return mesh(g,geometry.get(key),color,x,y,z);
 }
 function blob(g,r,x,y,z,color,sx=1,sy=1,sz=1){
  if(!geometry.has('ico'))geometry.set('ico',new T.IcosahedronGeometry(1,0));
  const m=mesh(g,geometry.get('ico'),color,x,y,z);m.scale.set(r*sx,r*sy,r*sz);m.rotation.y=rng()*6.28;return m;
 }
 function rod(g,a,b,r,color){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a)),mid=new T.Vector3(...a).addScaledVector(v,.5);
  const o=cyl(g,r*.91,r,v.length(),mid.x,mid.y,mid.z,color,5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
 }
 function tri(g,pts,color){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));geo.computeVertexNormals();
  return mesh(g,geo,color,0,0,0);
 }
 // Merge at lot/chunk level. Graphics and software fallback still use ordinary meshes.
 function pack(group){
  group.updateMatrixWorld(true);const by=new Map(),p=new T.Vector3(),n=new T.Vector3();
  group.traverse(o=>{
   if(!o.isMesh)return;
   if(!by.has(o.material))by.set(o.material,{p:[],n:[]});
   const out=by.get(o.material), src=o.geometry.attributes, idx=o.geometry.index, nm=new T.Matrix3().getNormalMatrix(o.matrixWorld);
   for(let i=0;i<(idx?idx.count:src.position.count);i++){
    const j=idx?idx.getX(i):i;p.fromBufferAttribute(src.position,j).applyMatrix4(o.matrixWorld);n.fromBufferAttribute(src.normal,j).applyNormalMatrix(nm);
    out.p.push(p.x,p.y,p.z);out.n.push(n.x,n.y,n.z);
   }
  });
  group.clear();
  for(const [material,arrays] of by){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(arrays.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(arrays.n,3));
   geo.computeBoundingSphere();const batch=new T.Mesh(geo,material), color=material.color.getHex();
   if(SOILS.includes(color))batch.userData.groundPriority=690;
   if(color===0xbbbaa9||color===0x6e7778)batch.userData.groundPriority=490;
   if(color===GLASS||CITY_BUILDINGS.some(b=>b.glass===color)||color===0x53747b)batch.userData.depthBias=.060;
   group.add(batch);
  }
  group.userData.staticChunk=true;
  return group;
 }

 // The curved carriageways, walking aprons, lane lines and minimap all use the same paths.
 function strips(roads,extra,y,col){
  const points=[];
  for(const {points:path,width} of roads){
   const w=width*.5+extra;
   for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[a,b]=path[i],l=Math.hypot(a-x,b-z)||1,nx=-(b-z)/l*w,nz=(a-x)/l*w;
    const A=[x+nx,0,z+nz],B=[x-nx,0,z-nz],C=[a+nx,0,b+nz],D=[a-nx,0,b-nz];
    points.push(A,C,B,C,D,B);
   }
   for(const [x,z] of path){
    for(let j=0;j<12;j++){const a=j*Math.PI/6,b=a+Math.PI/6;points.push([x,0,z],[x+Math.cos(b)*w,0,z+Math.sin(b)*w],[x+Math.cos(a)*w,0,z+Math.sin(a)*w]);}
   }
  }
  const m=tri(scene,points,col);m.position.y=y;return m;
 }
 strips(ROADS,1.30,.021,WALK).userData.groundPriority=755;
 strips(ROADS,0,.037,ROAD).userData.groundPriority=670;
 const {x:rx,z:rz,r:rr,width:rw}=ROUNDABOUT;
 const ring=(a,b,y,tint,order)=>{
  const m=mesh(scene,new T.RingGeometry(a,b,44),tint,rx,y,rz);
  m.rotation.x=-Math.PI/2;m.userData.groundPriority=order;
 };
 ring(rr-rw*.5-1.1,rr+rw*.5+1.16,.020,WALK,752);
 ring(rr-rw*.5,rr+rw*.5,.037,ROAD,666);
 cyl(scene,rr-rw*.5-.30,rr-rw*.5-.14,.17,rx,.092,rz,0x95a37a,32);
 for(const r of DRIVE_RECTS)box(scene,r.x1-r.x0,.020,r.z1-r.z0,(r.x1+r.x0)/2,.011,(r.z1+r.z0)/2,0x85877c);
 const markers=new T.Group();
 for(const {id,width,points:path} of ROADS){
  let run=0,next=2.8;
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[a,b]=path[i],l=Math.hypot(a-x,b-z),dx=(a-x)/l,dz=(b-z)/l,yaw=Math.atan2(dx,dz);
   for(;next<run+l;next+=4.8){
    const s=next-run,px=x+s*dx,pz=z+s*dz;
    if(next>2.5&&!isMainRoad(px,pz,1.4,id))box(markers,.11,.009,2.15,px,.046,pz,0xe5ddc9).rotation.y=yaw;
    for(const dir of [-1,1]){
     const nx=px-dir*dz*(width*.5-.16),nz=pz+dir*dx*(width*.5-.16);
     if(!isMainRoad(nx,nz,.13,id)&&!isDriveway(nx,nz,.2))box(markers,.08,.008,2.35,nx,.045,nz,0xb8b7a7).rotation.y=yaw;
    }
   }
   run+=l;
  }
 }
 pack(markers);
 for(const m of markers.children)m.userData.groundPriority=490;
 scene.add(markers);
 for(const [x,z,rot] of [[9,25,-.50],[56,13,0],[-47,-23,0],[16,-21,0],[-67,-49,0],[9.1,-6.2,0],[26.2,3.2,-1.03]]){
  const cross=new T.Group();
  for(let n=-3;n<=3;n++)box(cross,.40,.012,2.12,0,.053,n*.73,0xd5d5c7);
  pack(cross);for(const m of cross.children)m.userData.groundPriority=475;
  cross.position.set(x,0,z);cross.rotation.y=rot;scene.add(cross);
 }

 const bark=[0x77553e,0x8a644d,0xd4d4bd],pine=[0x2b5e50,0x37745c,0x4e8667],leaf=[0x4b803b,0x648f42,0x83a756,0x4f794a];
 function tree(g,x,z,h,type){
  const stem=type===2?bark[2]:bark[type===1?0:1];
  if(type<2){
   cyl(g,.105*h/5,.18*h/5,h*.72,x,h*.36,z,stem);
   const layers=type===0?3:4;
   for(let j=0;j<layers;j++)cyl(g,0,h*(.30-j*.041)*(type===1?.77:1),h*.43-j*.016*h,x,h*(.42+j*.123),z,pine[(j+type)%3],7).rotation.y=j*.4;
  }else{
   const split=type===2?.22:.49;
   rod(g,[x,0,z],[x+split,h*.64,z],h*.043,stem);
   if(type===2)for(let j=1;j<4;j++)box(g,h*.063,.050,.054,x+split*j/4-.07,h*.12*j,z+.08,0x66685c);
   for(let j=0;j<(type===2?3:4);j++){
    const a=j*2.24,dx=split+Math.sin(a)*h*.16,dz=Math.cos(a)*h*.15,y=h*(.66+(j%2)*.152);
    rod(g,[x+split*.5,h*.36,z],[x+dx,y-.11,z+dz],h*.020,stem);
    blob(g,h*(type===2?.21:.27),x+dx,y,z+dz,leaf[(j+(type===2?1:0))%leaf.length],.99,type===2?1.43:1.06,1);
   }
   blob(g,h*.24,x+split,h*.87,z,leaf[type===2?2:1],.95,1.12,.93);
  }
 }
 function rock(g,x,z,k,shade){blob(g,k,x,k*.26,z,shade,1.27,.72,.90);}
 function log(g,x,z,l,s,a,stump=false){
  const mid=stump?[x+s*.1,s*.53,z]:[x,s*.88,z], endpoint=stump?[x,s*1.8,z]:[x+Math.cos(a)*l*.5,s*.95,z+Math.sin(a)*l*.5];
  const start=stump?[x,0,z]:[x-Math.cos(a)*l*.5,s*.92,z-Math.sin(a)*l*.5];
  rod(g,start,endpoint,s,0x694533);
  rod(g,endpoint,[endpoint[0]+(endpoint[0]-start[0])*.009,endpoint[1]+(endpoint[1]-start[1])*.009,endpoint[2]+(endpoint[2]-start[2])*.009],s*.69,0xc3915e);
  if(stump)for(let j=0;j<3;j++){const a=j*2.1;rod(g,mid,[x+Math.cos(a)*s*1.72,s*.17,z+Math.sin(a)*s*1.72],s*.29,0x674733);}
 }
 function makeWindow(g,x,y,z,w,h,rotate=false,shutters=false){
  function face(w,h,depth,x,y,z,color){
   return rotate?box(g,depth,h,w,x,y,z,color):box(g,w,h,depth,x,y,z,color);
  }
  const jamb=0xf3e3c8;
  face(w+.20,h+.19,.14,x,y,z,jamb);face(w,h,.16,x+(rotate?.023:0),y,z+(rotate?0:.023),GLASS);
  face(.063,h,.18,x+(rotate?.032:0),y,z+(rotate?0:.03),jamb);
  face(w,.060,.18,x+(rotate?.032:0),y-.14,z+(rotate?0:.03),jamb);
  face(w+.27,.095,.28,x,y-h*.53,z,0xa59a86);
  if(shutters&&!rotate)for(const side of [-1,1])face(.23,h+.06,.19,x+side*(w/2+.20),y,z,0x537065);
 }
 function roof(g,w,d,h,r,color,style='gable',x=0,z=0){
  const a=w/2+.33,b=d/2+.31;
  if(style==='flat'){
   box(g,w+.46,.17,d+.46,x,h+.10,z,color);
   for(const side of [-1,1]){
    box(g,w+.49,.23,.16,x,h+.24,z+side*(b-.08),0xc5a471);
    box(g,.16,.23,d+.45,x+side*(a-.08),h+.24,z,0xc5a471);
   }return;
  }
  const zf=z+b,zb=z-b,lf=x-a,rt=x+a;
  const peak1=[x,h+r,zf],peak2=[x,h+r,zb];
  if(style==='hip'){
   peak1[2]-=Math.min(1.45,b*.35);peak2[2]+=Math.min(1.45,b*.35);
  }else if(style==='shed'){
   peak1[0]=rt;peak2[0]=rt;
  }
  const A=[lf,h,zf],B=[rt,h,zf],C=[lf,h,zb],D=[rt,h,zb];
  tri(g,[A,peak1,peak2,A,peak2,C],color);
  if(style!=='shed')tri(g,[peak1,B,D,peak1,D,peak2],color);
  else tri(g,[B,peak2,D,B,peak1,peak2],color);
  tri(g,[A,B,peak1,D,C,peak2],style==='hip'?color:0xae8b64);
  rod(g,peak1,peak2,.055,0x736151);
  for(const side of [-1,1])box(g,.115,.085,d+.57,x+side*a,h+.01,z,0xdbcdaf);
 }
 function door(g,x,z,y=1.04){
  box(g,1.13,1.99,.18,x,y,z,0xf0dbc0);box(g,.88,1.78,.20,x,y,z+.038,0x755f4e);
  box(g,.37,.48,.21,x,y+.42,z+.063,GLASS);box(g,.10,.09,.27,x+.27,y-.07,z+.055,0xd7ad68);
  box(g,.18,.28,.16,x+.78,y+.67,z,0x664d41);box(g,.13,.18,.19,x+.78,y+.65,z+.025,0xffd486);
 }
 function garage(g,x,z,w){
  box(g,w+.2,2.22,.18,x,1.18,z,0xe1d5c1);box(g,w,1.99,.2,x,1.15,z+.033,0x92968f);
  for(let y=.27;y<2.0;y+=.24)box(g,w,.036,.22,x,y,z+.055,0x6e7976);
 }
 function rails(g,baseX,baseZ,w,y){
  box(g,w,.065,.068,baseX,y+.62,baseZ,0xf2e1c4);
  for(let j=-w/2+.08;j<=w/2;j+=.34)box(g,.048,.61,.048,baseX+j,y+.30,baseZ,0xf2e1c4);
 }
 function stairs(g,x,z,w,height){
  for(let i=0;i<3;i++)box(g,w,(3-i)*height/3,.37,x,(3-i)*height/6,z+i*.34,0xb8a283);
 }
 function porch(g,x,z,w,deck=false){
  box(g,w,.30,1.9,x,.15,z,0xa47c58);
  stairs(g,x,z+1.05,w*.65,.25);
  for(const v of [-1,1])box(g,.13,2.13,.14,x+v*(w*.42),1.28,z+.78,0xf4e0c2);
  if(deck){rails(g,x,z+.9,w,.32);box(g,w+.26,.17,1.97,x,2.48,z,0xa7805c);}
  else box(g,w+.38,.16,2.08,x,2.46,z,0x806850);
 }
 function balcony(g,w,z,y){
  box(g,w+.14,.19,1.34,0,y,z+.53,0xb09170);rails(g,0,z+1.17,w,y+.10);
 }
 function pool(g,x,z,w,l){
  box(g,w+.31,.16,l+.30,x,.085,z,0xd0c5a2);box(g,w,.04,l,x,.181,z,0x61c1cf);
  for(let i=0;i<4;i++)box(g,w*.68,.010,.037,x,.209,z+(i-1.5)*l*.18,0x9cd6d9);
  for(const p of [-.16,.16])rod(g,[x+p,.19,z+l/2-.13],[x+p,.57,z+l/2+.16],.037,0xd4d8d5);
 }
 function plot(lot){
  const {w,d,wall,style}=lot,b=lot.roof,g=new T.Group(),front=d*.5+.065;
  const ranch=['bungalow','ranch','cottage','market','chapel'].includes(style),h=ranch?2.77:4.98;
  const modern=['modern','terrace','narrow','villa','market'].includes(style);
  box(g,15.4,.10,15.6,0,.025,1.4,SOILS[lot.band]);
  box(g,3.10,.055,8.2,0,.080,9.1,0xbbbaa9);
  box(g,w+.19,.23,d+.16,0,.14,0,0xa79778);
  box(g,w,h,d,0,h/2+.18,0,wall);
  if(style==='split'){
   roof(g,w,d*.62,h+.15,1.40,b,'shed',0,-1.2);
   roof(g,w+.16,3.2,3.79,1.07,0x7b6f60,'shed',0,1.54);pool(g,-5.8,1.2,2.2,4.6);
  }else if(style==='stepped'){
   roof(g,w,d,h+.13,1.18,b);
   box(g,3.36,2.9,d*.84,3.43,1.56,.23,wall);
   roof(g,3.36,d*.84,3.03,.12,0xc5ad8e,'flat',3.43,.23);rails(g,3.42,3.16,3.30,3.30);
  }else roof(g,w,d,h+.14,style==='chapel'?1.91:style==='chalet'||style==='court'?2.20:1.23,b,modern?'flat':style==='bungalow'||style==='lodge'?'hip':'gable');
  const garageStyle=['carriage','ranch','cottage','stepped'].includes(style),garageX=w*.23;
  if(garageStyle){garage(g,garageX,front,w*.39);door(g,-w*.27,front);}
  else if(style!=='market')door(g,style==='bungalow'?-1.2:0,front);
  if(style==='market'){
   for(const x of [-2.72,0,2.72])makeWindow(g,x,1.36,front,2.36,1.88);
   for(let j=0;j<17;j++){
    const aw=box(g,.52,.10,1.67,(j-8)*.50,2.64,front+.72,j%2?0xf2e4cb:0xb73632);
    aw.rotation.x=.29;box(g,.52,.23,.06,(j-8)*.50,2.29,front+1.52,j%2?0xf2e4cb:0xb73632);
   }
   for(const x of [-2.55,2.55])box(g,1.45,.25,1.08,x,3.06,-.73,0x7e8579);
  }else{
   for(const x of [-w*.30,w*.30])if(!garageStyle)makeWindow(g,x,1.47,front,1.16,1.17,false,style==='chalet'||style==='lodge');
   if(!ranch)for(const x of [-w*.29,0,w*.29])makeWindow(g,x,3.84,front,w*.18,1.19,false,style==='chalet');
   for(const z of [-d*.23,d*.23]){
    makeWindow(g,w*.5+.045,1.46,z,1.08,1.15,true);
    if(!ranch)makeWindow(g,w*.5+.045,3.85,z,1.02,1.08,true);
   }
  }
  if(!modern&&style!=='chapel')box(g,.59,1.16,.64,-w*.24,h+1.02,-.84,0xc2a986);
  if(['lodge','terrace','villa'].includes(style))balcony(g,style==='lodge'?w*.90:w*.59,front,2.89);
  if(['court','narrow','split','flats','villa'].includes(style))porch(g,0,front+.85,style==='flats'?3.85:2.5,style==='narrow');
  if(style==='lodge'){box(g,.25,2.80,.25,-w*.41,1.42,front+.90,0xdfc4a3);box(g,.25,2.80,.25,w*.41,1.42,front+.90,0xdfc4a3);}
  if(style==='chalet')for(let y=.41;y<h;y+=.24)box(g,w+.09,.035,.042,0,y,front-.032,0x927052);
  if(style==='bungalow'){pool(g,5.62,-.19,2.08,3.35);roof(g,3.2,4.4,2.69,.83,b,'hip',-3.19,.31);}
  if(style==='flats'){
   box(g,2.8,3.04,4.2,-4.50,1.55,2.02,wall);roof(g,2.8,4.2,3.11,.85,b,'hip',-4.50,2.02);
   box(g,6.6,.024,3.75,-4.25,.091,7.42,0x6e7778);
   for(let k=0;k<4;k++)box(g,.055,.012,3.15,-7.1+k*1.55,.112,7.43,0xe2d5b6);
  }
  if(style==='chapel'){
   box(g,2.42,4.35,2.20,0,2.19,front-.52,0xc7b99e);
   cyl(g,0,1.68,2.48,0,5.57,front-.52,0xe9ddc1,4).rotation.y=Math.PI/4;
   box(g,.076,.55,.076,0,7.01,front-.52,0x726759);box(g,.35,.067,.071,0,7.05,front-.52,0x726759);
   door(g,0,front+.60);makeWindow(g,0,3.50,front+.59,.87,.96);
  }
  if(style==='modern'){
   box(g,1.34,4.93,2.36,w*.40,2.62,.60,0xdcb175);
   for(const y of [1.45,3.72])makeWindow(g,w*.88+.05,y,.59,1.02,1.28,true);
  }
  // Plot-scale details remain visible from the driver's seat.
  if(lot.number%3!==0)tree(g,-6.88,2.7,3.7+lot.number%4*.46,lot.number%4);
  for(const x of [-w*.34,w*.38])for(let j=0;j<3;j++)blob(g,.40,x+j*.29,.35,front+.41,leaf[(j+2)%4],1,.79,.85);
  for(let j=0;j<8;j++){
   const x=(j%2?-1:1)*(2.3+(j>>1)*.83),z=5.5+(j%3)*.50;
   blob(g,.088,x,.27,z,[0xffdf91,0xe99772,0xefc0c1][j%3],1.2,.76,1.1);
   cyl(g,.012,.016,.24,x,.132,z,0x64814c,4);
  }
  box(g,.105,.99,.105,-2.35,.55,7.41,0x806b52);
  box(g,.34,.28,.43,-2.35,1.04,7.41,0x517276);
  box(g,.024,.115,.21,-2.52,1.09,7.45,0xdbab67);
  box(g,1.7,.115,1.52,4.8,.44,6.75,0xb18a63);
  for(const x of [4.11,5.49])box(g,.10,.46,.12,x,.21,6.75,0x71583e);
  if(!ranch&&lot.number%2===0){
   for(let i=0;i<5;i++)box(g,.11,.82,.11,-7.8+i*.95,.48,8.25,0xe2d4b4);
   for(const y of [.34,.67])box(g,3.8,.090,.073,-5.9,y,8.25,0xe2d4b4);
  }
  const lawn=[];
  for(let j=0;j<18;j++){
   const x=(j%2?1:-1)*(2.08+rng()*5.42),z=4.20+rng()*5.05,y=.082;
   if(Math.abs(x)<w*.5+.4&&z<d*.5+1.2)continue;
   if(style==='flats'&&x<-1.5)continue;
   const tall=.10+rng()*.19,blade=.035+rng()*.045;
   lawn.push([x-blade,y,z],[x+blade,y,z],[x+.03,y+tall,z],[x+.03,y+tall,z],[x+blade,y,z],[x-blade,y,z]);
  }
  if(lawn.length)tri(g,lawn,0x678d4b);
  pack(g);g.position.set(lot.x,0,lot.z);g.rotation.y=lot.yaw;scene.add(g);
 }
 for(const lot of LOTS)plot(lot);
 addCommercialBlocks(T,scene,{box,cyl,blob,pack,tree});
 const occupied=(x,z,pad=0)=>[...LOTS,...CITY_BUILDINGS].some(l=>Math.abs(x-l.x)<l.w*.5+pad&&Math.abs(z-l.z)<l.d*.5+pad);
 function inside(poly,x,z){
  let yes=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   const [a,b]=poly[i],[c,d]=poly[j];
   if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes;
  }
  return yes;
 }
 function lawn(points,col,y=.020,priority=815){
  const poly=new T.Shape();points.forEach(([x,z],i)=>i?poly.lineTo(x,-z):poly.moveTo(x,-z));poly.closePath();
  const m=mesh(scene,new T.ShapeGeometry(poly),col,0,y,0);m.rotation.x=-Math.PI/2;m.userData.groundPriority=priority;
 }
 const grassColors=[0x658945,0x80a05b,0x7d9650,0x708950];
 for(const [j,park] of PARKS.slice(0,3).entries()){
  lawn(park.points,[0x80a066,0x839a65,0x8ba269][j]);
  const {x,z}=park,g=new T.Group();
  const foot=[[-10,3],[-5,1],[-1,1.4],[3,.1],[7,-2.5],[10,-3.8]];
  for(let i=1;i<foot.length;i++){
   const [a,b]=foot[i-1],[c,d]=foot[i],px=(a+c)/2,pz=(b+d)/2;
   if(!inside(park.points,px+x,pz+z)||isMainRoad(px+x,pz+z,1.8)||occupied(px+x,pz+z,1.7))continue;
   box(g,1.08,.028,Math.hypot(a-c,b-d)+.18,px,.037,pz,0xcebd9d).rotation.y=Math.atan2(c-a,d-b);
  }
  let planted=0;const trees=[];
  for(let i=0;i<80&&planted<(j===0?8:4);i++){
   const px=(rng()-.50)*33,pz=(rng()-.50)*19;
   if(!inside(park.points,px+x,pz+z)||isMainRoad(px+x,pz+z,2)||occupied(px+x,pz+z,2.4)||Math.abs(pz)<2||onCrowdPath(px+x,pz+z,1.28)||trees.some(([a,b])=>dist(px,pz,a,b)<3.5))continue;
   tree(g,px,pz,3.8+rng()*2.8,(i+j)%4);trees.push([px,pz]);planted++;
   if(i%3===0)rock(g,px+.9,pz-.6,.48,0x9c9a86);
  }
  const twigs=grassColors.map(()=>[]);
  for(let i=0;i<125;i++){
   const px=(rng()-.5)*40,pz=(rng()-.5)*23;
   if(!inside(park.points,px+x,pz+z)||isMainRoad(px+x,pz+z,1.3)||isDriveway(px+x,pz+z,.35)||occupied(px+x,pz+z,.7)||Math.abs(pz)<1.8||onCrowdPath(px+x,pz+z,.20))continue;
   const high=.13+rng()*.28,w=.07+rng()*.05;
   twigs[i%4].push([px-w,.034,pz],[px+w,.034,pz],[px+.07,high,pz+.04],[px+.07,high,pz+.04],[px+w,.034,pz],[px-w,.034,pz]);
  }
  twigs.forEach((pts,i)=>{if(pts.length)tri(g,pts,grassColors[i]);});
  pack(g);g.position.set(x,0,z);scene.add(g);
 }
 // Juniper Park: a connected walking circuit, a basin, four accessible benches and shaded beds.
 lawn(CITY_PARK.points,0x8bab69);
 strips(CITY_PARK_PATHS,.11,.030,0x94826a).userData.groundPriority=613;
 strips(CITY_PARK_PATHS,0,.038,0xd5b994).userData.groundPriority=605;
 const {x:fx,z:fz,radius:fr}=PARK_FOUNTAIN;
 const fountain=new T.Group();
 cyl(fountain,fr+.09,fr+.09,.13,0,.075,0,0xc1ad8d,24);
 cyl(fountain,fr,fr+.035,.34,0,.225,0,0xa1947f,24);
 cyl(fountain,fr*.88,fr*.87,.024,0,.409,0,0x67a9ab,24);
 const waterRing=mesh(fountain,new T.RingGeometry(fr*.885,fr,24),0xd7c5a4,0,.427,0);
 waterRing.rotation.x=-Math.PI/2;
 cyl(fountain,.16,.27,.60,0,.50,0,0x998d75,10);
 cyl(fountain,.47,.32,.11,0,.817,0,0xb2a791,14);
 cyl(fountain,.413,.41,.018,0,.882,0,0x85bbbf,14);
 rod(fountain,[0,.87,0],[0,1.23,0],.023,0x9dd0d1);
 for(let i=0;i<7;i++){
  const a=i*Math.PI*2/7,x=Math.sin(a),z=Math.cos(a);
  rod(fountain,[x*.32,.88,z*.32],[x*.51,.69,z*.51],.014,0x97c9cd);
  rod(fountain,[x*.51,.69,z*.51],[x*.58,.42,z*.58],.015,0x97c9cd);
 }
 pack(fountain);fountain.position.set(fx,0,fz);scene.add(fountain);
 for(const b of BENCHES){
  const g=new T.Group();g.name='Juniper Park bench';
  box(g,2.65,.044,1.52,0,.027,-.37,0xc0ad8a);
  const seatSlat=new T.BoxGeometry(1.98,.056,.117,12,1,1);
  const backSlat=new T.BoxGeometry(1.98,.081,.057,12,1,1);
  for(let i=0;i<4;i++){
   mesh(g,seatSlat,0x99704a,0,BENCH_TOP-.028,-.199+i*.131);
   mesh(g,backSlat,0xb18154,0,.625+i*.092,.27+i*.025);
  }
  for(const x of [-.755,.755]){
   box(g,.11,.52,.085,x,.266,-.171,0x3b5554);
   box(g,.11,.81,.088,x,.432,.244,0x3b5554).rotation.x=.13;
   box(g,.15,.057,.54,x,.473,.009,0x334b4c);
  }
  pack(g);g.rotation.y=b.yaw;g.position.set(b.x,0,b.z);scene.add(g);
 }
 const parkFlora=new T.Group();
 for(const [x,z,h,t] of PARK_TREES){
  const g=new T.Group();
  cyl(g,1.02,1.13,.054,0,.052,0,0x71674a,10);tree(g,0,0,h,t);
  for(let i=0;i<5;i++){
   const a=i*Math.PI*.4;blob(g,.21,Math.cos(a)*.71,.23,Math.sin(a)*.71,i%2?0x759852:0x547948,1.1,.8,1.1);
   if(i%2===0)blob(g,.11,Math.cos(a)*.71,.42,Math.sin(a)*.71,0xe0ac65,1,.67,1);
  }
  pack(g);g.position.set(x,0,z);parkFlora.add(g);
 }
 scene.add(parkFlora);
 for(const [x,z,h,t] of STREET_TREES){
  if(isMainRoad(x,z,1.4)||occupied(x,z,2.05)||onCrowdPath(x,z,.7))continue;
  const p=new T.Group();
  box(p,1.62,.15,1.62,0,.085,0,0xa7957a);
  box(p,1.40,.018,1.40,0,.167,0,0x6c6350);
  tree(p,0,0,h,t);pack(p);p.position.set(x,0,z);scene.add(p);
 }
 const meadow=new T.Group(),grass=grassColors.map(()=>[]);
 for(let i=0;i<255;i++){
  const x=1+rng()*21,z=rng()*13.3;
  if(!atCityPark(x,z)||onCityParkPath(x,z)||parkObstacle(x,z,.66)||isMainRoad(x,z,1.2))continue;
  const h=.13+rng()*.19,w=.06+rng()*.05;
  grass[i%4].push([x-w,.032,z],[x+w,.032,z],[x+.02,h,z],[x+.02,h,z],[x+w,.032,z],[x-w,.032,z]);
  if(i%23===0)blob(meadow,.14,x,.15,z,0xe1bb72,1.1,.55,1);
 }
 grass.forEach((p,i)=>{if(p.length)tri(meadow,p,grassColors[i]);});pack(meadow);scene.add(meadow);
 const signCanvas=document.createElement('canvas');signCanvas.width=512;signCanvas.height=154;
 const cx=signCanvas.getContext('2d');cx.fillStyle='#244336';cx.fillRect(0,0,512,154);cx.strokeStyle='#e0b97c';cx.lineWidth=7;cx.strokeRect(9,9,494,136);
 cx.fillStyle='#fff1ce';cx.textAlign='center';cx.font='800 47px system-ui';cx.fillText('JUNIPER PARK',256,70);
 cx.font='600 21px system-ui';cx.fillText('FOUNTAIN  •  WALKING LOOP  •  SEATING',256,111);
 const map=new T.CanvasTexture(signCanvas);map.colorSpace=T.SRGBColorSpace;
 const marker=new T.Sprite(new T.SpriteMaterial({map}));marker.position.set(10.75,1.7,-.05);marker.scale.set(3.3,1,1);scene.add(marker);
 for(const x of [9.62,11.88])box(scene,.08,1.83,.08,x,.93,-.05,0x3e5550);
 for(const [x,z] of [[3.8,3],[11.2,4.45],[16.65,9.45],[10.65,10.15],[20.4,5.18]]){
  const g=new T.Group();
  cyl(g,.04,.075,2.56,0,1.30,0,0x48605a,8);
  cyl(g,.15,.105,.26,0,2.64,0,0xeed393,8);cyl(g,.06,.22,.13,0,2.83,0,0x425652,8);
  pack(g);g.position.set(x,0,z);scene.add(g);
 }
 // The old west return lanes give way to a quiet planted verge behind the houses.
 lawn([[-78,51],[-73,47],[-59,48],[-53,51],[-41,53],[-34,57],[-35,67],[-48,71],[-75,68]],0x7f9769);
 const verge=new T.Group();
 for(const [x,z,h,t] of [[-76,53,5.5,3],[-68,60,5.0,2],[-60,53,4.9,3],[-58,66,5.5,1],[-49,59,6.0,3],[-42,65,4.7,2],[-36,59,4.3,1]]){
  if(!isMainRoad(x,z,1.5)&&!occupied(x,z,2.4)){
   tree(verge,x,z,h,t);
   for(const k of [-1,1])blob(verge,.38,x+k*.82,.24,z+k*.67,k<0?0x5c8050:0x758d57,1.27,.62,.85);
  }
 }
 pack(verge);scene.add(verge);
 // Eastbank street trees and a compact wayfinding plaza rather than empty extra terrain.
 for(const [x,z,h,t] of [[116,-21,4.9,3],[126,-13,5.65,2],[129,-4,4.5,3],[128,4,5.2,2],
   [119,9.2,4.6,3],[125,21.4,4.4,2],[133,25.5,4.9,3],[131,34.5,5.0,3],[112,40.5,4.5,2]]){
  if(isMainRoad(x,z,1.35)||occupied(x,z,1.18))continue;
  const g=new T.Group();
  box(g,1.37,.135,1.37,0,.077,0,0xb1a080);cyl(g,.51,.54,.024,0,.155,0,0x736a54,10);
  tree(g,0,0,h,t);pack(g);g.position.set(x,0,z);scene.add(g);
 }
 const eastSign=document.createElement('canvas');eastSign.width=512;eastSign.height=155;
 const ec=eastSign.getContext('2d');ec.fillStyle='#365755';ec.fillRect(0,0,512,155);
 ec.strokeStyle='#bdcfa9';ec.lineWidth=6;ec.strokeRect(10,10,492,135);
 ec.textAlign='center';ec.fillStyle='#edf3d7';ec.font='800 48px system-ui';ec.fillText('EASTBANK',256,74);
 ec.font='600 23px system-ui';ec.fillText('PAVILION  ·  CANOPY COURT',256,116);
 const et=new T.CanvasTexture(eastSign);et.colorSpace=T.SRGBColorSpace;
 const es=new T.Sprite(new T.SpriteMaterial({map:et}));es.scale.set(4.8,1.46,1);es.position.set(121.8,2.1,33.9);scene.add(es);
 for(const x of [120.2,123.4])box(scene,.105,2.45,.105,x,1.27,33.9,0x4c5d58);
 const island=new T.Group();
 for(let i=0;i<5;i++){const a=i*1.256;blob(island,.46,Math.cos(a)*2.3,.48,Math.sin(a)*2.3,0x52734f,1.2,.7,1);}
 tree(island,0,0,2.85,3);pack(island);island.position.set(rx,0,rz);scene.add(island);
 // Small purposeful forecourts fill the blocks; trees mark entrances, not empty fields.
 for(const [x,z,w,d] of [[2,-40,8,11],[21,-31,11,3.8],[51,3,10,6],[-60,-40,10,7],[-7,44,9,4],[-59,-59,6,9]]){
  if(isMainRoad(x,z,1)||occupied(x,z,.8)||onAirfield(x,z,1))continue;
  box(scene,w,.075,d,x,.04,z,0xa9a296);
 }
 for(const [x,z] of [[-16,-30],[4,-32],[30,-51],[54,-54],[76,-31],[87,-32],[28,23],[48,24],[63,26],[-79,29],[-89,-18],[-53,-53],[-45,32]]){
  if(isMainRoad(x,z,1)||occupied(x,z,1.8)||onAirfield(x,z,1))continue;
  const g=new T.Group();
  cyl(g,.048,.068,4.3,0,2.17,0,0x48575a);
  rod(g,[0,4.28,0],[.74,4.28,0],.044,0x48575a);
  box(g,.32,.12,.25,.66,4.28,0,0x394951);box(g,.23,.019,.17,.66,4.208,0,0xf6d995);
  pack(g);g.position.set(x,0,z);scene.add(g);
 }

 // Fernwater: paved access, a broken shoreline, layered shallows and a timber pier.
 lawn(CEDARWOOD.points,0x6c8354,.008,896);
 for(const [cx,cz,rx,rz,col] of [[-16,118,28,31,0x5b754b],[10,146,19,23,0x617b4b],[6,90,13,11,0x83945c],[106,167,19,13,0x61794e],[125,130,12,29,0x7d8c59],[50,121,19,28,0x8c9c66]]){
  const p=Array.from({length:19},(_,i)=>{const a=i*2*Math.PI/19,r=.88+.14*Math.sin(i*1.7);return [cx+r*rx*Math.cos(a),cz+r*rz*Math.sin(a)];});
  lawn(p,col,.011,862);
 }
 const shoreline=(factor)=>FERNWATER.shore.map(([x,z])=>[FERNWATER.x+(x-FERNWATER.x)*factor,FERNWATER.z+(z-FERNWATER.z)*factor]);
 lawn(shoreline(1.046),0xa6986e,.014,811);
 lawn(FERNWATER.shore,0x559c98,.019,786);
 lawn(shoreline(.94),0x478988,.023,773);
 lawn(shoreline(.80),0x417d88,.028,765);
 lawn(shoreline(.62),0x386f81,.032,758);
 strips(RESERVE_TRAILS,.10,.031,0x8c7858).userData.groundPriority=690;
 strips(RESERVE_TRAILS,0,.038,0xc0a87b).userData.groundPriority=674;

 const streams=[];
 for(let i=0;i<57;i++){
  const x=40+rng()*67,z=104+rng()*53,w=.33+rng()*2.7;
  if(!atLake(x-w-1,z)||!atLake(x+w+1,z)||onLakeDock(x,z,1.8))continue;
  const ripple=box(scene,w*2,.007,.05+rng()*.11,x,.042,z,i%3===0?0x9fc8b9:i%3===1?0x619f9f:0x79aeae);
  ripple.userData.groundPriority=630;ripple.rotation.y=(rng()-.5)*.18;
  streams.push({ripple,x,z,phase:rng()*6.28,w});
 }
 const dock=new T.Group(),{x0,x1,z0,z1}=LAKE_DOCK;
 for(let x=x0+.13;x<x1;x+=.27)box(dock,.259,.095,z1-z0,x,DOCK_HEIGHT-.047,(z0+z1)/2,[0x977652,0xbd9565,0xa48257,0xae8c64][Math.floor(x*19)%4]);
 for(const z of [z0+.065,z1-.065]){
  box(dock,x1-x0,.125,.105,(x0+x1)/2,.088,z,0x6e513b);
  for(const x of [x0+.28,x0+4.2,x0+8.1,x0+12.0,x1-.18]){
   box(dock,.16,.67,.16,x,.31,z,0x806347);
   box(dock,.18,.053,.18,x,.657,z,0xc6a478);
  }
 }
 // Group pier components without losing their order against the water in Canvas.
 pack(dock);scene.add(dock);
 for(const o of dock.children)o.userData.groundPriority=115;
 // High-contrast stripes identify the boarding point from the shore end.
 for(let i=0;i<3;i++){
  const stripe=box(scene,.93-i*.24,.012,.12,BOAT_LANDING.x,DOCK_HEIGHT+.008,130.63+i*.20,0xe9c471);
  stripe.userData.groundPriority=470;
 }
 const dockRamp=box(scene,1.3,.12,2.4,31.75,.060,130,0xa98c65);dockRamp.userData.groundPriority=460;
 const chunkBy=new Map();
 function chunk(x,z){
  const key=[Math.floor(x/17),Math.floor(z/18)].join();
  if(!chunkBy.has(key))chunkBy.set(key,new T.Group());
  return chunkBy.get(key);
 }
 for(const {x,z,size:s} of OUTCROPS){
  const g=chunk(x,z),shade=x%2?0x605f66:0x716758;
  blob(g,s,x,s*.42,z,shade,1.12,.81,.88).rotation.x=.39;
  blob(g,s*.69,x+s*.65,s*.22,z+s*.37,0x868278,.96,.67,.90);
  blob(g,s*.57,x-s*.57,s*.22,z-s*.32,0x514c49,1.1,.64,.91);
  for(let j=0;j<5;j++){
   const a=j*2.5,r=s*(.24+.079*j);blob(g,s*(.14+.08*rng()),x+Math.cos(a)*r,s*(.81+.14*rng()),z+Math.sin(a)*r,0x849754,1.22,.15,.82);
  }
 }
 const blades=new Map();
 function tuft(g,x,z,h,angle,j){
  if(!blades.has(g))blades.set(g,[[],[],[]]);
  const pts=blades.get(g)[j%3];
  for(let k=0;k<4;k++){
   const a=angle+k*2.4,dx=Math.cos(a),dz=Math.sin(a),w=h*(.13+k*.015),lean=h*(.37+k*.063);
   const p=[x-dz*w,.03,z+dx*w],q=[x+dz*w,.03,z-dx*w],r=[x+dx*lean,h*(1-k*.1),z+dz*lean];pts.push(p,q,r,r,q,p);
  }
 }
 for(const [i,{x,z,type,h,angle}] of FLORA.entries()){
  const g=chunk(x,z);
  if(type===0||type===1){
   tree(g,x,z,h,type===0?(i%4===0?1:0):i%3===0?2:3);
   if(i%5===0)tuft(g,x+.75,z-.47,h*.11,angle,i);
  }else if(type===2){
   const ax=Math.cos(angle),az=Math.sin(angle);
   rod(g,[x,0,z],[x+ax*.64,h*.93,z+az*.64],h*.047,0x665040);
   for(let k=1;k<5;k++){
    const a=angle+k*2.2,y=h*(.42+k*.095),dx=Math.cos(a)*h*.22,dz=Math.sin(a)*h*.22;
    const base=[x+ax*k*.11,y,z+az*k*.11],elbow=[x+dx*.55,y+h*.12,z+dz*.55],tip=[x+dx,y+h*.27,z+dz];
    rod(g,base,elbow,h*.018,0x6d5746);rod(g,elbow,tip,h*.010,0x80674c);
   }
  }else if(type===3)tuft(g,x,z,h,angle,i);
  else if(type===4){
   for(let k=0;k<3;k++)blob(g,h*.54,x+Math.cos(k*2.4)*h*.37,h*.36,z+Math.sin(k*2.4)*h*.37,k===0?0x78924a:0x5d763d,1.1,.62,.95);
   if(i%6===0)for(let k=0;k<3;k++){
    const a=angle+k*2.4;blob(g,.085,x+Math.cos(a)*h*.51,h*.53,z+Math.sin(a)*h*.51,i%2?0xd8b561:0xc6a2a1,1.22,.46,.92);
   }
  }else{
   if(i%3===0)log(g,x,z,h*2.1,h*.22,angle);
   else if(i%3===1)log(g,x,z,h,h*.23,angle,true);
   else for(let k=0;k<3;k++){
    const a=angle+k*2.2,px=x+Math.cos(a)*.28,pz=z+Math.sin(a)*.28;
    cyl(g,.031,.043,h*.37,px,h*.185,pz,0xd4c19a,5);
    blob(g,.095+h*.075,px,h*.37,pz,k%2?0xa06b44:0x92594a,1,.58,1);
   }
  }
 }
 for(let i=0;i<160;i++){
  const a=rng()*Math.PI*2,r=.98+rng()*.12,x=73+Math.cos(a)*36*r,z=129+Math.sin(a)*27.7*r;
  if(atLake(x,z)||onLakeDock(x,z,1.0)||onReserveTrail(x,z,.22)||isMainRoad(x,z,1.7))continue;
  tuft(chunk(x,z),x,z,.38+rng()*.55,a,i);
 }
 // Bring new planting back into town rather than cutting straight from tarmac to forest.
 for(const {x,z,rx,rz} of CITY_GARDENS){
  const green=Array.from({length:13},(_,i)=>{const a=i*Math.PI*2/13;return [x+Math.cos(a)*rx,z+Math.sin(a)*rz];});
  lawn(green,0x879e6a,.012,832);
  let count=0;
  for(let i=0;i<54;i++){
   const a=rng()*6.28,r=Math.sqrt(rng()),u=x+Math.cos(a)*rx*r,v=z+Math.sin(a)*rz*r;
   if(isMainRoad(u,v,1.3)||onCrowdPath(u,v,.85)||occupied(u,v,1.7)||isDriveway(u,v,.55))continue;
   const g=chunk(u,v);
   if(i%14===0&&count++<2)tree(g,u,v,3.9+rng()*1.8,3);
   tuft(g,u,v,.24+rng()*.31,a,i);
   if(i%4===0)blob(g,.29,u,.29,v,i%3?0x779451:0x617e4b,1.48,.74,1);
  }
 }
 for(const [g,pal] of blades)pal.forEach((p,i)=>{if(p.length)tri(g,p,[0x788e47,0x809a52,0x596f3c][i]);});
 for(const g of chunkBy.values()){pack(g);scene.add(g);}
 function trailSign(x,z,title,detail){
  const ca=document.createElement('canvas');ca.width=640;ca.height=192;const c=ca.getContext('2d');
  c.fillStyle='#253b32';c.fillRect(0,0,640,192);c.strokeStyle='#bcab79';c.lineWidth=6;c.strokeRect(10,10,620,172);
  c.textAlign='center';c.fillStyle='#f8ecce';c.font='800 55px system-ui';c.fillText(title,320,88,590);
  c.fillStyle='#c7d6a5';c.font='700 24px system-ui';c.fillText(detail,320,144,580);
  const map=new T.CanvasTexture(ca);map.colorSpace=T.SRGBColorSpace;
  const s=new T.Sprite(new T.SpriteMaterial({map}));s.position.set(x,2.01,z);s.scale.set(4.8,1.44,1);scene.add(s);
  for(const a of [-1.6,1.6])box(scene,.15,2.33,.15,x+a,1.10,z+.12,0x6e573e);
 }
 trailSign(31.7,136.0,'FERNWATER LAKE','DOCK  /  SHORE TRAIL');
 trailSign(10.7,111.2,'CEDARWOOD','FOREST FOOTPATH');
 trailSign(65.9,72.6,'FERNWATER RESERVE','SCENIC DRIVE');
 // Layer the far shoreline against two irregular wooded ridgelines.
 // The hills begin outside the drivable boundary.
 const ridges=new T.Group();
 for(const [cx,cz,rx,rz,h,color] of [[166,85,22,31,9,0x7a9477],[172,121,26,35,13,0x6d896f],[174,157,29,32,16,0x789279],[159,177,15,24,8,0x667f66],[189,118,27,52,19,0x98aca0],[192,160,28,47,22,0x95a99c],[92,209,44,22,10,0x7a9477]]){
  const shape=new T.IcosahedronGeometry(1,1),geo=shape.attributes.position;
  for(let i=0;i<geo.count;i++){
   const x=geo.getX(i),y=geo.getY(i),z=geo.getZ(i);
   geo.setXYZ(i,x*(.95+.09*Math.sin(7*z+2*x)),Math.max(-.19,y)*(.94+.13*Math.sin(6*x+4*z)),z*(.94+.07*Math.cos(6*x)));
  }
  shape.computeVertexNormals();const r=mesh(ridges,shape,color,cx,-.025,cz);r.scale.set(rx,h,rz);r.rotation.y=(rng()-.5)*.22;
 }
 for(let i=0;i<31;i++){
  const z=72+i*3.4+rng()*2.0,x=145.2+rng()*8.6,z2=z+(rng()-.5)*2;
  tree(ridges,x,z2,3.7+rng()*5.1,i%4===0?3:i%2);
 }
 pack(ridges);scene.add(ridges);
 const bank=new T.Group();
 for(const [x,z,s] of [[35.3,135.05,.61],[36.3,135.6,.36],[36.15,125.6,.86],[35.37,125.12,.49],[39.4,119.38,.68],[43.78,112.7,.46]]){
  if(atLake(x,z)||onReserveTrail(x,z,.25))continue;
  rock(bank,x,z,s,0x837e72);
  blob(bank,s*.38,x-.06,s*.60,z+.08,0x8d9d59,1.10,.18,.90);
  tuft(bank,x-.39,z+.14,s*.75,rng()*6.28,2);
 }
 const bankBlades=blades.get(bank);
 if(bankBlades)bankBlades.forEach(p=>{if(p.length)tri(bank,p,0x748e4f);});
 pack(bank);scene.add(bank);
 const boat=addFernwaterBoat(T,scene);
 const wake=Array.from({length:12},(_,i)=>{
  const piece=box(scene,.115,.008,1.15,0,.032,0,[0xa4d9d1,0xc0e5d8,0x86c5be][i%3]);
  piece.visible=false;
  piece.userData.groundPriority=105;
  return piece;
 });
 const deck=new T.Vector3();
 function workboatDeck(){
  return boat.root.localToWorld(deck.set(BOAT_DECK.u,BOAT_DECK.y,BOAT_DECK.v));
 }
 function updateLake(time,workboat,reduced=false){
  boat.update(reduced?0:time,workboat);
  const strength=workboat?.phase==='free'?Math.min(1,Math.max(0,(workboat.speed-.55)/7)):0;
  for(let i=0;i<wake.length;i++){
   const piece=wake[i],sign=i%2?1:-1,train=Math.floor(i/2);
   piece.visible=false;
   if(reduced||strength<.08||train>strength*6)continue;
   const t=(time*2.7+train)%6,side=sign*(.92+t*.32),aft=3.7+t*.68;
   const c=Math.cos(workboat.yaw),s=Math.sin(workboat.yaw);
   const x=workboat.x+side*c+aft*s,z=workboat.z-side*s+aft*c;
   if(!atLake(x,z)||onLakeDock(x,z,.90))continue;
   piece.visible=true;piece.position.set(x,.032,z);
   piece.rotation.y=workboat.yaw+sign*.39;piece.scale.setScalar((1-t/7)*(.45+strength*.55));
  }
  if(reduced)return;
  for(const {ripple,x,z,phase,w} of streams){
   ripple.position.x=x+Math.sin(time*.65+phase)*.47;
   ripple.position.z=z+Math.cos(time*.43+phase)*.26;
   ripple.scale.x=1+Math.sin(time*.91+phase)*Math.min(.23,.65/w);
  }
 }
 return {updateLake,workboatDeck};
}
