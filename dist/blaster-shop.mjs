import {CITY_BUILDINGS} from './world-layout.mjs';
import {mountFluxRange} from './flux-range.mjs';
import {BLASTERS,blasterById} from './blaster-stock.mjs';
import {money} from './economy.mjs';
export const BLASTER_LOT=CITY_BUILDINGS.find(b=>b.style==='market');
export const blasterPoint=(u,v)=>({x:BLASTER_LOT.x-u,z:BLASTER_LOT.z-v});
export const BLASTER_DOOR=Object.freeze(blasterPoint(0,7.45));
const threshold=blasterPoint(0,3.75);
export const blasterWalkable=(x,z)=>Math.abs(x-BLASTER_LOT.x)<4.47&&BLASTER_LOT.z-z>-2.35&&BLASTER_LOT.z-z<4.37;
export function blasterPrompt(p){
 if(p.mode!=='foot'||p.inShop||p.inCloth)return null;
 if(p.inBlaster)return {id:'browse',button:'Browse blasters [F]',hint:'Flux Blasters · Counter and practice lane'};
 return Math.hypot(p.x-BLASTER_DOOR.x,p.z-BLASTER_DOOR.z)<1.9?
  {id:'enter',button:'Enter gun shop [F]',hint:'Flux Blasters · Market Street'}:null;
}
export function useBlaster(p,clear=()=>true,leave=false){
 const a=blasterPrompt(p);
 if(!a||leave&&!p.inBlaster)return 'ignored';
 if(leave&&!clear(BLASTER_DOOR.x,BLASTER_DOOR.z))return 'door-blocked';
 if(leave)Object.assign(p,BLASTER_DOOR,{inBlaster:false,yaw:0,cameraYaw:0});
 else if(a.id==='enter')Object.assign(p,threshold,{inBlaster:true,yaw:Math.PI,cameraYaw:Math.PI});
 p.vx=p.vz=p.speed=0;
 return leave?'exit':a.id;
}
export function mountBlasterShop(economy,onChange){
 const q=id=>document.getElementById(id),dialog=q('blaster-shop'),list=q('blaster-list');
 const wallet=q('blaster-cash'),status=q('blaster-status'),gear=q('flux-equipped'),stow=q('stow-blaster'),practice=q('open-flux-range'),rows=[];
 const range=mountFluxRange();
 function startRange(){
  const item=blasterById(economy.wallet.blasterEquipped);
  if(!item)return false;
  if(dialog.open)dialog.close();
  range.open(item);return true;
 }
 practice.onclick=startRange;
 stow.onclick=()=>{economy.equipBlaster(null);status.textContent='Blaster stowed.';update();onChange();};
 function update(){
  wallet.textContent=money(economy.wallet.cash);
  const equipped=blasterById(economy.wallet.blasterEquipped);
  gear.textContent=equipped?equipped.name+' equipped':'No blaster equipped';
  stow.hidden=!equipped;practice.disabled=!equipped;
  for(const [item,button] of rows){
   const owned=economy.wallet.blasterOwned.includes(item.id),affordable=economy.wallet.cash>=item.price,worn=equipped?.id===item.id;
   button.textContent=worn?'Equipped':owned?'Equip':affordable?'Buy & equip · '+money(item.price):'Not enough cash';
   button.disabled=worn||(!owned&&!affordable);
   button.setAttribute('aria-label',worn?item.name+' equipped':owned?'Equip '+item.name:affordable?'Buy & equip '+item.name+' for '+money(item.price):'Not enough cash for '+item.name);
  }
 }
 for(const item of BLASTERS){
  const row=document.createElement('section'),art=document.createElement('div'),copy=document.createElement('div'),title=document.createElement('h3'),desc=document.createElement('p'),button=document.createElement('button');
  row.className='blaster-item';art.className='blaster-art';art.dataset.prop=item.id;art.style.setProperty('--charge',item.color);
  art.setAttribute('aria-hidden','true');art.append(document.createElement('i'));
  title.textContent=item.name;desc.textContent=item.desc+' '+item.points+' points per target.';copy.append(title,desc);
  button.className='primary';button.type='button';
  button.onclick=()=>{
   if(economy.wallet.blasterOwned.includes(item.id)){
    economy.equipBlaster(item.id);status.textContent=item.name+' equipped. No charge.';
   }else{
    const result=economy.buyBlaster(item.id);
    status.textContent=result==='bought'?'Bought and equipped '+item.name+' for '+money(item.price)+'.':'Not enough game cash.';
   }
   update();onChange();
  };
  row.append(art,copy,button);list.append(row);rows.push([item,button]);
 }
 q('close-blaster-shop').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
 return {open(){status.textContent='';update();if(!dialog.open)dialog.showModal();},dialog,range:range.dialog,startRange};
}
// Original arcade prop shapes, deliberately unlike real firearms.
export function makeFluxProp(T,item){
 const g=new T.Group(),charge=Number.parseInt(item.color.slice(1),16);
 function mesh(geo,color,emissive,x,y,z){
  const m=new T.Mesh(geo,emissive?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.63}));
  m.position.set(x,y,z);g.add(m);return m;
 }
 const body=mesh(new T.IcosahedronGeometry(.27,0),0x304754,false,0,.04,0);
 body.scale.set(item.id==='spark'?1.48:2.05,.79,1.03);
 const handle=mesh(new T.BoxGeometry(.14,.23,.15),0x242d30,false,-.10,-.12,0);handle.rotation.z=-.32;
 const ring=mesh(new T.TorusGeometry(.108,.028,7,14),charge,true,item.id==='echo'?.44:.18,.07,.19);
 if(item.id==='nova')mesh(new T.TorusGeometry(.108,.028,7,14),charge,true,-.13,.07,.19);
 if(item.id==='echo')ring.scale.set(1.35,1.35,1);
 mesh(new T.BoxGeometry(.28,.047,.08),charge,true,-.10,.221,0);
 return g;
}
export function buildBlasterInterior(T){
 const scene=new T.Scene();scene.background=new T.Color(0x394449);
 const shop=new T.Group();shop.position.set(BLASTER_LOT.x,0,BLASTER_LOT.z);shop.rotation.y=Math.PI;scene.add(shop);
 scene.add(new T.HemisphereLight(0xffecd6,0x596b79,2.35));
 const key=new T.DirectionalLight(0xffd9a3,1.55);key.position.set(80,7,28);scene.add(key);
 const mats=new Map();
 function box(w,h,d,x,y,z,c,priority){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.78}));
  const m=new T.Mesh(new T.BoxGeometry(w,h,d,Math.ceil(w/1.30),1,Math.ceil(d/1.30)),mats.get(c));
  m.position.set(x,y,z);if(priority)m.userData.groundPriority=priority;shop.add(m);return m;
 }
 const ink=0x2b3b40,cream=0xe5d5b7,oak=0x936941,metal=0x53686d;
 box(9.86,.19,9.74,0,-.15,0,ink,880);
 for(let i=0;i<10;i++)for(let j=0;j<8;j++){
  box(.96,.038,1.18,(i-4.5)*.98,-.026,(j-3.5)*1.20,((i*17+j*5)%4<2)?0xaaa393:0xb5ab98,830);
 }
 box(9.77,3.3,.18,0,1.64,-4.72,cream);box(9.72,.70,.21,0,.35,-4.62,ink);
 for(const side of [-1,1]){
  box(.18,.70,9.40,side*4.81,.35,0,ink);
  box(.19,2.6,3.0,side*4.8,1.5,-3.19,cream);
  box(.20,.09,9.4,side*4.72,.72,0,oak);
  box(3.62,.60,.19,side*2.85,.3,4.70,ink);
  for(const x of [1.10,4.58])box(.12,1.84,.15,side*x,1.51,4.68,metal);
  box(3.62,.13,.19,side*2.85,2.40,4.7,oak);
 }
 function sign(x,y,z,w,h,title,sub){
  const a=document.createElement('canvas');a.width=640;a.height=170;
  const c=a.getContext('2d');c.fillStyle='#243639';c.fillRect(0,0,640,170);
  c.strokeStyle='#c8ac78';c.lineWidth=4;c.strokeRect(8,8,624,154);
  c.textAlign='center';c.fillStyle='#fff0cc';c.font='800 46px system-ui';c.fillText(title,320,79,570);
  c.fillStyle='#a8c7c1';c.font='600 21px system-ui';c.fillText(sub,320,126,560);
  const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;
  const s=new T.Sprite(new T.SpriteMaterial({map}));s.position.set(x,y,z);s.scale.set(w,h,1);shop.add(s);
 }
 sign(0,2.75,-4.47,4.8,1.10,'FLUX BLASTERS','MARKET STREET · SINCE 2026');
 sign(-3.42,1.85,-3.58,1.85,.52,'PRACTICE','ARCADE TARGETS');
 box(1.32,.025,.69,0,.004,3.95,0x435d5b,690);
 // Timber counter with metal kickplate, register and glass-style display framing.
 box(4.75,.99,.90,.80,.49,-2.91,oak);box(4.91,.10,1.02,.80,1.04,-2.91,ink);
 box(4.71,.17,.048,.80,.147,-2.43,metal);
 for(let i=0;i<5;i++)box(.045,.74,.047,-1.05+i*.90,.61,-2.427,0xaa8356);
 for(const x of [-1.50,.08,1.67])box(.053,.39,.060,x,1.29,-2.47,metal);
 box(3.22,.056,.06,.08,1.49,-2.47,metal);box(3.22,.053,.06,.08,1.49,-3.28,metal);
 box(.50,.26,.15,2.48,1.24,-2.95,0x223532).rotation.x=.16;box(.30,.025,.19,2.46,1.096,-2.67,0x647871);
 // Wall displays, boxed stock and warm shelf lighting behind the register.
 for(const [i,item] of BLASTERS.entries()){
  const x=(i-1)*2.98;
  box(2.45,1.08,.10,x,1.67,-4.54,0x86735d);
  for(let j=0;j<6;j++)box(2.33,.025,.058,x,1.18+j*.18,-4.46,0x615644);
  box(2.54,.10,.53,x,1.25,-4.29,oak);
  box(2.30,.024,.054,x,2.18,-4.38,0xe3be86);
  const prop=makeFluxProp(T,item);prop.position.set(x,1.55,-4.17);shop.add(prop);
  box(.31,.13,.052,x+.79,1.44,-4.28,0xe9ddbf);
  for(let k=0;k<3;k++)box(.51,.21,.43,x+(.56*(k-1)),.49,-4.32,k%2?0xa69370:0x627776);
 }
 for(const x of [-3,0,3]){
  box(2.05,.13,.26,x,3.3,-.85,ink);box(1.94,.034,.17,x,3.217,-.85,0xffdf9f);
 }
 box(.76,.77,.48,-3.82,.39,-2.52,ink);box(.34,.30,.036,-3.82,1.24,-3.48,0x79b0ae);
 return scene;
}
