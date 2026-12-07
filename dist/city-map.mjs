import {AIR_PAD,AIR_ACCESS_RECT,CITY_BUILDINGS,CITY_PARK,DRIVE_RECTS,EASTBANK_ANCHOR,LOTS,
 MAP_BOUNDS,PARKS,ROADS,ROUNDABOUT,FERNWATER,CEDARWOOD,LAKE_DOCK,RESERVE_TRAILS} from './world-layout.mjs';

import {BOAT_BERTH} from './fernwater-boat.mjs';

const NS='http://www.w3.org/2000/svg';
export const CITY_FRAME=Object.freeze({x:-115,z:-84,w:264,h:163});
export const RESERVE_FRAME=Object.freeze({x:-49,z:54,w:198,h:138});
export const FULL_FRAME=Object.freeze({x:-MAP_BOUNDS.x-6,z:MAP_BOUNDS.minZ-6,w:MAP_BOUNDS.x*2+12,h:MAP_BOUNDS.z-MAP_BOUNDS.minZ+12});
const TOUR_FRAME=Object.freeze({x:-114,z:-90,w:263,h:282});
const inCityFrame=(x,z)=>x>CITY_FRAME.x+5&&x<CITY_FRAME.x+CITY_FRAME.w-5&&z>CITY_FRAME.z+5&&z<CITY_FRAME.z+CITY_FRAME.h-5;
export const mapFrame=(x,z)=>z>=74&&x>=-46&&x<145&&z<187?RESERVE_FRAME:inCityFrame(x,z)?CITY_FRAME:FULL_FRAME;
const css='#182b32';
const round=n=>Number(n.toFixed(2));
const pts=arr=>arr.map(([x,z])=>round(x)+','+round(z)).join(' ');
const burger=CITY_BUILDINGS.find(b=>b.style==='burger'),cloth=CITY_BUILDINGS.find(b=>b.style==='balcony'),flux=CITY_BUILDINGS.find(b=>b.style==='market');
export const CITY_MARKERS=Object.freeze([
 {key:'H',name:'Airfield',x:AIR_PAD.x,z:AIR_PAD.z,color:'#efc47d'},
 {key:'P',name:'Juniper Park',x:CITY_PARK.x,z:CITY_PARK.z,color:'#c8df9a'},
 {key:'B',name:'Mile Zero Burger',x:burger.x,z:burger.z-4.3,color:'#f3ac8e'},
 {key:'C',name:'Threadline',x:cloth.x,z:cloth.z-4.3,color:'#a9e2d4'},
 {key:'X',name:'Flux Blasters',x:flux.x,z:flux.z-4.3,color:'#cab8ff'},
 {key:'E',name:'Eastbank',...EASTBANK_ANCHOR,color:'#b9d5e5'},
 {key:'T',name:'Cedarwood Forest',x:CEDARWOOD.x,z:CEDARWOOD.z,color:'#b4d680'},
 {key:'L',name:'Fernwater Lake',x:FERNWATER.x,z:FERNWATER.z,color:'#9fdfec'},
 {key:'D',name:'Fernwater Dock',x:BOAT_BERTH.x,z:BOAT_BERTH.z,color:'#efc47d'}
].map(Object.freeze));

