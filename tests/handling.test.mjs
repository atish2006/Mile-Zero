import test from 'node:test';
import assert from 'node:assert/strict';
import { resetVehicle, stepVehicle } from '../dist/handling.mjs';
const neutral={forward:false,reverse:false,left:false,right:false};
function drive(car, secs, patch={}, fps=60) {
  for(let i=0;i<Math.round(secs*fps);i++)stepVehicle(car,{...neutral,...patch},1/fps);
  return car;
}
test('drives straight toward first checkpoint and gains speed gradually',()=>{
  const car=drive({...resetVehicle(),z:29},2,{forward:true});
  assert.ok(car.x < -18 && car.x > -25);
  assert.ok(Math.abs(car.z-29)<.01);
  assert.ok(car.speed > 17 && car.speed < 23);
});
test('brakes to a halt before engaging reverse',()=>{
  const car=resetVehicle();car.speed=11;
  drive(car,.4,{reverse:true});
  assert.equal(car.speed,0);
  drive(car,.1,{reverse:true});
  assert.equal(car.speed,0);
  drive(car,.3,{reverse:true});
  assert.ok(car.speed<0);
});
test('reverse engages without delay from a parked start',()=>{
  assert.ok(drive(resetVehicle(),.1,{reverse:true}).speed<0);
});
test('steering builds smoothly and limits yaw gain at speed',()=>{
  const slow=resetVehicle(),fast=resetVehicle();slow.speed=8;fast.speed=22;
  drive(slow,1/60,{forward:true,left:true});
  assert.ok(slow.steer > 0 && slow.steer < .2);
  drive(slow,.25,{forward:true,left:true});drive(fast,.267,{forward:true,left:true});
  assert.ok(slow.yaw>fast.yaw && fast.yaw>Math.PI/2);
  const steer=slow.steer;drive(slow,.25,{forward:true});assert.ok(slow.steer<steer*.1);
});
test('off-road speed falls while full throttle is held',()=>{
  const car=resetVehicle();car.x=34;car.z=82;car.speed=20;
  drive(car,1.4,{forward:true});
  assert.ok(Math.abs(car.speed-10)<.4);
});
test('motion matches at 30, 60, and 120 frames per second',()=>{
  const runs=[30,60,120].map(fps=>drive(resetVehicle(),1,{forward:true,right:true},fps));
  for(const car of runs)for(const field of ['x','z','yaw','speed'])assert.ok(Math.abs(car[field]-runs[0][field])<1e-8);
});
test('boundary clamps position and stops the car',()=>{
  const car=resetVehicle();car.x=-143.999;car.speed=12;
  drive(car,1/60,{forward:true});
  assert.equal(car.x,-144);assert.equal(car.speed,0);
});
