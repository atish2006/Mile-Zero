import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCityMap,CITY_FRAME,RESERVE_FRAME,CITY_MARKERS,mapFrame} from '../dist/city-map.mjs';
import {MAP_BOUNDS,ROADS,STOP_LOCATIONS} from '../dist/world-layout.mjs';

const doc={createElementNS:(ns,tag)=>element(tag)};
function element(tag){
 return {tag,children:[],attributes:{},ownerDocument:doc,
  setAttribute(name,value){this.attributes[name]=String(value);},
  append(child){this.children.push(child);},replaceChildren(){this.children=[];}};
}
function flatten(el){return [el,...el.children.flatMap(flatten)];}
const stops=Object.entries(STOP_LOCATIONS).map(([name,p])=>({...p,name,tone:'#fff'}));
test('minimap crops unused margins, preserves the downtown crop and uses a separate reserve framing',()=>{
 for(const r of ROADS.filter(r=>r.id!=='fernwater-drive'))for(const [x,z] of r.points)
  assert.ok(x>=CITY_FRAME.x&&x<CITY_FRAME.x+CITY_FRAME.w&&z>=CITY_FRAME.z&&z<CITY_FRAME.z+CITY_FRAME.h);
 assert.ok(CITY_FRAME.w<MAP_BOUNDS.x*2&&CITY_FRAME.h<MAP_BOUNDS.z*2);
 for(const {key,x,z} of CITY_MARKERS)assert.equal(mapFrame(x,z),['L','T','D'].includes(key)?RESERVE_FRAME:CITY_FRAME);
});
test('both map sizes share streets and exact player position, with labels on the detailed map',()=>{
 const mini=element('svg'),full=element('svg');
 const updateMini=makeCityMap(mini,stops),updateFull=makeCityMap(full,stops,{detailed:true});
 const byRoad=el=>flatten(el).filter(e=>e.tag==='polyline'&&e.attributes['stroke-width']>2).map(e=>e.attributes);
 assert.deepEqual(byRoad(mini),byRoad(full));
 assert.ok(flatten(full).some(e=>e.textContent==='EASTBANK'));
 assert.ok(flatten(full).some(e=>e.textContent==='FERNWATER LAKE'));
 assert.ok(flatten(full).some(e=>e.textContent==='CEDARWOOD FOREST'));
 assert.ok(!flatten(mini).some(e=>e.textContent==='EASTBANK'));
 for(const fn of [updateMini,updateFull])fn(132,19);
 for(const el of [mini,full]){
  const pin=flatten(el).find(e=>Object.hasOwn(e.attributes,'data-map-player'));
  assert.equal(pin.attributes.transform,'translate(132 19)');
 }
 updateFull(-MAP_BOUNDS.x,MAP_BOUNDS.z);
 assert.notEqual(full.attributes.viewBox,mini.attributes.viewBox);
 const frame=mapFrame(-MAP_BOUNDS.x,MAP_BOUNDS.z);
 assert.ok(frame.x<-MAP_BOUNDS.x&&frame.z+frame.h>MAP_BOUNDS.z);
});
