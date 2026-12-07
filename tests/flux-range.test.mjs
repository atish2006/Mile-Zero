import test from 'node:test';
import assert from 'node:assert/strict';
import {openEconomy,SAVE_KEY} from '../dist/economy.mjs';
import {BLASTERS} from '../dist/blaster-stock.mjs';
import {activeBoard,createRange,pulseBoard,ROUND_LENGTH} from '../dist/flux-range.mjs';

test('legacy ownership can equip for free; buying equips once and saves; stowing keeps ownership',()=>{
 let raw=JSON.stringify({cash:5000,blasterOwned:['spark']});
 const save={getItem:key=>key===SAVE_KEY?raw:null,setItem:(key,value)=>{if(key===SAVE_KEY)raw=value;}};
 let e=openEconomy(save);
 assert.equal(e.wallet.blasterEquipped,null);
 assert.equal(e.equipBlaster('nova'),false);
 assert.equal(e.equipBlaster('spark'),true);
 assert.equal(e.wallet.cash,5000);
 assert.equal(e.buyBlaster('echo'),'bought');
 assert.equal(e.wallet.blasterEquipped,'echo');
 assert.equal(e.buyBlaster('echo'),'owned');
 e=openEconomy(save);
 assert.equal(e.wallet.blasterEquipped,'echo');
 assert.equal(e.wallet.cash,4050);
 assert.equal(e.equipBlaster(null),true);
 assert.deepEqual(openEconomy(save).wallet.blasterOwned,['spark','echo']);
 assert.equal(openEconomy(save).wallet.blasterEquipped,null);
});
test('arcade rounds only accept boards, score live hits, and stop after the allotted pulses',()=>{
 for(const item of BLASTERS){
  const state=createRange(item),first=activeBoard(state);
  assert.equal(pulseBoard(state,4),null);
  assert.equal(state.turn,0);
  assert.equal(pulseBoard(state,(first+1)%4),false);
  for(let i=1;i<ROUND_LENGTH;i++)assert.equal(pulseBoard(state,activeBoard(state)),true);
  assert.equal(state.score,item.points*(ROUND_LENGTH-1));
  assert.equal(activeBoard(state),-1);
  assert.equal(pulseBoard(state,0),null);
 }
});
