// Arcade mechanics for Mile Zero, not a flight simulation.
import {AIR_PAD,MAP_BOUNDS,buildingFlightFloor} from './world-layout.mjs';
import {canStand} from './avatar-control.mjs';

export const CLEARANCE=11, CEILING=65, LAND_RANGE=28;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const blend=(n,target,rate,dt)=>target+(n-target)*Math.exp(-rate*dt);
const rad=(h)=>Math.hypot(h.x-AIR_PAD.x,h.z-AIR_PAD.z);
export const padDistance=rad;
const point=(h,x,z)=>({x:h.x+x*Math.cos(h.yaw)+z*Math.sin(h.yaw),z:h.z-x*Math.sin(h.yaw)+z*Math.cos(h.yaw)});
const LAND_RADIUS=AIR_PAD.radius-2.2, CLEAR_RADIUS=AIR_PAD.radius+10;
const canTouch=(x,z)=>Math.hypot(x-AIR_PAD.x,z-AIR_PAD.z)<=LAND_RADIUS;
export const settled=h=>canTouch(h.x,h.z)&&h.y<=.07&&Math.abs(h.vy)<.45&&Math.hypot(h.vx,h.vz)<.85;
// Clearance rises continuously across the open grass surrounding the pad.
// A shallow lift now carries the helicopter out instead of cancelling forward motion.
export function flightFloor(x,z){
 const d=Math.hypot(x-AIR_PAD.x,z-AIR_PAD.z);
 const t=clamp((d-LAND_RADIUS)/(CLEAR_RADIUS-LAND_RADIUS),0,1);
 return Math.max(CLEARANCE*t*t*(3-2*t),buildingFlightFloor(x,z));
}
export function spawnHelicopter(){return {x:AIR_PAD.x,z:AIR_PAD.z,y:0,yaw:-Math.PI*.69,vx:0,vz:0,vy:0,pitch:0,bank:0,assist:false,clearanceLock:false,autoClimb:false};}
export function helicopterObstacle(h,x,z){
 if(h.y>2.65)return false;
 const a=x-h.x,b=z-h.z,s=Math.sin(h.yaw),c=Math.cos(h.yaw);
 return Math.abs(a*c-b*s)<1.39&&a*s+b*c>-3.08&&a*s+b*c<3.0;
}
export function heliDoor(player,h,car){
 if(player.mode!=='foot'||!settled(h))return null;
 return [-1,1].map(side=>({...point(h,side*1.78,-.34),side})).filter(p=>canStand(car,p.x,p.z)&&Math.hypot(player.x-p.x,player.z-p.z)<1.55)
 .sort((a,b)=>Math.hypot(player.x-a.x,player.z-a.z)-Math.hypot(player.x-b.x,player.z-b.z))[0]||null;
}
export function useHelicopter(player,h,car){
 if(player.mode==='foot'){
  const door=heliDoor(player,h,car);if(!door)return 'too-far';
  player.transition={from:{x:player.x,z:player.z},to:point(h,door.side*.48,-.47),side:door.side,elapsed:0,target:'flying',vehicle:'helicopter'};
  player.yaw=h.yaw+door.side*Math.PI/2;player.mode='boarding';
 }else if(player.mode==='flying'){
  if(!settled(h))return 'airborne';
  const door=[-1,1].map(side=>({...point(h,side*1.78,-.34),side})).find(p=>canStand(car,p.x,p.z));
  if(!door)return 'blocked';
  const from=point(h,door.side*.48,-.47);
  Object.assign(player,from);player.transition={from,to:door,side:door.side,elapsed:0,target:'foot',vehicle:'helicopter'};
  player.yaw=h.yaw-door.side*Math.PI/2;player.cameraYaw=h.yaw;player.mode='leaving';
 }else return 'busy';
 player.vx=player.vz=player.speed=0;
 return player.mode;
}
export function requestLanding(h){
 if(settled(h))return 'grounded';
 if(rad(h)>LAND_RANGE)return 'too-far';
 h.assist=true;return 'landing';
}
export function stepHelicopter(h,input,dt){
 if(dt<=0)return;
 if(h.assist&&input.ascend)h.assist=false;
 const f=Number(!!input.forward)-Number(!!input.reverse),turn=Number(!!input.left)-Number(!!input.right);
 const up=Number(!!input.ascend)-Number(!!input.descend);
 h.clearanceLock=false;h.autoClimb=false;
 if(h.assist){
  const d=rad(h),vx=(AIR_PAD.x-h.x)*Math.min(1.35,7/(d||1)),vz=(AIR_PAD.z-h.z)*Math.min(1.35,7/(d||1));
  h.vx=blend(h.vx,vx,4.8,dt);h.vz=blend(h.vz,vz,4.8,dt);
  const goal=d>3.2?(h.y<CLEARANCE?4.0:0):-Math.min(5.0,.76+h.y*.52);
  h.vy=blend(h.vy,goal,4.0,dt);
  h.pitch=blend(h.pitch,0,4,dt);h.bank=blend(h.bank,0,4,dt);
 }else{
  const move=h.y>.27;
  h.yaw+=turn*dt*(h.y>.10?1.13:0);
  h.vx=blend(h.vx,move?-Math.sin(h.yaw)*f*(f<0?9:23):0,move?2.15:6,dt);
  h.vz=blend(h.vz,move?-Math.cos(h.yaw)*f*(f<0?9:23):0,move?2.15:6,dt);
  h.vy=blend(h.vy,up*(up<0?5.3:8.1),4.6,dt);
  h.pitch=blend(h.pitch,move?-.16*f:0,4.7,dt);
  h.bank=blend(h.bank,move?.19*turn:0,4.7,dt);
 }
 h.x=clamp(h.x+h.vx*dt,-MAP_BOUNDS.x,MAP_BOUNDS.x);
 h.z=clamp(h.z+h.vz*dt,MAP_BOUNDS.minZ,MAP_BOUNDS.z);
 const previous=h.y,floor=flightFloor(h.x,h.z),n=h.y+h.vy*dt;
 h.y=clamp(n,floor,CEILING);
 if(n>=CEILING||n<floor){
  h.vy=0;
  h.clearanceLock=!!input.descend&&n<floor;
  h.autoClimb=!h.assist&&h.y>previous+1e-6&&n<floor;
 }
 if(h.y<=.016&&h.vy<=0&&canTouch(h.x,h.z)){
  const finished=h.assist;h.y=h.vy=0;h.vx=h.vz=0;h.assist=false;
  if(finished){h.x=AIR_PAD.x;h.z=AIR_PAD.z;}
 }
}
