import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultKit} from '../playtest/character-kit.mjs'
import {libraryKey,blankRole,readLibrary,saveRole,deleteRole,versionAt,compareRoles,sameRole} from '../playtest/lab-library.mjs'

function install(t){
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const map=new Map()
  const value={
    getItem:key=>map.get(key)??null,
    setItem:(key,data)=>map.set(key,data),
    removeItem:key=>map.delete(key)
  }
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value})
  t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage})
  return map
}
const role=()=>({name:'Compass',seat:2,scene:'At a piano',kit:defaultKit(2)})

test('starting from scratch has neutral dials and no inherited writing',t=>{
  install(t)
  const blank=blankRole()
  assert.deepEqual(blank.kit,{motive:'',voice:'',humor:2,mystery:2,intelligence:2})
  assert.equal(blank.name,'')
  assert.equal(blank.scene,'')
  assert.throws(()=>saveRole([],blank))
  assert.deepEqual(readLibrary(),[])
})

test('saved roles are snapshots without live dialogue, scores or runtime metadata',t=>{
  const map=install(t)
  const original=role()
  const library=saveRole([],{...original,memory:'private dialogue',critic:'private scores'})
  original.kit.motive='different'
  assert.equal(map.size,1)
  assert.doesNotMatch(map.get(libraryKey),/private|different/)
  assert.deepEqual(readLibrary(),library)
  assert.deepEqual(library[0].versions[0].role,role())
})

test('revising an older version appends a new branch and preserves newer versions',t=>{
  install(t)
  let library=saveRole([],role())
  const {id}=library[0]
  const next={...role(),name:'True North'}
  library=saveRole(library,next,id,1)
  const branch=structuredClone(versionAt(library,id,1).role)
  branch.kit.humor=0
  library=saveRole(library,branch,id,1)
  assert.deepEqual(library[0].versions.map(v=>v.parent),[0,1,1])
  assert.deepEqual(versionAt(readLibrary(),id,2).role,next)
  assert.deepEqual(compareRoles(role(),branch),[{field:'humor',from:role().kit.humor,to:0}])
  assert.equal(sameRole(role(),branch),false)
  assert.equal(sameRole(role(),versionAt(library,id,1).role),true)
  assert.throws(()=>saveRole(library,branch,id,5))
})

test('save as new has its own version chain and deleting it preserves the source',t=>{
  install(t)
  const original=saveRole([],role())
  const fork=saveRole(original,role())
  assert.equal(fork.length,2)
  assert.notEqual(fork[0].id,fork[1].id)
  assert.deepEqual(deleteRole(fork,fork[0].id),original)
  assert.deepEqual(deleteRole(original,original[0].id),[])
  assert.deepEqual(readLibrary(),[])
})

test('corrupted, stale and full storage never replace saved work',t=>{
  const map=install(t)
  map.set(libraryKey,'[{"versions":[]}]')
  assert.throws(()=>readLibrary())
  assert.throws(()=>saveRole([],role()))
  assert.equal(map.get(libraryKey),'[{"versions":[]}]')
  map.clear()
  const library=saveRole([],role())
  assert.throws(()=>saveRole([],role()))
  localStorage.setItem=()=>{throw Error('Full')}
  assert.throws(()=>saveRole(library,role(),library[0].id,1))
  assert.deepEqual(readLibrary(),library)
  assert.equal(library[0].versions.length,1)
})

test('optional direction and authored memory are versioned and comparable',t=>{
  install(t)
  const profile=role()
  const first=saveRole([],profile)
  const withNotes=role()
  withNotes.kit.direction='Let the last word hang.'
  withNotes.kit.history='My partner kept the curtain closed.'
  const second=saveRole(first,withNotes,first[0].id,1)
  const [a,b]=readLibrary()[0].versions
  assert.deepEqual(a.role,profile)
  assert.deepEqual(b.role,withNotes)
  assert.deepEqual(compareRoles(a.role,b.role).map(x=>x.field),['direction','history'])
  assert.equal(sameRole(a.role,b.role),false)
  const oversized=role()
  oversized.kit.history='x'.repeat(601)
  assert.throws(()=>saveRole(second,oversized,first[0].id,2))
  assert.deepEqual(readLibrary(),second)
})
