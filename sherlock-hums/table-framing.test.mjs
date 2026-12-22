import {test} from 'node:test'
import assert from 'node:assert/strict'
import {frameAtTable,tableStyle} from './table-framing.mjs'

// A 320px decoded alpha track. RGB values are intentionally all zero.
function portrait(x,y,w,hand=false){
 const width=320,data=new Uint8ClampedArray(width**2*4)
 for(let py=0;py<width;py++){
   const v=py/width
   for(let px=0;px<width;px++){
     const u=px/width
     if((v>=y&&Math.abs(u-x)<w*(v<y+1.4*w ? .5 : 1))||
        (hand&&v>.1&&u>.04&&u<.18))data[4*(py*width+px)+3]=255
   }
 }
 return {width,data}
}

test('the table keeps a distant participant at portrait scale with headroom for hats',()=>{
 const crop=frameAtTable(portrait(.62,.34,.225))
 assert.ok(crop.side>=.46&&crop.side<=.53)
 assert.ok(Math.abs(crop.head.width-.45)<.01)
 assert.ok(Math.abs(crop.head.y-.04)<.01)
 assert.ok(Math.abs(crop.head.x-.5)<.01)
 assert.equal(crop.head,frameAtTable(portrait(.5,1,0),crop).head)
 assert.equal(frameAtTable(portrait(.5,1,0)),undefined)
})

test('a close view retains the full camera, an edge view stays inside its source',()=>{
 const full=frameAtTable(portrait(.5,.02,.55))
 assert.equal(full.side,1)
 for(const x of [.13,.86]){
   const crop=frameAtTable(portrait(x,.33,.2))
   assert.ok(crop.x>=0&&crop.x+crop.side<=1)
   assert.ok(crop.y>=0&&crop.y+crop.side<=1)
   assert.ok(Math.abs(x-(crop.x+crop.head.x*crop.side))<.02)
 }
})

test('the camera holds small movements, ignores a raised hand and follows a larger move',()=>{
 const start=frameAtTable(portrait(.5,.23,.26))
 const still=frameAtTable(portrait(.51,.23,.26,true),start)
 for(const k of ['x','y','side'])assert.equal(still[k],start[k])
 const next=frameAtTable(portrait(.65,.23,.26),start)
 assert.ok(next.x>start.x&&next.x<start.x+.15)
 assert.ok(next.head.x>.5)
})

test('only the self view mirrors the masked portrait, keeping the same crop and proportions',()=>{
 const crop={x:.25,y:.125,side:.5}
 const self=tableStyle(crop,true),other=tableStyle(crop,false)
 assert.equal(other.transform,'translate(-50%,-25%) scale(2,2)')
 assert.equal(self.transform,'translate(150%,-25%) scale(-2,2)')
 assert.equal(self.clipPath,other.clipPath)
 assert.equal(self.clipPath,'inset(12.5% 25% 37.5% 25%)')
})
