import test from 'node:test'
import assert from 'node:assert/strict'
import {stageLayout} from '../sherlock-hums/sticky-stage.mjs'

test('solo and duet use the same full-height left and right camera positions',()=>{
 for(const portrait of [false,true])for(const players of [1,2]){
   const {width,height,frames}=stageLayout(players,portrait)
   assert.equal(width,2.2)
   assert.equal(height,1)
   assert.equal(frames.length,2)
   assert.deepEqual(frames.map(f=>f.project([.5,.5])),[[.5,.5],[1.7,.5]])
   assert.deepEqual(frames.map(f=>f.right),[false,true])
 }
})

test('from three to eight, cameras fit without overlap and touch points round-trip on both layouts',()=>{
 for(let n=3;n<=8;n++)for(const portrait of [false,true]){
   const {width,height,frames}=stageLayout(n,portrait)
   assert.equal(frames.length,n)
   if(portrait)assert.ok(width<=2.2)
   else assert.equal(height,2.1)
   for(const [i,f] of frames.entries()){
     assert.ok(f.x>=0&&f.y>=0&&f.x+1<=width+1e-8&&f.y+1<=height+1e-8)
     for(const other of frames.slice(i+1))assert.ok(Math.abs(f.x-other.x)>=1||Math.abs(f.y-other.y)>=1)
     for(const p of [[0,0],[1,1],[.39,.05]]){
       assert.ok(f.inverse(f.project(p)).every((v,k)=>Math.abs(v-p[k])<1e-8))
     }
   }
 }
})
