import {blasterById} from './blaster-stock.mjs';
// Fictional cash, saved to this browser with the owned and equipped outfits.
export const STARTING_CASH=1_000_000;
export const BURGER_PRICE=14;
export const SAVE_KEY='mile-zero-economy-v1';
export const DEFAULT_OUTFIT='original';
export const money=n=>'$'+n.toLocaleString('en-US');
export const OUTFITS=Object.freeze([
 {id:'original',name:'Original Streetwear',desc:'White tee, black sleeves and straight-cut denim.',price:0,kind:'tee',top:0xefefed,inner:0x181a21,pants:0x333734,shoes:0xeceeea,accent:0xd4d5d3},
 {id:'civic',name:'Civic Bomber',desc:'Olive bomber with a brass zip and charcoal cargos.',price:340,kind:'zip',top:0x71885b,inner:0x586643,pants:0x34383a,shoes:0xc4bba5,accent:0xd6a96f},
 {id:'rain',name:'Rainline Hoodie',desc:'Deep ocean fleece, a raised hood and chalk trainers.',price:210,kind:'hood',top:0x527e9b,inner:0x416785,pants:0x2e3943,shoes:0xe5ded2,accent:0xc0d0d1},
 {id:'sunset',name:'Sunset Track Set',desc:'Terracotta track jersey and rally-striped pants.',price:480,kind:'track',top:0xb95b43,inner:0xac4439,pants:0x3e282d,shoes:0xf4d5bd,accent:0xe6b888},
 {id:'meridian',name:'Meridian Suit',desc:'Ink tailoring with wide lapels and a pearl shirt.',price:1_850,kind:'suit',top:0x34465f,inner:0x30405a,pants:0x293950,shoes:0x302c2b,accent:0xeee4d2},
 {id:'cream',name:'Sunday Linen',desc:'Sand overshirt with a soft cream trouser and loafers.',price:620,kind:'zip',top:0xc99d70,inner:0xb88b66,pants:0xd3c1a6,shoes:0x795548,accent:0xf4dfbc},
 {id:'grid',name:'Gridline Racing',desc:'Violet pit jacket, pistachio piping and black boots.',price:1_250,kind:'track',top:0x5c4f91,inner:0x4e4383,pants:0x2d293c,shoes:0x232335,accent:0xc0d681}
].map(Object.freeze));
export const outfitById=id=>OUTFITS.find(o=>o.id===id);
export function normalizeEconomy(data){
 const safe=data&&typeof data==='object'?data:{};
 const blasterOwned=[...new Set((Array.isArray(safe.blasterOwned)?safe.blasterOwned:[]).filter(id=>blasterById(id)))];
 const owned=[DEFAULT_OUTFIT,...new Set((Array.isArray(safe.owned)?safe.owned:[])
   .filter(id=>id!==DEFAULT_OUTFIT&&outfitById(id)))];
 return {
  cash:Number.isSafeInteger(safe.cash)&&safe.cash>=0&&safe.cash<=STARTING_CASH?safe.cash:STARTING_CASH,
  owned,blasterOwned,blasterEquipped:blasterOwned.includes(safe.blasterEquipped)?safe.blasterEquipped:null,
  equipped:owned.includes(safe.equipped)?safe.equipped:DEFAULT_OUTFIT
 };
}
export function openEconomy(storage=null){
 let raw=null;
 try{raw=JSON.parse(storage?.getItem(SAVE_KEY)??'null');}catch{}
 const wallet=normalizeEconomy(raw);
 const save=()=>{try{storage?.setItem(SAVE_KEY,JSON.stringify(wallet));}catch{}};
 function spend(amount){
  if(!Number.isSafeInteger(amount)||amount<=0||wallet.cash<amount)return false;
  wallet.cash-=amount;save();return true;
 }
 function buy(id){
  const o=outfitById(id);
  if(!o)return 'unknown';
  if(wallet.owned.includes(id))return 'owned';
  if(wallet.cash<o.price)return 'broke';
  wallet.cash-=o.price;wallet.owned.push(id);wallet.equipped=id;save();return 'bought';
 }
 function wear(id){
  if(!wallet.owned.includes(id))return false;
  wallet.equipped=id;save();return true;
 }
 function buyBlaster(id){
  const item=blasterById(id);
  if(!item)return 'unknown';
  if(wallet.blasterOwned.includes(id))return 'owned';
  if(wallet.cash<item.price)return 'broke';
  wallet.cash-=item.price;wallet.blasterOwned.push(id);wallet.blasterEquipped=id;save();return 'bought';
 }
 function equipBlaster(id){
  if(id!==null&&!wallet.blasterOwned.includes(id))return false;
  wallet.blasterEquipped=id;save();return true;
 }
 return {wallet,buy,wear,spend,buyBlaster,equipBlaster};
}
