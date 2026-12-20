import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {cast,change,frameValid} from '../playtest/green-stage.mjs'
import {places} from '../playtest/green-places.js'
import {photoPieces} from '../playtest/green-wear-photos.js'
import {wigs} from '../playtest/green-wear-hair.js'
import {wearables} from '../playtest/green-wear.js'

test('Each set and hair plate is local and each rack ID is unique',()=>{
  for(const list of [places,wearables])assert.equal(new Set(list.map(p=>p.id)).size,list.length)
  for(const url of [...places.map(p=>p.url),...[...wigs,...photoPieces].map(w=>w.src)])assert.ok(existsSync(new URL(url)),url)
  assert.ok(places.length>=90&&wearables.length>=30)
})
test('Changing the set preserves roles and appearance, and guests can exchange props',()=>{
  const s=cast(['a','b'])
  const wear=(id,who='a')=>assert.ok(change(s,who,{type:'wear',id}))
  wear('coil');wear('oxford');wear('wave');wear('briar');wear('radio','b')
  assert.equal(change(s,'outsider',{type:'place',id:'loft'}),false)
  assert.equal(change(s,'a',{type:'pass',to:'unknown'}),false)
  assert.ok(change(s,'a',{type:'pass',to:'b'}))
  assert.ok(change(s,'b',{type:'place',id:'loft'}))
  assert.deepEqual(s.people.map(p=>p.items),[['oxford','wave','radio'],['briar']])
  assert.deepEqual(cast(['b','c'],s).people.map(p=>p.items),[['briar'],[]])
})
test('Line up, spotlight, swap and resize stay in bounds with up to five players',()=>{
  for(let n=1;n<=5;n++){
    const ids=Array.from({length:n},(_,i)=>String(i))
    const s=cast(ids),act=a=>change(s,'0',a)
    assert.ok(!act({type:'move',x:NaN,bottom:0}))
    act({type:'move',x:-900,bottom:700});act({type:'size',width:500})
    assert.equal(s.people[0].x,4)
    assert.ok(frameValid(s,ids))
    for(const id of ids){
      act({type:'spot'})
      assert.equal(s.spot,id)
      assert.ok(frameValid(s,ids))
    }
    act({type:'line'})
    const start=s.people.map(p=>p.x)
    act({type:'swap'})
    assert.deepEqual(s.people.map(p=>p.x),[...start.slice(1),start[0]])
    assert.ok(!act({type:'wear',id:'no-such-wig'}))
    s.people[0].items=['briar','radio']
    assert.ok(!frameValid(s,ids))
  }
})
