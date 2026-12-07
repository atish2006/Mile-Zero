import {MAP_BOUNDS,hitsBuilding,lakeBlocked} from './world-layout.mjs';
import {GALLARDO} from './gallardo.mjs';

import {WALK_SPEED,RUN_SPEED} from './leg-gait.mjs';

const DOOR_RADIUS=1.44;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const ease=(a,b,rate,dt)=>b+(a-b)*Math.exp(-rate*dt);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const local=(car,x,z)=>({x:car.x+x*Math.cos(car.yaw)+z*Math.sin(car.yaw),z:car.z-x*Math.sin(car.yaw)+z*Math.cos(car.yaw)});
function inCar(car,x,z){
 const dx=x-car.x,dz=z-car.z, c=Math.cos(car.yaw),s=Math.sin(car.yaw);
 return Math.abs(dx*c-dz*s)<GALLARDO.width/2+.25&&Math.abs(dx*s+dz*c)<GALLARDO.length/2+.20;
}
export function canStand(car,x,z){
 return Math.abs(x)<MAP_BOUNDS.x-.25&&z>MAP_BOUNDS.minZ+.25&&z<MAP_BOUNDS.z-.25&&!lakeBlocked(x,z,true)&&!hitsBuilding(x,z)&&!inCar(car,x,z);
}
const stance=(car,side)=>local(car,side*1.57,GALLARDO.doorZ);
export function spawnAvatar(car){
 const p=local(car,-2.93,.45);
 return {...p, yaw:.06, cameraYaw:0, vx:0,vz:0,speed:0,phase:0,mode:'foot',transition:null,crouch:0};
}
export function entryDoor(player,car,obstacle=()=>false){
 if(player.mode!=='foot')return null;
 const nearest=[-1,1].map(side=>({...stance(car,side),side})).sort((a,b)=>distance(a,player)-distance(b,player))[0];
 if(distance(nearest,player)>DOOR_RADIUS||!canStand(car,nearest.x,nearest.z)||obstacle(nearest.x,nearest.z))return null;
 return nearest;
}
export function exitSpace(car,obstacle=()=>false){
 for(const side of [-1,1]){
  const p=stance(car,side);
  if(canStand(car,p.x,p.z)&&!obstacle(p.x,p.z))return {...p,side};
 }
 return null;
}
export function useVehicle(player,car,obstacle){
 if(player.mode==='foot'){
  const door=entryDoor(player,car,obstacle);
  if(!door)return 'too-far';
  const seat=local(car,door.side*.43,GALLARDO.seatZ);
  player.transition={from:{x:player.x,z:player.z},to:seat,side:door.side,elapsed:0};
  player.mode='boarding';player.yaw=car.yaw+door.side*Math.PI/2;
 }else if(player.mode==='driving'){
  if(Math.abs(car.speed)>1.45)return 'moving';
  const door=exitSpace(car,obstacle);
  if(!door)return 'blocked';
  const seat=local(car,door.side*.43,GALLARDO.seatZ);
  player.transition={from:seat,to:door,side:door.side,elapsed:0};
  Object.assign(player,seat);player.yaw=car.yaw-door.side*Math.PI/2;player.cameraYaw=car.yaw;
  player.mode='leaving';
 }else return 'busy';
 player.vx=player.vz=player.speed=0;
 // The car stays parked during entry and after the driver steps out.
 car.speed=car.vx=car.vz=0;car.steer=0;
 return player.mode;
}
export function stepAvatar(player,car,input,dt,obstacle=()=>false,walkable=(x,z)=>canStand(car,x,z)){
 if(player.transition){
  const t=player.transition;t.elapsed+=dt;
  const raw=clamp(t.elapsed/.46,0,1),k=raw*raw*(3-2*raw);
  player.x=t.from.x+(t.to.x-t.from.x)*k;player.z=t.from.z+(t.to.z-t.from.z)*k;
  player.crouch=(player.mode==='boarding'?k:1-k)*.54;
  player.phase+=dt*8;player.speed=Math.sin(Math.PI*raw)*1.8;
  if(raw>=1){player.mode=t.target||(player.mode==='boarding'?'driving':'foot');player.transition=null;player.speed=0;player.crouch=0;}
  return;
 }
 if(player.mode!=='foot')return;
 const f=Number(input.forward)-Number(input.reverse),s=Number(input.right)-Number(input.left);
 const yaw=player.cameraYaw,m=Math.hypot(f,s)||1,top=input.run?RUN_SPEED:WALK_SPEED;
 const dx=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*top/m, dz=(-Math.cos(yaw)*f-Math.sin(yaw)*s)*top/m;
 player.vx=ease(player.vx,dx,f||s?16:20,dt);player.vz=ease(player.vz,dz,f||s?16:20,dt);
 if(f||s){
  const target=Math.atan2(-dx,-dz), delta=Math.atan2(Math.sin(target-player.yaw),Math.cos(target-player.yaw));
  player.yaw+=delta*(1-Math.exp(-15*dt));
 }
 const x=player.x+player.vx*dt,z=player.z+player.vz*dt;
 const startX=player.x,startZ=player.z;
 if(walkable(x,player.z)&&!obstacle(x,player.z))player.x=x;else player.vx=0;
 if(walkable(player.x,z)&&!obstacle(player.x,z))player.z=z;else player.vz=0;
 player.speed=dt>0?Math.hypot(player.x-startX,player.z-startZ)/dt:0;
 player.phase+=player.speed*3.97*dt;
}
