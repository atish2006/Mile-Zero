// Canvas fallback for devices where a WebGL context cannot be created.
export function canvasRenderer(T){
 const domElement=document.createElement('canvas'),ctx=domElement.getContext('2d',{alpha:false});
 const visible=new T.Frustum(), cameraMatrix=new T.Matrix4(), p=new T.Vector3(),list=[],colors=new Map(),sky='#9ebbb5';
 let w=1,h=1,cx=.5,cy=.5,scale=1;
 function setSize(width,height){w=Math.round(width);h=Math.round(height);cx=w/2;cy=h/2;domElement.width=w;domElement.height=h;}
 function fill(base,v,z){
  const key=base+':'+v+':'+z;
  if(!colors.has(key)){
   const fog=Math.min(.85,Math.pow(z/180,1.8)), rgb=[base>>16,(base>>8)&255,base&255];
   colors.set(key,'rgb('+rgb.map((c,i)=>Math.round(c*v*(1-fog)+[167,188,174][i]*fog)).join(',')+')');
  }
  return colors.get(key);
 }
 function clip(a,b,c){
  const pts=[a,b,c],out=[];
  for(let i=0;i<3;i++){
   const u=pts[i],v=pts[(i+1)%3],inside=u[2]>=.15,next=v[2]>=.15;
   if(inside)out.push(u);
   if(inside!==next){const t=(.15-u[2])/(v[2]-u[2]);out.push([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t,.15]);}
  }return out;
 }
 function project(v){return [cx+v[0]*scale/v[2],cy-v[1]*scale/v[2]];}
 function render(scene,camera){
  camera.updateMatrixWorld();scene.updateMatrixWorld();scale=cy/Math.tan(camera.fov*Math.PI/360);
  visible.setFromProjectionMatrix(cameraMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  ctx.fillStyle=scene.background?.isColor?scene.background.getStyle():sky;ctx.fillRect(0,0,w,h);list.length=0;
  if(colors.size>7000)colors.clear();
  scene.traverseVisible(o=>{
   if(o.isSprite){
    o.getWorldPosition(p).applyMatrix4(camera.matrixWorldInverse);const dep=-p.z;
    if(dep>.5&&dep<(o.userData.cloud?320:135)&&o.material.map?.image){
     const [x,y]=project([p.x,p.y,dep]),sx=o.scale.x*scale/dep,sy=o.scale.y*scale/dep;
     if(x+sx/2>0&&x-sx/2<w&&y+sy/2>0&&y-sy/2<h)
       list.push({image:o.material.map.image,x,y,sx,sy,z:dep,alpha:o.material.opacity});
    }return;
   }
   if(!o.isMesh)return;
   if(o.parent.userData.staticChunk&&!visible.intersectsObject(o))return;
   const geo=o.geometry,attr=geo.attributes.position,idx=geo.index,col=o.material.color.getHex(),normal=geo.attributes.normal;
   o.getWorldPosition(p).applyMatrix4(camera.matrixWorldInverse);
   if(o.position.y>.08 && !o.parent.isGroup && (p.z>12||p.z<-170))return;
   const m=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
   const nm=new T.Matrix3().getNormalMatrix(o.matrixWorld);
   const pts=Array.from({length:attr.count},(_,i)=>{p.fromBufferAttribute(attr,i).applyMatrix4(m);return[p.x,p.y,-p.z];});
   const layer=o.userData.groundPriority||(o.position.y<.08&&!o.parent.isGroup?1000-o.position.y*12500:0);
   for(let j=0,n=idx?idx.count:attr.count;j<n;j+=3){
    const i0=idx?idx.getX(j):j,i1=idx?idx.getX(j+1):j+1,i2=idx?idx.getX(j+2):j+2;
    const a=pts[i0],b=pts[i1],c=pts[i2];
    if(Math.max(a[2],b[2],c[2])<.15)continue;
    const raw=Math.min(a[2],b[2],c[2])>=.15?[a,b,c]:clip(a,b,c);
    if(raw.length<3)continue;
    const q=raw.map(project),u=q[0],v=q[1],t=q[2];
    if((v[0]-u[0])*(t[1]-u[1])-(v[1]-u[1])*(t[0]-u[0])>=0)continue;
    if(q.every(pt=>pt[0]<0)||q.every(pt=>pt[0]>w)||q.every(pt=>pt[1]<0)||q.every(pt=>pt[1]>h))continue;
    p.fromBufferAttribute(normal,i0).applyNormalMatrix(nm);
    const light=Math.round((.69+.28*Math.max(0,-.45*p.x+.78*p.y+.43*p.z))*12)/12;
    const d=Math.max(0,(a[2]+b[2]+c[2])/3);
    list.push({q,col,light,d:Math.floor(d*(o.userData.cloud?.42:1)/4)*4,z:d+layer-(o.userData.depthBias||0),tightFill:o.userData.tightFill});
   }
  });
  list.sort((a,b)=>b.z-a.z);
  for(const f of list){
   if(f.image){ctx.globalAlpha=f.alpha??1;ctx.drawImage(f.image,f.x-f.sx/2,f.y-f.sy/2,f.sx,f.sy);ctx.globalAlpha=1;continue;}
   ctx.beginPath();ctx.moveTo(...f.q[0]);for(let i=1;i<f.q.length;i++)ctx.lineTo(...f.q[i]);ctx.closePath();
   ctx.fillStyle=fill(f.col,f.light,f.d);ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=f.tightFill?.85:.32;ctx.stroke();ctx.fill();
  }
 }
 return {domElement,render,setSize,setPixelRatio(){}};
}