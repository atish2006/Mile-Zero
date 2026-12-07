import {soften,isMainRoad,onPavement,onCityParkPath} from './world-layout.mjs';
import {trafficPoint} from './traffic.mjs';

const STEP=1/30;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const WEST_CROSSING=Object.freeze({x:-29,z:29,halfRoad:5.50,width:2.32});
const walkway=(id,controls,opts={})=>{
 const points=soften(controls,false,2.4),parts=[];let length=0;
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[dx,dz]=[points[i][0]-x,points[i][1]-z],len=Math.hypot(dx,dz);
  if(len>.001){parts.push({x,z,dx,dz,start:length,len});length+=len;}
 }
 function center(s){
  const d=clamp(s,0,length);
  let a=0,b=parts.length-1;while(a<b){const mid=(a+b+1)>>1;if(parts[mid].start>d)b=mid-1;else a=mid;}
  const q=parts[a],t=(d-q.start)/q.len;
  return [q.x+t*q.dx,q.z+t*q.dz];
 }
 function at(s,lane=0){
  const [x,z]=center(s),[ax,az]=center(s-.58),[bx,bz]=center(s+.58);
  const dx=bx-ax,dz=bz-az,m=Math.hypot(dx,dz)||1;
  return {x:x-lane*dz/m,z:z+lane*dx/m,yaw:Math.atan2(-dx,-dz)};
 }
 return {id,points,length,at,...opts};
};
const X=WEST_CROSSING.x;
export const WALK_ROUTES=[
 walkway('West Quarter south sidewalk',[[-68,35.17],[-46,35.17],[-32,35.17],[-14.5,35.13],[-7,35.25]]),
 walkway('West Quarter north sidewalk',[[-68,22.76],[-50,22.76],[-34,22.76],[-20,22.72],[-15.5,22.72]]),
 walkway('Crosswalk',[[X,22.57],[X,35.47]],{cross:true}),
 walkway('Meridian sidewalk',[[-23,-26.67],[-12,-25.68],[8,-25.73],[17,-26.45],[27,-27.93],[32,-28.13],[47,-28.68]]),
 walkway('Civic sidewalk',[[7,-15.47],[18,-16.03],[31,-18.18],[50,-19.12]],{path:1.35}),
 walkway('Market storefront promenade',[[34,45.45],[43,45.50],[54,45.78],[66,45.54],[77,45.25],[86,43.65]],{path:1.92}),
 walkway('Market roadside',[[32,62.36],[42,61.95],[49,61.67],[54,61.45]]),
 walkway('Bend Park path',[[73,-1.5],[77,-2.0],[81,-1.65],[82.1,-3.10],[82,-7.2]],{path:1.34,park:true}),
 walkway('Juniper Park central walk',[[9.5,3.82],[13,4.0],[16.6,4.5],[19.45,4.8]],{park:true}),
 walkway('Airfield overlook',[[-60,-55.33],[-52,-56.5],[-46,-57.9],[-42,-59.25]],{path:1.10}),
];
const people=[
 [0,.15,1,0,1.28],[8,.34,-1,1,1.41],[0,.93,1,2,1.12],
 [1,.44,1,3,1.27],[1,.94,-1,4,1.33],
 [2,.028,1,5,1.38],
 [3,.13,1,6,1.41],[3,.50,-1,7,1.55],[3,.82,1,8,1.26],
 [4,.24,1,9,1.24],[4,.71,-1,10,1.43],
 [5,.12,1,11,1.29],[5,.35,-1,12,1.25],[5,.64,1,13,1.36],[5,.88,-1,14,1.32],
 [6,.33,1,15,1.36],[6,.83,-1,16,1.46],
 [7,.17,1,17,1.20],[8,.88,-1,18,1.15],
 [9,.60,-1,19,1.19],
];
function laneFor(route,dir,i){return route.cross?0:(dir>0?.34:-.34)+(i%3-1)*.042;}
export function initPedestrians(){
 return {remaining:0,time:0,people:people.map(([ri,f,dir,style,pace],i)=>{
  const route=WALK_ROUTES[ri],lane=laneFor(route,dir,i),s=route.length*f,p=route.at(s,lane);
  return {id:i,style,pace,route,dir,s,lane,yaw:p.yaw+(dir<0?Math.PI:0),x:p.x,z:p.z,speed:pace*.80,
   walk:i*.375,wait:0,crossing:false};
 })};
}
const crossEdge=(p,margin=0)=>Math.abs(p.z-WEST_CROSSING.z)<=WEST_CROSSING.halfRoad+margin;
function clearCrossing(cars,vehicle){
 const cross=WEST_CROSSING;
 if(vehicle&&Math.abs(vehicle.x-cross.x)<4.9&&crossEdge(vehicle,2.0))return false;
 return !cars.some(c=>Math.abs(c.x-cross.x)<Math.max(6.55,c.speed*.76+3.25)&&crossEdge(c,1.42));
}
export function crossingTraffic(peds){
 if(!peds.people.some(p=>p.crossing))return [];
 const {x,z}=WEST_CROSSING;
 return [-3.3,-1.1,1.1,3.3].map(p=>({x,z:z+p,crossing:true}));
}
export function pedestrianFootprint(p,x,z,pad=.33){
 return (p.x-x)**2+(p.z-z)**2<pad*pad;
}
export function hasPedestrian(peds,x,z,r=.51){
 return peds.people.some(p=>pedestrianFootprint(p,x,z,r));
}
export function onCrowdPath(x,z,margin=.14){
 return WALK_ROUTES.some(r=>{
  if(!r.path)return false;
  for(let s=0;s<=r.length+.5;s+=.60){const p=r.at(s);if(Math.hypot(x-p.x,z-p.z)<r.path*.50+margin)return true;}
  return false;
 });
}
export function pedSurface(x,z){return onPavement(x,z)||isMainRoad(x,z,1.33)||onCrowdPath(x,z)||onCityParkPath(x,z)?'pave':'grass';}
function tick(pop,cars,vehicle,player){
 pop.time+=STEP;
 for(const p of pop.people){
  const {route}=p,liveCrossing=p.crossing;
  let desired=p.pace*(.91+.08*Math.sin(pop.time*.62+p.id*1.31));
  const look=route.at(p.s+p.dir*.78,p.lane);
  const contact=player&&pedestrianFootprint(player,look.x,look.z,.64)&&!liveCrossing;
  if(contact||(!liveCrossing&&pop.people.some(q=>q!==p&&pedestrianFootprint(q,look.x,look.z,.50))))desired=0;
  const curb=route.cross&&!liveCrossing&&crossEdge(look,.10)&&!crossEdge(p,.10);
  if(curb){
   if(clearCrossing(cars,vehicle))p.crossing=true;
   else desired=0;
  }
  if(p.wait>0){p.wait=Math.max(0,p.wait-STEP);desired=0;}
  const wantedLane=laneFor(route,p.dir,p.id);
  if(!p.crossing&&p.s>1.05&&p.s<route.length-1.05&&vehicle&&trafficPoint(vehicle,look.x,look.z,.52))desired=0;
  p.lane=mix(p.lane,wantedLane,1-Math.exp(-STEP*(p.wait?7:3.7)));
  p.speed=mix(p.speed,desired,1-Math.exp(-STEP*(desired<p.speed?9:4.8)));
  if(!desired&&p.speed<.025)p.speed=0;
  let move=p.speed*STEP;
  if(curb&&!p.crossing)move=Math.min(move,Math.max(0,Math.abs(p.z-WEST_CROSSING.z)-WEST_CROSSING.halfRoad-.12));
  const prev=p.s;
  p.s=clamp(p.s+p.dir*move,0,route.length);
  p.walk+=Math.abs(p.s-prev)*.98;
  const pose=route.at(p.s,p.lane);
  p.x=pose.x;p.z=pose.z;
  const target=pose.yaw+(p.dir<0?Math.PI:0);
  p.yaw+=wrap(target-p.yaw)*(1-Math.exp(-STEP*6.25));
  if(p.crossing&&!crossEdge(p,.15)&&crossEdge({z:route.at(prev).z},.15))p.crossing=false;
  if(p.s===0&&p.dir<0||p.s===route.length&&p.dir>0){
   p.dir*=-1;p.speed=0;p.crossing=false;
   p.wait=(route.cross?3.1:.76)+(p.id%4)*.31;
  }
 }
}
export function stepPedestrians(pop,dt,cars=[],vehicle=null,player=null){
 pop.remaining+=clamp(dt,0,.25);
 while(pop.remaining>=STEP-1e-10){tick(pop,cars,vehicle,player);pop.remaining-=STEP;}
 return pop;
}
