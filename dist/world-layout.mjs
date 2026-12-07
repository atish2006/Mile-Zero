// Shared vehicle, flight, rendering and minimap geometry, in world metres.
export const CAR_START=Object.freeze({x:1,z:36.8,yaw:Math.PI/2});
export const MAP_BOUNDS=Object.freeze({x:144,z:186,minZ:-114});
export const AIR_PAD=Object.freeze({x:-67,z:-67,radius:9.1});
export const AIR_ACCESS_RECT=Object.freeze({x0:-70,x1:-64,z0:-61,z1:-47});
export const STOP_LOCATIONS=Object.freeze({
 about:{x:-24,z:29,signX:-27,signZ:19},
 projects:{x:13,z:-21,signX:10,signZ:-31},
 contact:{x:55,z:13,signX:54,signZ:22},
});
export const ROUNDABOUT=Object.freeze({x:-38,z:-23,r:7.6,width:7.0});
const hypot=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const toward=(a,b,d)=>{const l=hypot(a,b)||1;return [a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l];};
export function soften(points,closed=false,r=5){
 const out=[];
 for(let j=0;j<points.length;j++){
  const p=points[j];
  if(!closed&&(j===0||j===points.length-1)){out.push(p);continue;}
  const b=points[(j+points.length-1)%points.length],a=points[(j+1)%points.length];
  const v=toward(p,b,Math.min(hypot(p,b)*.26,r)),w=toward(p,a,Math.min(hypot(p,a)*.26,r));
  for(let n=0;n<=4;n++){
   const t=n/4,k=1-t;out.push([k*k*v[0]+2*k*t*p[0]+t*t*w[0],k*k*v[1]+2*k*t*p[1]+t*t*w[1]]);
  }
 }
 if(closed)out.push(out[0]);
 return out;
}
const road=(id,width,points,closed=false,r=5)=>({id,width,points:soften(points,closed,r)});
const west=[[-72,29],[-86,28],[-97,16],[-102,-7],[-98,-23],[-88,-39],[-70,-48],[-47,-50],[-24,-60],[-5,-64]];
const east=[[-5,-64],[29,-66],[60,-64],[84,-55],[100,-44],[105,-29],[99,-11],[84,6],[65,13],[33,13],[4,29],[-72,29]];
// Market access stays open, but the old southwest circuit and its return branches are gone.
export const EASTBANK_WAY=Object.freeze([[105,-29],[121,-28],[132,-21],[135,-8],[135,6],[130,19],[121,29],[105,33]]);
export const EASTBANK_ANCHOR=Object.freeze({x:133,z:11});

