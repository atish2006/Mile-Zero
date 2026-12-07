import {BOOTHS,BURGER_COUNTER,BURGER_LOT} from './burger-shop.mjs';
import {BENCH_TOP} from './park.mjs';
import {makeBurger} from './burger-model.mjs';

export function buildDiner(T){
 const scene=new T.Scene();scene.background=new T.Color(0x303a40);
 const diner=new T.Group();diner.position.set(BURGER_LOT.x,0,BURGER_LOT.z);diner.rotation.y=Math.PI;scene.add(diner);
 scene.add(new T.HemisphereLight(0xffe7bd,0x8c818a,2.5));
 const key=new T.DirectionalLight(0xffe7c8,1.35);key.position.set(44,10,30);scene.add(key);
 const mats=new Map();
 const cream=0xe7c89f,creamLight=0xf2dbb2,ink=0x25383e,teal=0x3e6c6d,tile=0x9fbaad,wood=0x925b42,red=0xbd6250,edge=0x915041;
 function mesh(geo,color,x,y,z,p=diner){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.88,flatShading:true}));
  const m=new T.Mesh(geo,mats.get(color));m.position.set(x,y,z);p.add(m);return m;
 }
 const box=(w,h,d,x,y,z,c,p)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,p);
 const cyl=(top,base,h,x,y,z,c,n=12,p)=>mesh(new T.CylinderGeometry(top,base,h,n),c,x,y,z,p);
 function label(x,y,z,width,height,draw){
  const c=document.createElement('canvas');c.width=640;c.height=192;const g=c.getContext('2d');draw(g);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const s=new T.Sprite(new T.SpriteMaterial({map}));s.position.set(x,y,z);s.scale.set(width,height,1);diner.add(s);
 }
 // Cutaway floor and walls: the room stays visible from the door and from either booth.
 box(11,.23,10.18,0,-.18,0,ink).userData.groundPriority=820;
 const tiles=[[],[]];
 for(let u=0;u<16;u++)for(let v=0;v<14;v++){
  const x=u*.681-5.45,z=v*.718-5.02,xx=x+.679,zz=z+.716;
  tiles[(u+v)%2].push(x,0,z,x,0,zz,xx,0,z,xx,0,z,x,0,zz,xx,0,zz);
 }
 for(const [i,c] of [creamLight,tile].entries()){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tiles[i],3));g.computeVertexNormals();
  mesh(g,c,0,0,0).userData.groundPriority=720;
 }
 box(11,2.85,.2,0,1.38,-4.98,cream);
 box(11,.57,.21,0,.26,-4.86,teal);
 box(10.98,.049,.21,0,.68,-4.85,red);
 for(const x of [-5.45,5.45]){
  box(.19,.51,10.1,x,.24,0,teal);
  box(.21,.068,10.1,x,.52,0,cream);
  box(.19,2.34,2.22,x,1.18,-3.85,cream);
  for(const z of [-1.84,.39,2.54,4.95]){
   box(.21,.68,.14,x,.84,z,wood);
   if(z<4)box(.16,.071,1.85,x,1.18,z+.96,teal);
  }
 }
 for(const x of [-3.4,3.4])box(4.5,.33,.17,x,.15,4.95,teal);
 box(1.78,.016,.64,-.10,.012,4.34,red).userData.groundPriority=675;
 for(const x of [-1.04,.84])box(.14,.73,.21,x,.36,4.88,wood);

 const {x,z,w,d}=BURGER_COUNTER;
 box(w,.94,d,x,.46,z,0x947050);
 box(w+.16,.12,d+.18,x,.99,z,0xf0c696);
 for(const n of [-3.70,-2.75,-1.80,-.85,.10,1.05,2.00,2.95,3.70]){
  box(.75,.62,.048,n,.46,z+d/2+.03,teal);
  box(.72,.069,.045,n,.72,z+d/2+.057,cream);
 }
 box(.65,.105,.43,1.46,1.08,z,ink);
 box(.56,.37,.12,1.46,1.27,z+.09,0x333d3e).rotation.x=.20;
 box(.47,.21,.015,1.46,1.30,z+.171,0x91c6a1).rotation.x=.20;
 for(const xx of [-2.20,-1.74]){
  box(.40,.039,.32,xx,1.063,z+.10,edge);
  const burger=makeBurger(T);burger.position.set(xx,1.085,z+.10);diner.add(burger);
 }
 for(const xx of [-3.8,3.76]){
  cyl(.058,.043,.20,xx,1.15,z+.06,red,9);
  cyl(.053,.053,.024,xx,1.26,z+.06,creamLight,9);
  box(.018,.10,.019,xx+.018,1.30,z+.09,ink);
 }
 // Cashier in an apron and a low-poly cap.
 const cashier=new T.Group();cashier.name='Cashier';cashier.position.set(.02,0,-4.04);diner.add(cashier);
 for(const xx of [-.11,.11]){
  box(.145,.68,.18,xx,.40,0,ink,cashier);
  box(.166,.105,.25,xx,.058,.051,0x344044,cashier);
 }
 box(.47,.57,.28,0,1.03,0,red,cashier);
 box(.30,.52,.033,0,.979,.155,creamLight,cashier);
 box(.23,.043,.037,0,.914,.18,0xc6a885,cashier);
 for(const s of [-1,1]){
  box(.12,.22,.14,s*.27,1.16,0,red,cashier).rotation.z=s*.13;
  box(.108,.25,.12,s*.27,1.02,.095,0xab7557,cashier).rotation.x=-.46;
 }
 cyl(.163,.141,.267,0,1.46,.045,0xb57d5a,8,cashier);
 for(const xx of [-.057,.057])box(.026,.020,.027,xx,1.492,.188,ink,cashier);
 cyl(.137,.172,.107,0,1.61,.043,teal,9,cashier);
 box(.234,.028,.14,0,1.574,.187,teal,cashier);

 label(0,2.22,-4.63,6.3,1.28,g=>{
  g.fillStyle='#243c40';g.fillRect(0,0,640,192);
  g.lineWidth=4;g.strokeStyle='#e1b379';g.strokeRect(10,10,620,172);
  g.textAlign='center';g.fillStyle='#efbd77';g.font='bold 24px system-ui';g.fillText('MILE ZERO BURGER',320,50);
  g.fillStyle='#fff0d4';g.font='bold 50px system-ui';g.fillText('HOUSE CHEESEBURGER',320,115);
  g.font='600 19px system-ui';g.fillText('TOASTED BUN   /   CHEDDAR   /   HOUSE SAUCE',320,151);
 });
 for(const s of [-1,1]){
  const x=s*4.12;
  for(const y of [1.83,2.21]){
   box(1.37,.094,.37,x,y,-4.64,wood);
   for(let i=0;i<4;i++)cyl(.081,.061,.23,x-.49+i*.28,y+.163,-4.61,i%2?creamLight:0x90b1a3,8);
  }
 }
 for(const b of BOOTHS){
  const tableZ=b.z+.96;
  for(const j of [0,1]){
   const z=b.z+j*1.94,side=j===0?-1:1;
   box(b.w,.39,.56,b.x,.24,z,edge);
   box(b.w,.115,.54,b.x,BENCH_TOP-.0575,z,red);
   box(b.w,.45,.18,b.x,.69,z+side*.26,red);
   for(let i=-2;i<=2;i++)box(.028,.368,.018,b.x+i*.288,.681,z+side*.157,edge);
  }
  box(.125,.71,.13,b.x,.363,tableZ,ink);
  box(.73,.067,.38,b.x,.048,tableZ,ink);
  box(1.48,.118,.62,b.x,.778,tableZ,creamLight);
  box(1.45,.045,.638,b.x,.736,tableZ,wood);
  cyl(.105,.107,.028,b.x+.31,.852,tableZ,cream,12);
  box(.16,.17,.11,b.x-.38,.922,tableZ,teal);
  box(.108,.023,.065,b.x-.38,1.004,tableZ,creamLight);
 }
 for(const x of [-2.75,2.75]){
  cyl(.018,.018,.32,x,2.8,-2.54,ink,6);
  cyl(.205,.31,.23,x,2.54,-2.54,red,12);
  cyl(.27,.26,.030,x,2.419,-2.54,creamLight);
 }
 return scene;
}
