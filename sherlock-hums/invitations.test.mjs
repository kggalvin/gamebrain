import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {alphabetPattern,handle} from './service.mjs'
import {memoryStore} from './storage.mjs'

test('three-letter invitations work in either case without sharing seat tokens',async()=>{
  const db=memoryStore()
  const enter=(op,name,code)=>handle(new Request('https://localhost/',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,name,code})
  }),db)
  const host=await (await enter('create','Host')).json()
  assert.match(host.state.code,/^[A-HJ-NP-Z]{3}$/)
  const guest=await (await enter('join','Guest',host.state.code.toLowerCase())).json()
  assert.equal(guest.state.code,host.state.code)
  assert.equal(guest.state.players.length,2)
  assert.notEqual(guest.token,host.token)
  assert.equal((await enter('join','Other','R2D')).status,400)
  assert.ok(alphabetPattern.test('ABCD2345'))
})

test('both editions expose the same studio controls to the show engine',async()=>{
  const studio=async path=>(await readFile(new URL(path,import.meta.url),'utf8')).split('<main id="studio" hidden>')[1]
  const original=await studio('index.html')
  assert.ok(original?.includes('id="tiles"'))
  assert.equal(await studio('wireframe.html'),original)
})

test('A programme code cannot put a Sherlock guest into Cold Read',async()=>{
  const db=memoryStore()
  const request=(op,format,code)=>handle(new Request('https://localhost/',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({op,format,name:op,code,ink:true})
  }),db)
  const host=await (await request('create','film')).json()
  const wrong=await request('join','murder',host.state.code)
  assert.equal(wrong.status,400)
  const guest=await (await request('join','film',host.state.code)).json()
  assert.equal(guest.state.format,'film')
  assert.equal(guest.state.players.length,2)
})
