import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {AIR_PAD,AIR_ACCESS_RECT,onPavement} from '../dist/world-layout.mjs';
import {buildHelicopter} from '../dist/helicopter.mjs';
import {spawnAvatar,stepAvatar} from '../dist/avatar-control.mjs';
import {resetVehicle} from '../dist/handling.mjs';
import {spawnHelicopter,heliDoor,useHelicopter,helicopterObstacle,stepHelicopter,requestLanding,settled,padDistance,flightFloor,CLEARANCE,CEILING} from '../dist/flight.mjs';
const input={forward:false,reverse:false,left:false,right:false,ascend:false,descend:false};
const fly=(h,sec,keys={})=>{for(let i=0;i<Math.round(sec*60);i++)stepHelicopter(h,{...input,...keys},1/60);};
const animate=(a,c)=>{for(let i=0;i<33;i++)stepAvatar(a,c,{},1/60);};
test('pad marker connects to the old core road with a paved approach',()=>{
 for(let z=AIR_PAD.z;z<=AIR_ACCESS_RECT.z1;z++)assert.ok(onPavement(AIR_PAD.x,z));
});
test('helicopter includes independent rotor rigs, two doors, and ground skids',()=>{
 const t=buildHelicopter(T,new T.Scene()),size=new T.Box3().setFromObject(t.root,true).getSize(new T.Vector3());
 assert.equal(t.doors.length,2);assert.notEqual(t.rotor,t.tail);assert.ok(size.x>10&&size.z>10);
});
test('The driver boards at a door, flies, lands, and exits at the new position',()=>{
 const car=resetVehicle(),h=spawnHelicopter(),a=spawnAvatar(car);
 assert.equal(heliDoor(a,h,car),null);assert.ok(helicopterObstacle(h,h.x,h.z));
 // Walk up to the aircraft's right-hand door.
 a.x=h.x+1.78*Math.cos(h.yaw)-.34*Math.sin(h.yaw);a.z=h.z-1.78*Math.sin(h.yaw)-.34*Math.cos(h.yaw);
 assert.ok(heliDoor(a,h,car));assert.equal(useHelicopter(a,h,car),'boarding');
 animate(a,car);assert.equal(a.mode,'flying');
 fly(h,2.6,{ascend:true});assert.ok(h.y>14);
 fly(h,.8,{forward:true});assert.ok(padDistance(h)>3);
 assert.equal(useHelicopter(a,h,car),'airborne');
 assert.equal(requestLanding(h),'landing');fly(h,12);assert.ok(settled(h));
 assert.equal(useHelicopter(a,h,car),'leaving');animate(a,car);assert.equal(a.mode,'foot');
 assert.ok(!helicopterObstacle(h,a.x,a.z));
});
test('a brief lift then forward crosses the whole helipad without losing thrust',()=>{
 const h=spawnHelicopter();fly(h,.57,{ascend:true});assert.ok(h.y>0&&h.y<5);
 const before=h.y;fly(h,1.6,{forward:true});
 assert.ok(padDistance(h)>AIR_PAD.radius+5,`stopped at ${padDistance(h)} m`);
 assert.ok(h.y>before);
 assert.ok(Math.hypot(h.vx,h.vz)>12);
 const yaw=h.yaw;fly(h,.8,{right:true});assert.ok(h.yaw<yaw-.7);
});
test('the old inner circle no longer blocks horizontal travel with down held',()=>{
 const h=spawnHelicopter();fly(h,1,{ascend:true});
 fly(h,1.25,{forward:true,descend:true});assert.ok(padDistance(h)>AIR_PAD.radius);
 assert.ok(h.y>0&&!settled(h));
});
test('takeoff still requires a lift input while parked',()=>{
 const h=spawnHelicopter();fly(h,3,{forward:true});
 assert.equal(padDistance(h),0);assert.equal(h.y,0);
});
test('helicopter cannot land off-pad and altitude is limited',()=>{
 const h=spawnHelicopter();fly(h,12,{ascend:true});assert.equal(h.y,CEILING);
 fly(h,2.4,{forward:true});assert.equal(requestLanding(h),'too-far');
 fly(h,15,{descend:true});assert.equal(h.y,flightFloor(h.x,h.z));assert.ok(h.y>=CLEARANCE&&!settled(h));
});
test('manual touchdown is possible and pilot can cancel landing assist',()=>{
 const h=spawnHelicopter();fly(h,1.5,{ascend:true});assert.equal(requestLanding(h),'landing');
 fly(h,.25,{ascend:true});assert.ok(!h.assist);
 fly(h,10,{descend:true});assert.ok(settled(h));
});
