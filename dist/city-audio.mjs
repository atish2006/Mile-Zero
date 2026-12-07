import {clamp,lerp,smooth,advanceMotor,newMotor,spatial,doppler,ambienceAt,occluded} from './audio-math.mjs';
import {BUILDING_RECTS} from './world-layout.mjs';

const BED=['city','wind','brush','road','engine-idle','engine-load','rotor-blades','rotor-recorded'];
const TRAFFIC=['traffic-small','traffic-heavy'];
const FOLEY=['car-latch','car-close','heli-slide','heli-close','touchdown','ignition',
 ...['step-pave','step-grass','bird'].flatMap(n=>Array.from({length:4},(_,i)=>n+i))];
const PRIMARY=[...BED,...TRAFFIC,...FOLEY];
const BIRD_SPOTS=[[-77,13],[-24,48],[82,-4],[-53,38],[-76,-56],[24,9]];
const HEAVY=new Set(['shuttle','flatbed','courier','scoop','tow']);
const KEY='mile-zero-audio-muted';
const storage={read(){try{return localStorage.getItem(KEY)==='yes';}catch{return false;}},
 write(v){try{localStorage.setItem(KEY,v?'yes':'no');}catch{}}};
const asset=name=>new URL('./audio/'+name+'.wav',import.meta.url);
const rand=(a,b)=>a+Math.random()*(b-a);

