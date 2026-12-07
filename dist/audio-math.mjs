// Distances in metres and angles in radians, matching the game world.
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const approach=(a,b,dt,tau)=>lerp(a,b,1-Math.exp(-dt/tau));

export function spatial(listener,source,range=55){
 const dx=source.x-listener.x,dz=source.z-listener.z,dy=(source.y||0)-(listener.y||0);
 const flat=Math.hypot(dx,dz),d=Math.hypot(flat,dy);
 const az=listener.yaw||0;
 return {d,pan:clamp((dx*Math.cos(az)-dz*Math.sin(az))/Math.max(3.8,flat),-.89,.89),
  gain:1/(1+(d/7.4)**1.45)*(1-smooth(range*.66,range,d)),cutoff:lerp(4600,510,smooth(7,range,d))};
}
export const doppler=(previous,d,dt)=>previous===null||dt<=0||Math.abs(d-previous)>8?1:clamp(343/(343+clamp((d-previous)/dt,-49,49)),.88,1.16);

export function newMotor(){return {rpm:900,gear:0,load:0,shift:0};}
const shifts=[7.5,12.75,18.2];
const ratios=[635,386,265,208];
export function advanceMotor(m,speed,throttle,dt){
 const v=Math.abs(speed);
 let gear=m.gear;
 if(speed<-.12)gear=0;
 else if(gear<3&&v>shifts[gear])gear++;
 else if(gear>0&&v<shifts[gear-1]-(1.25+gear*.28))gear--;
 if(gear!==m.gear){m.shift=.21;m.gear=gear;}
 m.shift=Math.max(0,m.shift-dt);
 const traction=speed<0?.55:1;
 const revTarget=clamp(900+ratios[gear]*v*traction+(throttle?560:0),900,6550);
 m.rpm=approach(m.rpm,revTarget,dt,m.shift>.05?.083:throttle?.105:.23);
 m.load=approach(m.load,throttle?(m.shift>.08?.16:1):.18,dt,.12);
 return m;
}

const zones=[
 {x:39,z:-26,r:72,level:[.92,.15,.08,.05]}, // towers
 {x:66,z:34,r:52,level:[.76,.45,.33,.06]}, // shops
 {x:-76,z:11,r:51,level:[.31,.81,.06,.11]}, // park
 {x:-28,z:49,r:55,level:[.39,.68,.05,.09]}, // homes
 {x:43,z:130,r:86,level:[.025,1.65,0,.27]}, // reserve
 {x:79,z:142,r:45,level:[.025,1.15,0,.45]}, // open water
 {x:-67,z:-67,r:50,level:[.27,.19,.01,.83]}, // airfield
];
export function ambienceAt(x,z,y=0){
 const out=[.36,.30,.035,.15];let w0=.60;
 for(const a of zones){
  const w=(1-smooth(0,a.r,Math.hypot(x-a.x,z-a.z)))**1.24*1.75;
  w0+=w;for(let i=0;i<out.length;i++)out[i]+=w*a.level[i];
 }
 const fade=1-smooth(8,40,y);
 return {city:out[0]/w0*fade,trees:out[1]/w0*fade,market:out[2]/w0*fade,wind:clamp(out[3]/w0+smooth(1,40,y)*.52,0,1)};
}

export function occluded(listener, source, boxes){
 for(const b of boxes){
  let enter=0,exit=1;
  for(const [start,finish,lo,hi] of [[listener.x,source.x,b.x0,b.x1],[listener.z,source.z,b.z0,b.z1]]){
   const d=finish-start;
   if(Math.abs(d)<1e-8){if(start<lo||start>hi){enter=1;exit=0;break;}continue;}
   const a=(lo-start)/d,c=(hi-start)/d;
   enter=Math.max(enter,Math.min(a,c));exit=Math.min(exit,Math.max(a,c));
   if(enter>exit)break;
  }
  if(enter<exit&&exit>.04&&enter<.96){
   const along=clamp(enter,.04,.96),end=clamp(exit,.04,.96);
   if(Math.min(lerp(listener.y||0,source.y||0,along),lerp(listener.y||0,source.y||0,end))<b.height+1)return true;
  }
 }
 return false;
}
