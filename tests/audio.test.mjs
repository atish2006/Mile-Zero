import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {advanceMotor,newMotor,spatial,doppler,ambienceAt,occluded} from '../dist/audio-math.mjs';
import {createCityAudio} from '../dist/city-audio.mjs';
import {advanceGait,startGait,WALK_SPEED} from '../dist/leg-gait.mjs';

test('vehicle sound spatializes, fades with distance and changes pitch on pass-by',()=>{
 const p={x:0,z:0,y:1.66,yaw:0};
 const right=spatial(p,{x:7,z:0}),left=spatial(p,{x:-7,z:0});
 assert.ok(right.pan>.6&&left.pan<-.6);
 assert.ok(Math.abs(spatial({...p,yaw:Math.PI/2},{x:7,z:0}).pan)<.01);
 assert.equal(left.gain,right.gain);
 assert.equal(spatial(p,{x:208,z:0}).gain,0);
 assert.ok(doppler(12,11,.05)>1&&doppler(11,12,.05)<1);
 assert.equal(doppler(7,92,.05),1);
});
test('district ambience blends and buildings damp street sounds unless above roof height',()=>{
 const downtown=ambienceAt(39,-26),airfield=ambienceAt(-67,-67),park=ambienceAt(-76,11),market=ambienceAt(66,34),above=ambienceAt(39,-26,42);
 assert.ok(downtown.city>park.city&&park.trees>downtown.trees);
 assert.ok(market.market>park.market&&airfield.wind>market.wind);
 assert.ok(above.city<.01&&above.wind>downtown.wind);
 const walls=[{x0:-2,x1:2,z0:3,z1:6,height:9}];
 assert.ok(occluded({x:0,z:0,y:1},{x:0,z:12,y:1},walls));
 assert.ok(!occluded({x:0,z:0,y:35},{x:0,z:12,y:1},walls));
 assert.ok(!occluded({x:-4,z:0,y:1},{x:-4,z:12,y:1},walls));
});
test('engine RPM rises under throttle, drops across gear shifts and returns to idle',()=>{
 const motor=newMotor();
 for(let i=0;i<90;i++)advanceMotor(motor,7.3,true,1/60);
 const rev=motor.rpm;
 assert.ok(rev>4800&&motor.load>.9);
 for(let i=0;i<10;i++)advanceMotor(motor,7.7,true,1/60);
 assert.equal(motor.gear,1);assert.ok(motor.rpm<rev-640&&motor.load<.85);
 for(let i=0;i<120;i++)advanceMotor(motor,0,false,1/60);
 assert.ok(motor.rpm<950&&motor.load<.25&&motor.gear===0);
});
test('walking triggers one sound at each actual foot plant and no repeats at idle',()=>{
 const gait=startGait(),plants=[],cb=(side,fore)=>plants.push({side,fore});
 for(let i=1;i<140;i++)advanceGait(gait,0,-WALK_SPEED*i/60,0,WALK_SPEED,1/60,cb);
 assert.ok(plants.length>=7);
 assert.ok(plants.every((e,i)=>i===0||e.side!==plants[i-1].side));
 for(let i=0;i<50;i++)advanceGait(gait,gait.x,gait.z,0,0,1/60,cb);
 const last=plants.length;
 for(let i=0;i<90;i++)advanceGait(gait,gait.x,gait.z,0,0,1/60,cb);
 assert.equal(plants.length,last);
});
const wavRoot=new URL('../dist/audio/',import.meta.url);
test('the local sound bank contains valid, non-silent, non-clipped WAV recordings',()=>{
 const bank=readdirSync(wavRoot).filter(n=>n.endsWith('.wav'));
 assert.equal(bank.length,28);
 for(const name of bank){
  const b=readFileSync(new URL(name,wavRoot)),ch=b.readUInt16LE(22);
  assert.equal(b.toString('ascii',0,4),'RIFF');
  assert.equal(b.toString('ascii',8,12),'WAVE');
  assert.equal(b.readUInt32LE(24),24000);
  assert.equal(b.readUInt16LE(34),16);
  assert.ok(ch===1||ch===2);
  let s=0,peak=0,count=0;
  for(let i=44;i+1<b.length;i+=2){
   const q=b.readInt16LE(i)/32768;s+=q*q;peak=Math.max(peak,Math.abs(q));count++;
  }
  assert.ok(peak>.15&&peak<.90&&Math.sqrt(s/count)>.030,name);
 }
});

