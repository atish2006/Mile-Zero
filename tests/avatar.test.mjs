import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {makeStreetDriver} from '../dist/street-driver.mjs';
import {spawnAvatar, entryDoor, exitSpace, stepAvatar, useVehicle} from '../dist/avatar-control.mjs';
import {resetVehicle,stepVehicle} from '../dist/handling.mjs';
import {ANKLE_HEIGHT,WALK_SPEED,RUN_SPEED} from '../dist/leg-gait.mjs';
import {LOTS} from '../dist/world-layout.mjs';

const idle={forward:false,reverse:false,left:false,right:false,run:false};
const update=(a,c,p={},n=60)=>{for(let i=0;i<n;i++)stepAvatar(a,c,{...idle,...p},1/60);};
const closeToCar=(a,c)=>{update(a,c,{forward:true},22);assert.ok(entryDoor(a,c));};
test('The driver stands at human scale and has a finite articulated rig',()=>{
 const {root,pose}=makeStreetDriver(T);pose(1/60,{phase:4,speed:3,crouch:0});
 const b=new T.Box3().setFromObject(root,true);
 assert.equal(root.name,'Driver');assert.ok(b.max.y>1.72&&b.max.y<1.88);
 assert.ok(Number.isFinite(b.min.y));
});
test('spawn is on foot and the car cannot be entered from out of range',()=>{
 const c=resetVehicle(),a=spawnAvatar(c);
 assert.equal(a.mode,'foot');assert.equal(entryDoor(a,c),null);
 assert.equal(useVehicle(a,c),'too-far');
 closeToCar(a,c);
});
test('walk → enter → drive → stop → exit → walk leaves the car parked',()=>{
 const c=resetVehicle(),a=spawnAvatar(c);closeToCar(a,c);
 assert.equal(useVehicle(a,c),'boarding');update(a,c,{},16);assert.equal(a.mode,'boarding');
 update(a,c,{},20);assert.equal(a.mode,'driving');
 for(let i=0;i<60;i++)stepVehicle(c,{...idle,forward:true},1/60);
 assert.ok(c.x<-3);assert.equal(useVehicle(a,c),'moving');
 c.speed=c.vx=c.vz=0;
 assert.equal(useVehicle(a,c),'leaving');
 update(a,c,{},30);assert.equal(a.mode,'foot');const sx=c.x,sz=c.z;
 update(a,c,{reverse:true},30);
 assert.equal(c.x,sx);assert.equal(c.z,sz);assert.ok(Math.hypot(a.x-c.x,a.z-c.z)>1.2);
});
test('exit tries the opposite side if the preferred door is out of bounds',()=>{
 const c=resetVehicle();Object.assign(c,{x:0,z:185.6,yaw:Math.PI/2});
 assert.equal(exitSpace(c)?.side,1);
});
test('blocked buildings cannot be used as exit locations',()=>{
 const c=resetVehicle(),a=spawnAvatar(c);
 c.x=LOTS[0].x;c.z=LOTS[0].z;a.mode='driving';
 assert.equal(useVehicle(a,c),'blocked');assert.equal(a.mode,'driving');
});
test('sprint is faster and normalizes diagonal input',()=>{
 const c=resetVehicle(),a=spawnAvatar(c),b=spawnAvatar(c),d=spawnAvatar(c);
 update(a,c,{reverse:true},45);update(b,c,{reverse:true,run:true},45);update(d,c,{reverse:true,right:true},45);
 assert.ok(b.speed>a.speed+1.5);assert.ok(Math.abs(a.speed-d.speed)<.01);
});

test('walking keeps knees straighter from the first step, while sprint retains lift',()=>{
 function sample(speed,hz){
  const {root,pose}=makeStreetDriver(T);
  const at=(side,part)=>root.getObjectByName(side+' '+part).position;
  let deepest=0,planted=0,lift=0;
  for(let i=1;i<=3*hz;i++){
   pose(1/hz,{speed,mode:'foot'},0,-speed*i/hz);
   const heights=[];
   for(const side of ['Left','Right']){
    const hip=at(side,'hip'),knee=at(side,'knee'),ankle=at(side,'ankle');
    const bend=knee.clone().sub(hip).angleTo(ankle.clone().sub(knee))*180/Math.PI;
    deepest=Math.max(deepest,bend);lift=Math.max(lift,ankle.y-ANKLE_HEIGHT);
    if(ankle.y<=ANKLE_HEIGHT+1e-7)planted=Math.max(planted,bend);
    heights.push(ankle.y);
   }
   assert.ok(Math.abs(Math.min(...heights)-ANKLE_HEIGHT)<1e-7);
  }
  return {deepest,planted,lift};
 }
 for(const hz of [30,60,120]){
  const walk=sample(WALK_SPEED,hz),run=sample(RUN_SPEED,hz);
  assert.ok(walk.deepest<41 && walk.planted<32);
  assert.ok(walk.lift<.04 && run.lift>.10 && run.deepest>walk.deepest+15);
 }
});

test('turns, sidesteps and reversals keep every leg joint in its own fore-aft plane',()=>{
 const {root,pose}=makeStreetDriver(T),axis=new T.Vector3(1,0,0);
 let x=0,z=0,yaw=0,span=0;
 const sample=(speed,target,dx,dz)=>{
  x+=dx*speed/60;z+=dz*speed/60;
  yaw+=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw))*.22;
  root.rotation.y=yaw;pose(1/60,{mode:'foot',speed},x,z);
  for(const side of ['Left','Right']){
   const hip=root.getObjectByName(side+' hip');
   const knee=root.getObjectByName(side+' knee');
   const ankle=root.getObjectByName(side+' ankle');
   assert.ok(Math.abs(knee.position.x-hip.position.x)<1e-8,'knee swung sideways');
   assert.ok(Math.abs(ankle.position.x-hip.position.x)<1e-8,'ankle swung sideways');
   for(const joint of [hip,knee,ankle])
    assert.ok(axis.clone().applyQuaternion(joint.quaternion).distanceTo(axis)<1e-8,'joint twisted sideways');
   span=Math.max(span,Math.abs(ankle.position.z-hip.position.z));
  }
 };
 for(const speed of [WALK_SPEED,RUN_SPEED])
  for(const [target,dx,dz] of [[0,0,-1],[Math.PI/2,-1,0],[Math.PI,0,1],[-2.36,.707,.707],[0,0,-1]])
   for(let i=0;i<25;i++)sample(speed,target,dx,dz);
 for(let i=0;i<30;i++)sample(0,yaw,0,0);
 assert.ok(span>.16,'fore-and-aft steps still move');
});
