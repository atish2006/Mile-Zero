// Original procedural interpretation of the orange car in Birju Raikwar's turntable.
// LP560-4 package dimensions, in metres. Forward is -Z.
export const GALLARDO=Object.freeze({
 length:4.345,width:1.900,height:1.165,wheelbase:2.560,
 frontTrack:1.632,rearTrack:1.597,frontAxle:-1.200,rearAxle:1.360,
 seatZ:-.18,doorZ:-.16,eyeHeight:1.065
});
const bodyRows=[
 // z, half width, centre height, shoulder height
 [-2.161,.797,.402,.387],[-2.02,.856,.467,.459],[-1.81,.905,.537,.549],
 [-1.52,.938,.572,.630],[-1.20,.950,.614,.706],[-.91,.927,.663,.688],
 [-.63,.907,.706,.693],[-.30,.898,.718,.702],[.08,.897,.722,.701],
 [.49,.914,.727,.706],[.83,.934,.739,.720],[1.12,.944,.748,.733],
 [1.36,.950,.753,.738],[1.73,.940,.742,.718],[1.99,.919,.716,.682],[2.161,.886,.676,.644]
];
const roofRows=[
 // z, glass edge half-width, centre top, side base
 [-.985,.713,.656,.648],[-.744,.687,.786,.693],[-.476,.642,.928,.712],
 [-.246,.608,1.051,.721],[-.064,.582,1.127,.730],[.125,.564,1.156,.734],
 [.302,.555,1.165,.742],[.472,.550,1.160,.747],[.669,.529,1.128,.752],
 [.87,.503,1.062,.756],[1.102,.477,.968,.759],[1.34,.437,.873,.764],
 [1.60,.372,.773,.751],[1.77,.296,.757,.749]
];
const lerp=(a,b,t)=>a+(b-a)*t;
const coords=(rows,z)=>{
 let k=rows.findIndex(row=>row[0]>=z);
 if(k===0)return rows[0].slice(1);
 if(k<0)return rows.at(-1).slice(1);
 const a=rows[k-1],b=rows[k],t=(z-a[0])/(b[0]-a[0]);
 return a.slice(1).map((x,i)=>lerp(x,b[i+1],t));
};
const wheelSpecs=[
 {z:GALLARDO.frontAxle, track:GALLARDO.frontTrack, radius:.32355, width:.235},
 {z:GALLARDO.rearAxle, track:GALLARDO.rearTrack, radius:.34055, width:.295},
];
function arch(z){
 let y=.109;
 for(const w of wheelSpecs){
  const r=w.radius+.042,d=Math.abs(z-w.z);
  if(d<r)y=Math.max(y,w.radius+Math.sqrt(r*r-d*d));
 }
 return y;
}
export function makeGallardo(T){
 const car=new T.Group();car.name='Mile Zero / Gallardo LP560-4 recreation';
 const frontWheels=[],spinners=[];
 const paint=new T.MeshPhysicalMaterial({color:0xff8b10,roughness:.29,metalness:.13,clearcoat:.72,clearcoatRoughness:.26});
 const dark=new T.MeshStandardMaterial({color:0x14171b,roughness:.62,metalness:.13});
 const gloss=new T.MeshStandardMaterial({color:0x607dca,roughness:.27,metalness:.20});
 const rubber=new T.MeshStandardMaterial({color:0x14191c,roughness:.86});
 const alloy=new T.MeshStandardMaterial({color:0xb9c2cf,roughness:.34,metalness:.65});
 const disk=new T.MeshStandardMaterial({color:0x77797a,roughness:.56,metalness:.36});
 const red=new T.MeshStandardMaterial({color:0xe72816,emissive:0x630803,emissiveIntensity:.68,roughness:.34});
 const lampBlue=new T.MeshStandardMaterial({color:0x293a58,emissive:0x141d32,emissiveIntensity:.15,roughness:.24});
 const glassEdge=new T.MeshStandardMaterial({color:0x1f2c44,roughness:.5});
 const panelShade=new T.MeshStandardMaterial({color:0xc26309,roughness:.47});
 const panelCrease=new T.MeshStandardMaterial({color:0x9f5007,roughness:.53});
 const pinstripe=new T.MeshBasicMaterial({color:0xffa42c});
 const tailCore=new T.MeshBasicMaterial({color:0xff5947});
 const trim=new T.MeshStandardMaterial({color:0x929aa1,roughness:.43,metalness:.38});
 function mesh(geo,mat,parent=car,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
 }
 const box=(w,h,d,mat,x,y,z,parent)=>mesh(new T.BoxGeometry(w,h,d),mat,parent,x,y,z);
 function geom(pts,idx){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));g.setIndex(idx);g.computeVertexNormals();return g;
 }
 function patch(points,mat,reverse=false,bias=0){
  const edges=[];
  for(let i=1;i<points.length-1;i++)edges.push(...(reverse?[0,i+1,i]:[0,i,i+1]));
  const m=mesh(geom(points,edges),mat);m.userData.depthBias=bias;return m;
 }
 // Body loft: nose, fender shoulders, doors, rear quarters, and real arch cut-outs.
 const steps=[...new Set([...bodyRows.map(row=>row[0]),-.76,.34,.57,.70,.87,.96,...wheelSpecs.flatMap(w=>Array.from({length:13},(_,i)=>w.z+(w.radius+.042)*(i/6-1)))])].sort((a,b)=>a-b);
 const ring=z=>{
  const [w,top,shoulder]=coords(bodyRows,z),low=Math.min(arch(z),shoulder-.006);
  const recess=coords([[.34,0],[.57,.020],[.70,.049],[.87,.060],[.96,0]],z)[0];
  const lip=Math.min(w,.973*w+(.020*((low>.3)?1:0)));
  const half=[[0,top],[.38*w,top-.005],[.67*w,lerp(top,shoulder,.64)],[.85*w,shoulder],
              [.967*w,Math.max(low,shoulder-.049)],
              [w,Math.max(low+.003,shoulder-.108)],
              [lip-recess,Math.max(low+.002,.340)],[.939*w,low]];

  return [...half.slice(1).reverse().map(([x,y])=>[-x,y,z]),...half.map(([x,y])=>[x,y,z])];
 };
 const body=steps.flatMap(ring), bi=[], width=15;
 for(let j=0;j<steps.length-1;j++)for(let i=0;i<width-1;i++){
  const n=j*width+i;bi.push(n,n+width,n+1,n+1,n+width,n+width+1);
 }
 const shell=mesh(geom(body,bi),paint);shell.name="Sculpted body shell";shell.userData.tightFill=true;
 // Subdivided trim follows the sculpted surface instead of intersecting it.
 function decal(points, mat, map, reverse=false,bias=.035,detail=2){
  const verts=[], ix=[];
  function split(a,b,c,left){
   if(!left){const j=verts.length;verts.push(map(a),map(b),map(c));ix.push(...(reverse?[j,j+2,j+1]:[j,j+1,j+2]));return;}
   const mid=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5],ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
   split(a,ab,ca,left-1);split(ab,b,bc,left-1);split(ca,bc,c,left-1);split(ab,bc,ca,left-1);
  }
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(points.map(([x,y])=>new T.Vector2(x,y)),[]))
   split(points[a],points[b],points[c],detail);
  const m=mesh(geom(verts,ix),mat);m.userData.depthBias=bias;m.userData.tightFill=true;return m;
 }
 function outerAt(z,value,sideSurface){
  const points=ring(z).slice(7);
  let out=0;
  for(let i=0;i<points.length-1;i++){
   const a=points[i],b=points[i+1],coord=sideSurface?1:0,result=sideSurface?0:1;
   if(value>=Math.min(a[coord],b[coord])&&value<=Math.max(a[coord],b[coord])){
    const t=(value-a[coord])/(b[coord]-a[coord]||1e-8);
    out=Math.max(out,lerp(a[result],b[result],t));
   }
  }
  return out;
 }
 // Orange lower lip, narrow central wedge and two large tapered black apertures.
 const facade=(z)=>[[-.771,.128,z],[.771,.128,z],[.798,.213,z],[.789,.366,z],
   [.708,.391,z],[0,.410,z],[-.708,.391,z],[-.789,.366,z],[-.798,.213,z]];
 patch(facade(-2.161),paint,true);
 patch([[-.771,.133,-GALLARDO.length/2],[-.814,.129,-2.035],
        [.814,.129,-2.035],[.771,.133,-GALLARDO.length/2]],paint);
 patch([[-.274,.159,-2.165],[.274,.159,-2.165],[.232,.213,-2.165],[-.232,.213,-2.165]],panelShade,true,.17);
 patch([[-.231,.214,-2.166],[.231,.214,-2.166],[.194,.261,-2.166],[-.194,.261,-2.166]],panelCrease,true,.18);
 for(const side of [-1,1]){
  const front=(pts,z)=>pts.map(([x,y])=>[side*x,y,z]);
  const opening=[[.205,.326],[.741,.379],[.780,.284],[.773,.190],[.723,.14],[.320,.14]];
  patch(front(opening,-2.166),pinstripe,side<0,.12);
  patch(front(opening.map(([x,y])=>[lerp(.52,x,.956),lerp(.249,y,.918)]),-2.168),rubber,side<0,.15);
 }
 for(const side of [-1,1])box(.11,.059,1.53,panelShade,side*.825,.135,.087);

 // Separate blue glass panels with slim orange roof rails and a crisp swept window edge.
 const rou=[-1,-.91,-.73,-.49,-.24,0,.24,.49,.73,.91,1];
 const roZ=roofRows.map(r=>r[0]);
 const roofPoint=(u,z,offset=0)=>{
  const [w,y,base]=coords(roofRows,z);
  const f=Math.pow(Math.max(0,1-Math.pow(Math.abs(u),3.02)),.82);
  return [u*w,base+(y-base)*f+offset,z];
 };
 // Split the roof surface at every window boundary, rather than painting panes over a second mesh.
 // Coordinates are (signed width fraction, longitudinal metres). Panes are convex and counterclockwise.
 const sideGlass=[[.964,-.609],[.965,1.052],[.917,.997],[.780,.735],
  [.681,.484],[.644,.187],[.673,-.069],[.761,-.340]];
 const panes=[
  [[-.89,-.922],[.89,-.922],[.77,-.490],[.665,-.135],[-.665,-.135],[-.77,-.490]],
  sideGlass,sideGlass.map(([u,z])=>[-u,z]).reverse(),
  [[-.57,.765],[.57,.765],[.70,1.294],[.67,1.408],[-.67,1.408],[-.70,1.294]]
 ];
 const paintPolys=[],glassPolys=[];
 function splitAtEdge(poly,a,b){
  const inward=[],outward=[],cross=([u,z])=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(u-a[0]);
  for(let n=0;n<poly.length;n++){
   const p=poly[n],q=poly[(n+1)%poly.length],f=cross(p),g=cross(q);
   (f>=0?inward:outward).push(p);
   if((f>=0)!==(g>=0)){
    const t=f/(f-g),intersection=[lerp(p[0],q[0],t),lerp(p[1],q[1],t)];
    inward.push(intersection);outward.push(intersection);
   }
  }
  return [inward,outward];
 }
 for(let j=0;j<roZ.length-1;j++)for(let i=0;i<rou.length-1;i++){
  const u=rou[i],v=rou[i+1],z=roZ[j],w=roZ[j+1];
  let paintParts=[[[u,z],[v,z],[v,w],[u,w]]];
  for(const pane of panes){
   const rest=[];
   for(let part of paintParts){
    for(let k=0;k<pane.length&&part.length>=3;k++){
     const [inside,outside]=splitAtEdge(part,pane[k],pane[(k+1)%pane.length]);
     if(outside.length>=3)rest.push(outside);
     part=inside;
    }
    if(part.length>=3)glassPolys.push(part);
   }
   paintParts=rest;
  }
  paintPolys.push(...paintParts);
 }
 for(const [mat,polys,name] of [[paint,paintPolys,'Roof paint'],[gloss,glassPolys,'Flush window glazing']]){
  const pts=[],normals=[],tri=[];
  for(const poly of polys){
   const area=poly.reduce((s,p,i)=>{const q=poly[(i+1)%poly.length];return s+p[0]*q[1]-p[1]*q[0]},0);
   if(Math.abs(area)<1e-9)continue;
   const start=pts.length;
   for(const [u,z] of poly){
    pts.push(roofPoint(u,z));
    const at=(x,y)=>new T.Vector3(...roofPoint(x,y));
    const du=at(Math.min(1,u+.001),z).sub(at(Math.max(-1,u-.001),z));
    const dz=at(u,z+.001).sub(at(u,z-.001));
    normals.push(...dz.cross(du).normalize().toArray());
   }
   for(let n=1;n<poly.length-1;n++)tri.push(start,start+n+1,start+n);
  }
  const g=geom(pts,tri);
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  const m=mesh(g,mat);m.name=name;m.userData.tightFill=true;
 }
 // Slim black wipers on the windscreen, not graphics floating over the hood.
 for(const u of [-.37,.37]){
  const segment=[[u-.31,-.883],[u+.33,-.834],[u+.33,-.815],[u-.31,-.870]];
  decal(segment,glassEdge,([v,z])=>roofPoint(v,z,.012),true,.10,1);
 }
 // Engine deck slots, dark angular headlights and a recessed body-color side intake.
 for(const z of [1.467,1.542,1.616,1.690]){
  decal([[-.57,z],[.57,z],[.57,z+.017],[-.57,z+.017]],dark,
   ([u,v])=>roofPoint(u,v,.008),true,.10,1);
 }
 const badge=[[-.022,-1.790],[.022,-1.790],[.013,-1.755],[0,-1.746],[-.013,-1.755]];
 decal(badge,dark,([x,z])=>[x,outerAt(z,Math.abs(x),false)+.006,z],true,.08,0);
 for(const side of [-1,1]){
  const top=(gap)=>([x,z])=>[side*x,outerAt(z,x,false)+gap,z];
  const lens=[[.506,-1.998],[.714,-1.966],[.753,-1.879],[.724,-1.593],[.634,-1.673]];
  decal(lens,glassEdge,top(.010),side>0,.16);
  decal(lens.map(([x,z])=>[lerp(.65,x,.91),lerp(-1.77,z,.93)]),lampBlue,top(.015),side>0,.18);
  const sideMap=(gap)=>([y,z])=>[side*Math.min(.950,outerAt(z,y,true)+gap),y,z];
  const panel=(poly,mat,gap=.008,bias=.07)=>decal(poly,mat,sideMap(gap),side<0,bias);
  panel([[.526,-.748],[.543,.022],[.538,.691],[.523,.872],[.512,.815],[.526,.026],[.518,-.744]],panelShade);
  panel([[.524,.871],[.511,.831],[.438,.759],[.227,.620],[.224,.589],[.284,.627],[.438,.708],[.523,.762]],panelCrease,.013,.10);
  panel([[.513,.756],[.520,.267],[.234,.452],[.224,.586],[.286,.629],[.443,.712]],panelShade,.010,.09);
  panel([[.207,-.71],[.214,.581],[.206,.742],[.190,.395],[.192,-.65]],panelCrease,.009,.10);
  panel([[.609,.395],[.621,.579],[.606,.575],[.595,.410]],panelCrease,.010,.10);
  panel([[.180,-1.72],[.348,-1.690],[.459,-1.651],[.414,-1.678],[.225,-1.750],[.167,-1.765]],panelCrease,.009,.10);
  const mirror=mesh(new T.SphereGeometry(1,12,8),paint,car,side*.857,.779,-.452);
  mirror.scale.set(.089,.042,.106);mirror.rotation.y=side*.25;
  box(.095,.036,.049,panelShade,side*.776,.741,-.450);
  const mirrorFace=mesh(new T.CircleGeometry(1,12),gloss,car,side*.861,.779,-.367);
  mirrorFace.scale.set(.068,.03,1);mirrorFace.rotation.y=side*.25;
 }
 // Red trapezoid lamps cap one long grille; bumper has three openings divided by orange pillars.
 patch([[-.822,.152,2.161],[.822,.152,2.161],[.891,.319,2.161],[.891,.482,2.161],
        [.820,.636,2.161],[0,.675,2.161],[-.820,.636,2.161],[-.891,.482,2.161],[-.891,.319,2.161]],paint);
 patch([[-.822,.481,2.166],[.822,.481,2.166],[.856,.581,2.166],[-.856,.581,2.166]],rubber,false,.21);
 patch([[-.826,.159,GALLARDO.length/2],[.826,.159,GALLARDO.length/2],[.780,.211,2.162],[-.780,.211,2.162]],panelShade,false,.13);
 patch([[-.297,.219,2.166],[.297,.219,2.166],[.310,.320,2.166],[-.310,.320,2.166]],rubber,false,.21);
 patch([[-.157,.181,2.169],[.157,.181,2.169],[.163,.201,2.169],[-.163,.201,2.169]],red,false,.25);
 patch([[-.380,.337,2.165],[.380,.337,2.165],[.424,.36,2.165],[-.424,.36,2.165]],panelShade,false,.18);
 for(const side of [-1,1]){
  const back=(pts,z)=>pts.map(([x,y])=>[side*x,y,z]);
  patch(back([[.442,.581],[.857,.581],[.824,.662],[.482,.673]],2.170),red,side<0,.25);
  patch(back([[.481,.636],[.806,.628],[.803,.649],[.492,.660]],2.171),tailCore,side<0,.27);
  patch(back([[.435,.218],[.734,.218],[.762,.282],[.465,.315]],2.168),rubber,side<0,.24);
  // Shadowed exhaust outlets are recessed into the lower corner openings.
  patch(back([[.552,.242],[.716,.242],[.734,.264],[.567,.278]],2.170),dark,side<0,.25);
 }
 // Small metallic wordmark suggestion, without raster textures.
 patch([[-.098,.610,2.165],[.104,.612,2.165],[.131,.626,2.165],[-.081,.622,2.165]],trim,false,.25);
 // Real wheel tracks and tyre sizes; pivot rigs animate steering and wheel rotation independently.
 for(const [axle,w] of wheelSpecs.entries())for(const side of [-1,1]){
  const pivot=new T.Group();pivot.position.set(side*w.track/2,w.radius,w.z);car.add(pivot);
  pivot.name=axle===0?'front wheel pivot':'rear wheel pivot';
  if(!axle)frontWheels.push(pivot);
  const spin=new T.Group();pivot.add(spin);spinners.push({spin,radius:w.radius,speedAngle:0});
  const tread=new T.LatheGeometry(
   [[.74,-.5],[.91,-.5],[.985,-.417],[1,-.29],[1,.29],[.985,.417],[.91,.5],[.74,.5],[.74,-.5]]
   .map(([r,a])=>new T.Vector2(r*w.radius,a*w.width)),24);
  mesh(tread,rubber,spin).rotation.z=Math.PI/2;
  const outer=side*(w.width*.5-.01),rimR=w.radius*.78;
  const drum=mesh(new T.CylinderGeometry(rimR,rimR,.044,20),dark,spin,outer-side*.025);
  drum.rotation.z=Math.PI/2;
  const rotor=mesh(new T.CylinderGeometry(rimR*.76,rimR*.76,.014,20),disk,pivot,outer-side*.014);
  rotor.rotation.z=Math.PI/2;
  box(.018,.080,.065,red,outer-side*.005,rimR*.55,.055,pivot);
  const rim=mesh(new T.TorusGeometry(rimR*.92,.016,6,24),alloy,spin,outer);
  rim.rotation.y=Math.PI/2;
  // Layered Y spokes, characteristic of the silver mesh wheels in the turntable.
  const spokes=[],spi=[];
  const v=(ang,rad,ax)=>[outer+side*ax,Math.sin(ang)*rimR*rad,Math.cos(ang)*rimR*rad];
  const bar=(a,r,b,q,width)=>{
   const start=spokes.length;
   spokes.push(v(a-width,r,.009),v(a+width,r,.009),v(b+width*.70,q,.006),v(b-width*.70,q,.006));
   spi.push(...(side<0?[start,start+2,start+1,start,start+3,start+2]:[start,start+1,start+2,start,start+2,start+3]));
  };
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5;
   bar(a,.132,a,.50,.055);
   for(const branch of [-1,1])bar(a,.40,a+branch*.135,.916,.047);
  }
  mesh(geom(spokes,spi),alloy,spin).userData.depthBias=.026;
  const hub=mesh(new T.CylinderGeometry(.043,.043,.03,14),alloy,spin,outer-side*.006);
  hub.rotation.z=Math.PI/2;
 }
 return {car,frontWheels,spinners};
}
