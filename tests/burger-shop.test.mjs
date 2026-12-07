import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {BOOTHS,BURGER_LOT,SHOP_DOOR,canEnterShop,dinerPrompt,useDiner,stepDiner,insideWalkable,shopPoint,mealPose} from '../dist/burger-shop.mjs';
import {spawnAvatar,stepAvatar,canStand} from '../dist/avatar-control.mjs';
import {resetVehicle} from '../dist/handling.mjs';
import {makeStreetDriver} from '../dist/street-driver.mjs';
import {isMainRoad} from '../dist/world-layout.mjs';

const go=(p,u,v)=>Object.assign(p,shopPoint(u,v));
const enter=()=>{const p={...SHOP_DOOR,mode:'foot',yaw:Math.PI};assert.equal(useDiner(p),'enter');return p;};
test('the Market Street entrance is usable on foot and exit returns to a safe sidewalk',()=>{
 const c=resetVehicle();
 assert.ok(canStand(c,SHOP_DOOR.x,SHOP_DOOR.z)&&!isMainRoad(SHOP_DOOR.x,SHOP_DOOR.z));
 assert.ok(!canEnterShop({...SHOP_DOOR,mode:'driving'}));
 assert.equal(useDiner(spawnAvatar(c)),'ignored');
 const p=enter();
 assert.ok(p.inShop&&insideWalkable(p.x,p.z));
 assert.equal(dinerPrompt(p).id,'exit');
 assert.equal(useDiner(p,()=>false),'door-blocked');assert.ok(p.inShop);
 assert.equal(useDiner(p),'exit');
 assert.equal(p.inShop,false);assert.deepEqual({x:p.x,z:p.z},SHOP_DOOR);
});
test('walk to the counter and order without walking through the counter or exterior',()=>{
 const p=enter(),c=resetVehicle();
 const input={forward:true,reverse:false,left:false,right:false,run:false};
 for(let n=0;n<400;n++)stepAvatar(p,c,input,1/60,undefined,insideWalkable);
 assert.ok(p.z<BURGER_LOT.z+2.67);
 assert.equal(dinerPrompt(p).id,'order');
 assert.equal(useDiner(p),'order');assert.equal(p.meal.bites,3);
 assert.equal(dinerPrompt(p).id,'eat');
 assert.ok(!insideWalkable(...Object.values(shopPoint(6,0))));
});
test('sit in either booth, eat three bites, stand, and order again',()=>{
 for(const b of BOOTHS){
  const p=enter();
  go(p,0,-2);assert.equal(useDiner(p),'order');
  go(p,b.sign*2.17,b.z-.06);assert.equal(useDiner(p),'sit');
  stepDiner(p,1);assert.equal(p.mode,'seated');assert.equal(p.bench,b);
  assert.equal(useDiner(p),'eat');
  stepDiner(p,.20);assert.ok(mealPose(p).biteLift>0);
  stepDiner(p,.50);assert.equal(mealPose(p).burgerBites,2);
  assert.equal(useDiner(p),'ignored');
  stepDiner(p,2.2);assert.equal(p.meal.bites,0);assert.ok(p.meal.finished);
  assert.equal(dinerPrompt(p).id,'stand');
  assert.equal(useDiner(p),'stand');stepDiner(p,1);assert.equal(p.mode,'foot');
  assert.ok(insideWalkable(p.x,p.z));
  go(p,0,-2);assert.equal(useDiner(p),'order');
  assert.equal(mealPose(p).burgerBites,3);
 }
});
test('the player only shows the handheld burger when it is unconsumed',()=>{
 const {root,pose}=makeStreetDriver(T),meal=root.getObjectByName('House cheeseburger');
 assert.ok(!meal.visible);pose(.1,{mode:'foot',burgerBites:3});assert.ok(meal.visible);
 const full=meal.scale.x;
 pose(.1,{mode:'seated',burgerBites:1,biteLift:.9});assert.ok(meal.scale.x<full);
 pose(.1,{mode:'seated',burgerBites:0});assert.ok(!meal.visible);
});