// One connected scenic drive, on the other side of Market Street from downtown.
export const RESERVE_ROAD=Object.freeze([[62,56],[59,71],[43,81],[27,96],[19,118],[20,140],[32,159],[52,171],[73,175],[97,169],[115,155],[124,134],[122,108],[114,87],[100,69],[86,51]]);
export const FERNWATER=Object.freeze({
 name:'Fernwater Lake',x:73,z:129,
 shore:soften([[36,123],[42,111],[54,105],[65,100],[81,104],[90,111],[103,115],[111,125],[107,139],[97,147],[92,155],[76,160],[61,154],[50,146],[40,140],[36,132]],true,3.5)
});
export const CEDARWOOD=Object.freeze({
 name:'Cedarwood Forest',x:5,z:132,
 points:[[-40,87],[-20,76],[7,80],[32,72],[63,82],[85,86],[113,91],[135,112],[142,146],[133,179],[106,184],[67,185],[25,184],[-9,173],[-36,153],[-46,124]]
});
export const LAKE_DOCK=Object.freeze({x0:32.2,x1:48.6,z0:128.6,z1:131.4});
export const RESERVE_START=Object.freeze({x:29.1,z:130,yaw:-Math.PI/2,cameraYaw:-Math.PI/2});
export const RESERVE_CAR=Object.freeze({x:26.75,z:123.3,yaw:0});
export const RESERVE_TRAILS=[
 {id:'shore-walk',width:1.9,points:soften([[32,130],[30,120],[36,109],[46,101],[58,95],[74,94],[93,102],[107,108],[115,123],[113,143],[101,154],[89,163],[73,166],[55,157],[42,149],[33,139]],true,3)},
 {id:'dock-walk',width:2.0,points:[[27,130],[34,130]]},
 {id:'cedar-trail',width:1.7,points:soften([[19,118],[11,114],[2,116],[-8,123],[-17,136],[-11,148],[0,153],[16,153],[26,151]],false,3.8)}
];
export function insidePolygon(p,x,z){
 let inside=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[c,d]=p[j];
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
 }
 return inside;
}
export const atReserve=(x,z)=>z>72&&insidePolygon(CEDARWOOD.points,x,z);
export const onLakeDock=(x,z,pad=0)=>x>=LAKE_DOCK.x0-pad&&x<=LAKE_DOCK.x1+pad&&z>=LAKE_DOCK.z0-pad&&z<=LAKE_DOCK.z1+pad;
export const atLake=(x,z)=>x>35&&x<112&&z>99&&z<161&&insidePolygon(FERNWATER.shore,x,z);
export const lakeBlocked=(x,z,onFoot=false)=>atLake(x,z)&&!(onFoot&&onLakeDock(x,z,-.10));
export const ROADS=[
 road('city-belt',11,[...west,...east.slice(1,-1)],true,8),
 road('market-link',10,[[4,29],[14,37],[16,50],[10,60]],false,7),
 road('terrace-lane',6.3,[[10,60],[4,64],[-8,66],[-24,65.2]],false,5),
 road('fernwater-drive',7.2,RESERVE_ROAD,false,6),
 road('eastbank',8.4,EASTBANK_WAY,false,7),
 road('eastbank-cross',6.5,[[111,13],[119,14.7],[130.8,17.1]],false,5),
 road('market',9,[[10,60],[31,57],[62,56],[86,51],[105,33],[111,13],[99,-11]],false,8),
 road('west-approach',8,[[-98,-23],[-75,-23],[-59,-23],[-45.6,-23]]),
 road('north-approach',7,[[-47,-50],[-42,-42],[-38,-34],[-38,-30.6]]),
 road('cross',8,[[-30.4,-23],[-13,-21],[12,-21],[29,-23],[58,-24],[81,-20],[105,-29]]),
 road('diagonal',8,[[-38,-15.4],[-36,-1],[-19,14],[4,29]],false,8),
 road('civic',7,[[58,-64],[61,-46],[62,-24],[59,-8],[65,13]]),
 road('garden-avenue',7,[[-36,-1],[-21,-7],[-5,-7],[12,-6],[20,-5],[25,.8],[29,8],[34,13]],false,5),
 road('station-lane',6.2,[[-11,-21],[-11,-7],[-7,4],[0,13],[11,18],[21,19]],false,4.7),
];
export const ROAD_SEGMENTS=ROADS.flatMap(({id,width,points})=>points.slice(1).map(([cx,cz],i)=>{
 const [ax,az]=points[i],dx=cx-ax,dz=cz-az,len=Math.hypot(dx,dz);
 return {id,width,ax,az,cx,cz,dx,dz,len,x0:Math.min(ax,cx),x1:Math.max(ax,cx),z0:Math.min(az,cz),z1:Math.max(az,cz)};
}).filter(s=>s.len>.001));
const rect=(x0,x1,z0,z1)=>({x0,x1,z0,z1});
const contains=(r,x,z,pad=0)=>x>=r.x0-pad&&x<=r.x1+pad&&z>=r.z0-pad&&z<=r.z1+pad;
function nearSeg(s,x,z,r){
 if(x<s.x0-r||x>s.x1+r||z<s.z0-r||z>s.z1+r)return false;
 const t=Math.max(0,Math.min(1,((x-s.ax)*s.dx+(z-s.az)*s.dz)/(s.len*s.len)));
 return (x-s.ax-t*s.dx)**2+(z-s.az-t*s.dz)**2<=r*r;
}
export const onReserveTrail=(x,z,pad=0)=>RESERVE_TRAILS.some(({points,width})=>points.slice(1).some(([cx,cz],i)=>{
 const [ax,az]=points[i],dx=cx-ax,dz=cz-az,len=Math.hypot(dx,dz);
 return len>0&&nearSeg({ax,az,cx,cz,dx,dz,len,x0:Math.min(ax,cx),x1:Math.max(ax,cx),z0:Math.min(az,cz),z1:Math.max(az,cz)},x,z,width*.5+pad);
}));
export const isMainRoad=(x,z,pad=0,exclude=null)=>(exclude!=='roundabout'&&Math.abs(Math.hypot(x-ROUNDABOUT.x,z-ROUNDABOUT.z)-ROUNDABOUT.r)<=ROUNDABOUT.width*.5+pad)||
 ROAD_SEGMENTS.some(s=>s.id!==exclude&&nearSeg(s,x,z,s.width/2+pad));
