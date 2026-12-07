import {CITY_BUILDINGS} from './world-layout.mjs';
export const CLOTH_LOT=CITY_BUILDINGS.find(b=>b.style==='balcony');
export const clothPoint=(u,v)=>({x:CLOTH_LOT.x-u,z:CLOTH_LOT.z-v});
export const CLOTH_DOOR=Object.freeze(clothPoint(.1,8.05));
const THRESHOLD=clothPoint(.1,3.95);
export const FITTING=Object.freeze(clothPoint(.1,.62));
const near=(p,q,rad)=>Math.hypot(p.x-q.x,p.z-q.z)<rad;
export const clothWalkable=(x,z)=>{
 const u=CLOTH_LOT.x-x,v=CLOTH_LOT.z-z;
 return Math.abs(u)<4.85&&v>-3.05&&v<4.55&&!(Math.abs(u)>3.08&&v>-2.62&&v<2.56);
};
export function clothPrompt(p){
 if(p.mode!=='foot'||p.inShop||p.inBlaster)return null;
 if(!p.inCloth)return near(p,CLOTH_DOOR,1.65)?{id:'enter',button:'Enter clothing shop [F]',hint:'Threadline · Market Street'}:null;
 return {id:'browse',button:'Browse & buy clothes [F]',hint:'Threadline · Select an outfit, then Buy & wear'};
}
export function useCloth(p,exitClear=()=>true,leave=false){
 const a=clothPrompt(p);if(!a||leave&&!p.inCloth)return 'ignored';
 if(a.id==='enter')Object.assign(p,THRESHOLD,{inCloth:true,yaw:Math.PI,cameraYaw:Math.PI});
 if(leave){
  if(!exitClear(CLOTH_DOOR.x,CLOTH_DOOR.z))return 'door-blocked';
  Object.assign(p,CLOTH_DOOR,{inCloth:false,yaw:0,cameraYaw:0});
 }
 p.vx=p.vz=p.speed=0;
 return leave?'exit':a.id;
}
