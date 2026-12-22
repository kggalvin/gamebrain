import assert from 'node:assert/strict'
import {test} from 'node:test'
import {fingertips,nearest,flip,tension,gesture,valid,tips} from './strings.mjs'

const points=Array.from({length:21},(_,i)=>({x:i/25,y:i/21}))
test('Only five corresponding fingertips are transmitted in mirrored camera coordinates',()=>{
 const hand=fingertips(points)
 assert.ok(valid(hand))
 assert.deepEqual(hand,tips.map(i=>[1-points[i].x,points[i].y]))
 assert.deepEqual(flip(flip(hand)),hand)
 for(const bad of [null,points,[],[...hand,hand[0]],Array(5).fill([1.01,.5]),Array(5).fill([NaN,0])])assert.ok(!valid(bad))
})
test('Tracking follows the nearer hand even if detection order changes',()=>{
 const hand=fingertips(points)
 assert.deepEqual(nearest([points.map(p=>({...p,y:1})),points],hand),hand)
 assert.equal(nearest([],hand),null)
})
test('Long strings sound lower, raising both tips an octave of travel doubles pitch',()=>{
 const a=[.8,.6],b=[.12,.52],pulled=[.9,.52]
 assert.ok(tension(a,pulled,0).pitch<tension(a,b,0).pitch*.65)
 const high=tension([.5,0],[.5,0],0).pitch
 const low=tension([.5,1],[.5,1],0).pitch
 assert.ok(Math.abs(high/low-2)<1e-6)
 assert.ok(Number.isFinite(tension(a,a,4,0).pitch))
 assert.equal(new Set(tips.map((_,i)=>tension(a,b,i).pitch)).size,5)
})

test('The camera rejects missing or full portrait masks and removes faint background pixels',async()=>{
 const {refine}=await import('./string-camera.js')
 const pixels=new Uint8ClampedArray(16)
 assert.equal(refine(pixels),false)
 pixels.fill(255)
 assert.equal(refine(pixels),false)
 pixels[3]=20
 pixels[7]=150
 assert.equal(refine(pixels),true)
 assert.equal(pixels[3],0)
 assert.ok(pixels[7]>0&&pixels[7]<255)
 assert.equal(pixels[11],255)
})

import {Hands,routes,validHands,validRule,defaults} from './routes.mjs'
test('Two hands keep their identities through reordering, crossings and a short absence',()=>{
 const at=x=>points.map(p=>({x:p.x/5+x,y:p.y}))
 const hands=new Hands()
 hands.read([at(.1),at(.7)],['Left','Right'],0)
 const second=hands.read([at(.5),at(.3)],['Right','Left'],100)
 assert.deepEqual(second,[fingertips(at(.3)),fingertips(at(.5))])
 const crossing=hands.read([at(.28),at(.52)],[],200)
 assert.deepEqual(crossing,[fingertips(at(.52)),fingertips(at(.28))])
 assert.deepEqual(hands.read([at(.18)],['Right'],460),[null,fingertips(at(.18))])
 assert.deepEqual(hands.current(730),[null,null])
 assert.ok(validHands(second))
 assert.ok(!validHands([...second,null])&&!validHands([second[0],true]))
})
test('Split divides the outside fingers between partners, then connects nearby middle fingers',()=>{
 const r={...defaults(),mode:'split'}
 const three=routes([1,null,1,1],r)
 assert.deepEqual(three,[[0,0,2,0],[0,1,2,1],[2,2,3,2],[0,3,3,3],[0,4,3,4]])
 const four=routes([1,1,1,1],r)
 assert.equal(four.length,10)
 assert.equal(new Set(four.flatMap(([a,f,b,g])=>[a*5+f,b*5+g])).size,20)
 assert.deepEqual(routes([1,1,1,null],{...r,swap:true})[0],[1,0,2,0])
})
test('Four hands, three hands, two hands and custom per-finger links',()=>{
 const r=defaults()
 assert.equal(routes([1,0,0,1],r).length,5)
 assert.equal(routes([1,1,1,0],r).length,10)
 assert.equal(routes([1,1,1,1],r).length,10)
 assert.deepEqual(routes([0,1,1,0],{...r,mode:'reverse'})[0],[1,0,2,4])
 const custom={...r,mode:'custom',picks:['12','off','off','off','13']}
 assert.ok(validRule(custom))
 assert.deepEqual(routes([1,1,1,1],custom),[[0,0,1,0],[0,4,2,4]])
 assert.deepEqual(routes([1,0,1,1],custom),[[0,4,2,4]])
 assert.ok(!validRule({...custom,picks:['11','off','off','off','13']}))
 assert.ok(!validRule({...custom,picks:['12']}))
})

test('finger reversals add vibrato without striking again and settle at rest',()=>{
 const v={level:0,last:0}
 const play=(x,now)=>gesture(v,[x,.5],[.8,.5],now,.05,false)
 assert.equal(play(.5,500),1)
 assert.equal(play(.515,550),1)
 const bend=play(.5,600)
 assert.ok(bend!==1&&Math.abs(bend-1)<.021)
 assert.equal(v.level,0)
 for(let now=650;now<=1700;now+=50)play(.5,now)
 assert.equal(play(.5,1750),1)
 play(.7,1800)
 assert.ok(v.level>.8)
})