export const DRIVE_RECTS=[
 rect(20.9,31.1,119.2,128.0), // Fernwater trailhead turnout
 rect(-12,5,33.4,41.5), // West Quarter pull-out, off the active traffic lanes.
 rect(-69,-63,29.5,38),rect(-46,-41,29,40),rect(-21,-17,29,41),rect(-5,-1,58,64),
];
export const isDriveway=(x,z,pad=0)=>DRIVE_RECTS.some(r=>contains(r,x,z,pad));
export const onAirfield=(x,z,pad=0)=>Math.hypot(x-AIR_PAD.x,z-AIR_PAD.z)<AIR_PAD.radius+pad||contains(AIR_ACCESS_RECT,x,z,pad);
export const onPavement=(x,z)=>isMainRoad(x,z)||isDriveway(x,z)||onAirfield(x,z);
export const DISTRICTS=['West Quarter','Downtown','Market Street','Airfield','Eastbank'];
const homes=[
 ['Sunroom House','split',0xe6bd74,0x6a5944,7.7,7.0,-67,43,Math.PI],
 ['Timber Chalet','chalet',0xb88959,0x674939,7.5,7.1,-44,45,Math.PI],
 ['Maple House','narrow',0xa87859,0x56392e,6.4,6.3,-19,46,Math.PI],
 ['Terrace House','terrace',0xcfad7d,0xf1ddbd,8.2,7.0,-3,52,0],
];
export const LOTS=homes.map(([name,style,wall,roof,w,d,x,z,yaw],i)=>({name,style,wall,roof,w,d,x,z,yaw,band:0,number:i+1}));
const towers=[
 // width, depth, floors, paint, glazing; distinct masses, not a repeated skyline.
 ['Cascade House','cascade',-13,-41,16,13,6,0x748f9b,0x466979],
 ['Meridian Tower','brick',16,-44,11,13,10,0xa57a66,0x617b84],
 ['Northline Offices','slab',44,-47,24,12,7,0xb6b0a1,0x4c6a78],
 ['Glassworks','glass',77,-40,13,12,7,0x678982,0x577983],
 ['Civic Exchange','civic',37,-7.5,16,11,5,0xd8c2a2,0x63808a],
 ['Library Annex','library',-59,12,17,12,3,0xc6ae91,0x6d8690],
 ['Foundry Depot','depot',-77,-8,16,11,3,0xa08c75,0x657679],
 ['Dawn Bakery','bakery',28,34,12,11,4,0xd49791,0x617f8f],
 ['Mile Zero Burger','burger',46,37,12,12,5,0xc78855,0x4e7080],
 ['Threadline Terrace','balcony',64,37,12,12,4,0x679389,0x5a7382],
 ['Flux Blasters','market',81,32,12,12,3,0xe1c092,0x63828c],
 ['Depot Café','cafe',27,47,9,8,2,0xbe9a6e,0x6c848e],
 ['Juniper Flats','juniper',-36,13,8.0,7.0,4,0x9b6d57,0x637b88],
 ['Garden House','garden',2,-36.5,9.0,9.5,4,0xb5a489,0x608388],
 ['Parkside Foundry','studio',27.5,-35,7.5,8.0,3,0x997d67,0x66868f],
 ['North Arcade','arcade',-28,-40,9,10,5,0xb29981,0x638389],
 ['Civic Hotel','hotel',51.1,1,7.0,7.0,6,0xb8a689,0x507280],
 ['Eastbank Studios','east-studios',118.5,-12.4,8.2,10,4,0xa59681,0x68828d],
 ['Canopy Court','canopy',122,3.7,8.8,8.5,3,0x7a927f,0x4f7177],
 ['Exchange Pavilion','pavilion',122.0,38.5,8.0,5.0,2,0xbfa687,0x547c81],
];
export const CITY_BUILDINGS=towers.map(([name,style,x,z,w,d,floors,wall,glass],i)=>({name,style,x,z,w,d,floors,wall,glass,yaw:i<7||i>=12?0:Math.PI,
 height:2.3+floors*2.35}));
