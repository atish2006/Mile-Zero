import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {onPavement,isMainRoad,hitsBuilding,onAirfield,STOP_LOCATIONS} from '../dist/world-layout.mjs';
import {resetVehicle,stepVehicle} from '../dist/handling.mjs';
import {spawnAvatar} from '../dist/avatar-control.mjs';
import {GALLARDO} from '../dist/gallardo.mjs';
import {TRAFFIC_ROUTES,PARKED_CARS,VEHICLES,trafficFootprint,trafficPoint,vehicleOverlap,initTraffic,stepTraffic} from '../dist/traffic.mjs';
import {buildTrafficScene} from '../dist/traffic-models.mjs';

const biggest={w:2.15,l:5.59};
const body=p=>({...p,w:GALLARDO.width,l:GALLARDO.length});
const throttle={forward:true,reverse:false,left:false,right:false};

test('all traffic circuits keep truck-sized footprints on the road, out of bays and buildings',()=>{
 for(const route of TRAFFIC_ROUTES){
  for(let s=0;s<route.total;s+=.42){
   const car={...route.at(s),...biggest};
   for(const [x,z] of trafficFootprint(car))
    assert.ok(onPavement(x,z)&&!hitsBuilding(x,z),route.id+' '+x+','+z);
   assert.ok(!PARKED_CARS.some(p=>vehicleOverlap(car,p,.10)),route.id+' reaches a parked vehicle');
  }
 }
});

test('fourteen parked vehicles leave road lanes, entrances and helipad free',()=>{
 assert.equal(PARKED_CARS.length,14);
 assert.equal(new Set(PARKED_CARS.map(c=>c.district)).size,5);
 for(const [i,car] of PARKED_CARS.entries()){
  for(const [x,z] of trafficFootprint(car,.24))
   assert.ok(!isMainRoad(x,z)&&!hitsBuilding(x,z)&&!onAirfield(x,z),car.id);
  assert.ok(PARKED_CARS.slice(i+1).every(p=>!vehicleOverlap(car,p,.25)));
  assert.ok(Object.values(STOP_LOCATIONS).every(p=>!trafficPoint(car,p.signX,p.signZ,1.2)));
 }
});

test('traffic keeps flowing past the spawn with no overlaps or permanent gridlock',()=>{
 const s=initTraffic(),car=body(resetVehicle()),foot=spawnAvatar(car),progress=s.cars.map(()=>0),stopped=s.cars.map(()=>0);
 assert.equal(s.cars.length,13);
 assert.equal(new Set([...s.cars,...PARKED_CARS].map(c=>c.kind)).size,8);
 for(let frame=0;frame<40*300;frame++){
  const old=s.cars.map(c=>c.s);stepTraffic(s,.025,car,foot);
  for(const [i,a] of s.cars.entries()){
   progress[i]+=(a.s-old[i]+a.route.total)%a.route.total;
   if(a.speed<.12)stopped[i]+=.025;else stopped[i]=0;
   assert.ok(stopped[i]<25,a.id+' stopped for 25 s');
   if(frame%4===0){
    assert.ok(!vehicleOverlap(a,car));
    assert.ok(!trafficPoint(a,foot.x,foot.z,.20));
    assert.ok(s.cars.slice(i+1).every(b=>!vehicleOverlap(a,b)));
   }
  }
 }
 for(const [i,c] of s.cars.entries())assert.ok(progress[i]>c.route.total*2,c.id);
});

test('traffic brakes for a pedestrian, then pulls away when they clear the lane',()=>{
 const state=initTraffic(),a=state.cars[0],route=TRAFFIC_ROUTES[0];
 state.cars=[a];a.s=12;Object.assign(a,route.at(a.s));
 const pedestrian=route.at(24);
 let brake=false;
 for(let i=0;i<120;i++){
  stepTraffic(state,.025,null,pedestrian);
  brake ||= a.brake;assert.ok(!trafficPoint(a,pedestrian.x,pedestrian.z,.22));
 }
 assert.ok(brake&&a.speed<.13);
 const stopped=a.s;
 for(let i=0;i<110;i++)stepTraffic(state,.025);
 assert.ok(a.speed>4&&a.s>stopped+4);
});

test('the player car stops before a traffic vehicle and can reverse away',()=>{
 const player={...resetVehicle(),x:15,z:-21,yaw:Math.PI/2};
 const other={...VEHICLES.wagon,x:1,z:-21,yaw:Math.PI/2};
 const blocked=(x,z,yaw)=>vehicleOverlap(body({x,z,yaw}),other,.075);
 for(let i=0;i<150;i++)stepVehicle(player,throttle,1/60,blocked);
 assert.equal(player.speed,0);
 const contact=other.x+(other.l+GALLARDO.length)/2;
 assert.ok(player.x>contact&&player.x<contact+.35);
 assert.ok(!vehicleOverlap(body(player),other));
 const x=player.x;for(let i=0;i<45;i++)stepVehicle(player,{...throttle,forward:false,reverse:true},1/60,blocked);
 assert.ok(player.x>x+1);
});

test('traffic position and wheel travel are independent of rendering frame rate',()=>{
 const sims=[30,60,120].map(hz=>{
  const s=initTraffic();for(let i=0;i<12*hz;i++)stepTraffic(s,1/hz);return s;
 });
 for(const s of sims.slice(1))for(const [i,a] of s.cars.entries()){
  assert.ok(Math.abs(a.s-sims[0].cars[i].s)<1e-6);
  assert.ok(Math.abs(a.wheel-sims[0].cars[i].wheel)<1e-6);
 }
});

test('rendered fleet has wheels at road height, steer pivots and working brake lamps',()=>{
 const s=initTraffic(),scene=new T.Scene(),v=buildTrafficScene(T,scene,s);
 const a=s.cars[0],m=v.models[0];
 a.brake=true;a.steer=.2;a.wheel=1.15;v.sync(s.cars);
 for(const w of m.wheels){
  assert.equal(w.spin.rotation.x,1.15);
  assert.equal(w.pivot.rotation.y,w.front?.2:0);
 }
 assert.ok(m.brakes.every(b=>b.visible));
 assert.ok(v.models.every(({root})=>new T.Box3().setFromObject(root,true).min.y>=.019));
 a.brake=false;v.sync(s.cars);assert.ok(m.brakes.every(b=>!b.visible));
});
