import {atReserve,atLake,onLakeDock,onReserveTrail,isMainRoad,isDriveway,hitsBuilding,onAirfield} from './world-layout.mjs';

const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const rand=seeded(94063);
const open=(x,z,m=0)=>!atLake(x,z)&&!onLakeDock(x,z,m)&&!onReserveTrail(x,z,m)&&!isMainRoad(x,z,m+1.3)&&!isDriveway(x,z,m)&&!hitsBuilding(x,z)&&!onAirfield(x,z,9);
export const FLORA=[];
export const OUTCROPS=[[-27,132,3.30],[-26,139,1.85],[-13,105,2.12],[7,162,3.18],[10,167,2.32],[39,150,1.23],[91,159,1.25],[116,140,1.63],[106,110,1.37],[43,102,1.45],[130,153,3.2],[136,161,2.15]].filter(([x,z])=>open(x,z,.70)).map(([x,z,size])=>({x,z,size}));
const woody=type=>type<3;
const groves=[[-21,102,22,18,29],[1,130,22,34,44],[-13,156,22,20,29],[37,168,17,17,16],[120,161,19,17,18],[125,96,13,14,17],[70,86,30,10,19]];
for(const [cx,cz,rx,rz,total] of groves){
 let planted=0;
 for(let a=0;a<610&&planted<total;a++){
  const t=rand()*Math.PI*2,r=Math.sqrt(rand()),x=cx+Math.cos(t)*r*rx,z=cz+Math.sin(t)*r*rz;
  if(!atReserve(x,z)||!open(x,z,1.42)||OUTCROPS.some(s=>Math.hypot(s.x-x,s.z-z)<s.size+1.3)||
    FLORA.some(s=>woody(s.type)&&Math.hypot(s.x-x,s.z-z)<3.15))continue;
  const roll=rand(),type=roll<.048?2:roll<.68?0:1;
  FLORA.push({x,z,type,h:3.8+rand()*5.7,angle:rand()*Math.PI*2});planted++;
 }
}
for(let i=0;i<440;i++){
 const x=-38+rand()*179,z=77+rand()*105;
 if(!atReserve(x,z)||!open(x,z,.33))continue;
 FLORA.push({x,z,type:3+Math.floor(rand()*3),h:.28+rand()*.64,angle:rand()*Math.PI*2});
}
export const rockStop=(x,z,pad)=>OUTCROPS.some(p=>Math.hypot(x-p.x,z-p.z)<p.size*.88+pad);
const obstacleBuckets=new Map();
for(const p of FLORA.filter(s=>woody(s.type))){
 const k=[Math.floor(p.x/10),Math.floor(p.z/10)].join();
 if(!obstacleBuckets.has(k))obstacleBuckets.set(k,[]);
 obstacleBuckets.get(k).push(p);
}
export function reserveObstacle(x,z,pad=.20){
 if(z<76)return false;
 if(rockStop(x,z,pad))return true;
 const a=Math.floor(x/10),b=Math.floor(z/10);
 for(let u=a-1;u<=a+1;u++)for(let v=b-1;v<=b+1;v++)
  if(obstacleBuckets.get([u,v].join())?.some(p=>Math.hypot(x-p.x,z-p.z)<p.h*.045+pad))return true;
 return false;
}
export const DOCK_HEIGHT=.152;

export const CITY_GARDENS=[
 {x:46,z:67,rx:9,rz:4}, {x:76,z:65,rx:11,rz:4}, {x:-66,z:57,rx:12,rz:5},
 {x:88,z:25,rx:7,rz:4}, {x:119,z:48,rx:10,rz:5}
];