export const CITY_PARK=Object.freeze({
 name:'Juniper Park',x:10,z:5,
 points:[[1,-.1],[18,-.2],[22,4],[23,10],[19,13.5],[10,13.8],[4,10.9],[.8,7],[.2,2.6]],
 paths:[[[.15,3.6],[5.4,3.6],[9,3.8],[13.5,4],[18.3,4.6],[23.8,5.6]],
  [[9.1,-1.7],[9,3.8],[10.1,8.2],[13.1,11.1],[15.0,15.4]],
  [[5.4,3.6],[5.9,7.1],[10.1,8.2],[15.5,8.8],[18.3,4.6]]]
});
export const PARKS=[
 {name:'Bend Park',points:[[69,-14],[90,-14],[96,-5],[87,4],[76,8],[70,1]],x:82,z:-3},
 {name:'The Green',points:[[-90,-2],[-70,-1],[-70,13],[-78,21],[-88,16]],x:-80,z:10},
 {name:'Courtyard Green',points:[[-37,43],[-25,39],[-11,40],[-10,49],[-24,56],[-37,54]],x:-24,z:48},
 CITY_PARK,
];
export const pointOnLot=(lot,u,v)=>[lot.x+Math.cos(lot.yaw)*u+Math.sin(lot.yaw)*v,lot.z-Math.sin(lot.yaw)*u+Math.cos(lot.yaw)*v];
export const BUILDING_RECTS=[...LOTS,...CITY_BUILDINGS].map(lot=>({x0:lot.x-lot.w/2,x1:lot.x+lot.w/2,z0:lot.z-lot.d/2,z1:lot.z+lot.d/2,height:lot.height||8}));
export const hitsBuilding=(x,z)=>BUILDING_RECTS.some(r=>contains(r,x,z,1.12));
export function buildingFlightFloor(x,z){
 let h=0;
 for(const b of BUILDING_RECTS){
  const dx=Math.max(b.x0-x,0,x-b.x1),dz=Math.max(b.z0-z,0,z-b.z1);
  if(dx>23||dz>23)continue;
  const d=Math.hypot(dx,dz),t=Math.max(0,Math.min(1,(23-d)/17));
  h=Math.max(h,(b.height+4)*t*t*(3-2*t));
 }
 return h;
}
export function districtAt(x,z){
 if(atLake(x,z)||onLakeDock(x,z)||atReserve(x,z)&&x>26&&z>96)return FERNWATER.name;
 if(atReserve(x,z))return CEDARWOOD.name;
 if(onAirfield(x,z,9))return DISTRICTS[3];
 if(x>112&&z>-40&&z<39)return DISTRICTS[4];
 if(atCityPark(x,z))return CITY_PARK.name;
 if(x>-28&&z<-7)return DISTRICTS[1];
 if(x>15&&z>=-7)return DISTRICTS[2];
 return DISTRICTS[0];
}

export function atCityPark(x,z){
 let inside=false;const p=CITY_PARK.points;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[c,d]=p[j];
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
 }
 return inside;
}
export const CITY_PARK_PATHS=CITY_PARK.paths.map((points,i)=>({id:'park-path-'+i,width:i===0?2.03:1.55,points:soften(points,false,1.6)}));
export const onCityParkPath=(x,z)=>CITY_PARK_PATHS.some(({points,width})=>points.slice(1).some(([cx,cz],i)=>{
 const [ax,az]=points[i],dx=cx-ax,dz=cz-az,len=Math.hypot(dx,dz);
 return len>0&&nearSeg({ax,az,cx,cz,dx,dz,len,x0:Math.min(ax,cx),x1:Math.max(ax,cx),z0:Math.min(az,cz),z1:Math.max(az,cz)},x,z,width*.5);
}));
