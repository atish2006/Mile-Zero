// Original low-poly lake workboat, modeled from the supplied side view.
export const BOAT_BERTH=Object.freeze({x:43.25,z:133.27,yaw:Math.PI/2-.034});
export const BOAT_SIZE=Object.freeze({length:7.54,width:2.86});
const ring=[
 [0,-3.95], [1.0,-3.38],[1.36,-2.46],[1.43,-.80],[1.40,1.65],[1.27,3.12],[.96,3.59],
 [-.96,3.59],[-1.27,3.12],[-1.40,1.65],[-1.43,-.80],[-1.36,-2.46],[-1.0,-3.38]
];
export const berthPoint=(u,v)=>({
 x:BOAT_BERTH.x+Math.cos(BOAT_BERTH.yaw)*u+Math.sin(BOAT_BERTH.yaw)*v,
 z:BOAT_BERTH.z-Math.sin(BOAT_BERTH.yaw)*u+Math.cos(BOAT_BERTH.yaw)*v
});
export const boatOutline=()=>ring.map(p=>berthPoint(...p));
export function boatFloat(time){
 return {y:.075+.029*Math.sin(time*1.18),pitch:.014*Math.sin(time*.92+.9),roll:.024*Math.sin(time*1.04-.6)};
}
export function addFernwaterBoat(T,scene,reduced=false){
 const root=new T.Group();root.name='Fernwater timber workboat';scene.add(root);
 const paints=new Map();
 function mat(hex){
  if(!paints.has(hex))paints.set(hex,new T.MeshStandardMaterial({color:hex,flatShading:true,roughness:.76}));
  return paints.get(hex);
 }
 function mesh(parent,geo,color,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat(color));m.position.set(x,y,z);parent.add(m);return m;
 }
 function box(w,h,d,x,y,z,color,parent=root){return mesh(parent,new T.BoxGeometry(w,h,d),color,x,y,z);}
 const V=a=>new T.Vector3(...a);
 const up=new T.Vector3(0,1,0);
 function align(m,a,b){
  const d=V(b).sub(V(a));m.position.copy(V(a)).addScaledVector(d,.5);
  m.scale.y=d.length();m.quaternion.setFromUnitVectors(up,d.normalize());
 }
 function rod(a,b,r,color,parent=root,n=6){
  const m=mesh(parent,new T.CylinderGeometry(r*.94,r,1,n),color);
  align(m,a,b);return m;
 }
 function surface(tris,color){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(tris.flat(2),3));
  geo.computeVertexNormals();return mesh(root,geo,color);
 }
 // Outward-facing hull skin, inset deck, and a thick timber rubbing rail.
 const side=(low,high,colors)=>{
  for(let k=0;k<ring.length;k++){
   const n=(k+1)%ring.length;
   const a=low[k],b=low[n],c=high[n],d=high[k];
   surface([[a,d,b],[d,c,b]],colors[k%colors.length]);
  }
 };
 const outline=(sx,sz,y,boatSheer=0)=>ring.map(([x,z])=>[x*sx,y+boatSheer*(z<-2.2?(-z-2.2)/1.75:z>2.5?(z-2.5)*.23:0),z*sz]);
 const keel=outline(.57,.78,-.19,.17),chine=outline(.90,.94,.17,.10),top=outline(1,1,.60,.15),cap=outline(1.009,1.006,.747,.15);
 const inner=outline(.851,.956,.742,.15),floor=outline(.81,.94,.431,.09);
 side(keel,chine,[0x212a2a,0x273030,0x293332]);side(chine,top,[0x343b3a,0x29302f,0x303636,0x303838]);
 side(top,cap,[0xa27b4f,0xb18b57,0xab8251,0xb08756]);
 for(let k=0;k<ring.length;k++){
  const n=(k+1)%ring.length;
  surface([[cap[k],inner[k],cap[n]],[inner[k],inner[n],cap[n]]],k%3===0?0xc3a373:0xba9261);
  surface([[floor[k],floor[n],inner[k]],[inner[k],floor[n],inner[n]]],k%3===0?0x927245:0x7e623e);
  surface([[[0,.427,0],floor[n],floor[k]]],k%3===0?0x776854:0x81705b);
 }
 for(let k=0;k<10;k++)box(2.18,.015,.026,0,.446,-2.65+k*.575,0x675744);
 // The forward wheelhouse has angled front and side glass and a stepped pale roof.
 const ink=0x203740,white=0xd3d1bf;
 box(1.80,.68,2.60,0,.786,-.84,0x596060);
 function glazedGrid(us,vs,point,reverse,colorAt){
  for(let u=0;u<us.length-1;u++)for(let v=0;v<vs.length-1;v++){
   const a=point(us[u],vs[v]),b=point(us[u+1],vs[v]),c=point(us[u+1],vs[v+1]),d=point(us[u],vs[v+1]);
   surface(reverse?[[a,c,b],[a,d,c]]:[[a,b,c],[a,c,d]],colorAt(u,v));
  }
 }
 for(const f of [true,false])for(const s of [-1,1]){
  glazedGrid([0,.10,.91,1],[0,.13,.77,.82,1],(u,v)=>
   [s*u*(.89+.039*v),1.12+.73*v,f?-2.17-.19*v:.49+.04*v],f?s>0:s<0,
   (u,v)=>u===1&&v===1?ink:u===1&&v===2?0x3d545d:white);
 }
 for(const s of [-1,1]){
  glazedGrid([0,.04,.28,.33,.625,.67,.945,1],[0,.13,.77,.82,1],(u,v)=>
   [s*(.89+.039*v),1.12+.73*v,-2.17-.19*v+u*(2.66+.23*v)],s>0,
   (u,v)=>u%2===1&&v===1?(u===1?0x2a424a:ink):u%2===1&&v===2?0x465f66:white);
  box(.06,.112,2.76,s*.905,1.158,-.86,0x485455);
 }
 box(2.02,.108,3.04,0,1.891,-.92,0xc2bca9);
 box(1.59,.075,1.26,0,1.978,-1.29,0xd3cfc0);
 box(.60,.093,.23,-.35,2.062,-1.9,0xebe6d5);
 box(.24,.068,.31,.42,1.963,-.24,0x48504c);
 rod([.39,2,-.27],[.38,2.50,-.28],.028,0x252d2e);
 rod([.38,2.49,-.28],[.29,2.96,-.32],.010,0x454d4c);
 rod([-.41,1.98,-.35],[-.43,2.41,-.38],.013,0x303938);
 box(.141,.074,.113,.976,1.82,-.07,0x729664);
 box(.141,.074,.113,-.976,1.82,-.07,0xb65b4a);
 // Aft deck, A-frame and hanging cables.
 const aft=2.79,hi=2.32;
 for(const s of [-1,1]){
  rod([s*1.02,.43,aft-.26],[s*.86,hi,aft-.06],.069,0x808b88);
  rod([s*1.02,.54,aft-.85],[s*.86,hi-.11,aft-.06],.048,0x73837f);
  box(.161,.153,.190,s*.86,hi-.02,aft-.06,0x93674e);
  rod([s*.86,hi-.06,aft-.06],[s*.86,hi+.30,aft+.62],.058,0x687571);
 }
 rod([-.92,hi+.30,aft+.62],[.92,hi+.30,aft+.62],.056,0x687571);
 function cable(a,b,sag,r,color){
  let prev=a;
  for(let i=1;i<=9;i++){
   const t=i/9,p=a.map((v,j)=>v+(b[j]-v)*t-(j===1?Math.sin(t*Math.PI)*sag:0));
   rod(prev,p,r,color,root,5);prev=p;
  }
 }
 cable([-.40,1.88,.52],[-.86,hi-.023,aft-.05],.31,.024,0xded8bc);
 cable([1.12,.79,1.12],[.86,hi-.023,aft-.05],.19,.024,0xded8bc);
 box(.85,.25,.52,0,.565,1.73,0x575e56);
 rod([-.33,.718,1.75],[.33,.718,1.75],.163,0x7e725f);
 box(.45,.22,.43,-.42,.564,1.05,0xa18759);
 for(const [side,z] of [[-1,2.70],[-1,3.04],[1,2.48],[1,2.87]]){
  const x=side*(z>2.9?1.31:1.40);
  rod([x,.62,z],[x,.12,z],.13,0xa35943,root,8);
  rod([x,.67,z],[x,.79,z+.03],.022,0xd1b184);
 }
 for(const [x,z] of [[.53,-3.3],[1.14,2.87]]){
  box(.135,.089,.23,x,.799,z,0x545d57);box(.22,.04,.09,x,.851,z,0x777a68);
 }
 const ties=[
  {dock:[36.61,.615,131.34],boat:new T.Vector3(.53,.813,-3.28)},
  {dock:[48.40,.615,131.34],boat:new T.Vector3(1.14,.804,2.87)}
 ].map(a=>({...a,parts:Array.from({length:6},()=>mesh(scene,new T.CylinderGeometry(.023,.023,1,5),0xc3b184))}));
 function update(time, state=BOAT_BERTH){
  const {y,pitch,roll}=boatFloat(reduced?0:time);
  root.position.set(state.x,y,state.z);
  root.rotation.set(pitch,state.yaw,roll,'YXZ');root.updateMatrixWorld(true);
  for(const {dock,boat,parts} of ties){
   for(const m of parts)m.visible=!state.phase||state.phase==='moored';
   if(!parts[0].visible)continue;
   const b=root.localToWorld(boat.clone()).toArray();let a=dock;
   parts.forEach((m,i)=>{
    const t=(i+1)/parts.length,point=dock.map((d,j)=>d+(b[j]-d)*t-(j===1?.13*Math.sin(t*Math.PI):0));
    align(m,a,point);a=point;
   });
  }
 }
 update(0);
 return {root,update};
}
