import test from 'node:test'
import assert from 'node:assert/strict'
import {shoulders,follow,perch} from './shoulder-fit.mjs'
import {create,add,change,view} from './engine.mjs'

function mask({cx=.50,cy=.50,scale=1,tilt=0,hand=false}={}){
 const width=192,data=new Uint8ClampedArray(width*width*4)
 for(let y=0;y<width;y++)for(let x=0;x<width;x++){
   const u=(x/width-cx)/scale,v=(y/width-cy)/scale
   const head=(u/.132)**2+((v+.22)/.18)**2<1
   const neck=Math.abs(u)<.079&&v>-.16
   const body=Math.abs(u)<.34&&v>tilt*u+.28*Math.abs(u)
   const wave=hand&&u<-.26&&u>-.33&&v>-.34&&v<-.025
   if(head||neck||body||wave)data[4*(y*width+x)+3]=255
 }
 return {data,width,height:width}
}
const near=(a,b,eps=.025)=>assert.ok(Math.abs(a-b)<eps,`${a} ≠ ${b}`)

test('Both feet follow a shifting, sloping shoulder line at different distances',()=>{
 const still=shoulders(mask())
 near(still.left.x,.28,.04)
 near(still.right.x,.72,.04)
 near(still.left.y,.56)
 const moved=shoulders(mask({cx:.65,cy:.38,scale:.7,tilt:.26}))
 near(moved.left.x,.65+.7*(still.left.x-.5))
 near(moved.right.x,.65+.7*(still.right.x-.5))
 near(moved.width,still.width*.7)
 near(moved.left.y,.38)
 near(moved.right.y,.46)
 assert.ok(moved.left.y<moved.right.y)
})

test('Ignore an isolated hand. Hold briefly on mask loss and recover without stale motion',()=>{
 const normal=follow(null,mask(),0)
 const wave=follow(normal,mask({hand:true}),65)
 near(wave.left.x,normal.left.x)
 near(wave.left.y,normal.left.y)
 const empty=mask()
 empty.data.fill(0)
 assert.equal(follow(wave,empty,220),wave)
 assert.equal(follow(wave,null,430),null)
 empty.data.fill(255)
 assert.equal(shoulders(empty),null)
 const shifted=mask({cx:.36})
 const immediate=follow(normal,shifted,65)
 near(immediate.right.x,normal.right.x-.14)
 near(follow(normal,shifted,450).right.x,shoulders(shifted).right.x)
})

test('Local and remote cameras agree on the physical shoulder through mirroring and landscape or portrait resizing',()=>{
 const pose=shoulders(mask({cx:.42,tilt:-.18}))
 const [x,y,d]=perch(pose,false,true,300,300,94,true)
 const [rx,ry,rd]=perch(pose,true,false,150,150,47,true)
 near(x+rx*2,300)
 near(y,ry*2)
 near(d,rd*2)
 near((y+d*.36)/300,pose.left.y)
 const [wideX,wideY,wideD]=perch(pose,true,false,300,200,94,false)
 near(wideX,150+(pose.left.x-.5)*200)
 near(wideY+.29*wideD,pose.left.y*200)
 const [tallX,tallY,tallD]=perch(pose,true,false,200,300,94,false)
 near(tallX,pose.left.x*200)
 near(tallY+.29*tallD,100+pose.left.y*200)
})

test('Each player can move only their own creature without changing the round',()=>{
 const {r,p}=create('ABC','Host',false,100,'shoulder',true)
 const guest=add(r,'Guest',150)
 change(r,p,{op:'start'},200)
 const turn=r.current
 change(r,guest,{op:'perch',id:p.id,left:true},250)
 const [hostPartner,guestPartner]=view(r,p,300).show.partners
 assert.equal(!!hostPartner.mirrorLeft,false)
 assert.equal(guestPartner.mirrorLeft,true)
 assert.equal(r.current,turn)
 assert.throws(()=>change(r,p,{op:'perch',left:1},300))
 change(r,p,{op:'switchGame',format:'film',start:true},400)
 assert.throws(()=>change(r,p,{op:'perch',left:false},500))
})

test('A truncated lower mask does not put both creatures’ possible perches on one sleeve',()=>{
 const frame=mask()
 const {width,data}=frame
 for(let y=0;y<width;y++)for(let x=0;x<width;x++){
   if(y>width*.81||y>width*.66&&x>width*.33)data[4*(y*width+x)+3]=0
 }
 const body=shoulders(frame)
 assert.ok(body.right.x-body.left.x>.35)
 near((body.right.x+body.left.x)/2,.5)
})
