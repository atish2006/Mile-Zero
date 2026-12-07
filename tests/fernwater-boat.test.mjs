import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {boatOutline,boatFloat,addFernwaterBoat,BOAT_BERTH} from '../dist/fernwater-boat.mjs';
import {atLake,onLakeDock} from '../dist/world-layout.mjs';
test('the whole workboat sits in open water alongside the dock without obstructing it',()=>{
 for(const {x,z} of [{...BOAT_BERTH},...boatOutline()]){
  assert.ok(atLake(x,z),x+','+z);
  assert.ok(!onLakeDock(x,z,.30));
 }
});
test('the boat floats and rocks within its mooring; reduced motion is stable',()=>{
 const scene=new T.Scene(),boat=addFernwaterBoat(T,scene),still=addFernwaterBoat(T,scene,true);
 assert.ok(boat.root.children.length>90);
 const init=boat.root.position.y,rotation=boat.root.rotation.z;
 for(let seconds=0;seconds<8;seconds+=.25){
  boat.update(seconds);
  assert.equal(boat.root.position.x,BOAT_BERTH.x);
  assert.equal(boat.root.position.z,BOAT_BERTH.z);
  assert.ok(Math.abs(boat.root.position.y-init)<.030);
  still.update(seconds);
  assert.equal(still.root.position.y,boatFloat(0).y);
  assert.equal(still.root.rotation.z,rotation);
 }
 boat.update(2);
 assert.notEqual(boat.root.position.y,init);
 assert.notEqual(boat.root.rotation.z,rotation);
});

import {atBoardingSpot,boatAction,stepBoat,BOAT_LANDING,BOAT_DECK} from '../dist/boat-boarding.mjs';
import {lakeBlocked,RESERVE_START,RESERVE_CAR} from '../dist/world-layout.mjs';
import {canStand,spawnAvatar,stepAvatar} from '../dist/avatar-control.mjs';
import {reserveObstacle} from '../dist/reserve.mjs';
const clear=(x,z)=>canStand(RESERVE_CAR,x,z)&&!reserveObstacle(x,z);
const walk={forward:true,reverse:false,left:false,right:false,run:false};

test('the player can reach the gold boarding spot on foot, but cannot enter open water',()=>{
 const p=Object.assign(spawnAvatar(RESERVE_CAR),RESERVE_START);
 assert.equal(boatAction(p,clear),'ignored');
 for(let i=0;i<600&&!atBoardingSpot(p);i++)stepAvatar(p,RESERVE_CAR,walk,.02,reserveObstacle);
 assert.ok(atBoardingSpot(p));
 assert.ok(clear(BOAT_LANDING.x,BOAT_LANDING.z));
 assert.ok(!atBoardingSpot({x:BOAT_LANDING.x,z:132}));
 assert.ok(lakeBlocked(BOAT_LANDING.x,132,true));
 assert.equal(boatAction(p,clear),'boat-boarding');
 assert.equal(p.speed,0);
 assert.equal(boatAction(p,clear),'ignored');
});

test('boarding clears the rail, tracks the rocking deck, and steps back to dry dock',()=>{
 const boat=addFernwaterBoat(T,new T.Scene());
 const world=()=>boat.root.localToWorld(new T.Vector3(BOAT_DECK.u,BOAT_DECK.y,BOAT_DECK.v));
 const p={x:BOAT_LANDING.x,z:130.07,mode:'foot',speed:3};
 assert.equal(boatAction(p,()=>false),'dock-blocked');
 assert.equal(boatAction(p,clear),'boat-boarding');
 stepBoat(p,world(),.36);
 assert.ok(p.boatHeight>.88);
 stepBoat(p,world(),.36);
 assert.equal(p.mode,'aboard');
 assert.equal(p.boatHeight,world().y);
 boat.update(2);
 stepBoat(p,world(),.02);
 assert.deepEqual([p.x,p.boatHeight,p.z],world().toArray());
 assert.equal(boatAction(p,()=>false),'dock-blocked');
 assert.equal(p.mode,'aboard');
 assert.equal(boatAction(p,clear),'boat-leaving');
 stepBoat(p,world(),.72);
 assert.equal(p.mode,'foot');
 assert.equal(p.boatTransfer,null);
 assert.equal(p.boatHeight,null);
 assert.deepEqual([p.x,p.z],[BOAT_LANDING.x,BOAT_LANDING.z]);
 assert.ok(clear(p.x,p.z));
});
