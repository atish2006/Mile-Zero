import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {startGait,advanceGait,solveLeg,UPPER_LEG,LOWER_LEG,WALK_SPEED} from '../dist/leg-gait.mjs';
import {addClouds} from '../dist/clouds.mjs';
const len=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
test('every straight step has a stationary support foot and a lifted swing foot',()=>{
 const g=startGait();let switched=0,last=null,peak=0;
 for(let i=1;i<=95;i++){
  const old=g.feet.map(x=>({...x}));advanceGait(g,0,-i*WALK_SPEED/60,0,WALK_SPEED,1/60);
  if(g.swing){
   const i=g.swing.i,j=1-i;
   assert.deepEqual(g.feet[j],old[j]);assert.equal(g.feet[j].y,0);
   assert.ok(g.feet[i].y>=0);peak=Math.max(peak,g.feet[i].y);
   if(last!==i){switched++;last=i;}
  }
 }
 assert.ok(switched>=5&&peak>.031&&peak<.039);
});
test('knees bend forward with constant bone lengths for lateral and fore-aft targets',()=>{
 const hip=[.14,.86,0];
 for(const goal of [[.141,.081,-.48],[.10,.082,.42],[.44,.19,.10],[-.04,.15,-.09],[.141,.082,0]]){
  const {knee,ankle}=solveLeg(hip,goal);
  assert.ok(Math.abs(len(hip,knee)-UPPER_LEG)<1e-8);
  assert.ok(Math.abs(len(knee,ankle)-LOWER_LEG)<1e-8);
  const axis=ankle.map((v,i)=>v-hip[i]);
  const kn=knee.map((v,i)=>v-hip[i]);const proj=kn.reduce((a,v,i)=>a+v*axis[i],0)/axis.reduce((a,v)=>a+v*v,0);
  assert.ok(kn[2]-axis[2]*proj < -1e-4);
 }
});
test('stopping settles the swinging foot and both feet stay planted at idle',()=>{
 const g=startGait();advanceGait(g,0,-.27,0,2.28,.12);
 for(let i=0;i<40;i++)advanceGait(g,0,-.27,0,0,1/60);
 assert.equal(g.swing,null);
 const end=g.feet.map(x=>({...x}));
 advanceGait(g,0,-.27,0,0,.24);
 assert.deepEqual(g.feet,end);assert.ok(end.every(f=>f.y===0));
});
test('clouds have multiple reachable elevations, drift, and honor reduced motion',()=>{
 const scene=new T.Scene(),tick=addClouds(T,scene);
 assert.equal(scene.children.length,36);
 assert.ok(scene.children.some(x=>x.position.y<35)&&scene.children.some(x=>x.position.y>50));
 const pos=scene.children[0].position.clone();tick(25);
 assert.ok(pos.distanceTo(scene.children[0].position)>.25);
 const quiet=new T.Scene(),stable=addClouds(T,quiet,true),p=quiet.children[0].position.clone();stable(90);assert.ok(p.equals(quiet.children[0].position));
});

test('clouds fade near the flight camera without removing distant coverage',()=>{
 const scene=new T.Scene(),tick=addClouds(T,scene,true),nearest=scene.children[0];
 tick(0,nearest.position.clone());
 assert.ok(!nearest.visible&&nearest.material.opacity<.012);
 assert.ok(scene.children.some(c=>c!==nearest&&c.visible));
});