export function makeCityMap(svg,stops,{detailed=false}={}){
 const doc=svg.ownerDocument;
 function add(tag,attr,parent=svg){
  const el=doc.createElementNS(NS,tag);
  for(const [name,value] of Object.entries(attr))el.setAttribute(name,value);
  parent.append(el);return el;
 }
 svg.replaceChildren();
 let latestFrame;
 function frame(x,z){
  const f=detailed?(x<-110||x>144||z<-78?FULL_FRAME:TOUR_FRAME):mapFrame(x,z);
  if(f!==latestFrame){svg.setAttribute('viewBox',f.x+' '+f.z+' '+f.w+' '+f.h);latestFrame=f;}
 }
 frame(1,36.8);
 const road=(w,color)=>({fill:'none',stroke:color,'stroke-width':w,'stroke-linejoin':'round','stroke-linecap':'round'});
 // Draw actual pavement and lots from the same coordinates as the 3D city.
 for(const {points:park} of PARKS)add('polygon',{points:pts(park),fill:'#607b56',stroke:'#88a76c','stroke-width':.6});
 for(const r of DRIVE_RECTS)add('rect',{x:r.x0,y:r.z0,width:r.x1-r.x0,height:r.z1-r.z0,rx:.6,fill:'#445963'});
 add('polygon',{points:pts(CEDARWOOD.points),fill:'#526c48',stroke:'#769260','stroke-width':.72});
 add('polygon',{points:pts(FERNWATER.shore),fill:'#468c94',stroke:'#a7cbb3','stroke-width':.92});
 for(const t of RESERVE_TRAILS)add('polyline',{points:pts(t.points),...road(1.25,'#bbba83')});
 add('rect',{x:LAKE_DOCK.x0,y:LAKE_DOCK.z0,width:LAKE_DOCK.x1-LAKE_DOCK.x0,height:LAKE_DOCK.z1-LAKE_DOCK.z0,fill:'#d4ad7e'});
 const roads=add('g',{});
 for(const r of ROADS)add('polyline',{points:pts(r.points),...road(r.width+1.2,'#354a55')},roads);
 add('circle',{cx:ROUNDABOUT.x,cy:ROUNDABOUT.z,r:ROUNDABOUT.r,...road(ROUNDABOUT.width+1.2,'#354a55')},roads);
 for(const r of ROADS){
  const major=['city-belt','market','market-link'].includes(r.id);
  add('polyline',{points:pts(r.points),...road(r.width,major?'#718690':r.id.startsWith('eastbank')?'#7b9299':r.id==='fernwater-drive'?'#a8ab90':'#607681')},roads);
 }
 add('circle',{cx:ROUNDABOUT.x,cy:ROUNDABOUT.z,r:ROUNDABOUT.r,...road(ROUNDABOUT.width,'#607681')},roads);
 if(detailed)for(const r of ROADS.filter(r=>['city-belt','market','eastbank'].includes(r.id))){
  add('polyline',{points:pts(r.points),...road(.54,'#b3c1bf'),'stroke-dasharray':'2.2 3.2',opacity:.65},roads);
 }
 for(const b of [...LOTS,...CITY_BUILDINGS]){
  add('rect',{x:b.x-b.w/2,y:b.z-b.d/2,width:b.w,height:b.d,rx:.7,
   fill:b.floors>5?'#b7c3b7':b.floors?'#bfa78b':'#93816e',stroke:css,'stroke-width':.65});
 }
 add('line',{x1:AIR_PAD.x,y1:AIR_PAD.z,x2:AIR_PAD.x,y2:AIR_ACCESS_RECT.z1,...road(5,'#8e8871')});
 add('circle',{cx:AIR_PAD.x,cy:AIR_PAD.z,r:AIR_PAD.radius,fill:'#62594a',stroke:'#a49570','stroke-width':.7});
 for(const stop of stops){
  const m=add('circle',{cx:stop.x,cy:stop.z,r:2.45,fill:stop.tone,stroke:css,'stroke-width':.88});
  add('title',{},m).textContent=stop.name;
 }
 const caption=(name,x,z,size,color='#f1f3e9',anchor='middle')=>{
  const t=add('text',{x,y:z,'text-anchor':anchor,'font-size':size,'font-weight':750,
   fill:color,stroke:'#182d34','stroke-width':1.9,'stroke-linejoin':'round','paint-order':'stroke',
   'font-family':'system-ui, sans-serif'});
  t.textContent=name;return t;
 };
 if(detailed){
  caption('WEST QUARTER',-63,7,6.1,'#e9e1cf');
  caption('DOWNTOWN',19,-42,6.6,'#eef2e5');
  caption('MARKET STREET',59,50.3,6.2,'#e9e1cf');
  caption('AIRFIELD',-67,-79,5.6);
  caption('JUNIPER PARK',10,-3.6,5.3);
  caption('EASTBANK',120,-4,5.7);
  caption('CEDARWOOD FOREST',-5,114,5.8,'#dfedb6');
  caption('FERNWATER LAKE',75,139,6.1,'#d6f4ec');
  caption('N',137,-62,6.4,'#b8d5dc');
  add('path',{d:'M137 -58 l-2.2 7 2.2 -1.2 2.2 1.2z',fill:'#b8d5dc'});
 }
 for(const spot of CITY_MARKERS){
  const g=add('g',{transform:'translate('+spot.x+' '+spot.z+')'});
  add('title',{},g).textContent=spot.name;
  add('circle',{cx:0,cy:0,r:detailed?5.0:5.8,fill:spot.color,stroke:css,'stroke-width':1.12},g);
  add('text',{x:0,y:detailed?2.25:2.55,'text-anchor':'middle','font-size':detailed?6.35:7.3,
   'font-family':'system-ui, sans-serif','font-weight':900,fill:'#172832'},g).textContent=spot.key;
 }
 const pin=add('g',{'data-map-player':'',transform:'translate(1 36.8)'});
 add('title',{},pin).textContent='You are here';
 add('circle',{cx:0,cy:0,r:6.9,fill:'#74d6be',opacity:.33},pin);
 add('circle',{cx:0,cy:0,r:3.45,fill:'#ffffff',stroke:'#182b32','stroke-width':1.24},pin);
 if(detailed)add('text',{x:6.7,y:2.25,fill:'#fff7dd',stroke:css,'stroke-width':1.7,
  'paint-order':'stroke','font-size':5.45,'font-weight':800,'font-family':'system-ui, sans-serif'},pin).textContent='YOU';
 let lastX=1,lastZ=36.8;
 return (x,z)=>{
  if(!Number.isFinite(x)||!Number.isFinite(z))return;
  frame(x,z);x=round(x);z=round(z);
  if(lastX===x&&lastZ===z)return;
  lastX=x;lastZ=z;pin.setAttribute('transform','translate('+x+' '+z+')');
 };
}
