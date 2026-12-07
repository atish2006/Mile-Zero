import test from 'node:test';
import assert from 'node:assert/strict';
import {ROADS,RESERVE_ROAD,RESERVE_TRAILS,RESERVE_START,RESERVE_CAR,onPavement,onReserveTrail,atLake,lakeBlocked,onLakeDock,hitsBuilding,MAP_BOUNDS,districtAt} from '../dist/world-layout.mjs';
import {FLORA,OUTCROPS,reserveObstacle} from '../dist/reserve.mjs';
import {canStand,stepAvatar} from '../dist/avatar-control.mjs';
import {resetVehicle,stepVehicle} from '../dist/handling.mjs';
import {ambienceAt} from '../dist/audio-math.mjs';
const drive={forward:true,reverse:false,left:false,right:false};
test('the two reserve entrances join Market Street and the scenic drive is continuous',()=>{
 const approach=ROADS.find(r=>r.id==='fernwater-drive'),[first,last]=[RESERVE_ROAD.at(0),RESERVE_ROAD.at(-1)];
 for(const p of [first,last])assert.ok(ROADS.find(r=>r.id==='market').points.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<2.2));
 for(let i=1;i<approach.points.length;i++){
  const [ax,az]=approach.points[i-1],[bx,bz]=approach.points[i];
  for(let j=0;j<=10;j++){
   const x=ax+(bx-ax)*j/10,z=az+(bz-az)*j/10;
   assert.ok(onPavement(x,z)&&!lakeBlocked(x,z)&&!hitsBuilding(x,z)&&!reserveObstacle(x,z,1.2));
  }
 }
 assert.ok(MAP_BOUNDS.z>170&&onPavement(RESERVE_CAR.x,RESERVE_CAR.z));
 assert.ok(canStand({...resetVehicle(),...RESERVE_CAR},RESERVE_START.x,RESERVE_START.z));
});
test('the boardwalk is playable, but its edges and end do not let the player enter open water',()=>{
 const v={...resetVehicle(),...RESERVE_CAR},p={...RESERVE_START,mode:'foot',speed:0,vx:0,vz:0,phase:0};
 for(let i=0;i<1000;i++)stepAvatar(p,v,drive,1/60);
 assert.ok(onLakeDock(p.x,p.z)&&p.x>48&&atLake(p.x,p.z));
 const pz=p.z;
 for(let i=0;i<240;i++)stepAvatar(p,v,{forward:false,reverse:false,left:true,right:false},1/60);
 assert.ok(p.z<pz&&p.z>128.58&&onLakeDock(p.x,p.z));
 assert.ok(!canStand(v,75,130));
});
test('a car cannot follow the dock across the shoreline',()=>{
 const car={...resetVehicle(),x:29,z:130,yaw:-Math.PI/2};
 for(let i=0;i<600;i++)stepVehicle(car,drive,1/60);
 assert.ok(car.x>33&&car.x<36.5&&!atLake(car.x,car.z));
 assert.equal(car.speed,0);
});
test('groves vary in silhouette, stay off trails and water, and have quieter ambience',()=>{
 assert.ok(FLORA.filter(p=>p.type<3).length>120);
 assert.equal(new Set(FLORA.map(p=>p.type)).size,6);
 for(const p of [...FLORA,...OUTCROPS])assert.ok(!atLake(p.x,p.z)&&!onReserveTrail(p.x,p.z));
 assert.ok(RESERVE_TRAILS.length>=3);
 assert.equal(districtAt(-12,120),'Cedarwood Forest');
 assert.equal(districtAt(80,135),'Fernwater Lake');
 assert.ok(ambienceAt(-12,120).trees>ambienceAt(66,34).trees&&ambienceAt(80,135).city<ambienceAt(66,34).city);
});
