import {CITY_BUILDINGS} from './world-layout.mjs';

const CONCRETE=0xa5a59b, PAVING=0xc4baaa, BLACKTOP=0x4c5758, trim=0xe1d4bd;
const palette={
 cascade:[0x6f8993,0x86a2a6,0xc1b7a6],brick:[0xa27460,0x885e4e,0xd0ae92],slab:[0xb1aa98,0xd4cbb8,0x9b9688],
 glass:[0x6d8a80,0xa4b7a5,0xbac1ad],civic:[0xd1b998,0xe1cdb1,0xc6ac91],library:[0xb69a7c,0xe0c8a7,0xa88769],
};
const SHOP_SIGN={bakery:'DAWN BAKERY',burger:'BURGER',balcony:'THREADLINE CLOTHING',market:'FLUX BLASTERS',cafe:'DEPOT CAFÉ'};
const RIBBON=new Set(['slab','glass','cascade','garden','hotel']);
const asSign=(T,text,color='#e8c58f')=>{
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=84;const c=canvas.getContext('2d');
 c.fillStyle='#263a3e';c.fillRect(0,0,384,84);c.font='800 36px system-ui';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(text,192,43,354);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const s=new T.Sprite(new T.SpriteMaterial({map}));s.scale.set(5.25,1.15,1);return s;
};
export function addCommercialBlocks(T,scene,{box,cyl,blob,pack,tree}){
 function face(g,side,p,y,width,height,depth,w,d,color,offset=0,wallY=0){
  if(side<2)return box(g,width,height,depth,p,y+wallY,(side===0?1:-1)*(d*.5+offset),color);
  return box(g,depth,height,width,(side===2?1:-1)*(w*.5+offset),y+wallY,p,color);
 }
 function roof(g,w,d,y,tint,i){
  box(g,w+.24,.20,d+.25,0,y+.05,0,tint,true);
  for(const s of [-1,1]){
   box(g,w+.24,.30,.15,0,y+.225,s*d*.50,trim);
   box(g,.15,.30,d+.15,s*w*.5,y+.225,0,trim);
  }
  box(g,w*.25,.84,d*.23,-w*.18,y+.47,d*.19,0x87887e);
  for(let j=0;j<2;j++){
   const x=w*(.11+j*.16),z=-d*.12;
   box(g,1.45,.48,.85,x,y+.29,z,0xaeb6aa);
   box(g,1.19,.048,.64,x,y+.55,z,0x637174);
   for(let k=0;k<3;k++)box(g,1.10,.018,.034,x,y+.579,z-.17+k*.17,0xafbfb8);
  }
  if(i%3===1){
   box(g,.12,1.88,.12,w*.32,y+.99,-d*.26,0x747168);
   box(g,1.32,.080,.07,w*.32,y+1.66,-d*.26,0x747168);
   box(g,.22,.17,.19,w*.32,y+1.96,-d*.26,0xb76d5b);
  }
 }
 function stack(g,district,w,d,base,floors,topRoof=true){
  const {style,wall,glass}=district,ribbon=RIBBON.has(style),tones=palette[style]||[wall,0xd5c5b0,0xbfac98],
    height=floors*2.35;
  box(g,w,height,d,0,base+height/2,0,tones[0],true);
  for(let level=0;level<floors;level++){
   const y=base+1.17+level*2.35;
   for(let side=0;side<4;side++){
    const extent=side<2?w:d;
    const bays=Math.max(2,Math.round(extent/(ribbon?2.45:2.53)));
    if(ribbon){
     const windowWidth=(extent-.58)/bays;
     for(let j=0;j<bays;j++){
      const off=((j+.5)/bays-.5)*(extent-.58);
      face(g,side,off,y,windowWidth-.08,1.30,.106,w,d,glass,.045);
      if(j>0)face(g,side,off-windowWidth/2,y,.085,1.38,.145,w,d,tones[1],.078);
     }
    }else for(let j=0;j<bays;j++){
     const off=((j+.5)/bays-.5)*extent,wide=Math.min(1.17,extent/bays*.62);
     face(g,side,off,y,wide+.12,1.55,.078,w,d,tones[1],.031);
     face(g,side,off,y+.016,wide,1.30,.092,w,d,glass,.062);
     if(level%2===0&&side<2)face(g,side,off,y-.75,wide+.21,.086,.19,w,d,tones[2],.055);
    }
   }
   if(ribbon||level%2===1){
    box(g,w+.18,.12,d+.16,0,y-.91,0,tones[1],true);
   }
  }
  if(topRoof)roof(g,w,d,base+height,tones[2],district.floors);
  return base+height;
 }
 function awning(g,w,z,paint){
  const count=Math.ceil(w/.51),width=w/count;
  for(let i=0;i<count;i++){
   const s=i%2?paint:0xf5e9d1,x=(i+.5)*width-w/2;
   box(g,width+.007,.103,1.37,x,2.78,z+.60,s).rotation.x=.27;
   box(g,width+.007,.21,.072,x,2.56,z+1.24,s);
  }
 }
 for(const [i,b] of CITY_BUILDINGS.entries()){
  const p=new T.Group();p.name=b.name;
  const shop=!!SHOP_SIGN[b.style];
  const groundShade=shop?PAVING:0xb1ab9d;
  box(p,b.w+(shop?3.8:5.8),.12,b.d+4.2,0,.065,shop?-.15:0,groundShade);
  box(p,b.w+.36,.44,b.d+.33,0,.23,0,CONCRETE);
  box(p,b.w,2.22,b.d,0,1.25,0,shop?0x976e59:0x93897a,true);
  for(let side=0;side<4;side++){
   const extent=side<2?b.w:b.d;
   face(p,side,0,1.30,extent-.60,1.66,.16,b.w,b.d,0x53747b,.053);
   for(let j=1;j<Math.ceil(extent/2.9);j++){
    const n=Math.ceil(extent/2.9),x=(j/n-.5)*extent;
    face(p,side,x,1.27,.23,2.08,.22,b.w,b.d,trim,.103);
   }
  }
  if(b.style==='cascade'){
   const y=stack(p,b,b.w,b.d,2.30,3,false);
   box(p,b.w+.31,.18,b.d+.25,0,y,0,trim);
   const z=stack(p,b,b.w*.81,b.d*.83,y,2,false);
   box(p,b.w*.84,.18,b.d*.85,0,z,0,trim);
   stack(p,b,b.w*.61,b.d*.62,z,b.floors-5);
  }else if(b.style==='hotel'){
   const y=stack(p,b,b.w,b.d,2.30,4,false);
   stack(p,b,b.w*.82,b.d*.86,y,2);
   for(const x of [-b.w*.37,b.w*.37])box(p,.30,y-.5,.30,x,y/2+.26,b.d/2+.12,0xc8ae88);
  }else{
   const y=stack(p,b,b.w,b.d,2.30,b.floors);
   if(b.style==='juniper'||b.style==='studio')for(const f of [1,2,3]){
    const y=2.3+f*2.35-.14;
    box(p,b.w*.78,.14,.72,0,y,b.d/2+.36,0xcbb091);
    box(p,b.w*.78,.09,.07,0,y+.59,b.d/2+.69,0x3d5959);
    for(const x of [-.32,-.15,.15,.32])box(p,.046,.54,.07,x*b.w,y+.32,b.d/2+.67,0x465b57);
   }
   if(b.style==='burger'){
    for(const [j,c] of [0xb8874a,0x3e6d4c,0xd19250].entries())blob(p,.74,0,y+.38+j*.23,b.d*.35,c,1.12,.33,.74);
    const top=asSign(T,'BURGER');top.position.set(0,y+.97,b.d*.46);top.scale.set(4.3,.98,1);p.add(top);
   }
  }
  if(shop){
   const color={bakery:0x64876f,burger:0xc28951,balcony:0x527e75,market:0x415b54,cafe:0x6f7a8a}[b.style];
   awning(p,b.w-.42,b.d*.50,color);
   if(b.style!=='burger'){
    const sign=asSign(T,SHOP_SIGN[b.style]);sign.position.set(0,3.13,b.d*.50+.28);p.add(sign);
   }
   if(b.style==='burger'){
    const front=b.d*.5;
    box(p,1.81,2.25,.12,.10,1.24,front+.104,0x273c42);
    box(p,1.48,1.44,.07,.10,1.46,front+.196,0x719398);
    box(p,.054,1.41,.049,.1,1.46,front+.246,0x374a4c);
    box(p,.09,.23,.09,.63,1.22,front+.251,0xf0ca93);
    box(p,.24,.18,.07,.38,1.78,front+.244,0x3b685a);
    const sign=asSign(T,'MILE ZERO BURGER · OPEN');sign.position.set(.1,3.22,front+.31);sign.scale.set(6.5,1.05,1);p.add(sign);
   }
   if(b.style==='market'){
    const f=b.d/2;
    box(p,11.5,.45,.21,0,.27,f+.11,0x5d6557);
    box(p,11.4,.075,.22,0,2.53,f+.18,0xc19761);
    box(p,2.07,.08,.67,0,.043,f+.53,0x68726a);
    for(const side of [-1,1]){
     const x=side*3.14;
     box(p,3.42,1.74,.16,x,1.43,f+.09,0x2e4548);
     box(p,3.18,1.50,.10,x,1.43,f+.19,0x6c8b8b);
     box(p,3.25,.07,.08,x,1.31,f+.25,0xddd0a0);
     box(p,.063,1.53,.08,x,1.43,f+.27,0x3d5958);
     box(p,3.53,.08,.32,x,.62,f+.20,0xa88f6d);
     box(p,.10,2.24,.12,side*4.99,1.34,f+.25,0x866948);
     box(p,.19,.39,.14,side*1.14,2.32,f+.30,0x745d40);
     box(p,.13,.22,.10,side*1.14,2.34,f+.39,0xffdda5);
    }
    const blade=asSign(T,'ARCADE RANGE','#f7e0b4');blade.scale.set(1.95,.44,1);blade.position.set(-3.18,1.80,f+.34);p.add(blade);
    const hours=asSign(T,'OPEN','#baebca');hours.scale.set(.77,.22,1);hours.position.set(.37,1.81,f+.36);p.add(hours);
    box(p,1.74,2.15,.12,0,1.19,f+.15,0x263d51);
    box(p,1.43,1.49,.07,0,1.47,f+.25,0x7193a0);
    box(p,.06,1.43,.055,0,1.46,f+.29,0x344e63);
    for(const x of [-2.42,2.42]){
     box(p,.97,.57,.065,x,1.53,f+.23,0x354a60);
     box(p,.80,.035,.07,x,1.55,f+.28,0x95d3d5);
    }
   }
   if(b.style==='balcony'){
    const z=b.d*.5;
    box(p,1.66,2.18,.12,.10,1.20,z+.15,0x304649);
    box(p,1.40,1.48,.055,.10,1.44,z+.245,0x7ea19b);
    box(p,.048,1.48,.038,.10,1.44,z+.288,0xb89f79);
    box(p,.074,.24,.08,.62,1.16,z+.288,0xd7b47e);
    for(const x of [-2.68,2.68]){
     box(p,.83,.55,.12,x,1.18,z+.18,0x395b5a);
     box(p,.81,.09,.049,x,1.53,z+.198,0xdac2a0);
    }
   }
   if(b.style==='balcony')for(let j=1;j<=3;j++)for(const side of [-1,1]){
    const x=side*b.w*.255,y=2.35+j*2.35;
    box(p,3.3,.15,1.04,x,y,b.d*.5+.48,0xbbac8f);
    box(p,3.3,.053,.061,x,y+.68,b.d*.5+.98,0xe5ca9e);
    for(let k=0;k<5;k++)box(p,.047,.60,.045,x-1.45+k*.72,y+.34,b.d*.5+.98,0xe5ca9e);
   }
   if(b.style==='cafe'||b.style==='bakery'){
    for(const x of [-b.w*.35,b.w*.35]){
     cyl(p,.58,.58,.075,x,.68,b.d*.5+1.82,0xa8866d,8);
     cyl(p,.09,.11,.61,x,.34,b.d*.5+1.82,0x5e625b,5);
     cyl(p,.10,.10,.81,x,1.26,b.d*.5+1.82,0x53554a,5);
     cyl(p,0,.93,.36,x,1.81,b.d*.5+1.82,0xd07956,8);
    }
   }
  }else{
   const z=b.d*.5+.83;
   box(p,Math.min(b.w*.68,9.2),.22,1.82,0,2.58,z,0x72857d);
   for(const s of [-1,1])box(p,.20,2.45,.20,s*Math.min(b.w*.31,4.2),1.25,z+.58,trim);
   if(i>=12){
    const sign=asSign(T,b.name.toUpperCase());sign.position.set(0,3.22,b.d*.5+.24);p.add(sign);
   }
   if(b.style==='brick'){
    const sign=asSign(T,'MERIDIAN TOWER');sign.position.set(0,3.16,b.d*.5+.26);p.add(sign);
   }
   if(b.style==='civic'){
    for(const x of [-3.5,-1.75,1.75,3.5])cyl(p,.23,.28,3.30,x,1.67,z+.38,trim,8);
   }
  }
  for(const s of [-1,1]){
   box(p,.82,.32,.72,s*(b.w*.5+.73),.19,b.d*.5+.51,0x8c7961);
   blob(p,.35,s*(b.w*.5+.73),.48,b.d*.5+.51,0x698350,1.05,.8,1);
  }
  if(!shop&&i%2===0)tree(p,b.w*.50+.95,-b.d*.42,3.4+i%3*.30,(i+2)%4);
  // Sprites are signs, not geometry; keep them when batching the static mesh layers.
  const labels=p.children.filter(o=>o.isSprite);
  pack(p);p.add(...labels);p.position.set(b.x,0,b.z);p.rotation.y=b.yaw;scene.add(p);
 }
}
