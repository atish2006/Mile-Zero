import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {isMainRoad,hitsBuilding,onAirfield,AIR_ACCESS_RECT} from '../dist/world-layout.mjs';
import {PARKED_CARS,initTraffic,stepTraffic,trafficPoint} from '../dist/traffic.mjs';
import {WALK_ROUTES,WEST_CROSSING,initPedestrians,stepPedestrians,crossingTraffic,pedSurface} from '../dist/pedestrians.mjs';
import {buildPedestrians} from '../dist/pedestrian-models.mjs';

test('walking lanes stay out of roadways, buildings, parked cars and the helipad',()=>{
 assert.equal(WALK_ROUTES.length,10);
 const population=initPedestrians();
 assert.equal(population.people.length,20);
 assert.equal(new Set(population.people.map(p=>p.style)).size,20);
 for(const route of WALK_ROUTES){
  for(let s=0;s<route.length;s+=.23)for(const lane of route.cross?[0]:[-.382,.382]){
   const {x,z}=route.at(s,lane);
   assert.ok(!hitsBuilding(x,z)&&!onAirfield(x,z),route.id);
   assert.ok(!PARKED_CARS.some(p=>trafficPoint(p,x,z,.15)),route.id);
   if(!route.cross)assert.ok(!isMainRoad(x,z,.02),route.id);
  }
 }
 const path=WALK_ROUTES.find(r=>r.park),pos=path.at(5);
 assert.equal(pedSurface(pos.x,pos.z),'pave');
 assert.equal(pedSurface(-115,82),'grass');
 assert.ok(AIR_ACCESS_RECT.x1<WALK_ROUTES.at(-1).at(0).x);
});

test('the crosswalk walker waits at the curb while traffic is too close, then claims a gap',()=>{
 const s=initPedestrians(),{x,z}=WEST_CROSSING;
 const p=s.people.find(q=>q.route.cross);
 const blocker={x:x+4.5,z:z-1.5,speed:7,w:1.7,l:4.6,yaw:Math.PI/2};
 for(let i=0;i<120;i++)stepPedestrians(s,1/30,[blocker]);
 assert.equal(p.crossing,false);assert.ok(!isMainRoad(p.x,p.z));assert.ok(p.speed<.12);
 for(let i=0;i<55;i++)stepPedestrians(s,1/30);
 assert.ok(p.crossing&&isMainRoad(p.x,p.z));assert.equal(crossingTraffic(s).length,4);
 for(let i=0;i<150;i++)stepPedestrians(s,1/30);
 assert.ok(p.crossing||!isMainRoad(p.x,p.z));
});

test('the population keeps walking without entering traffic outside the crossing',()=>{
 const p=initPedestrians(),traffic=initTraffic(),walkStart=p.people.map(a=>a.walk);
 let starts=0,old=false;
 for(let f=0;f<30*180;f++){
  stepPedestrians(p,1/30,traffic.cars);
  const blocks=crossingTraffic(p);if(blocks.length&&!old)starts++;old=blocks.length>0;
  stepTraffic(traffic,1/30,null,blocks);
  for(const ped of p.people){
   if(isMainRoad(ped.x,ped.z))assert.ok(ped.crossing);
   assert.ok(traffic.cars.every(c=>!trafficPoint(c,ped.x,ped.z,.09)));
  }
 }
 assert.ok(starts>=6);
 for(let i=0;i<p.people.length;i++)assert.ok(p.people[i].walk-walkStart[i]>90);
});

test('nearby animated pedestrians have stable scale and their legs stay fore-and-aft',()=>{
 const state=initPedestrians(),scene=new T.Scene(),crowd=buildPedestrians(T,scene,state);
 for(let i=0;i<40;i++)stepPedestrians(state,1/30);
 for(let i=0;i<40;i++)crowd.sync(state.people,{x:0,y:5,z:20});
 const active=crowd.models.filter(m=>m.root.visible);assert.ok(active.length>6);
 for(const m of active){
  const box=new T.Box3().setFromObject(m.root,true);
  assert.ok(box.max.y>1.59&&box.max.y<2.05);
  for(const p of m.legs)assert.ok(Math.abs(p.foot.position.x-p.thigh.position.x)<1e-7);
 }
 crowd.sync(state.people,{x:1200,y:100,z:1200});
 assert.ok(crowd.models.every(m=>!m.root.visible));
});
