import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {BENCHES,BENCH_TOP,PARK_START,benchPoint,nearestBench,parkObstacle,useBench,stepBench,PARK_FOUNTAIN,PARK_TREES} from '../dist/park.mjs';
import {CITY_PARK,atCityPark,isMainRoad,hitsBuilding,onCityParkPath,districtAt} from '../dist/world-layout.mjs';
import {makeStreetDriver} from '../dist/street-driver.mjs';

test('the park has a paved route and every bench has access outside traffic and scenery',()=>{
 assert.equal(districtAt(PARK_START.x,PARK_START.z),CITY_PARK.name);
 assert.ok(onCityParkPath(PARK_START.x,PARK_START.z));
 assert.ok(nearestBench({...PARK_START,mode:'foot'}));
 for(const b of BENCHES){
  const {x,z}=benchPoint(b,0,-1.02);
  assert.ok(atCityPark(x,z)&&!isMainRoad(x,z,1.12)&&!hitsBuilding(x,z)&&!parkObstacle(x,z,.23));
  assert.ok(parkObstacle(b.x,b.z));
  assert.ok(nearestBench({x,z,mode:'foot'}));
 }
 assert.ok(parkObstacle(PARK_FOUNTAIN.x,PARK_FOUNTAIN.z));
 for(const [x,z] of PARK_TREES)assert.ok(atCityPark(x,z)&&!isMainRoad(x,z,.9));
});
test('every bench can be sat on and stood up from, without stepping through a blocked exit',()=>{
 for(const b of BENCHES){
  const front=benchPoint(b,0,-1.02),back=benchPoint(b,0,1.05);
  assert.equal(nearestBench({...back,mode:'foot'}),null);
  const p={...front,mode:'foot',yaw:0};
  assert.equal(useBench(p),'sitting');assert.equal(useBench(p),'busy');stepBench(p,.2);assert.ok(p.seatedBlend>0&&p.seatedBlend<1);
  stepBench(p,1);
  assert.equal(p.mode,'seated');assert.equal(p.seatedBlend,1);assert.equal(p.bench,b);
  assert.equal(useBench(p,()=>false),'bench-blocked');assert.equal(p.mode,'seated');
  assert.equal(useBench(p),'standing');stepBench(p,1);
  assert.equal(p.mode,'foot');assert.deepEqual({x:p.x,z:p.z},front);assert.equal(p.seatedBlend,0);
 }
});
test('seated pose drops hips onto the seat and keeps shoes on ground ahead of the bench',()=>{
 const {root,pose}=makeStreetDriver(T);pose(.25,{mode:'seated',seatedBlend:1});
 const hip=root.getObjectByName('Hips').position.y;
 assert.ok(Math.abs(hip+.049-.078-BENCH_TOP)<.004);
 const knee=root.getObjectByName('Left knee').position;
 const shoe=root.getObjectByName('Left ankle').position;
 assert.ok(knee.z<-.35&&shoe.z<-.40&&Math.abs(shoe.y-.08)<.001);
 assert.equal(knee.x,shoe.x);
});
