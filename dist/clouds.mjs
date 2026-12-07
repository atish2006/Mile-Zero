// Cloud positions are decorative: they do not participate in the flight model.
const BANDS=[
 // Horizon layer, staggered to leave clear sky between the silhouettes.
 [-124,22,-142,39,11],[-74,19,-132,33,11],[-22,26,-158,47,15],[31,24,-145,37,12],[94,30,-154,47,17],
 [148,25,-45,43,12],[153,21,12,34,9],[146,29,68,55,15],[125,24,139,45,16],[63,28,159,43,13],
 [-7,23,153,34,9],[-71,30,156,47,14],[-140,24,105,43,12],[-146,22,35,40,12],[-154,29,-47,47,15],
 // Middle layer, some above the road circuit and some beyond its edges.
 [-105,37,-96,34,13],[-62,34,-61,25,11],[-18,39,-83,39,13],[38,32,-95,32,10],[83,42,-53,37,13],
 [96,35,-4,31,14],[62,37,28,28,9],[94,38,74,41,14],[45,42,96,27,9],[-15,33,106,34,13],
 [-64,39,77,37,14],[-94,34,30,39,11],[-91,43,-18,33,11],
 // High clouds interspersed over the play area, with multiple openings for flying.
 [-73,54,-67,40,14],[-35,55,-23,26,11],[8,51,-53,30,13],[50,55,-11,42,16],
 [104,56,34,34,12],[44,54,57,31,12],[-11,56,43,41,15],[-76,55,54,29,11],
];
const SHAPES=[
 // Relative centres and radii: wide banks, compact cumulus, long wisps, tall banks.
 [[.16,.62,.15,.18],[.28,.55,.20,.20],[.38,.40,.18,.30],[.55,.37,.19,.29],[.69,.49,.18,.22],[.81,.56,.16,.18],[.48,.58,.28,.18]],
 [[.29,.60,.18,.19],[.40,.47,.20,.25],[.52,.34,.17,.30],[.65,.49,.17,.24],[.72,.62,.17,.17],[.51,.61,.23,.24]],
 [[.13,.60,.12,.13],[.22,.58,.16,.16],[.38,.49,.20,.18],[.52,.54,.22,.20],[.66,.49,.16,.19],[.78,.55,.17,.16],[.89,.57,.10,.13],[.47,.64,.30,.13]],
 [[.16,.63,.12,.14],[.31,.56,.17,.20],[.43,.30,.16,.275],[.57,.27,.17,.24],[.65,.41,.17,.22],[.76,.54,.16,.20],[.55,.58,.23,.20],[.86,.61,.13,.13]],
 [[.20,.66,.17,.16],[.33,.40,.15,.24],[.50,.42,.21,.28],[.64,.52,.22,.20],[.78,.60,.19,.19],[.44,.67,.21,.17]],
 [[.16,.63,.14,.15],[.30,.55,.17,.19],[.46,.52,.19,.19],[.63,.46,.18,.24],[.75,.53,.17,.17],[.83,.61,.15,.14],[.55,.64,.24,.15]]
];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const curve=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
const mix=(a,b,t)=>a+(b-a)*t;
const rand=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);

function paintCloud(T,shape,index){
 if(typeof document==='undefined')return null;
 const cvs=document.createElement('canvas'),w=280,h=144;
 cvs.width=w;cvs.height=h;
 const ctx=cvs.getContext('2d'),pixels=ctx.createImageData(w,h);
 const depth=new Float32Array(w*h),coverage=new Float32Array(w*h);
 const random=rand(129+index*91),puffs=[];
 for(const [x,y,a,b] of shape){
  puffs.push([x,y,a,b,.01+random()*.018,.080+b*.17]);
  for(let i=0;i<2;i++){
   const r=random();
   puffs.push([x+(random()-.5)*a,y+(random()-.48)*b,a*(.48+r*.18),b*(.48+r*.20),.037+random()*.032,.054+b*.12]);
  }
 }
 // Bake round lobe profiles with a soft union. Shading is computed from their slopes.
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=(i+.5)/w,v=(j+.5)/h;
  let z=0,alpha=0;
  for(const [x,y,a,b,bias,height] of puffs){
   const dx=(u-x)/a,dy=(v-y)/b,r=dx*dx+dy*dy;
   if(r>1.18)continue;
   alpha=1-(1-alpha)*(1-curve(1.18,.80,r));
   if(r<1){
    const d=bias+Math.sqrt(1-r)*height,k=Math.max(0,.027-Math.abs(z-d))/.027;
    z=Math.max(z,d)+k*k*.00675;
   }
  }
  const k=j*w+i;depth[k]=z;coverage[k]=alpha;
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=j*w+i,a=coverage[k];if(a<.002)continue;
  const dx=(depth[j*w+Math.min(w-1,i+1)]-depth[j*w+Math.max(0,i-1)])*w*.38;
  const dy=(depth[Math.min(h-1,j+1)*w+i]-depth[Math.max(0,j-1)*w+i])*h*.55;
  const facing=clamp((.54*dx+.69*dy+.76)/Math.hypot(dx,dy,1),-.25,1);
  const vertical=curve(.76,.25,j/h),lit=clamp(.31+facing*.43+.35*vertical);
  const warm=curve(.42,.78,j/h)*(.38+.18*index/SHAPES.length);
  const shadow=[mix(151,190,warm),mix(175,150,warm),mix(201,183,warm)];
  const high=[255,250,241],o=k*4;
  for(let c=0;c<3;c++)pixels.data[o+c]=Math.round(mix(shadow[c],high[c],lit));
  pixels.data[o+3]=Math.round(a*255);
 }
 ctx.putImageData(pixels,0,0);
 const map=new T.CanvasTexture(cvs);map.colorSpace=T.SRGBColorSpace;return map;
}
export function addClouds(T,scene,reducedMotion=false){
 const maps=SHAPES.map((s,index)=>paintCloud(T,s,index));
 const clouds=BANDS.map(([x,y,z,w,h],i)=>{
  const material=new T.SpriteMaterial({map:maps[(i*5+Math.floor(i/3))%maps.length],transparent:true,
    opacity:1,depthWrite:false,fog:false});
  const sprite=new T.Sprite(material);sprite.name='Cloud bank '+(i+1);sprite.userData.cloud=true;
  sprite.scale.set(w,h,1);
  const phase=i*1.83;
  scene.add(sprite);return {sprite,x,y,z,w,h,phase};
 });
 const tick=(seconds,camera)=>{
  for(const c of clouds){
   const t=reducedMotion?0:seconds;
   const x=c.x+(reducedMotion?0:Math.sin(t*.043+c.phase)*5.1),z=c.z+(reducedMotion?0:Math.sin(t*.032+c.phase*.71)*3.4);
   c.sprite.position.set(x,c.y,z);
   let opacity=.91;
   if(camera){
    const distance=Math.hypot(camera.x-x,camera.y-c.y,camera.z-z);
    // Eye-level clouds fade nearby so that rotor, runway, and route remain easy to see.
    const near=Math.hypot((camera.x-x)/(c.w*.48),(camera.y-c.y)/(c.h*.68),(camera.z-z)/(c.w*.48));
    opacity*=curve(.82,1.72,near)*mix(1,.57,curve(95,260,distance));
   }
   c.sprite.material.opacity=opacity;c.sprite.visible=opacity>.012;
  }
 };
 tick(0);return tick;
}
