import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {openEconomy,normalizeEconomy,STARTING_CASH,DEFAULT_OUTFIT,OUTFITS,BURGER_PRICE,SAVE_KEY} from '../dist/economy.mjs';
import {blasterPrompt,useBlaster,BLASTER_DOOR,blasterWalkable} from '../dist/blaster-shop.mjs';
import {BLASTERS} from '../dist/blaster-stock.mjs';
import {clothPoint,clothPrompt,useCloth,CLOTH_DOOR,FITTING,clothWalkable} from '../dist/clothing-shop.mjs';
import {dinerPrompt,useDiner,SHOP_DOOR,shopPoint} from '../dist/burger-shop.mjs';
import {canStand} from '../dist/avatar-control.mjs';
import {resetVehicle} from '../dist/handling.mjs';
import {makeStreetDriver} from '../dist/street-driver.mjs';
import {isMainRoad} from '../dist/world-layout.mjs';

const storage=()=>{const map=new Map();return {getItem:key=>map.get(key),setItem:(key,value)=>map.set(key,value)};};
test('cash starts at a million, purchases charge once, and equipped outfits persist',()=>{
 const save=storage(),e=openEconomy(save);
 assert.equal(e.wallet.cash,1_000_000);
 assert.equal(e.wallet.equipped,DEFAULT_OUTFIT);
 const o=OUTFITS.find(o=>o.id==='rain');
 assert.equal(e.wear(o.id),false);
 assert.equal(e.buy(o.id),'bought');assert.equal(e.wallet.cash,STARTING_CASH-o.price);
 assert.equal(e.buy(o.id),'owned');assert.equal(e.wallet.cash,STARTING_CASH-o.price);
 const resumed=openEconomy(save);
 assert.equal(resumed.wallet.equipped,o.id);assert.ok(resumed.wallet.owned.includes(o.id));
 assert.equal(resumed.wear(DEFAULT_OUTFIT),true);
 assert.equal(openEconomy(save).wallet.equipped,DEFAULT_OUTFIT);
 assert.equal(openEconomy(save).wallet.cash,STARTING_CASH-o.price);
});
test('insufficient cash does not grant clothing or subtract cash; invalid saves normalize',()=>{
 const save=storage();save.setItem(SAVE_KEY,JSON.stringify({cash:18,owned:['bogus'],equipped:'bogus'}));
 const e=openEconomy(save);
 assert.equal(e.buy('grid'),'broke');assert.equal(e.wallet.cash,18);
 assert.equal(e.spend(21),false);assert.equal(e.spend(-1),false);assert.equal(e.spend(.3),false);
 assert.equal(e.buy('bogus'),'unknown');assert.deepEqual(e.wallet.owned,[DEFAULT_OUTFIT]);
 assert.deepEqual(normalizeEconomy({cash:-44,equipped:'grid'}),{cash:STARTING_CASH,owned:[DEFAULT_OUTFIT],blasterOwned:[],blasterEquipped:null,equipped:DEFAULT_OUTFIT});
 assert.equal(openEconomy({getItem(){throw Error('Not allowed')}}).wallet.cash,STARTING_CASH);
});
test('a burger costs fourteen from the same wallet, and cannot be re-ordered mid-meal',()=>{
 const e=openEconomy(),p={...SHOP_DOOR,mode:'foot'};
 assert.equal(useDiner(p),'enter');Object.assign(p,shopPoint(0,-1.9));
 assert.equal(dinerPrompt(p).id,'order');assert.equal(useDiner(p,()=>true,()=>false),'not-enough-cash');
 assert.equal(p.meal.bites,0);
 assert.equal(useDiner(p,()=>true,e.spend),'order');assert.equal(e.wallet.cash,STARTING_CASH-BURGER_PRICE);
 assert.equal(dinerPrompt(p).id,'eat');
});
test('clothing entrance, fitting area, and exit are connected without overlapping the road',()=>{
 const p={...CLOTH_DOOR,mode:'foot'};
 assert.ok(canStand(resetVehicle(),p.x,p.z)&&!isMainRoad(p.x,p.z));
 assert.equal(clothPrompt({...p,mode:'driving'}),null);
 assert.equal(useCloth(p),'enter');assert.ok(clothWalkable(p.x,p.z));
 const initial={...p};
 assert.equal(clothPrompt(p).id,'browse','shopping is immediately available at the entrance');
 for(let z=p.z;z<=FITTING.z;z+=.1)assert.ok(clothWalkable(p.x,z));
 Object.assign(p,FITTING);assert.equal(useCloth(p),'browse');
 assert.ok(!clothWalkable(...Object.values(clothPoint(4,0))));
 Object.assign(p,initial);assert.equal(useCloth(p,()=>false,true),'door-blocked');
 assert.equal(useCloth(p,()=>true,true),'exit');assert.deepEqual({x:p.x,z:p.z},CLOTH_DOOR);
});
test('outfits change the driver rig and do not bleed across different preview actors',()=>{
 const avatar=makeStreetDriver(T),preview=makeStreetDriver(T);
 avatar.dress('rain');preview.dress('meridian');
 assert.ok(avatar.root.getObjectByName('Outfit trim / hood').visible);
 assert.ok(!avatar.root.getObjectByName('Outfit trim / suit').visible);
 assert.ok(preview.root.getObjectByName('Outfit trim / suit').visible);
 avatar.dress(DEFAULT_OUTFIT);
 assert.equal(avatar.root.userData.outfit,DEFAULT_OUTFIT);
 assert.ok(!avatar.root.getObjectByName('Outfit trim / hood').visible);
});

test('Flux has a reachable front door and a reusable indoor catalogue',()=>{
 const p={...BLASTER_DOOR,mode:'foot'};
 assert.ok(canStand(resetVehicle(),p.x,p.z)&&!isMainRoad(p.x,p.z));
 assert.equal(blasterPrompt({...p,mode:'driving'}),null);
 assert.equal(blasterPrompt({...p,inCloth:true}),null);
 assert.equal(useBlaster(p),'enter');assert.ok(blasterWalkable(p.x,p.z));
 assert.equal(useBlaster(p),'browse');assert.equal(clothPrompt(p),null);
 assert.equal(useBlaster(p,()=>false,true),'door-blocked');
 assert.equal(useBlaster(p,()=>true,true),'exit');assert.equal(p.inBlaster,false);
});
test('a fictional blaster uses the old shared wallet and ownership persists',()=>{
 const save=storage();save.setItem(SAVE_KEY,JSON.stringify({cash:2350,owned:['civic'],equipped:'civic'}));
 const e=openEconomy(save), item=BLASTERS.find(i=>i.id==='echo');
 assert.deepEqual(e.wallet.blasterOwned,[]);
 assert.equal(e.buyBlaster('invalid'),'unknown');
 assert.equal(e.buyBlaster(item.id),'bought');assert.equal(e.wallet.cash,2350-item.price);
 assert.equal(e.buyBlaster(item.id),'owned');assert.equal(e.buyBlaster('nova'),'broke');
 assert.equal(e.buy('rain'),'bought');
 const resumed=openEconomy(save);
 assert.equal(resumed.wallet.equipped,'rain');assert.deepEqual(resumed.wallet.owned,['original','civic','rain']);
 assert.deepEqual(resumed.wallet.blasterOwned,[item.id]);assert.equal(resumed.wallet.cash,1190);
});
