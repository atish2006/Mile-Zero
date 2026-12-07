// Bench and park props share their rendering and interaction coordinates.
export const BENCHES=Object.freeze([
 {x:7,z:4.98,yaw:0},{x:15.3,z:3.04,yaw:Math.PI},
 {x:12.5,z:9.9,yaw:0},{x:18.6,z:7.8,yaw:Math.PI/2}
].map(Object.freeze));
export const PARK_START=Object.freeze({x:7,z:3.08,yaw:Math.PI,cameraYaw:Math.PI});
export const PARK_FOUNTAIN=Object.freeze({x:13,z:6.4,radius:1.53});
export const PARK_TREES=Object.freeze([
 [2.2,1.24,4.6,3],[4.8,1.05,5.6,2],[12.55,1.30,4.7,3],[17.6,1.3,5.25,2],
 [3.09,6.5,5.9,3],[7.52,10.25,6.4,2],[10.1,11.8,5.2,3],
 [15.6,11.8,6.5,3],[19.6,10.45,5.6,2],[21.1,6.92,5.4,3],
]);
export const STREET_TREES=Object.freeze([
 [-24,-10.8,5.1,3],[-17,-11.8,4.6,2],[-4.4,-11.9,5.4,3],[4.2,-11.15,5.1,2],
 [11.8,-10.9,5.8,3],[17.4,-10.3,4.5,2],[30.2,-1,4.8,2],[35.5,6.6,5.5,3],
 [-12.6,6.7,5.1,2],[-7.8,13.9,4.8,3],[-4.4,17,4.7,2],[4.8,21.4,5.3,3],
 [-43.7,14.8,4.9,3],[-42.4,22.5,4.55,2],[-34.5,21.7,5.2,3],
]);
export const BENCH_TOP=.524;
export const benchPoint=(b,x,z)=>({x:b.x+Math.cos(b.yaw)*x+Math.sin(b.yaw)*z,z:b.z-Math.sin(b.yaw)*x+Math.cos(b.yaw)*z});
export function parkObstacle(x,z,pad=0){
 if(Math.hypot(x-PARK_FOUNTAIN.x,z-PARK_FOUNTAIN.z)<PARK_FOUNTAIN.radius+pad)return true;
 if(PARK_TREES.some(([a,b])=>Math.hypot(x-a,z-b)<.26+pad))return true;
 return BENCHES.some(b=>{
  const dx=x-b.x,dz=z-b.z,c=Math.cos(b.yaw),s=Math.sin(b.yaw);
  return Math.abs(dx*c-dz*s)<1.08+pad&&Math.abs(dx*s+dz*c-.02)<.31+pad;
 });
}
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const stance=b=>benchPoint(b,0,-1.02);
const seat=b=>benchPoint(b,0,.055);
export function nearestBench(player,clear=()=>true){
 if(player.mode!=='foot')return null;
 let nearest=null,best=1.12;
 for(const b of BENCHES){
  const dx=player.x-b.x,dz=player.z-b.z;
  if(dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw)>-.40)continue;
  const a=stance(b),d=dist(player,a);
  if(d<best&&clear(a.x,a.z)){nearest=b;best=d;}
 }
 return nearest;
}
export function useBench(player,clear=()=>true){
 if(player.mode==='seated'){
  const b=player.bench,exit=stance(b);
  if(!clear(exit.x,exit.z))return 'bench-blocked';
  player.benchMove={from:{x:player.x,z:player.z},to:exit,time:0};
  player.mode='standing';return 'standing';
 }
 if(player.mode!=='foot')return 'busy';
 const b=nearestBench(player,clear);
 if(!b)return 'too-far';
 player.bench=b;
 player.benchMove={from:{x:player.x,z:player.z},to:seat(b),time:0,startYaw:player.yaw};
 player.vx=player.vz=player.speed=0;
 player.mode='sitting';return 'sitting';
}
export function stepBench(player,dt){
 if(player.mode==='seated')return true;
 const m=player.benchMove;if(!m)return false;
 const sitting=player.mode==='sitting',duration=sitting?.57:.48;
 m.time=Math.min(duration,m.time+dt);
 const t=m.time/duration,e=t*t*(3-2*t);
 player.x=m.from.x+(m.to.x-m.from.x)*e;
 player.z=m.from.z+(m.to.z-m.from.z)*e;
 player.seatedBlend=sitting?e:1-e;
 if(sitting){
  const a=player.bench.yaw-m.startYaw;
  player.yaw=m.startYaw+Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,e*1.75);
 }
 if(t>=1){
  player.mode=sitting?'seated':'foot';player.benchMove=null;
  if(!sitting){player.bench=null;player.seatedBlend=0;}
 }
 return true;
}
