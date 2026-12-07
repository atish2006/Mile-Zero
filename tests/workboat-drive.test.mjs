import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {BOAT_BERTH,addFernwaterBoat} from '../dist/fernwater-boat.mjs';
import {spawnWorkboat,stepWorkboat,hullFits,returnToDock} from '../dist/workboat-drive.mjs';
import {BOAT_DECK,BOAT_LANDING,boatAction,stepBoat} from '../dist/boat-boarding.mjs';

function simulate(boat,input,seconds){
 for(let i=0;i<Math.round(seconds/.02);i++){
  stepWorkboat(boat,input,.02);
  assert.ok(hullFits(boat),'hull must clear the dock and shoreline');
 }
}
test('forward input casts off, steers across the lake, and has working reverse',()=>{
 const b=spawnWorkboat();
 simulate(b,{forward:true},6.2);
 assert.equal(b.phase,'free');
 assert.ok(b.x>60&&b.speed>4);
 const yaw=b.yaw;
 simulate(b,{forward:true,left:true},.7);
 assert.ok(b.yaw>yaw+.3);
 simulate(b,{reverse:true},1.3);
 assert.ok(b.speed<-1);
});
test('the workboat stops at the shoreline and can return without crossing the pier',()=>{
 const b=spawnWorkboat();
 simulate(b,{forward:true},17);
 assert.equal(b.speed,0);
 assert.equal(b.blocked,true);
 assert.ok(b.x>93);
 assert.ok(returnToDock(b));
 simulate(b,{},23);
 assert.equal(b.phase,'moored');
 assert.deepEqual([b.x,b.z,b.yaw],[BOAT_BERTH.x,BOAT_BERTH.z,BOAT_BERTH.yaw]);
 const model=addFernwaterBoat(T,new T.Scene());
 model.update(0,b);
 const p={mode:'aboard'};
 const deck=model.root.localToWorld(new T.Vector3(BOAT_DECK.u,BOAT_DECK.y,BOAT_DECK.v));
 assert.equal(boatAction(p,()=>true),'boat-leaving');
 stepBoat(p,deck,.73);
 assert.deepEqual([p.mode,p.x,p.z],['foot',BOAT_LANDING.x,BOAT_LANDING.z]);
});
test('dock assist can navigate around both sides of the dock from different headings',()=>{
 for(const [x,z,yaw] of [[46,122,0],[92,123,1],[68,151,2.6],[100,132,-1.5]]){
  const b=Object.assign(spawnWorkboat(),{x,z,yaw,phase:'free'});
  assert.ok(hullFits(b));
  assert.ok(returnToDock(b));
  simulate(b,{},28);
  assert.equal(b.phase,'moored');
 }
});
test('the rendered boat and player deck move together, and the ropes release',()=>{
 const scene=new T.Scene(), model=addFernwaterBoat(T,scene,true),b=spawnWorkboat();
 assert.ok(scene.children.slice(1).every(o=>o.visible));
 simulate(b,{forward:true},6);
 model.update(1,b);
 assert.equal(model.root.position.x,b.x);
 assert.equal(model.root.position.z,b.z);
 assert.ok(scene.children.slice(1).every(o=>!o.visible));
 const player={mode:'aboard'},deck=model.root.localToWorld(new T.Vector3(BOAT_DECK.u,BOAT_DECK.y,BOAT_DECK.v));
 stepBoat(player,deck,0);
 assert.deepEqual([player.x,player.boatHeight,player.z],deck.toArray());
});
