import test from 'node:test'
import assert from 'node:assert/strict'
import {Printer,VideoField,open} from '../playtest/mouth-print.mjs'

function gray(values){
  return new Uint8ClampedArray(values.flatMap(v=>[v,v,v,255]))
}

test('a matte leaves the background population and its resting time intact',()=>{
  const printer=new Printer(2)
  const pixels=gray([0,100,150,250])
  const matte=new Uint8ClampedArray([0,0,0,119, 0,0,0,120, 0,0,0,255, 0,0,0,0])
  const frame=printer.read(pixels,matte)
  assert.deepEqual([...frame],[open,0,4,open])
  const field=new Uint8Array(4).fill(2),resting=new Uint8Array(4).fill(6)
  new VideoField(2).press(frame,field,resting,'print',1)
  assert.deepEqual([...field],[2,0,3,2])
  assert.deepEqual([...resting],[6,0,0,6])
  assert.deepEqual([...printer.read(pixels.fill(0))],[open,open,open,open])
})

test('print shifts all five tones and refreshes a moving portion of a still image',()=>{
  const row=[0,96,128,164,255]
  const frame=new Printer(5).read(gray(Array(5).fill(row).flat()))
  assert.deepEqual([...frame.slice(0,5)],[0,1,2,3,4])
  const video=new VideoField(5)
  const field=new Uint8Array(25),resting=new Uint8Array(25).fill(6)
  const press=()=>video.press(frame,field,resting,'print',0,1)
  press()
  assert.deepEqual([...field],Array(5).fill([2,1,4,3,0]).flat())
  assert.ok(resting.every(t=>t===0))

  // Simulate captures between impressions. Some survive the next press.
  resting.fill(6)
  press()
  assert.ok(resting.includes(0)&&resting.includes(6))
  for(let i=0;i<4;i++)press()
  assert.ok(resting.every(t=>t===0))

  resting.fill(6)
  frame.set(frame.map(t=>(t+1)%5))
  press()
  assert.ok(resting.every(t=>t===0))
  assert.deepEqual([...field.slice(0,5)],[1,4,3,0,2])
})

test('echo follows entering, leaving and high-contrast edges, then dies away',()=>{
  const video=new VideoField(2)
  const field=new Uint8Array(4).fill(3),resting=new Uint8Array(4).fill(6)
  video.press([open,0,1,1],field,resting,'echo',4)
  assert.deepEqual([...field],[3,0,2,2])
  const moved=[0,open,3,2]
  for(const color of [4,0,0,2,2]){
    field.fill(3)
    resting.fill(6)
    video.press(moved,field,resting,'echo',4)
    assert.deepEqual([...field],[color,color,color,3])
    assert.deepEqual([...resting],[2,2,2,6])
  }
  field.fill(3)
  video.press(moved,field,resting,'echo',4)
  assert.deepEqual([...field],[3,3,3,3])
})

test('Devour stamps once and leaves captures alone until a reset',()=>{
  const video=new VideoField(2)
  const field=new Uint8Array(4).fill(3),resting=new Uint8Array(4).fill(6)
  video.press([0,1,2,3],field,resting,'feast',0)
  assert.deepEqual([...field],[0,2,1,4])
  field.fill(4)
  resting.fill(6)
  const next=[1,2,3,4]
  video.press(next,field,resting,'feast',0)
  assert.deepEqual([...field],[4,4,4,4])
  assert.deepEqual([...resting],[6,6,6,6])
  video.reset()
  video.press(next,field,resting,'feast',0)
  assert.deepEqual([...field],[2,1,4,3])
  assert.deepEqual([...resting],[0,0,0,0])
})

test('painting protects a cell for incoming frames without leaving a stale echo',()=>{
  const video=new VideoField(1)
  const field=new Uint8Array(1),resting=new Uint8Array(1)
  const press=frame=>video.press(frame,field,resting,'echo',1)
  press([0])
  field[0]=4
  resting[0]=6
  video.paint[0]=2
  press(null)
  press([2])
  press([4])
  press([4])
  assert.equal(field[0],4)
  assert.equal(resting[0],6)
  press([0])
  assert.equal(field[0],1)
  assert.equal(resting[0],2)
})

test('reset clears pending echoes and paint protection for a new source',()=>{
  const video=new VideoField(2)
  const field=new Uint8Array(4),resting=new Uint8Array(4)
  video.press([0,0,0,0],field,resting,'echo',2)
  video.paint[0]=5
  video.press([4,4,4,4],field,resting,'echo',2)
  video.reset()
  const next=[2,2,2,2]
  video.press(next,field,resting,'echo',2)
  assert.deepEqual([...field],[1,1,1,1])
  video.press(next,field,resting,'echo',2)
  assert.deepEqual([...field],[1,1,1,1])
  assert.deepEqual([...resting],[0,0,0,0])
})
