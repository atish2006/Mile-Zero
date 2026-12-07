import {BURGER_PRICE,money} from './economy.mjs';
import {CITY_BUILDINGS} from './world-layout.mjs';
import {stepBench} from './park.mjs';

export const BURGER_LOT=CITY_BUILDINGS.find(b=>b.style==='burger');
export const shopPoint=(u,v)=>({x:BURGER_LOT.x-u,z:BURGER_LOT.z-v});
const local=(x,z)=>[BURGER_LOT.x-x,BURGER_LOT.z-z];
export const SHOP_DOOR=Object.freeze(shopPoint(.1,8.05));
const INTERIOR_DOOR=shopPoint(.1,4.02);
export const BURGER_COUNTER=Object.freeze({x:.0,z:-3.38,w:8.2,d:.88});
export const BOOTHS=Object.freeze([-1,1].map(sign=>Object.freeze({
 x:sign*3.66,z:-.02,w:1.65,sign, yaw:0
})));
const near=(player,target,d)=>Math.hypot(player.x-target.x,player.z-target.z)<d;
export const canEnterShop=p=>!p.inShop&&p.mode==='foot'&&near(p,SHOP_DOOR,1.67);
export const insideWalkable=(x,z)=>{
 const [u,v]=local(x,z);
 if(Math.abs(u)>5.01||v>4.65||v<-2.67)return false;
 return !BOOTHS.some(b=>Math.abs(u-b.x)<1.19&&v>b.z-.52&&v<b.z+2.97);
};
const stagePoint=b=>shopPoint(b.sign*2.17,b.z-.06);
const seatPoint=b=>shopPoint(b.x,b.z);
const defaultMeal=()=>({bites:0,elapsed:null,finished:false});
const length=.85;
export function mealPose(p){
 if(!p.inShop||!p.meal)return {burgerBites:0,biteLift:0};
 const {bites,elapsed}=p.meal;
 const phase=elapsed===null?0:elapsed%length/length;
 return {burgerBites:bites,biteLift:elapsed===null?0:Math.pow(Math.sin(Math.PI*phase),.92)};
}
const standStill=p=>{p.vx=p.vz=p.speed=0;};
export function dinerPrompt(p){
 if(p.inCloth||p.inBlaster)return null;
 if(!p.inShop)return canEnterShop(p)?{id:'enter',button:'Enter burger shop [F]',hint:'Mile Zero Burger · Open'}:null;
 const m=p.meal;
 if(m.elapsed!==null)return {id:'busy',button:'Eating burger…',hint:m.bites?m.bites+' of 3 bites left':'Last bite'};
 if(p.mode==='sitting'||p.mode==='standing')return {id:'busy',button:p.mode==='sitting'?'Taking a seat…':'Standing up…',hint:'Mile Zero Burger'};
 if(p.mode==='seated'){
  if(m.bites>0)return {id:'eat',button:'Eat burger [F]',hint:'Burger ready · Enjoy!'};
  return {id:'stand',button:'Stand up [F]',hint:m.finished?'Burger finished!':'Mile Zero Burger · Booth'};
 }
 if(near(p,INTERIOR_DOOR,1.20))return {id:'exit',button:'Leave burger shop [F]',hint:'Back to Market Street'};
 if(near(p,shopPoint(.0,-1.89),1.47))return m.bites?{id:'eat',button:'Eat burger [F]',hint:'Eat here or take a seat in a booth'}:
  {id:'order',button:'Order burger [F]',hint:'House cheeseburger · '+money(BURGER_PRICE)};
 const b=BOOTHS.find(b=>near(p,stagePoint(b),.94));
 if(b&&m.bites)return {id:'sit',button:'Sit in booth [F]',hint:'Take a seat to eat your burger',booth:b};
 return {id:'busy',button:m.bites?'Find a booth':'Walk to the counter',hint:m.bites?'Burger in hand':m.finished?'Burger finished!':'Mile Zero Burger · Order at the counter'};
}
export function useDiner(p,exitClear=()=>true,pay=()=>true){
 const a=dinerPrompt(p);if(!a||a.id==='busy')return 'ignored';
 switch(a.id){
  case 'enter':
   Object.assign(p,INTERIOR_DOOR,{inShop:true,yaw:Math.PI,cameraYaw:Math.PI,meal:defaultMeal()});break;
  case 'exit':
   if(!exitClear(SHOP_DOOR.x,SHOP_DOOR.z))return 'door-blocked';
   Object.assign(p,SHOP_DOOR,{inShop:false,yaw:0,cameraYaw:0,meal:null});break;
  case 'order':
   if(!pay(BURGER_PRICE))return 'not-enough-cash';
   p.meal={bites:3,elapsed:null,finished:false};p.yaw=Math.PI;break;
  case 'sit':
   p.bench=a.booth;
   p.benchMove={from:{x:p.x,z:p.z},to:seatPoint(a.booth),time:0,startYaw:p.yaw};
   p.mode='sitting';break;
  case 'eat':
   p.meal.elapsed=0;break;
  case 'stand':
   p.benchMove={from:{x:p.x,z:p.z},to:stagePoint(p.bench),time:0};
   p.mode='standing';break;
 }
 standStill(p);return a.id;
}
export function stepDiner(p,dt){
 if(!p.inShop)return false;
 if(p.meal.elapsed!==null){
  const m=p.meal,old=m.elapsed;
  m.elapsed+=dt;
  const count=t=>Math.floor((t+length*.43)/length);
  m.bites=Math.max(0,m.bites-count(m.elapsed)+count(old));
  if(m.elapsed>=3*length){m.elapsed=null;m.bites=0;m.finished=true;}
  return true;
 }
 return stepBench(p,dt);
}
