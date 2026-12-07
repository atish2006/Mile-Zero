import {ROADS,soften,EASTBANK_WAY} from './world-layout.mjs';

const TAU=Math.PI*2, STEP=1/40;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const wrap=(x,d)=>((x%d)+d)%d;
const known=id=>ROADS.find(r=>r.id===id).points;
const city=soften([[-98,-23],[-75,-23],[-59,-23],[-46,-23],[-44,-27.5],[-40.5,-30.2],[-35.5,-30.2],[-32,-27.5],[-30,-23],[-13,-21],[12,-21],[29,-23],[57,-24],[62,-24],[61,-46],[58,-64],[29,-66],[-5,-64],[-24,-60],[-47,-50],[-70,-48],[-88,-39]],true,8);
const market=soften([[-72,29],[-86,28],[-97,16],[-102,-7],[-98,-23],[-88,-39],[-70,-48],[-47,-50],[-24,-60],[-5,-64],[29,-66],[60,-64],[84,-55],[100,-44],...EASTBANK_WAY,[86,51],[62,56],[31,57],[10,60],[16,50],[14,37],[4,29]],true,7);
function lane(id,points,offset=2.46){
 const src=points.slice(0,-1),n=src.length,c=src.map(([x,z],i)=>{
  const [ax,az]=src[(i+n-1)%n],[bx,bz]=src[(i+1)%n];
  const before=Math.hypot(x-ax,z-az),after=Math.hypot(bx-x,bz-z);
  const dx=(x-ax)/before+(bx-x)/after,dz=(z-az)/before+(bz-z)/after,m=Math.hypot(dx,dz);
  return [x+dz/m*offset,z-dx/m*offset]; // left-hand traffic, constant offset
 });
 c.push(c[0]);
 let total=0;
 const parts=c.slice(1).map(([bx,bz],i)=>{
  const [ax,az]=c[i],length=Math.hypot(bx-ax,bz-az),p={ax,az,bx,bz,length,start:total};total+=length;return p;
 });
 function position(s){
  const d=wrap(s,total);
  let a=0,b=parts.length-1;
  while(a<b){const i=(a+b+1)>>1;if(parts[i].start>d)b=i-1;else a=i;}
  const p=parts[a],t=(d-p.start)/p.length;
  return [p.ax+(p.bx-p.ax)*t,p.az+(p.bz-p.az)*t];
 }
 function at(s){
  const [x,z]=position(s),[x0,z0]=position(s-1.23),[x1,z1]=position(s+1.23);
  return {x,z,yaw:Math.atan2(x0-x1,z0-z1)};
 }
 return {id,total,at};
}
export const TRAFFIC_ROUTES=[
 lane('ring westbound',known('city-belt')),lane('ring eastbound',[...known('city-belt')].reverse()),
 lane('downtown loop',city,1.38),lane('eastbank to market',market),
];
export const VEHICLES={
 hatch:{w:1.64,l:3.44,h:1.49,r:.29},
 wagon:{w:1.77,l:4.53,h:1.54,r:.31},
 jeep:{w:1.81,l:3.79,h:1.81,r:.37},
 shuttle:{w:2.01,l:4.82,h:2.29,r:.35},
 courier:{w:2.04,l:4.48,h:2.47,r:.34},
 scoop:{w:1.98,l:4.55,h:2.51,r:.34},
 flatbed:{w:2.15,l:5.59,h:2.34,r:.38},
 tow:{w:1.90,l:4.69,h:1.94,r:.34},
};
const slots=[
 // Each bay is behind the road edge, clear of entrances and the helicopter approach.
 ['foundry',-70,-16.8,Math.PI/2,'flatbed',0x478a9d],['foundry',-62.5,-16.8,Math.PI/2,'tow',0xc95442],
 ['offices',-12,-30,Math.PI/2,'wagon',0xe1ddd1],['offices',-6,-30.5,Math.PI/2,'hatch',0x4e78b2],
 ['offices',20,-31,Math.PI/2,'jeep',0x66927e],['offices',35,-31,Math.PI/2,'wagon',0xa2a8b5],
 ['market',42,49.4,Math.PI/2,'scoop',0xf9ece4],['market',49,49.4,Math.PI/2,'jeep',0xc35a4e],
 ['market',58,49.4,Math.PI/2,'hatch',0xdfb34d],['market',65,48.2,Math.PI/2,'courier',0xf0dfbc],
 ['airfield',-60,-57.7,Math.PI/2,'courier',0xf0ece4],['airfield',-53,-58.3,Math.PI/2,'jeep',0x5582b7],
 ['homes',-55,36.7,Math.PI/2,'wagon',0x6c8e99],['homes',-34,36.7,Math.PI/2,'hatch',0xba655a],
];
export const PARKED_CARS=slots.map(([district,x,z,yaw,kind,color],i)=>({id:'park-'+i,district,x,z,yaw,kind,color,...VEHICLES[kind]}));
const traffic=[
 [0,.025,'wagon',0x4c78b8,10.2],[0,.29,'courier',0xf5eee0,8.0],[0,.54,'jeep',0xce5646,9.8],
 [1,.19,'hatch',0x6c9f92,9.8],[1,.42,'flatbed',0xb64e3d,7.5],[1,.64,'wagon',0xe5dabd,10.5],[1,.84,'jeep',0x547cc1,9.5],
 [2,.24,'tow',0xdc624b,7.6],[2,.52,'shuttle',0xf0c354,7.9],[2,.89,'hatch',0x8b84ae,9.4],
 [3,.77,'scoop',0xf6eee3,7.5],[3,.61,'jeep',0xd36a4c,8.8],[3,.92,'courier',0xeee8db,8.6],
];
const axes=yaw=>{const c=Math.cos(yaw),s=Math.sin(yaw);return [c,-s,s,c];};
export function vehicleOverlap(a,b,pad=0){
 const dx=b.x-a.x,dz=b.z-a.z;
 if(Math.abs(dx)>(a.l+b.l)*.74+pad||Math.abs(dz)>(a.l+b.l)*.74+pad)return false;
 const u=axes(a.yaw),v=axes(b.yaw);
 const extent=(ax,az,w,l,o)=>Math.abs(ax*o[0]+az*o[1])*w*.5+Math.abs(ax*o[2]+az*o[3])*l*.5;
 for(const [ax,az] of [[u[0],u[1]],[u[2],u[3]],[v[0],v[1]],[v[2],v[3]]]){
  if(Math.abs(dx*ax+dz*az)>=extent(ax,az,a.w,a.l,u)+extent(ax,az,b.w,b.l,v)+pad)return false;
 }
 return true;
}
export function trafficFootprint(a,pad=0){
 const {x,z,yaw,w,l}=a,[ax,az,bx,bz]=axes(yaw);
 return [-1,1].flatMap(i=>[-1,1].map(j=>[x+i*ax*(w/2+pad)+j*bx*(l/2+pad),z+i*az*(w/2+pad)+j*bz*(l/2+pad)]));
}
export function trafficPoint(a,x,z,pad=.25){
 const dx=x-a.x,dz=z-a.z,[ax,az,bx,bz]=axes(a.yaw);
 return Math.abs(dx*ax+dz*az)<a.w/2+pad&&Math.abs(dx*bx+dz*bz)<a.l/2+pad;
}
export function initTraffic(){
 const cars=[];
 for(const [k,p,kind,color,cruise] of traffic){
  const route=TRAFFIC_ROUTES[k],a={id:'traffic-'+cars.length,route,kind,color,cruise,s:p*route.total,speed:cruise*.85,wheel:0,steer:0,brake:false,...VEHICLES[kind]};
  for(let i=0;i<45;i++){
   Object.assign(a,route.at(a.s));
   if(!cars.some(b=>vehicleOverlap(a,b,4)))break;
   a.s+=7;
  }
  cars.push(a);
 }
 return {cars,time:0,remaining:0,gates:[{x:59,z:-62,r:8.0,owner:null,entered:false},{x:9,z:31,r:8.1,owner:null,entered:false},{x:106,z:-29,r:7.7,owner:null,entered:false}]};
}
const yawDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const bodyAt=(a,d)=>({...a.route.at(a.s+d),w:a.w,l:a.l});
function gateDistance(a,gate){
 const inGate=p=>(p.x-gate.x)**2+(p.z-gate.z)**2<(gate.r+a.l*.42)**2;
 if(inGate(a))return 0;
 for(let d=.85;d<17;d+=1.05)if(inGate(a.route.at(a.s+d)))return d;
 return Infinity;
}
function trafficTick(state,player,foot){
 const {cars}=state;state.time+=STEP;
 const nearbyFeet=Array.isArray(foot)?foot:foot?[foot]:[];
 // Single occupancy at tight joins prevents opposing streams from deadlocking.
 const gates=state.gates.map(g=>{
  const distances=new Map();
  let next=null,min=Infinity;
  for(const a of cars){
   if((a.x-g.x)**2+(a.z-g.z)**2>30**2)continue;
   const d=gateDistance(a,g);if(!Number.isFinite(d))continue;
   distances.set(a,d);if(d<min){next=a;min=d;}
  }
  if(g.owner&&(!distances.has(g.owner)||(g.entered&&distances.get(g.owner)>0))){g.owner=null;g.entered=false;}
  if(!g.owner)g.owner=next;
  if(g.owner&&distances.get(g.owner)===0)g.entered=true;
  return {g,distances};
 });
 for(const a of cars){
  const obstacles=cars.filter(b=>b!==a&&Math.abs(a.x-b.x)<22&&Math.abs(a.z-b.z)<22);
  if(player&&Math.abs(a.x-player.x)<22&&Math.abs(a.z-player.z)<22)obstacles.push(player);
  const pedestrians=nearbyFeet.filter(p=>Math.abs(a.x-p.x)<21&&Math.abs(a.z-p.z)<21);
  const conflict=(pos,pad)=>obstacles.some(b=>vehicleOverlap(pos,b,pad))||
   pedestrians.some(p=>trafficPoint(pos,p.x,p.z,.38+pad));
  const curve=Math.abs(yawDelta(a.yaw,a.route.at(a.s+7).yaw));
  let target=Math.min(a.cruise*(.96+.05*Math.sin(.19*state.time+a.id.length+a.cruise)),5.8/(.58+1.9*curve));
  if(obstacles.length||pedestrians.length){
   const range=Math.max(7,a.speed*a.speed/11+4);
   for(let d=.65;d<=range;d+=.73){
    if(!conflict(bodyAt(a,d),.24))continue;
    target=Math.min(target,Math.sqrt(2*4.6*Math.max(0,d-.99)));break;
   }
  }
  let gateLimit=Infinity;
  for(const {g,distances} of gates)
   if(g.owner!==a&&distances.get(a)>0)gateLimit=Math.min(gateLimit,distances.get(a));
  if(Number.isFinite(gateLimit))target=Math.min(target,Math.sqrt(2*4.4*Math.max(0,gateLimit-1.30)));
  a.brake=target<a.speed-.42||target<.25;
  a.speed+=clamp(target-a.speed,-9*STEP,2.45*STEP);
  const ds=a.speed*STEP,next=bodyAt(a,ds);
  if(ds>0&&!conflict(next,.07)&&!gates.some(({g,distances})=>g.owner!==a&&distances.get(a)>0&&
    (next.x-g.x)**2+(next.z-g.z)**2<(g.r+a.l*.42)**2)){
   a.s=wrap(a.s+ds,a.route.total);Object.assign(a,next);a.wheel=wrap(a.wheel-ds/a.r,TAU);
  }else if(ds>0){a.speed=0;a.brake=true;}
  a.steer=clamp(yawDelta(a.yaw,a.route.at(a.s+2.8).yaw)*1.7,-.48,.48);
 }
}
export function stepTraffic(state,dt,player=null,foot=null){
 state.remaining+=Math.max(0,Math.min(.25,dt));
 while(state.remaining>=STEP-1e-10){trafficTick(state,player,foot);state.remaining-=STEP;}
 return state;
}
