import test from 'node:test';
import assert from 'node:assert/strict';
import {AIR_PAD,STOP_LOCATIONS,CITY_BUILDINGS,LOTS,ROADS,ROUNDABOUT,EASTBANK_WAY,PARKS,MAP_BOUNDS,onPavement,isMainRoad,hitsBuilding,buildingFlightFloor} from '../dist/world-layout.mjs';
import {flightFloor} from '../dist/flight.mjs';
import {resetVehicle,stepVehicle} from '../dist/handling.mjs';

test('layout has 24 staggered buildings, a varied skyline and small green pockets',()=>{
 assert.equal(CITY_BUILDINGS.length+LOTS.length,24);
 assert.equal(new Set(CITY_BUILDINGS.map(b=>b.style)).size,CITY_BUILDINGS.length);
 assert.ok(CITY_BUILDINGS.filter(b=>b.floors>=5).length>=5);
 assert.ok(CITY_BUILDINGS.some(b=>b.height>24));
 assert.equal(PARKS.length,4);
 for(const b of [...LOTS,...CITY_BUILDINGS])assert.ok(Math.abs(b.x)<MAP_BOUNDS.x&&Math.abs(b.z)<MAP_BOUNDS.z);
});
test('drivable network joins the spawn, two moved stops, market and northwest helipad',()=>{
 const start=resetVehicle();
 const queue=[[Math.round(start.x),Math.round(start.z)]], seen=new Set([queue[0].join(',')]);
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i];
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const a=x+dx,b=z+dz,id=a+','+b;
   if(!seen.has(id)&&onPavement(a,b)&&!hitsBuilding(a,b)){seen.add(id);queue.push([a,b]);}
  }
 }
 for(const [x,z] of [...Object.values(STOP_LOCATIONS).map(({x,z})=>[x,z]),[86,51],[62,-24],[-38,-31],[12,-6],[-11,-13],[10,18],[135,-8],[130,19],[119,15],[AIR_PAD.x,AIR_PAD.z]])
   assert.ok(seen.has(x+','+z),`unreachable ${x},${z}`);
});
test('the former Southwest circuit is removed, Eastbank connects, and the roundabout remains clear',()=>{
 assert.ok(ROADS.every(r=>r.id!=='loop'&&r.id!=='gold'));
 assert.ok(!isMainRoad(-74,59)&&!isMainRoad(-51,66)&&!isMainRoad(-82,45));
 assert.ok(MAP_BOUNDS.x>124&&MAP_BOUNDS.z>108);
 assert.ok(EASTBANK_WAY.some(([x])=>x>124));
 for(const [x,z] of EASTBANK_WAY)assert.ok(isMainRoad(x,z));
 assert.ok(!isMainRoad(ROUNDABOUT.x,ROUNDABOUT.z));
 assert.ok(isMainRoad(ROUNDABOUT.x+ROUNDABOUT.r,ROUNDABOUT.z));
 assert.ok(ROADS.some(r=>r.id==='diagonal'));
});
test('every structure is off the carriageway and has pavement nearby',()=>{
 for(const b of [...LOTS,...CITY_BUILDINGS]){
  for(let x=b.x-b.w/2;x<=b.x+b.w/2;x+=.6)for(let z=b.z-b.d/2;z<=b.z+b.d/2;z+=.6)
    assert.ok(!isMainRoad(x,z),`road overlaps ${b.name}`);
  let close=false;
  for(let x=b.x-17;x<=b.x+17&&!close;x+=1.5)for(let z=b.z-17;z<=b.z+17&&!close;z+=1.5)
    close=onPavement(x,z)&&!hitsBuilding(x,z);
  assert.ok(close,b.name);
 }
});
test('ground vehicles stop before city walls and aircraft clear the taller rooflines',()=>{
 const b=CITY_BUILDINGS.find(x=>x.style==='brick'),c=resetVehicle();
 Object.assign(c,{x:b.x,z:b.z+b.d/2+5,yaw:0});
 for(let i=0;i<180;i++)stepVehicle(c,{forward:true,reverse:false,left:false,right:false},1/60);
 assert.ok(c.z>b.z+b.d/2+1);
 assert.ok(c.speed<.4);
 assert.ok(flightFloor(b.x,b.z)>b.height+3);
 assert.equal(buildingFlightFloor(AIR_PAD.x,AIR_PAD.z),0);
});

test('the car can drive across the former east boundary on the new pavement',()=>{
 const car={...resetVehicle(),x:116,z:-26.6,yaw:-Math.PI/2,speed:11};
 const drive={forward:true,reverse:false,left:false,right:false};
 for(let i=0;i<51;i++){
  stepVehicle(car,drive,1/60);
  assert.ok(onPavement(car.x,car.z));
 }
 assert.ok(car.x>128&&car.x<MAP_BOUNDS.x&&car.speed>10);
});
