// Distance-driven steps. The supporting foot stays at a fixed world position.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
export const WALK_SPEED=1.40,RUN_SPEED=4.23,HIP_WIDTH=.115,ANKLE_HEIGHT=.080;
const stance=(x,z,yaw,i)=>{
 const lateral=i===0?-HIP_WIDTH:HIP_WIDTH;
 return {x:x+Math.cos(yaw)*lateral,z:z-Math.sin(yaw)*lateral,y:0,yaw};
};
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function startGait(x=0,z=0,yaw=0){
 return {x,z,feet:[stance(x,z,yaw,0),stance(x,z,yaw,1)],swing:null,next:1,first:true,phase:0,moving:0};
}
export function advanceGait(g,x,z,yaw,speed,dt,onPlant){
 const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);
 if(!Number.isFinite(d)||d>2.1){Object.assign(g,startGait(x,z,yaw));return g;}
 const cx=g.x,cz=g.z,count=Math.max(1,Math.ceil(d/.065)),travel=d/count;
 g.moving=mix(g.moving,clamp(speed/2.25,0,1),1-Math.exp(-13*dt));
 for(let n=1;n<=count;n++){
  const px=cx+dx*n/count,pz=cz+dz*n/count;
  if(!g.swing&&travel>.0018){
   const i=g.next,run=clamp((speed-WALK_SPEED)/(RUN_SPEED-WALK_SPEED),0,1);
   const len=(g.first?.56:1)*mix(.408,.60,run),lead=mix(.199,.315,run);
   const target=stance(px+dx/d*(len+lead-travel),pz+dz/d*(len+lead-travel),yaw,i);
   g.first=false;
   g.swing={i,len,from:{...g.feet[i]},to:target,t:0,stepUp:mixedLift(speed)};
  }
  if(!g.swing){if(speed<.08)g.first=true;continue;}
  const a=g.swing;
  if(travel<.0018&&a.t<.84){
   const neutral=stance(px,pz,yaw,a.i);
   a.to.x=mix(a.to.x,neutral.x,.19);a.to.z=mix(a.to.z,neutral.z,.19);
   a.to.yaw+=angle(a.to.yaw,yaw)*.18;
  }
  a.t=clamp(a.t+(travel>.0018?travel/a.len:dt/count*2.9),0,1);
  const t=ease(a.t),arc=Math.sin(Math.PI*a.t);
  const f=g.feet[a.i];f.x=mix(a.from.x,a.to.x,t);f.z=mix(a.from.z,a.to.z,t);
  f.y=Math.pow(Math.max(0,arc),1.35)*a.stepUp;
  f.yaw=a.from.yaw+angle(a.from.yaw,a.to.yaw)*t;
  g.phase=(a.i===0?0:Math.PI)+a.t*Math.PI;
  if(a.t>=1){f.y=0;g.next=1-a.i;g.swing=null;onPlant?.(a.i,f.z-pz);}
 }
 g.x=x;g.z=z;return g;
}
const mixedLift=speed=>mix(.035,.123,clamp((speed-WALK_SPEED)/(RUN_SPEED-WALK_SPEED),0,1));
export const UPPER_LEG=.446, LOWER_LEG=.429;
const add=(a,b)=>a.map((n,i)=>n+b[i]);
const delta=(a,b)=>a.map((n,i)=>n-b[i]);
const scale=(a,s)=>a.map(n=>n*s);
const dot=(a,b)=>a.reduce((d,n,i)=>d+n*b[i],0);
const magnitude=a=>Math.hypot(...a);
export function solveLeg(hip,goal){
 const toward=delta(goal,hip),raw=Math.max(magnitude(toward),1e-7);
 const axis=raw<1e-6?[0,-1,0]:scale(toward,1/raw);
 const dist=clamp(raw,.23,UPPER_LEG+LOWER_LEG-.004);
 const ankle=add(hip,scale(axis,dist));
 let pole=delta([0,0,-1],scale(axis,-axis[2]));
 if(magnitude(pole)<.05)pole=delta([0,-1,0],scale(axis,-axis[1]));
 pole=scale(pole,1/Math.max(.001,magnitude(pole)));
 const along=(UPPER_LEG**2-LOWER_LEG**2+dist**2)/(2*dist);
 const lift=Math.sqrt(Math.max(0,UPPER_LEG**2-along**2));
 const knee=add(add(hip,scale(axis,along)),scale(pole,lift));
 return {hip,knee,ankle};
}
