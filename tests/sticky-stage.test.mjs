import test from 'node:test'
import assert from 'node:assert/strict'
import {seatFrame,paperHands,radius} from '../sherlock-hums/sticky-stage.mjs'
import {validHands} from '../sherlock-hums/routes.mjs'

test('every seat has a reversible transform and its fingertips point into the circle',()=>{
 for(let n=2;n<=8;n++)for(let i=0;i<n;i++){
   const {project,inverse}=seatFrame(i,n)
   const wrist=project([.5,0])
   const distance=([x,y])=>Math.hypot(x-500,y-500)
   assert.ok(Math.abs(distance(wrist)-radius)<1e-8)
   for(const two of [false,true]){
     const hands=paperHands(two)
     assert.ok(validHands(hands))
     assert.equal(hands.filter(Boolean).length,two?2:1)
     for(const tip of hands.filter(Boolean).flat()){
       const p=project(tip)
       assert.ok(distance(p)<radius)
       const local=inverse(p)
       assert.ok(local.every((v,k)=>Math.abs(v-tip[k])<1e-8))
     }
   }
 }
})
