import {BOAT_BERTH,boatOutline} from './fernwater-boat.mjs';
import {atLake,onLakeDock} from './world-layout.mjs';

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const mix=(a,b,t)=>a+(b-a)*t;
const hull=boatOutline().map(({x,z})=>{
 const dx=x-BOAT_BERTH.x,dz=z-BOAT_BERTH.z,c=Math.cos(BOAT_BERTH.yaw),s=Math.sin(BOAT_BERTH.yaw);
 return [dx*c-dz*s,dx*s+dz*c];
});
const samples=[[0,0],...hull,...hull.map(([u,v],i)=>[(u+hull[(i+1)%hull.length][0])/2,(v+hull[(i+1)%hull.length][1])/2])];
export function hullFits({x,z,yaw}){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return samples.every(([u,v])=>{
  const a=x+u*c+v*s,b=z-u*s+v*c;
  return atLake(a,b)&&!onLakeDock(a,b,.16);
 });
}
const staging={x:50.6,z:139.2,yaw:BOAT_BERTH.yaw};
const departure={x:55.4,z:140.2,yaw:-Math.PI/2};
const channel=[{x:43.6,z:137.5,yaw:BOAT_BERTH.yaw},staging,departure];
const transit=[
 departure,{x:61,z:130,yaw:-Math.PI/2},{x:59,z:120,yaw:-Math.PI/2},
 {x:49,z:120,yaw:-Math.PI/2},{x:70,z:120,yaw:Math.PI},
 {x:80,z:130,yaw:Math.PI/2},{x:71,z:143,yaw:Math.PI/2}
];
const along=(a,b,t)=>({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),yaw:a.yaw+delta(a.yaw,b.yaw)*t});
function clearLeg(a,b){
 const n=Math.max(1,Math.ceil((dist(a,b)+4*Math.abs(delta(a.yaw,b.yaw)))/.36));
 for(let i=0;i<=n;i++)if(!hullFits(along(a,b,i/n)))return false;
 return true;
}
export const spawnWorkboat=()=>({...BOAT_BERTH,speed:0,phase:'moored',plan:[],leg:null,blocked:false});
export function castOff(boat){
 if(boat.phase!=='moored')return false;
 Object.assign(boat,{phase:'casting',plan:[...channel],leg:null,blocked:false});
 return true;
}
export function returnToDock(boat){
 if(boat.phase!=='free')return false;
 // Find a clear route to the mouth of the pier without crossing the dock or bank.
 const queue=[{point:boat,path:[]}], reachable=new Set();
 let route=null;
 while(queue.length){
  const {point,path}=queue.shift();
  if(clearLeg(point,staging)){route=[...path,staging];break;}
  for(const n of transit){
   if(reachable.has(n)||!clearLeg(point,n))continue;
   reachable.add(n);queue.push({point:n,path:[...path,n]});
  }
 }
 if(!route)return false;
 Object.assign(boat,{phase:'docking',plan:[...route,channel[0],BOAT_BERTH],leg:null,blocked:false,speed:0});
 return true;
}
function guided(boat,dt){
 if(!boat.leg){
  const to=boat.plan.shift();
  if(!to){
   if(boat.phase==='docking')Object.assign(boat,BOAT_BERTH,{phase:'moored'});
   else boat.phase='free';
   boat.speed=0;return;
  }
  const from={x:boat.x,z:boat.z,yaw:boat.yaw},d=dist(from,to);
  boat.leg={from,to,d,time:0,length:Math.max(.38,d/(boat.phase==='casting'?4.35:5.2),Math.abs(delta(from.yaw,to.yaw))/(boat.phase==='casting'?1.55:1.10))};
 }
 const l=boat.leg;l.time=Math.min(l.time+dt,l.length);
 const t=l.time/l.length;
 Object.assign(boat,along(l.from,l.to,t*t*(3-2*t)));
 boat.speed=l.d*6*t*(1-t)/l.length;
 if(t===1)boat.leg=null;
}
function manual(boat,input,dt){
 const drive=Number(Boolean(input.forward))-Number(Boolean(input.reverse));
 const steer=Number(Boolean(input.left))-Number(Boolean(input.right));
 const target=drive===1?9.4:drive===-1?-3.5:0;
 const rate=drive===0?1.23:drive*boat.speed<-.1?5.0:1.4;
 boat.speed+=(target-boat.speed)*(1-Math.exp(-dt*rate));
 if(Math.abs(boat.speed)<.045&&!drive)boat.speed=0;
 const turn=steer*(.52+.50*clamp(Math.abs(boat.speed)/2,0,1))*dt*(boat.speed<-.25?-1:1);
 const yaw=boat.yaw+turn;
 if(hullFits({...boat,yaw}))boat.yaw=yaw;
 const x=boat.x-boat.speed*Math.sin(boat.yaw)*dt,z=boat.z-boat.speed*Math.cos(boat.yaw)*dt;
 boat.blocked=!hullFits({x,z,yaw:boat.yaw});
 if(boat.blocked)boat.speed=0;
 else Object.assign(boat,{x,z});
}
export function stepWorkboat(boat,input,dt){
 if(boat.phase==='moored'){
  if(!input.forward&&!input.reverse)return;
  castOff(boat);
 }
 const count=Math.max(1,Math.ceil(dt/.024));
 for(let i=0;i<count;i++){
  if(boat.phase==='free')manual(boat,input,dt/count);
  else if(boat.phase==='casting'||boat.phase==='docking')guided(boat,dt/count);
 }
}
