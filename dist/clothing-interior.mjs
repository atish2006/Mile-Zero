import {CLOTH_LOT} from './clothing-shop.mjs';
import {OUTFITS} from './economy.mjs';
export function buildClothingShop(T){
 const scene=new T.Scene();scene.background=new T.Color(0x313a40);
 const shop=new T.Group();shop.position.set(CLOTH_LOT.x,0,CLOTH_LOT.z);shop.rotation.y=Math.PI;scene.add(shop);
 scene.add(new T.HemisphereLight(0xf6e7c7,0x718589,2.6));
 const key=new T.DirectionalLight(0xffdeb3,1.2);key.position.set(59,7,32);scene.add(key);
 const cream=0xe4d3b3,sand=0xcbb996,walnut=0x896345,ink=0x34444c,teal=0x547b77,brass=0xc39d67;
 const mats=new Map();
 function mesh(geo,c,x,y,z,p=shop){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.83}));
  const m=new T.Mesh(geo,mats.get(c));m.position.set(x,y,z);p.add(m);return m;
 }
 const box=(w,h,d,x,y,z,c,p)=>mesh(new T.BoxGeometry(w,h,d,Math.ceil(w/1.15),1,Math.ceil(d/1.15)),c,x,y,z,p);
 const cylinder=(rt,rb,h,x,y,z,c,n=16)=>mesh(new T.CylinderGeometry(rt,rb,h,n),c,x,y,z);
 function board(x,y,z,w,h,heading,line){
  const canvas=document.createElement('canvas');canvas.width=680;canvas.height=208;
  const g=canvas.getContext('2d');g.fillStyle='#293b40';g.fillRect(0,0,680,208);g.strokeStyle='#dfb987';g.lineWidth=5;g.strokeRect(11,11,658,186);
  g.fillStyle='#f5e5c3';g.textAlign='center';g.font='800 64px system-ui';g.fillText(heading,340,100,628);
  g.font='600 23px system-ui';g.fillText(line,340,150,620);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const t=new T.Sprite(new T.SpriteMaterial({map}));t.position.set(x,y,z);t.scale.set(w,h,1);shop.add(t);
 }
 box(10.3,.20,9.8,0,-.18,0,ink).userData.groundPriority=850;
 for(let i=0;i<25;i++){
  box(.405,.06,9.65,-4.99+i*.416,-.021,0,[0xc8ac87,0xc3a481,0xd4b994,0xc7ac83][i%4]).userData.groundPriority=770;
 }
 box(10.33,2.85,.18,0,1.41,-4.81,cream);box(10.31,.56,.20,0,.26,-4.75,teal);
 for(const x of [-5.11,5.11]){
  box(.17,.49,9.65,x,.245,0,teal);
  box(.19,.07,9.65,x,.49,0,brass);
  box(.17,2.70,1.74,x,1.35,-3.87,cream);
 }
 for(const x of [-3.15,3.15])box(4.15,.34,.15,x,.16,4.8,teal);
 box(1.55,.018,.68,.1,.016,4.21,ink).userData.groundPriority=620;
 board(0,2.21,-4.64,6.0,1.18,'THREADLINE','MARKET STREET CLOTHING & FITTINGS');
 const round=cylinder(1.30,1.34,.061,.1,.035,.62,teal,30);round.userData.groundPriority=600;
 const rim=mesh(new T.RingGeometry(1.11,1.18,30),brass,.1,.073,.62);rim.rotation.x=-Math.PI/2;rim.userData.groundPriority=585;
 box(2.20,.76,.60,0,.38,-3.61,walnut);
 box(2.30,.10,.70,0,.81,-3.61,sand);
 for(const [i,c] of [0xa67164,0x728f85,0xb39977].entries())box(.67,.074,.40,-.49,.90+i*.074,-3.60,c);
 box(.44,.31,.07,.68,1.03,-3.66,ink).rotation.x=.18;
 // Brushed rails with garments, copper stands and folded stock.
 for(const side of [-1,1]){
  const x=side*3.85;
  box(1.48,.17,4.92,x,.10,-.03,ink);
  for(const z of [-2.22,2.12])box(.057,1.83,.059,x,.99,z,brass);
  box(.052,.056,4.42,x,1.86,-.05,brass);
  for(let i=0;i<8;i++){
   const z=-1.93+i*.54,o=OUTFITS[(i+(side>0?3:0))%OUTFITS.length];
   const top=new T.Group();top.position.set(x,1.30,z);top.rotation.y=(side>.0?.60:-.48)+i*.04;shop.add(top);
   box(.415,.57,.082,0,-.028,0,o.top,top);
   box(.231,.065,.046,0,.299,0,brass,top);
   box(.022,.260,.042,0,.436,0,brass,top);
   for(const k of [-1,1]){
    const sleeve=box(.121,.38,.085,k*.235,-.057,0,o.inner,top);
    sleeve.rotation.z=k*.28;
   }
   box(.022,.373,.023,0,-.018,.059,o.accent,top);
  }
  const pot=cylinder(.29,.21,.37,x,.185,3.51,walnut,9);
  pot.rotation.y=side*.17;
  for(let i=0;i<5;i++){
   const a=i*2.4,b=mesh(new T.IcosahedronGeometry(.25,0),i%2?0x8d9c67:0x608961,x+Math.sin(a)*.16,.52+i*.111,3.51+Math.cos(a)*.15);
   b.scale.set(.82,1.15,.80);
  }
 }
 return scene;
}