test('mixer unlocks after a gesture, pans nearby cars, reacts to flight and remembers mute',async t=>{
 let current,preference='no';
 const original={AudioContext:globalThis.AudioContext,localStorage:globalThis.localStorage,fetch:globalThis.fetch};
 const descriptors=Object.fromEntries(Object.keys(original).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 t.after(()=>{for(const [k,d] of Object.entries(descriptors))d?Object.defineProperty(globalThis,k,d):delete globalThis[k];});
 const param=()=>({value:0,setTargetAtTime(v){this.value=v;}});
 const node=(extra={})=>({connect(other){this.next=other;return other;},disconnect(){},...extra});
 class AudioContext{
  constructor(){this.state='suspended';this.currentTime=0;this.sources=[];this.destination=node();current=this;}
  resume(){this.state='running';return Promise.resolve();}
  createGain(){return node({gain:param()});}
  createDynamicsCompressor(){return node(Object.fromEntries(['threshold','knee','ratio','attack','release'].map(k=>[k,param()])));}
  createBiquadFilter(){return node({frequency:param(),Q:param()});}
  createStereoPanner(){return node({pan:param()});}
  createBufferSource(){const a=node({playbackRate:param(),start(){},stop(){this.ended=true;}});this.sources.push(a);return a;}
  decodeAudioData(data,resolve){resolve({name:data.name,duration:4});}
 }
 const props={AudioContext,localStorage:{getItem:()=>preference,setItem:(_k,v)=>{preference=v;}},fetch:async u=>({ok:true,arrayBuffer:async()=>({name:u.pathname.split('/').at(-1).replace('.wav','')})})};
 for(const [k,v] of Object.entries(props))Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});
 const button=()=>({dataset:{},addEventListener(_name,cb){this.click=cb;},setAttribute(){}});
 const b=button(),a=createCityAudio(b);assert.equal(b.dataset.audioState,'waiting');assert.equal(current,undefined);
 a.unlock();await new Promise(resolve=>setImmediate(resolve));assert.equal(b.dataset.audioState,'ready');
 const car={x:1,z:37,yaw:0,speed:0,steer:0},air={x:-67,z:-67,y:0},listener={x:0,z:40,y:1.6,yaw:0};
 const world={dt:.05,car,air,listener,traffic:[{id:'traffic-0',kind:'wagon',x:7,z:39,speed:6}],paved:true,driving:false,flying:false,indoors:false,menu:false,rotorRate:0};
 const find=name=>current.sources.find(s=>s.buffer.name===name);
 const gain=s=>s.next.next.next.gain.value;
 a.update(world);
 assert.ok(find('city')&&gain(find('city'))>.05);
 assert.ok(find('traffic-small').next.next.pan.value>.5);
 a.foot('pave',1.4,0);assert.ok(current.sources.some(s=>s.buffer.name.startsWith('step-pave')));
 a.door(false,false);assert.ok(find('car-latch')&&find('car-close'));
 const farCity=gain(find('city'));car.speed=16;
 for(let i=0;i<50;i++)a.update({...world,driving:true,throttle:true,indoors:true});
 assert.ok(gain(find('engine-load'))>.15&&gain(find('city'))<farCity*.5);
 assert.ok(find('ignition'));
 for(let i=0;i<20;i++)a.update({...world,flying:true,air:{...air,y:19},rotorRate:31});
 assert.ok(gain(find('rotor-blades'))>.54&&gain(find('engine-load'))===0);
 const out=find('city').next.next.next.next.next.next;
 a.update({...world,menu:true});assert.ok(out.gain.value<.2);
 b.click();assert.equal(out.gain.value,0);assert.equal(preference,'yes');
 const again=button();const fresh=createCityAudio(again);
 fresh.unlock();assert.equal(again.dataset.audioState,'muted');
 b.click();assert.equal(preference,'no');
});