/** A gesture-activated mixer; the game remains playable when audio is unavailable. */
export function createCityAudio(button){
 const A=globalThis.AudioContext||globalThis.webkitAudioContext;
 let quiet=storage.read(),ctx,bus,master,masterReady=false,loadPromise=null,visibility=true,paused=false,loading=false,failed=0,locked=false;
 let motor=newMotor(),nextMix=0,lastMix=0,birdClock=2.6,stepId=0,wasDriving=false,wasFlying=false,lastHeight=0;
 const buffers=new Map(),loops=new Map(),active=new Map(),retiring=new Set(),lastSteps=new Map();
 const target=(param,value,tau=.10)=>param?.setTargetAtTime(value,ctx.currentTime,tau);
 function renderButton(){
  button.disabled=!A||Boolean(ctx&&masterReady&&failed===PRIMARY.length);
  button.dataset.audioState=!A?'unavailable':quiet?'muted':locked?'locked':loading?'loading':masterReady?(failed===PRIMARY.length?'unavailable':failed?'partial':'ready'):'waiting';
  button.textContent=button.disabled?'Sound unavailable':locked&&!quiet?'Enable sound':quiet?'Sound off':'Sound on';
  button.setAttribute('aria-pressed',String(!quiet&&Boolean(A)&&!button.disabled));
  button.title=button.disabled?'This browser cannot play game sound':quiet?'Unmute game sound (M)':'Mute game sound (M)';
 }
 function setOutput(){
  if(ctx)target(master.gain,visibility&&!quiet?(paused?.115:.74):0,.075);
 }
 function setup(){
  ctx=new A({latencyHint:'interactive'});
  bus=ctx.createGain();bus.gain.value=.84;
  const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-19;limiter.knee.value=15;limiter.ratio.value=5.5;limiter.attack.value=.003;limiter.release.value=.23;
  master=ctx.createGain();master.gain.value=0;bus.connect(limiter).connect(master).connect(ctx.destination);
 }
 function loadSamples(){
  if(loadPromise)return loadPromise;
  loading=true;renderButton();
  // The short backgrounds and engines load first; one unreadable sample never breaks the game.
  async function fetchSample(name){
   try{
    const response=await fetch(asset(name));if(!response.ok)throw new Error(String(response.status));
    const data=await response.arrayBuffer();
    const b=await new Promise((resolve,reject)=>ctx.decodeAudioData(data,resolve,reject));
    buffers.set(name,b);
   }catch{failed++;}
  }
  loadPromise=Promise.all([Promise.all([...BED,...TRAFFIC].map(fetchSample)),Promise.all(FOLEY.map(fetchSample))]).then(()=>{
   masterReady=true;loading=false;renderButton();
  });
  return loadPromise;
 }
 function unlock(){
  if(!A||quiet||button.disabled)return;
  try{
   if(!ctx)setup();
   if(ctx.state!=='running')Promise.resolve(ctx.resume()).then(()=>{locked=ctx.state!=='running';setOutput();renderButton();},()=>{locked=true;renderButton();});
   else if(locked){locked=false;renderButton();}
   setOutput();loadSamples();
  }catch{locked=true;renderButton();}
 }
 function toggle(){
  if(locked&&!quiet){unlock();return;}
  quiet=!quiet;storage.write(quiet);if(!quiet)unlock();
  setOutput();renderButton();
 }
 button.addEventListener('click',toggle);renderButton();

 function chain(name,{loop=false,offset=0,gain=0,pan=0,rate=1,cutoff=14000,delay=0}={}){
  const buffer=buffers.get(name);if(!buffer)return null;
  const source=ctx.createBufferSource(), lpf=ctx.createBiquadFilter(), level=ctx.createGain(),p=ctx.createStereoPanner?.();
  source.buffer=buffer;source.loop=loop;source.playbackRate.value=rate;
  lpf.type='lowpass';lpf.frequency.value=cutoff;lpf.Q.value=.25;
  if(p){p.pan.value=pan;source.connect(lpf).connect(p).connect(level);}
  else source.connect(lpf).connect(level);
  level.gain.value=gain;level.connect(bus);
  source.onended=()=>{source.disconnect();lpf.disconnect();p?.disconnect();level.disconnect();};
  source.start(ctx.currentTime+delay,buffer.duration*offset);
  return {source,cut:lpf.frequency,level:level.gain,pan:p?.pan,rate:source.playbackRate};
 }
 function adjust(v,gain,cutoff,pan,rate,tau=.10){
  if(!v)return;
  target(v.level,gain,tau);target(v.cut,cutoff,tau);target(v.pan,pan,tau);
  target(v.rate,rate,tau*.72);
 }
 function bed(name,gain,hz,pan=0,rate=1){
  if(!loops.has(name)){
   const v=chain(name,{loop:true,offset:rand(.05,.75),cutoff:hz});
   if(!v)return;
   loops.set(name,v);
  }
  adjust(loops.get(name),gain,hz,pan,rate,.14);
 }
 function play(name,gain,pan=0,rate=1,hz=14000,delay=0){
  if(!ctx||ctx.state!=='running'||quiet||paused||!visibility)return;
  chain(name,{gain,pan,rate,cutoff:hz,delay});
 }
 function foot(surface,speed,side){
  if(speed<.055)return;
  const i=(stepId++%4+Math.floor(stepId/4))%4;
  const g=lerp(.10,.37,smooth(.2,4,speed));
  play('step-'+surface+i,g,(side===0?-.15:.15),rand(.94,1.075),surface==='grass'?3450:6250);
 }
 function door(helicopter,leaving){
  const profile=helicopter?'heli':'car';
  play(profile+(helicopter?'-slide':'-latch'),leaving?.42:.32,.09,rand(.94,1.04),6850);
  play(profile+'-close',leaving?.43:.60,.06,rand(.94,1.04),leaving?6150:3700,.32);
 }
 function taxiMix(traffic,listener,dt,cabin){
  const pick=[];
  for(const car of traffic){
   const s=spatial(listener,{x:car.x,z:car.z,y:.64},61);
   if(s.gain>.012)pick.push({s,car,merit:s.gain*(active.has(car.id)?1.19:1)});
  }
  pick.sort((a,b)=>b.merit-a.merit);
  const chosen=new Set(pick.slice(0,6).map(p=>p.car.id));
  for(const [id,voice] of active){
   if(!chosen.has(id)){
    // Fade a voice out before freeing it so entering or leaving earshot doesn't click.
    for(const v of [voice.engine,voice.tire]){target(v.level,0,.09);v.source.stop(ctx.currentTime+.38);}
    retiring.add(id);active.delete(id);
    setTimeout(()=>retiring.delete(id),450);
   }
  }
  for(const {car,s} of pick.slice(0,6)){
   const {id}=car;if(retiring.has(id))continue;
   const heavy=HEAVY.has(car.kind);
   if(!active.has(id)){
    if(!buffers.has('road')||!buffers.has(heavy?'traffic-heavy':'traffic-small'))continue;
    const offset=(Number(id.split('-').at(-1))*.618)%1;
    const engine=chain(heavy?'traffic-heavy':'traffic-small',{loop:true,offset}),tire=chain('road',{loop:true,offset});
    active.set(id,{engine,tire,previous:null,offset});
   }
   const v=active.get(id),dopp=doppler(v.previous,s.d,dt);
   v.previous=s.d;
   const blind=occluded(listener,{x:car.x,z:car.z,y:.55},BUILDING_RECTS);
   const blend=clamp(car.speed/10,0,1.35),carry=s.gain*(blind?.58:1)*(cabin?.54:1);
   const freq=Math.min(cabin?1290:7100,s.cutoff*(blind?.43:1));
   const tone=heavy?(.71+.63*blend):(.80+.74*blend);
   adjust(v.engine,carry*(heavy?.28:.23)*(.69+blend*.32)*(car.brake?.91:1),freq,s.pan,tone*dopp*(.96+v.offset*.10),.10);
   adjust(v.tire,carry*smooth(.9,10.8,car.speed)*.235,freq*1.31,s.pan,(.85+blend*.14)*dopp,.13);
  }
 }
 function crowdSteps(people,listener,indoors,flying){
  let closest=null;
  for(const p of people){
   const step=Math.floor(p.walk*2),last=lastSteps.get(p.id);lastSteps.set(p.id,step);
   if(last===undefined||last===step||p.speed<.65||flying)continue;
   const s=spatial(listener,{x:p.x,z:p.z,y:.084},9.6);
   if(s.gain>.12&&(!closest||s.d<closest.s.d))closest={s,p,step};
  }
  if(!closest)return;
  const {s,p,step}=closest;
  play('step-pave'+(p.id+step)%4,s.gain*(indoors?.058:.195),s.pan,rand(.92,1.10),indoors?1110:3450);
 }
 function update(world){
  if(!ctx||ctx.state!=='running'||!visibility||quiet)return;
  const {dt,car,air,traffic,people=[],listener,driving,flying,indoors,paved,throttle,rotorRate,menu}=world;
  if(paused!==menu){paused=menu;setOutput();}
  if(menu)return;
  if(driving&&!wasDriving){motor=newMotor();play('ignition',.25,0,1,1500);}
  if(flying&&wasFlying&&lastHeight>.16&&air.y<.10)play('touchdown',.43,0,rand(.95,1.06),1800);
  wasDriving=driving;wasFlying=flying;lastHeight=air.y;
  if(driving)advanceMotor(motor,car.speed,throttle,dt);
  crowdSteps(people,listener,indoors,flying);
  nextMix+=dt;if(nextMix<.045)return;
  const d=nextMix;nextMix=0;lastMix+=d;
  const amb=ambienceAt(listener.x,listener.z,listener.y),v=driving?Math.abs(car.speed):0,h=air.y,r=clamp(rotorRate/31,0,1.15);
  const outside=indoors?.42:flying?.61:1;
  bed('city',amb.city*.21*outside,indoors?820:lerp(1570,3250,amb.market),-.10,.97);
  bed('brush',(amb.trees*.085+amb.market*.055)*outside,indoors?820:2940,.24,.87);
  const windGain=.031+amb.wind*.14+(flying?.095*smooth(1,24,h):0)+(driving?.09*smooth(8,23,v):0);
  bed('wind',windGain*(indoors?.78:1),flying?1760:indoors?670:1000,.12*Math.sin(lastMix*.42),.90+amb.wind*.22);
  const roadFeel=smooth(.65,22,v);
  const scrubbing=driving&&v>9?Math.abs(car.steer)*smooth(9,23,v)*.12:0;
  bed('road',driving?roadFeel*(paved?.23:.43)+scrubbing:0,indoors?(paved?820:1330):paved?2300:3300,0,.74+.55*roadFeel);
  const rev=smooth(1250,5400,motor.rpm),cut=indoors?lerp(1180,2670,rev):lerp(1900,6100,rev);
  const idlePitch=clamp(.90+(motor.rpm-900)/1700,.84,2.41);
  const thrustPitch=clamp(.63+(motor.rpm-1350)/4600,.62,1.76);
  bed('engine-idle',driving?(.58-.28*rev)*(.79+.20*motor.load):0,cut,-.06,idlePitch);
  bed('engine-load',driving?rev*(.24+.30*motor.load):0,cut*1.21,.06,thrustPitch);
  const he=spatial(listener,{x:air.x,z:air.z,y:air.y+.90},99);
  const heliLoud=smooth(.09,.67,r)*(flying?1:he.gain);
  bed('rotor-blades',heliLoud*(flying?.58:.37),flying?2500:he.cutoff,flying?0:he.pan,.50+.60*r);
  bed('rotor-recorded',heliLoud*(flying?.45:.29),flying?1550:he.cutoff,flying?-.09:he.pan,.85+.19*r);
  taxiMix(traffic,listener,d,indoors);
  birdClock-=d;
  if(birdClock<=0){
   const spots=BIRD_SPOTS.map(([x,z])=>({x,y:3.7,z})).map(p=>[p,spatial(listener,p,41)]).sort((a,b)=>b[1].gain-a[1].gain);
   const [emitter,s]=spots[0];
   if(s.gain>.055&&!occluded(listener,emitter,BUILDING_RECTS)&&listener.y<14&&amb.trees>.28){
    play('bird'+Math.floor(rand(0,4)),s.gain*.30*outside,s.pan,rand(.95,1.05),indoors?1530:6750);
    birdClock=rand(5,11);
   }else birdClock=rand(2.1,4.6);
  }
 }
 function hidden(v){visibility=!v;setOutput();if(visibility&&ctx?.state==='suspended'&&!quiet)Promise.resolve(ctx.resume()).catch(()=>{});}
 function reset(){
  motor=newMotor();wasDriving=wasFlying=false;lastHeight=0;
  lastSteps.clear();for(const v of active.values())v.previous=null;
 }
 return {unlock,toggle,hidden,update,foot,door,reset};
}
