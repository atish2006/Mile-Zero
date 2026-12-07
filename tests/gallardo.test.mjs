import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {GALLARDO,makeGallardo} from '../dist/gallardo.mjs';

test('vehicle has the published overall dimensions and sits on the ground',()=>{
 const {car}=makeGallardo(T);
 const bounds=new T.Box3().setFromObject(car,true);
 const size=bounds.getSize(new T.Vector3());
 for(const [actual,expected] of [[size.x,GALLARDO.width],[size.y,GALLARDO.height],[size.z,GALLARDO.length],[bounds.min.y,0]])
   assert.ok(Math.abs(actual-expected)<.002, `expected ${expected} m, got ${actual} m`);
});
test('wheelbase and axle tracks match published specs, with independent front steering',()=>{
 const {car,frontWheels,spinners}=makeGallardo(T);
 const back=car.children.filter(x=>x.name==='rear wheel pivot');
 const front=frontWheels.map(x=>x.position), rear=back.map(x=>x.position);
 assert.equal(front.length,2);assert.equal(rear.length,2);assert.equal(spinners.length,4);
 for(const [actual,expected] of [[rear[0].z-front[0].z,GALLARDO.wheelbase],[front[1].x-front[0].x,GALLARDO.frontTrack],[rear[1].x-rear[0].x,GALLARDO.rearTrack]])
   assert.ok(Math.abs(actual-expected)<1e-9);
});

test('windshield and roof paint share a surface without stacked trim',()=>{
 const {car}=makeGallardo(T);
 car.updateMatrixWorld(true);
 const roof=car.getObjectByName('Roof paint'),glass=car.getObjectByName('Flush window glazing');
 const surfaceAt=(x,z)=>new T.Raycaster(new T.Vector3(x,2,z),new T.Vector3(0,-1,0))
   .intersectObjects([roof,glass],false).map(hit=>hit.object.name);
 assert.deepEqual(surfaceAt(.112,-.531),['Flush window glazing']);
 assert.deepEqual(surfaceAt(.271,.438),['Roof paint']);
 assert.deepEqual(surfaceAt(.103,1.211),['Flush window glazing']);
});
