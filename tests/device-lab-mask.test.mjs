import test from 'node:test'
import assert from 'node:assert/strict'
import {maskDefaults,readMask,saveMask,keyGreen} from '../playtest/device-lab-mask.mjs'

function storage(t){
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const map=new Map()
  const value={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value})
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage})
  return map
}

test('mask sharing is explicit and reversible, with no camera IDs, frames or raw bypass',t=>{
  const map=storage(t)
  assert.equal(readMask(),null)
  const options={...maskDefaults,mode:'green'}
  assert.ok(saveMask({...options,cameraId:'sample-camera',frame:'sample-frame'}))
  assert.deepEqual(readMask(),options)
  assert.deepEqual([...map.keys()],['gamebrain.mask.v1'])
  assert.equal(saveMask({...options,mode:'raw'}),false)
  assert.equal(saveMask({...options,threshold:0}),false)
  assert.equal(saveMask({...options,softness:NaN}),false)
  assert.deepEqual(readMask(),options)
  assert.ok(saveMask(maskDefaults))
  assert.deepEqual(readMask(),maskDefaults)
  assert.ok(saveMask(null))
  assert.equal(readMask(),null)
  assert.equal(map.size,0)
})

test('invalid or inaccessible storage preserves the default masking path',t=>{
  const map=storage(t)
  map.set('gamebrain.mask.v1','unreadable')
  assert.equal(readMask(),null)
  map.set('gamebrain.mask.v1','{"mode":"green"}')
  assert.equal(readMask(),null)
  localStorage.getItem=localStorage.setItem=()=>{throw Error()}
  assert.equal(readMask(),null)
  assert.equal(saveMask(maskDefaults),false)
})

test('green key removes saturated green while keeping neutrals and existing transparency',()=>{
  const pixels=new Uint8ClampedArray([0,255,0,255, 43,43,43,255, 120,165,40,128, 255,204,176,220])
  assert.equal(keyGreen(pixels,maskDefaults),pixels)
  assert.deepEqual([...pixels],[0,0,0,0, 43,43,43,255, 120,120,40,64, 255,204,176,220])
})

test('the threshold and edge softness control how much light green is removed',()=>{
  const alpha=(threshold,softness)=>keyGreen(new Uint8ClampedArray([10,65,20,255]),{threshold,softness,despill:false})
  assert.deepEqual([...alpha(45,20)],[10,65,20,128])
  assert.equal(alpha(65,20)[3],255)
  assert.equal(alpha(25,20)[3],0)
  assert.equal(alpha(25,80)[3],64)
})
