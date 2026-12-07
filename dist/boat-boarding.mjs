import {berthPoint} from './fernwater-boat.mjs';
import {onLakeDock} from './world-layout.mjs';
import {DOCK_HEIGHT} from './reserve.mjs';

// A clear patch of aft deck, forward of the winch and away from the wheelhouse.
export const BOAT_DECK=Object.freeze({u:.59,y:.456,v:1.30});
export const BOAT_LANDING=Object.freeze({x:berthPoint(BOAT_DECK.u,BOAT_DECK.v).x,y:DOCK_HEIGHT,z:130.74});
export const atBoardingSpot=(p)=>onLakeDock(p.x,p.z,-.10)&&Math.hypot(p.x-BOAT_LANDING.x,p.z-BOAT_LANDING.z)<1.74;
export const boatMode=(mode)=>mode==='boat-boarding'||mode==='aboard'||mode==='boat-leaving';
const heading=(from,to)=>Math.atan2(from.x-to.x,from.z-to.z);
export function boatAction(player,clear){
 const boarding=player.mode==='foot';
 if(boarding?!atBoardingSpot(player):player.mode!=='aboard')return 'ignored';
 if(!clear(BOAT_LANDING.x,BOAT_LANDING.z))return 'dock-blocked';
 player.boatTransfer={elapsed:0,dock:boarding?{x:player.x,z:player.z,y:DOCK_HEIGHT}:BOAT_LANDING};
 player.mode=boarding?'boat-boarding':'boat-leaving';
 player.vx=player.vz=player.speed=0;
 player.crouch=0;
 return player.mode;
}

export function stepBoat(player,deck,dt){
 if(!boatMode(player.mode))return false;
 if(player.mode==='aboard'){
  player.x=deck.x;player.z=deck.z;player.boatHeight=deck.y;
  return true;
 }
 const t=player.boatTransfer,boarding=player.mode==='boat-boarding';
 const from=boarding?t.dock:deck,to=boarding?deck:t.dock;
 t.elapsed+=dt;
 const p=Math.min(1,t.elapsed/.72),k=p*p*(3-2*p);
 player.x=from.x+(to.x-from.x)*k;
 player.z=from.z+(to.z-from.z)*k;
 player.boatHeight=from.y+(to.y-from.y)*k+.60*Math.sin(Math.PI*p);
 player.yaw=heading(from,to);
 player.crouch=.26*Math.sin(Math.PI*p);
 if(p===1){
  player.x=to.x;player.z=to.z;player.boatHeight=to.y;
  player.mode=boarding?'aboard':'foot';
  player.boatTransfer=null;player.crouch=0;
  if(boarding)player.yaw=Math.PI/2;
  else {player.cameraYaw=-Math.PI/2;player.boatHeight=null;}
 }
 return true;
}
