import {spawnWorkboat,castOff,returnToDock,stepWorkboat} from './workboat-drive.mjs';
import {atBoardingSpot,boatMode,boatAction,stepBoat,BOAT_LANDING} from './boat-boarding.mjs';
import {makeCityMap,CITY_MARKERS} from './city-map.mjs';
import {BLASTERS,blasterById} from './blaster-stock.mjs';
import {openEconomy,money} from './economy.mjs';
import {buildClothingShop} from './clothing-interior.mjs';
import {clothPoint,CLOTH_DOOR,clothPrompt,useCloth,clothWalkable} from './clothing-shop.mjs';
import {BLASTER_DOOR,blasterPoint,blasterPrompt,useBlaster,blasterWalkable,mountBlasterShop,buildBlasterInterior,makeFluxProp} from './blaster-shop.mjs';
import {buildWardrobe} from './wardrobe.mjs';
import {SHOP_DOOR,shopPoint,insideWalkable,dinerPrompt,useDiner,stepDiner,mealPose} from './burger-shop.mjs';
import {buildDiner} from './burger-interior.mjs';
import {PARK_START,nearestBench,useBench,stepBench,parkObstacle,benchPoint} from './park.mjs';
import {addClouds} from './clouds.mjs';
import {buildHelicopter,buildHelipad} from './helicopter.mjs';
import {LAND_RANGE,spawnHelicopter,heliDoor,useHelicopter,helicopterObstacle,settled,stepHelicopter,padDistance,requestLanding} from './flight.mjs';
import {makeStreetDriver} from './street-driver.mjs';
import {spawnAvatar,stepAvatar,useVehicle,entryDoor,canStand} from './avatar-control.mjs';
import {reserveObstacle,DOCK_HEIGHT} from './reserve.mjs';
import {addNeighborhood} from './neighborhood.mjs';
import {AIR_PAD,districtAt,LOTS,CITY_BUILDINGS,STOP_LOCATIONS,onPavement,onCityParkPath,atCityPark,RESERVE_START,RESERVE_CAR,onLakeDock,onReserveTrail,atReserve} from './world-layout.mjs';
import {makeGallardo,GALLARDO} from './gallardo.mjs';
import {resetVehicle, stepVehicle} from './handling.mjs';
import {canvasRenderer} from './canvas-renderer.js';
import {initTraffic,stepTraffic,trafficPoint,vehicleOverlap,PARKED_CARS} from './traffic.mjs';
import {buildTrafficScene} from './traffic-models.mjs';
import {createCityAudio} from './city-audio.mjs';
import {initPedestrians,stepPedestrians,crossingTraffic,hasPedestrian,pedSurface} from './pedestrians.mjs';
import {buildPedestrians} from './pedestrian-models.mjs';
const $=id=>document.getElementById(id);
const closet=$('wardrobe'),cityMap=$('city-map-dialog'),blasterDialog=$('blaster-shop'),rangeDialog=$('flux-range');
const busy=()=>panel.open||closet.open||cityMap.open||blasterDialog.open||rangeDialog.open;
let storage=null;try{storage=window.localStorage;}catch{}
const economy=openEconomy(storage);
const updateCash=()=>$('game-cash').textContent=money(economy.wallet.cash);
updateCash();
const audio=createCityAudio($('sound'));
const stops=[
 {name:'About', label:'01 / THE START', ...STOP_LOCATIONS.about,tone:'#fa9367', heading:'The starting line', body:'I’m Atish Raj. Mile Zero turns a software engineering portfolio into a city you can explore on foot, by car, or by helicopter.',note:'Draft: Add your real bio, interests, and what you’re currently learning.'},
 {name:'Projects',label:'02 / MERIDIAN TOWER',...STOP_LOCATIONS.projects,tone:'#8de0cd',heading:'Projects at Meridian Tower',body:'Featured build: Mile Zero, a browser-based 3D portfolio with driving controls, a connected city, a playable character, car and helicopter controls, and Quick View for visitors short on time.',note:'Draft: Add your strongest projects, your contribution, and links to the code or demos.'},
 {name:'Contact',label:'03 / MARKET STREET',...STOP_LOCATIONS.contact,tone:'#ffd477',heading:'Where to next?',body:'This stop is reserved for links to Atish’s professional profiles and preferred contact method.',note:'Draft: Add your GitHub, LinkedIn, or a public contact address before sharing.'}
];
const smallPin=makeCityMap($('route-map'),stops),largePin=makeCityMap($('city-map-full'),stops,{detailed:true});
const movePin=(x,z)=>{smallPin(x,z);largePin(x,z);};
for(const {key,name,color} of CITY_MARKERS){
 const item=document.createElement('li'),icon=document.createElement('b');
 icon.textContent=key;icon.style.setProperty('--marker',color);item.append(icon,name);$('city-map-legend').append(item);
}
const seen=new Set(), held=new Set(); let started=false, active=0, nearby=-1, view='cockpit', mode='foot', vehicleAction=()=>{}, landAction=()=>{};
const panel=$('panel'), buttons=[];
function toggleMap(){
 if(cityMap.open){cityMap.close();return;}
 if(busy())return;
 held.clear();cityMap.showModal();$('close-city-map').focus();
}
$('expand-city-map').onclick=toggleMap;
$('close-city-map').onclick=()=>cityMap.close();
cityMap.addEventListener('close',()=>held.clear());
cityMap.addEventListener('click',e=>{if(e.target===cityMap)cityMap.close();});
function show(index,visit=false){
 if(!panel.open)panel.showModal();
 held.clear();active=index; const s=stops[index], article=$('details');
 article.replaceChildren(...[['p',s.label,'eyebrow'],['h2',s.heading],['p',s.body],['p',s.note]].map(([tag,value,cls])=>{const el=document.createElement(tag);el.textContent=value;if(cls)el.className=cls;return el}));
 for (const [i,t] of [...$('tabs').children].entries()) t.setAttribute('aria-pressed',String(i===index));
 if(visit){seen.add(index);buttons[index].classList.add('visited');$('progress').textContent=seen.size+' / 3 explored';}
}
for(const [i,s] of stops.entries()){
 const b=document.createElement('button'), dot=document.createElement('span');dot.className='dot';dot.style.setProperty('--dot',s.tone);b.append(dot,s.name);b.onclick=()=>show(i);$('stops').append(b);buttons.push(b);
 const tab=document.createElement('button');tab.textContent=s.name;tab.onclick=()=>show(i);$('tabs').append(tab);
}
$('quick').onclick=()=>show(active); $('close').onclick=()=>panel.close();panel.addEventListener('click',e=>{if(e.target===panel)panel.close()});panel.addEventListener('close',()=>held.clear());
function syncView(){
 const cockpit=started&&mode==='driving'&&view==='cockpit';
 $('game').classList.toggle('cockpit-view',cockpit);
 $('cockpit').hidden=!cockpit;
 $('camera').hidden=!started||mode!=='driving';
 $('camera').textContent=cockpit?'Camera: Cockpit':'Camera: Chase';
 $('camera').setAttribute('aria-label',cockpit?'Camera: Cockpit. Switch to chase view':'Camera: Chase. Switch to cockpit view');
}
function switchView(){
 if(!started||busy()||mode!=='driving')return;
 view=view==='cockpit'?'chase':'cockpit';syncView();
}
$('camera').onclick=switchView; $('car-action').onclick=()=>vehicleAction(); $('land-assist').onclick=()=>landAction();
const keymap={w:'ArrowUp',s:'ArrowDown',a:'ArrowLeft',d:'ArrowRight'};
function key(e){return keymap[e.key.toLowerCase()]||e.key;}
addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.key.toLowerCase()==='g'&&!e.repeat){toggleMap();return;}if(e.key.toLowerCase()==='m'&&!e.repeat&&!busy()){audio.toggle();return;}if(!started||busy())return;const k=key(e);if(k.startsWith('Arrow')&&!e.target.closest?.('dialog')){e.preventDefault();held.add(k);}if(e.key.toLowerCase()==='e'&&nearby!==-1&&(mode==='foot'||mode==='driving'))show(nearby,true);if(e.key.toLowerCase()==='f'&&!e.repeat)vehicleAction();if(e.key==='Shift')held.add('Shift');if(mode==='flying'&&e.code==='Space'){e.preventDefault();held.add('ascend');}if(e.key.toLowerCase()==='l'&&!e.repeat)landAction();if(e.key.toLowerCase()==='c'&&!e.repeat)switchView();if(e.key.toLowerCase()==='r')$('reset').click();});
addEventListener('keyup',e=>{held.delete(key(e));if(e.code==='Space')held.delete('ascend');});addEventListener('blur',()=>held.clear());
for(const b of document.querySelectorAll('button[data-key]')){const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(k);});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>held.delete(k));}
document.addEventListener('visibilitychange',()=>{held.clear();audio.hidden(document.hidden);});
try { const T=await import('./vendor/three.module.min.js');setup(T); }
catch(err){console.error(err);$('drive').disabled=$('start-airfield').disabled=$('start-park').disabled=$('start-burger').disabled=$('start-cloth').disabled=$('start-blaster').disabled=$('start-reserve').disabled=true;$('fallback').hidden=false;}
function setup(T){
 const host=$('world'),probe=document.createElement('canvas');const gl=probe.getContext('webgl2',{antialias:true});const r=gl?new T.WebGLRenderer({antialias:true,canvas:probe,context:gl}):canvasRenderer(T);r.setPixelRatio(Math.min(devicePixelRatio,1.6));r.outputColorSpace=T.SRGBColorSpace;host.append(r.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0x9ebbb5);scene.fog=new T.FogExp2(0xa9beb0,.0075);
 const diner=buildDiner(T),clothing=buildClothingShop(T),blasterInterior=buildBlasterInterior(T);
 const c=new T.PerspectiveCamera(54,1,.1,420);
 scene.add(new T.HemisphereLight(0xffeed8,0x637d8a,2.3));const sun=new T.DirectionalLight(0xffdeb3,2.2);sun.position.set(-40,42,20);scene.add(sun);
 const mats=new Map();
 function mesh(g,color,x,y,z,parent=scene){if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.8}));const m=new T.Mesh(g,mats.get(color));m.position.set(x,y,z);parent.add(m);return m;}
 function box(w,h,d,x,y,z,color,parent){return mesh(new T.BoxGeometry(w,h,d),color,x,y,z,parent);}
 function disc(radius,x,y,z,color,parent){const m=mesh(new T.CircleGeometry(radius,36),color,x,y,z,parent);m.rotation.x=-Math.PI/2;return m;}
 box(340,.32,363,0,-.16,33,0x929985);
 const {updateLake,workboatDeck}=addNeighborhood(T,scene);
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const updateClouds=addClouds(T,scene,matchMedia('(prefers-reduced-motion: reduce)').matches);
 const skyClock=performance.now();
 const apron=buildHelipad(T,scene);
 let seed=906;const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 for(let i=0;i<13;i++){const x=-155+i*24,z=-133-random()*24,h=8+random()*20;mesh(new T.ConeGeometry(9+random()*15,h,5),i%2?0x7b968c:0x8ea395,x,h*.38,z);}
 function sign(s,index){
  const a=s.signX,b=s.signZ;
  box(6,.18,5,a,.095,b,0x526462);box(6.4,.06,5.4,a,.061,b,s.tone);
  const mat=new T.MeshBasicMaterial({color:s.tone});const pillar=new T.Mesh(new T.CylinderGeometry(.1,.17,3,8),mat);pillar.position.set(a,1.5,b);scene.add(pillar);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=152;const ctx=canvas.getContext('2d');ctx.fillStyle='#182a33';ctx.fillRect(0,0,512,152);ctx.fillStyle=s.tone;ctx.fillRect(0,0,13,152);ctx.font='700 34px system-ui';ctx.fillText('STOP 0'+(index+1),34,57);ctx.fillStyle='#fff5e9';ctx.font='800 52px system-ui';ctx.fillText(s.name.toUpperCase(),32,117);
  const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map:tx}));sprite.scale.set(5.2,1.54,1);sprite.position.set(a,4.3,b);scene.add(sprite);
  const hoop=mesh(new T.RingGeometry(2.5,2.64,38),s.tone,s.x,.085,s.z);hoop.rotation.x=-Math.PI/2;
 }
 stops.forEach(sign);
 const shadow=disc(1,0,.047,0,0x263741);shadow.scale.set(GALLARDO.width*.53,GALLARDO.length*.51,1);
 const {car,frontWheels,spinners}=makeGallardo(T);scene.add(car);
 const {root:actor,pose,resetStride,dress}=makeStreetDriver(T);scene.add(actor);
 const carried=BLASTERS.map(item=>{
  const prop=makeFluxProp(T,item);prop.position.set(.04,-.33,.006);prop.scale.setScalar(.43);prop.rotation.z=-1.28;
  prop.visible=false;actor.getObjectByName('Right elbow').add(prop);return [item.id,prop];
 });
 const applyWallet=()=>{updateCash();dress(economy.wallet.equipped);};
 const wardrobe=buildWardrobe(T,economy,applyWallet),blasters=mountBlasterShop(economy,updateCash);
 blasters.dialog.addEventListener('close',()=>held.clear());
 blasters.range.addEventListener('close',()=>{held.clear();$('practice-store').focus();});
 $('practice-store').onclick=()=>{if(started&&!busy()&&player.inBlaster){held.clear();blasters.startRange();}};
 applyWallet();wardrobe.dialog.addEventListener('close',()=>held.clear());
 const heli=buildHelicopter(T,scene);
 const heliShadow=disc(1.6,0,.041,0,0x2a3e42);heliShadow.scale.set(1,2.15,1);
 let aircraft=spawnHelicopter(),workboat=spawnWorkboat(),rotorRate=0;
 const actorShadow=disc(.37,0,.052,0,0x3a493f);actorShadow.scale.set(1,.65,1);
 let vehicle=resetVehicle(),player=spawnAvatar(vehicle),prev=performance.now(),cameraYaw=vehicle.yaw;
 const cam=new T.Vector3(12,15,52);
 let traffic=initTraffic(),crowd=initPedestrians();
 const cityTraffic=buildTrafficScene(T,scene,traffic);
 const cityPeople=buildPedestrians(T,scene,crowd);
 const trafficWalk=(x,z)=>reserveObstacle(x,z)||parkObstacle(x,z,.23)||PARKED_CARS.some(a=>trafficPoint(a,x,z,.27))||traffic.cars.some(a=>trafficPoint(a,x,z,.35))||hasPedestrian(crowd,x,z);
 const trafficStop=(x,z,yaw)=>{
  const body={x,z,yaw,w:GALLARDO.width,l:GALLARDO.length};
  const parkCollision=[-.84,0,.84].some(u=>[-1.87,0,1.87].some(v=>{
   const c=Math.cos(yaw),s=Math.sin(yaw);const a=x+u*c+v*s,b=z-u*s+v*c;return reserveObstacle(a,b,.20)||parkObstacle(a,b,.30);
  }));
  return parkCollision||PARKED_CARS.some(a=>vehicleOverlap(body,a,.075))||traffic.cars.some(a=>vehicleOverlap(body,a,.08))||crowd.people.some(p=>trafficPoint(body,p.x,p.z,.34));
 };
 let lastAction='',lastHUDMode='',reason='',reasonUntil=0;
 function reset(){
  vehicle=resetVehicle();aircraft=spawnHelicopter();workboat=spawnWorkboat();player=spawnAvatar(vehicle);traffic=initTraffic();crowd=initPedestrians();mode=player.mode;
  movePin(player.x,player.z);resetStride();audio.reset();cameraYaw=vehicle.yaw;lastView=null;lastHUDMode='';lastLocation='';reason='';
  for(const wheel of spinners){wheel.speedAngle=0;wheel.spin.rotation.x=0;}held.clear();syncView();
 }
 $('reset').onclick=reset;
 function start(where){
  audio.unlock();
  started=true;$('game').classList.add('live');$('welcome').hidden=true;
  $('hud').hidden=$('touch').hidden=$('car-prompt').hidden=false;reset();
  if(where==='reserve'){Object.assign(vehicle,RESERVE_CAR);Object.assign(player,RESERVE_START);movePin(player.x,player.z);}
  if(where==='blaster')Object.assign(player,BLASTER_DOOR,{yaw:0,cameraYaw:0});
  if(where==='cloth')Object.assign(player,CLOTH_DOOR,{yaw:Math.PI,cameraYaw:Math.PI});
  if(where==='burger')Object.assign(player,SHOP_DOOR,{yaw:Math.PI,cameraYaw:Math.PI});
  if(where==='park')Object.assign(player,PARK_START);
  if(where==='air')Object.assign(player,{x:AIR_PAD.x-.74,z:AIR_PAD.z+2.87,yaw:0,cameraYaw:0});
 }
 $('drive').onclick=()=>start();
 $('start-reserve').onclick=()=>start('reserve');
 $('start-airfield').onclick=()=>start('air');
 $('start-park').onclick=()=>start('park');
 $('start-burger').onclick=()=>start('burger');
 $('start-cloth').onclick=()=>start('cloth');
 $('start-blaster').onclick=()=>start('blaster');
 const benchClear=(x,z)=>canStand(vehicle,x,z)&&!trafficWalk(x,z)&&!helicopterObstacle(aircraft,x,z);
 $('cast-off').onclick=()=>{
  if(started&&!busy()&&player.mode==='aboard'&&castOff(workboat)){held.clear();reason='';}
 };
 function preferredDoor() {
  if(player.mode==='foot'&&atBoardingSpot(player))return 'boat';
  const carDoor=entryDoor(player,vehicle,trafficWalk), airDoor=heliDoor(player,aircraft,vehicle);
  if(!airDoor)return carDoor?'car':null;
  if(!carDoor)return 'air';
  return Math.hypot(airDoor.x-player.x,airDoor.z-player.z)<Math.hypot(carDoor.x-player.x,carDoor.z-player.z)?'air':'car';
 }
 function shopAction(use,menu,leave=false){
  const action=use(player,benchClear,leave);
  if(action==='door-blocked'){reason='The door is blocked. Try again in a moment.';reasonUntil=performance.now()+2200;return;}
  if(action==='ignored')return;
  held.clear();reason='';
  if(action==='enter'||action==='exit'){audio.door(false,action==='exit');resetStride();lastView=null;}
  if(action==='browse')menu.open();
 }
 $('leave-store').onclick=()=>{
  if(!started||busy())return;
  if(player.inBlaster)shopAction(useBlaster,blasters,true);
  else if(player.inCloth)shopAction(useCloth,wardrobe,true);
 };
 vehicleAction=()=>{
  if(!started||busy())return;
  if(clothPrompt(player)){shopAction(useCloth,wardrobe);return;}
  if(blasterPrompt(player)){shopAction(useBlaster,blasters);return;}
  if(dinerPrompt(player)){
   const result=useDiner(player,benchClear,economy.spend);
   if(result==='order')updateCash();
   if(result==='door-blocked'){reason='The door is blocked. Try again in a moment.';reasonUntil=performance.now()+2200;}
   else if(result==='not-enough-cash'){reason='Not enough game cash for a burger.';reasonUntil=performance.now()+2400;}
   else if(result!=='ignored'){
    held.clear();reason='';
    if(result==='enter'||result==='exit'){audio.door(false,result==='exit');resetStride();lastView=null;}
   }
   return;
  }
  const door=preferredDoor();
  if(player.mode==='aboard'&&workboat.phase!=='moored'){
   if(workboat.phase==='free')dockWorkboat();
   return;
  }
  if(boatMode(player.mode)||door==='boat'){
   const result=boatAction(player,benchClear);
   if(result==='dock-blocked'){reason='The dock is blocked. Try again in a moment.';reasonUntil=performance.now()+2300;}
   else if(result!=='ignored'){held.clear();reason='';resetStride();}
   return;
  }
  const bench=player.mode==='seated'||(!door&&nearestBench(player,benchClear));
  const status=bench?useBench(player,benchClear):player.mode==='flying'||door==='air'?useHelicopter(player,aircraft,vehicle):useVehicle(player,vehicle,trafficWalk);
  if(status==='sitting'||status==='standing'){held.clear();reason='';}
  if(status==='boarding'||status==='leaving'){audio.door(player.transition?.vehicle==='helicopter',status==='leaving');held.clear();reason='';}
  const messages={moving:'Stop the car before getting out.',airborne:'Land on the helipad before getting out.',
   'bench-blocked':'There is someone in front of the bench.',blocked:'Both sides are blocked. Move into the open.','too-far':'Walk closer to a vehicle door.'};
  if(messages[status]){reason=messages[status];reasonUntil=performance.now()+2300;}
 };
 function dockWorkboat(){
  if(workboat.phase!=='free')return;
  if(returnToDock(workboat)){held.clear();reason='';}
  else {reason='Move into clear water and try docking again.';reasonUntil=performance.now()+2900;}
 }
 landAction=()=>{
  if(!started||busy())return;
  if(player.mode==='aboard'){dockWorkboat();return;}
  if(player.mode!=='flying')return;
  const state=requestLanding(aircraft);held.clear();
  if(state==='too-far'){reason='Fly closer to the H marker for landing assist.';reasonUntil=performance.now()+2500;}
 };
 function vehicleHUD(now){
  const aboard=mode==='aboard',transfer=boatMode(mode)&&!aboard;
  const moored=workboat.phase==='moored',freeBoat=workboat.phase==='free';
  $('cast-off').hidden=!(aboard&&moored);
  const locked=mode==='boarding'||mode==='leaving'||transfer, inCar=mode==='driving', inHeli=mode==='flying';
  const benchLocked=mode==='sitting'||mode==='standing',seated=mode==='seated';
  const close=mode==='foot'?preferredDoor()|| (nearestBench(player,benchClear)?'bench':null):null,d=padDistance(aircraft), airLanded=settled(aircraft);
  const moving=inCar&&Math.abs(vehicle.speed)>1.45;
  const food=clothPrompt(player)||blasterPrompt(player)||dinerPrompt(player);
  $('leave-store').hidden=!(player.inCloth||player.inBlaster);
  const action=food?food.button:aboard?(moored?'Step onto dock [F]':freeBoat?'Dock assist [F]':workboat.phase==='casting'?'Casting off…':'Docking…'):transfer?(mode==='boat-boarding'?'Boarding…':'Stepping off…'):close==='boat'?'Board workboat [F]':seated?'Stand up [F]':benchLocked?(mode==='sitting'?'Sitting down…':'Standing up…'):close==='bench'?'Sit on bench [F]':locked?(mode==='boarding'?'Getting in…':'Getting out…'):inHeli?'Exit helicopter [F]':inCar?'Exit car [F]':close==='air'?'Board helicopter [F]':!close&&onLakeDock(player.x,player.z)?'Workboat [F]':'Enter car [F]';
  const nearPad=Math.hypot(player.x-AIR_PAD.x,player.z-AIR_PAD.z)<12;
  const gear=player.inBlaster?blasterById(economy.wallet.blasterEquipped):null;
  $('practice-store').hidden=!gear;
  const hint=reason&&now<reasonUntil?reason:gear?gear.name+' equipped':food?food.hint:locked?'':aboard?(moored?'Moored':freeBoat?(workboat.blocked?'Shallows · Reverse or turn':Math.round(Math.abs(workboat.speed)*3.6)+' km/h · WASD to steer'):''):close==='boat'?'Fernwater workboat':inHeli?(aircraft.assist?'Landing assist active':airLanded?'Hold Space to take off':aircraft.clearanceLock?'Descend over the H to land':aircraft.autoClimb?'Rising to clear the neighborhood':'WASD to fly · Space up · Shift down'):
   seated?'Juniper Park · Resting':benchLocked?'':inCar?(moving?'Slow down to exit.':'E: Eastbank · H: helipad'):(close==='bench'?'Juniper Park · Bench':close==='air'?'Helicopter · at the door':close==='car'?'Gallardo · at the door':atCityPark(player.x,player.z)?'Walk to the front of a bench':nearPad?'Walk to either helicopter door':onLakeDock(player.x,player.z)?'Follow the dock to the gold stripes':atReserve(player.x,player.z)?'Fernwater Reserve · Follow the trails to the dock':'Walk to a vehicle · H marks the helipad');
  const modeLabel=player.inBlaster?'IN GUN SHOP':player.inCloth?'IN CLOTHING SHOP':player.inShop?(player.meal.elapsed!==null?'EATING':mode==='seated'?'IN BOOTH':'IN BURGER SHOP'):aboard?(moored?'ABOARD':'PILOTING BOAT'):seated?'SEATED':benchLocked?'SWITCHING':inHeli?'PILOTING':inCar?'DRIVING':locked?'SWITCHING':'ON FOOT';
  const disabled=food?['busy','idle'].includes(food.id):locked||benchLocked||(!seated&&!close&&!inCar&&!inHeli&&!aboard)||moving||(inHeli&&!airLanded)||(aboard&&!moored&&!freeBoat);
  const state=[action,hint,modeLabel,disabled].join('|');
  if(lastAction!==state){
   lastAction=state;const button=$('car-action');button.textContent=action;
   button.disabled=disabled;$('car-hint').textContent=hint;$('character-mode').textContent=modeLabel;
  }
  if(inHeli){
   const altitude=String(Math.round(aircraft.y)).padStart(2,'0');
   if($('altitude').textContent!==altitude)$('altitude').textContent=altitude;
   const label=airLanded?'ON PAD':aircraft.assist?'LANDING':'PAD '+Math.round(d)+' M';
   if($('pad-distance').textContent!==label)$('pad-distance').textContent=label;
   const disableLand=d>LAND_RANGE||airLanded||aircraft.assist;
   if($('land-assist').disabled!==disableLand)$('land-assist').disabled=disableLand;
  }
  if(lastHUDMode!==mode){
   lastHUDMode=mode;$('speedometer').hidden=!inCar;$('character-badge').hidden=inCar||inHeli;
   $('flight-readout').hidden=$('flight-controls').hidden=!inHeli;
   $('touch').hidden=transfer;
   for(const b of $('touch').querySelectorAll('button')){
    const idx=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].indexOf(b.dataset.key);
    b.setAttribute('aria-label',(inHeli?['Turn left','Turn right','Fly backward','Fly forward']:
     inCar||aboard?['Steer left','Steer right','Brake or reverse','Accelerate']:['Walk left','Walk right','Walk backward','Walk forward'])[idx]);
   }
   syncView();
  }
 }
 const nearButton=document.createElement('button');nearButton.onclick=()=>{if(nearby!==-1)show(nearby,true);};$('near').append(nearButton);
 const vec=new T.Vector3(),target=new T.Vector3();
 let lastView=null,lastLocation="",nextLocation=0;
 function footfall(side,fore){
  const yaw=player.yaw,lateral=side===0?-.115:.115;
  const x=player.x+Math.sin(yaw)*fore+Math.cos(yaw)*lateral;
  const z=player.z+Math.cos(yaw)*fore-Math.sin(yaw)*lateral;
  audio.foot((player.inShop||player.inCloth||player.inBlaster)?'pave':onLakeDock(x,z)?'pave':onReserveTrail(x,z)?'grass':PARKED_CARS.some(a=>trafficPoint(a,x,z,.39))?'pave':pedSurface(x,z),player.speed,side);
 }
 function resize(){const w=host.clientWidth,h=host.clientHeight;if(w&&h){r.setSize(w,h);c.aspect=w/h;c.updateProjectionMatrix();}}
 addEventListener('resize',resize);resize();
 function frame(now){
  const dt=Math.min(.21,(now-prev)/1000);prev=now;
  const playing=started&&!busy();
  const input={forward:held.has('ArrowUp'),reverse:held.has('ArrowDown'),left:held.has('ArrowLeft'),
    right:held.has('ArrowRight'),run:held.has('Shift'),ascend:held.has('ascend'),descend:held.has('Shift')||held.has('descend')};
  if(playing&&player.mode==='aboard')stepWorkboat(workboat,input,dt);
  updateLake((now-skyClock)*.001,workboat,reducedMotion);
  const deck=boatMode(player.mode)?workboatDeck():null;
  if(playing){
   if(deck)stepBoat(player,deck,dt);
   else if(player.mode==='driving')stepVehicle(vehicle,input,dt,trafficStop);
   else {
    const steps=Math.max(1,Math.ceil(dt/.025));
    for(let i=0;i<steps;i++){
     if(player.mode==='flying')stepHelicopter(aircraft,input,dt/steps);
     else if(player.inBlaster)stepAvatar(player,vehicle,{...input,run:false},dt/steps,undefined,blasterWalkable);
     else if(player.inCloth)stepAvatar(player,vehicle,{...input,run:false},dt/steps,undefined,clothWalkable);
     else if(player.inShop){if(!stepDiner(player,dt/steps))stepAvatar(player,vehicle,{...input,run:false},dt/steps,undefined,insideWalkable);}
     else if(!stepBench(player,dt/steps))stepAvatar(player,vehicle,input,dt/steps,(x,z)=>helicopterObstacle(aircraft,x,z)||trafficWalk(x,z));
    }
   }
  }
  if(deck&&player.mode==='aboard'){
   if(!playing)stepBoat(player,deck,0);
   player.yaw=player.cameraYaw=workboat.yaw;
  }
  if(!busy()){
   const foot=started&&!player.inShop&&!player.inCloth&&!player.inBlaster&&['foot','boarding','leaving','sitting','seated','standing'].includes(player.mode)?player:null;
   const body={x:vehicle.x,z:vehicle.z,yaw:vehicle.yaw,w:GALLARDO.width,l:GALLARDO.length};
   stepPedestrians(crowd,dt,traffic.cars,body,foot);
   const crossings=crossingTraffic(crowd);if(foot)crossings.push(foot);
   stepTraffic(traffic,dt,body,crossings);
  }
  mode=player.mode;
  const {x,z,yaw,speed,steer}=vehicle,inCar=started&&mode==='driving',inHeli=started&&mode==='flying',cockpit=inCar&&view==='cockpit';
  car.position.set(x,.037,z);car.rotation.y=yaw;shadow.position.x=x;shadow.position.z=z;shadow.rotation.z=yaw;
  for(const pivot of frontWheels)pivot.rotation.y=.36*steer/(1+Math.abs(speed)*.045);
  if(inCar&&!busy())for(const wheel of spinners){
   wheel.speedAngle=(wheel.speedAngle-speed*dt/wheel.radius)%(Math.PI*2);wheel.spin.rotation.x=wheel.speedAngle;
  }
  car.visible=shadow.visible=!cockpit;
  const t=player.transition,boarding=mode==='boarding'||mode==='leaving';
  heli.root.position.set(aircraft.x,aircraft.y+.16,aircraft.z);heli.root.rotation.y=aircraft.yaw;
  heli.craft.rotation.x=aircraft.pitch;heli.craft.rotation.z=aircraft.bank;
  rotorRate+=((inHeli?(aircraft.y>.10?31:18):0)-rotorRate)*(1-Math.exp(-2.9*dt));
  heli.rotor.rotation.y=(heli.rotor.rotation.y+rotorRate*dt)%(Math.PI*2);
  heli.tail.rotation.x=(heli.tail.rotation.x-rotorRate*dt*2.9)%(Math.PI*2);
  heliShadow.position.set(aircraft.x,padDistance(aircraft)<AIR_PAD.radius?.161:.042,aircraft.z);
  heliShadow.userData.groundPriority=padDistance(aircraft)<AIR_PAD.radius?275:0;
  heliShadow.rotation.z=aircraft.yaw;heliShadow.scale.set(1+aircraft.y*.008,2.15+aircraft.y*.007,1);
  for(const {door,side} of heli.doors){
   const opened=boarding&&t.vehicle==='helicopter'&&t.side===side;
   const k=opened?Math.sin(Math.min(1,t.elapsed/.46)*Math.PI):0;
   door.position.z=.035+k*.93;door.position.x=side*(1.309+k*.124);
  }
  apron.sock.rotation.y=.24+Math.sin(now*.0013)*.21;
  const visibleActor=!inCar&&!inHeli&&(!boarding||mode==='boarding'&&t.elapsed<.35||mode==='leaving'&&t.elapsed>.09);
  const bx=started?player.x:x-2.05,bz=started?player.z:z+2.02;
  actor.visible=visibleActor;actorShadow.visible=visibleActor&&!boatMode(mode);
  for(const [id,prop] of carried)prop.visible=started&&player.inBlaster===true&&economy.wallet.blasterEquipped===id;
  const footGround=player.boatHeight ?? (player.inBlaster ? .008 : player.inCloth ? .018 : player.inShop ? (player.bench ? .049 : .012) : Math.hypot(bx-AIR_PAD.x,bz-AIR_PAD.z)<AIR_PAD.radius ? .160 : player.bench ? .049 : onLakeDock(bx,bz) ? DOCK_HEIGHT : onReserveTrail(bx,bz)||onCityParkPath(bx,bz) ? .038 : onPavement(bx,bz) ? .037 : 0);
  actor.position.set(bx,footGround,bz);actor.rotation.y=started?player.yaw:Math.atan2(4.8+bx,bz-34);
  actorShadow.position.set(bx,footGround+.013,bz);
  const activeScene=player.inBlaster?blasterInterior:player.inCloth?clothing:player.inShop?diner:scene;
  if(actor.parent!==activeScene)activeScene.add(actor,actorShadow);
  if(visibleActor)pose(dt,player.inShop?{...player,...mealPose(player)}:player,bx,bz,started&&!busy()?footfall:null);
  if(started){
   vehicleHUD(now);
   const cameraMode=player.inBlaster?'gun shop':player.inCloth?'clothing shop':player.inShop?(player.bench?'diner booth':'diner'):inHeli?'flight':inCar?view:boatMode(mode)?workboat.phase==='moored'?'fernwater workboat':'boat chase':player.bench?'park bench':'on foot', switched=lastView!==cameraMode;
   if(switched){cameraYaw=inHeli?aircraft.yaw:yaw;c.fov=player.inCloth||player.inShop||player.inBlaster?52:inHeli?59:cockpit?62:inCar?54:57;c.updateProjectionMatrix();}
   if(player.inCloth||player.inBlaster){
    const [eyeY,eyeZ]=c.aspect<1?[8.7,13.7]:[6.5,10.14],point=player.inCloth?clothPoint:blasterPoint;
    const eye=point(player.inBlaster?1.20:.26,eyeZ),focus=point(0,-.38);
    vec.set(eye.x,eyeY,eye.z);target.set(focus.x,.61,focus.z);
    if(switched)cam.copy(vec);else cam.lerp(vec,1-Math.exp(-7*dt));
   }else if(player.inShop){
    const [eyeX,eyeY,eyeZ]=player.bench?[player.bench.sign*1.30,2.85,3.63]:(c.aspect<1?[.24,9.1,13.5]:[.3,6.2,9.9]);
    const eye=shopPoint(eyeX,eyeZ),focus=player.bench?player:shopPoint(0,-.27);
    vec.set(eye.x,eyeY,eye.z);target.set(focus.x,player.bench?1.05:.65,focus.z);
    if(switched&&lastView!=='diner'&&lastView!=='diner booth')cam.copy(vec);else cam.lerp(vec,1-Math.exp(-7*dt));
   }else if(inHeli){
    cameraYaw+=(aircraft.yaw-cameraYaw)*(1-Math.exp(-5*dt));
    const back=12.7,floor=aircraft.y+6.4;
    vec.set(aircraft.x+Math.sin(cameraYaw)*back+Math.cos(cameraYaw)*3.05,floor,aircraft.z+Math.cos(cameraYaw)*back-Math.sin(cameraYaw)*3.05);
    if(switched)cam.copy(vec);else cam.lerp(vec,1-Math.exp(-(aircraft.vy<0?7:4.3)*dt));
    target.set(aircraft.x-Math.sin(cameraYaw)*2.80,aircraft.y+1.45,aircraft.z-Math.cos(cameraYaw)*2.80);
   }else if(cockpit){
    const fwdX=-Math.sin(yaw),fwdZ=-Math.cos(yaw);
    cam.set(x-fwdX*GALLARDO.seatZ,GALLARDO.eyeHeight,z-fwdZ*GALLARDO.seatZ);
    target.set(cam.x+fwdX*15,.67,cam.z+fwdZ*15);
    $('wheel').style.setProperty('--wheel-turn',(-steer*31).toFixed(1)+'deg');
   }else if(inCar){
    cameraYaw+=(yaw-cameraYaw)*(1-Math.exp(-8.5*dt));
    const chase=7.7+Math.abs(speed)*.055;
    vec.set(x+Math.sin(cameraYaw)*chase,4.65+Math.abs(speed)*.039,z+Math.cos(cameraYaw)*chase);
    if(switched)cam.copy(vec);else cam.lerp(vec,1-Math.exp(-8*dt));
    target.set(x-Math.sin(cameraYaw)*2.3,1.08,z-Math.cos(cameraYaw)*2.3);
   }else if(boatMode(mode)&&workboat.phase!=='moored'){
    const {x,z,yaw:a}=workboat,back=c.aspect<.95?13.4:10.6;
    vec.set(x+Math.sin(a)*back+Math.cos(a)*2.5,5.7,z+Math.cos(a)*back-Math.sin(a)*2.5);
    target.set(x-Math.sin(a)*1.7,1.05,z-Math.cos(a)*1.7);
    if(switched)cam.copy(vec);else cam.lerp(vec,1-Math.exp(-7*dt));
   }else if(boatMode(mode)){
    const side=c.aspect<.95?6.9:6.2;
    vec.set(BOAT_LANDING.x+2.55,3.86,BOAT_LANDING.z-side);
    target.set(BOAT_LANDING.x-.68,1.18,BOAT_LANDING.z+1.94);
    if(switched)cam.copy(vec);else cam.lerp(vec,1-Math.exp(-7*dt));
   }else if(player.bench){
    const eye=benchPoint(player.bench,3.35,-3.15);
    vec.set(eye.x,2.45,eye.z);
    cam.lerp(vec,1-Math.exp(-6*dt));
    target.set(player.x,1.12,player.z);
   }else{
    const y=player.cameraYaw,px=player.x,pz=player.z;
    vec.set(px+Math.sin(y)*4.35+Math.cos(y)*.49,2.90,pz+Math.cos(y)*4.35-Math.sin(y)*.49);
    if(switched)cam.copy(vec);else cam.lerp(vec,1-Math.exp(-9*dt));
    target.set(px-Math.sin(y)*.78,1.11,pz-Math.cos(y)*.78);
   }
   lastView=cameraMode;
   const px=inHeli?aircraft.x:inCar?x:player.x,pz=inHeli?aircraft.z:inCar?z:player.z;
   const k=boarding||inHeli||player.inShop||player.inCloth||player.inBlaster?-1:stops.findIndex(s=>Math.hypot(px-s.x,pz-s.z)<5.8);
   if(k!==nearby){nearby=k;$('near').hidden=k<0;if(k>=0)nearButton.textContent='Open '+stops[k].name+(matchMedia('(pointer:coarse)').matches?'':' [E]');}
   $('speed').textContent=String(Math.round(Math.abs(speed)*3.6)).padStart(2,'0');
   movePin(px,pz);
   if(now>nextLocation){
    nextLocation=now+175;
    const lot=[...LOTS,...CITY_BUILDINGS].find(p=>Math.abs(p.x-px)<p.w/2+2.8&&Math.abs(p.z-pz)<p.d/2+3.4);
    const label=player.inBlaster?'Flux Blasters · Inside':player.inCloth?'Threadline · Inside':player.inShop?'Mile Zero Burger · Inside':inHeli?'Over '+districtAt(px,pz):boatMode(mode)?'Fernwater Workboat':atCityPark(px,pz)?'Juniper Park':lot?lot.name:districtAt(px,pz);
    if(label!==lastLocation){lastLocation=label;$('location').textContent=label;}
   }
  }else{const portrait=c.aspect<.9;
    const idle=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.sin(now*.00030)*.36;
    cam.set(portrait?-4.7:-4.8+idle,portrait?2.85:2.65,portrait?44.7:41.8);
    target.set(portrait?1.5:-.65,portrait?1.8:.91,portrait?36.8:33.7);}
  if(started){
   const listener=inHeli?{x:aircraft.x,y:aircraft.y+1.34,z:aircraft.z,yaw:aircraft.yaw}:
    inCar?{x,y:1.06,z,yaw}:{x:player.x,y:1.66+footGround-.43*(player.seatedBlend||0),z:player.z,yaw:player.cameraYaw};
   audio.update({dt,car:vehicle,air:aircraft,traffic:traffic.cars,people:crowd.people,listener,driving:inCar,flying:inHeli,indoors:cockpit||player.inShop||player.inCloth||player.inBlaster,
    paved:onPavement(x,z),throttle:held.has('ArrowUp')&&speed>=-.15||held.has('ArrowDown')&&speed<=.15,
    rotorRate,menu:busy()});
  }
  c.position.copy(cam);c.lookAt(target);cityTraffic.sync(traffic.cars,cam);cityPeople.sync(crowd.people,cam,dt);updateClouds((now-skyClock)*.001,c.position);r.render(activeScene,c);requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}