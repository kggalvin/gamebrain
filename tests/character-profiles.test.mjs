import test from 'node:test'
import assert from 'node:assert/strict'
import {CharacterProfiles,dialogue} from '../playtest/character-profiles.mjs'
import {pair as pairGateway,disconnect} from '../playtest/ai.js?v=lab2'

const portraits=Array.from({length:8},(_,i)=>i)
const voices=portraits.map(i=>({id:'alias-'+i,label:'Voice '+i,via:'ElevenLabs'}))
const tuning={words:37,speed:1,range:3,tone:5,settings:{speed:.85,style:.4,use_speaker_boost:false}}
const gateway='gamebrain.gateway.v1'

function browser(t){
  function storage(name){
    const original=Object.getOwnPropertyDescriptor(globalThis,name)
    const map=new Map()
    const value={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
    Object.defineProperty(globalThis,name,{value,configurable:true})
    t.after(()=>{if(original)Object.defineProperty(globalThis,name,original);else delete globalThis[name]})
    return map
  }
  const local=storage('localStorage'),session=storage('sessionStorage')
  const link={url:'https://adapter.invalid/game',code:'temporary-code',until:Date.now()+60000}
  const pair=(change={})=>session.set(gateway,JSON.stringify({...link,...change}))
  const responses=[]
  const fetch=t.mock.method(globalThis,'fetch',async()=>responses.shift()??new Response(null,{status:404}))
  return {local,session,link,pair,fetch,responses}
}

test('draft edits and voice swaps wait for Apply and reload with the current pairing',t=>{
  const {local,session,pair,link}=browser(t)
  pair()
  const store=new CharacterProfiles()
  store.setVoices(voices)
  const draft=store.draft(portraits)
  Object.assign(draft.profiles[0],tuning,{model:'provider/pinned'})
  draft.assign(0,'alias-7')
  assert.equal(draft.profiles[7].voice,'alias-0')
  assert.equal(store.get(0).voice,'alias-0')
  assert.equal(store.get(0).model,'')
  assert.deepEqual(store.get(0).settings,{})
  assert.equal(local.size,0)
  assert.ok(draft.save())
  const reloaded=new CharacterProfiles()
  reloaded.setVoices(voices)
  assert.deepEqual(reloaded.get(0),{...tuning,voice:'alias-7',model:'provider/pinned'})
  assert.equal(reloaded.get(7).voice,'alias-0')
  assert.doesNotMatch(JSON.stringify([...local]),/alias-|pinned|temporary-code/)
  for(const [key,value] of session)if(key!==gateway)assert.ok(!value.includes(link.code))
})

test('shuffling keeps dialogue and delivery settings with their portrait',t=>{
  const {pair}=browser(t)
  pair()
  const store=new CharacterProfiles()
  store.setVoices(voices)
  const draft=store.draft(portraits)
  Object.assign(draft.profiles[3],tuning)
  draft.shuffle()
  const assigned=draft.profiles.map(p=>p.voice)
  assert.notDeepEqual(assigned,voices.map(v=>v.id))
  assert.equal(new Set(assigned).size,8)
  assert.ok(draft.save())
  assert.deepEqual(portraits.map(i=>store.get(i).voice),assigned)
  assert.deepEqual(store.get(3),{...tuning,voice:assigned[3],model:''})
})

test('a new pairing drops pinned aliases even if the same voices are offered',t=>{
  const {pair}=browser(t)
  pair()
  const store=new CharacterProfiles()
  store.setVoices(voices)
  store.save(1,{...tuning,model:'provider/pinned',voice:'alias-5'})
  const draft=store.draft(portraits)
  draft.profiles[1].words=66
  pair({code:'replacement'})
  assert.equal(draft.save(),false)
  assert.deepEqual(store.get(1),{...tuning,voice:'',model:''})
  store.setVoices(voices)
  assert.equal(store.get(1).voice,'alias-1')
})

test('pairing again at the same URL and expiry clears aliases even across a reload',async t=>{
  const {link,responses,session}=browser(t)
  t.mock.method(Date,'now',()=>link.until-60000)
  for(const code of ['first','second']){
    responses.push(Response.json({session:code,modelCount:1,seconds:60}))
    await pairGateway(link.url,'temporary-pin')
    const store=new CharacterProfiles()
    store.setVoices(voices)
    if(code==='second')assert.deepEqual(store.get(1),{...tuning,model:'',voice:'alias-1'})
    store.save(1,{...tuning,model:'provider/pinned',voice:'alias-5'})
  }
  disconnect()
  assert.equal(session.size,0)
  assert.deepEqual(new CharacterProfiles().get(1),{...tuning,voice:'',model:''})
})

test('legacy Graphogram dials provide defaults until each portrait is edited',t=>{
  const {local}=browser(t)
  local.set('gamebrain.graphogram.talk.v1','2:1:3')
  const store=new CharacterProfiles()
  const legacy={words:21,speed:1,range:3,tone:3,settings:{},model:'',voice:''}
  assert.deepEqual(store.get(2),legacy)
  store.save(2,{...legacy,words:54})
  const reloaded=new CharacterProfiles()
  assert.deepEqual(reloaded.get(2),{...legacy,words:54})
  assert.deepEqual(reloaded.get(3),legacy)
})

test('saved characters keep their own edits without taking a portrait’s voice',t=>{
  const {pair}=browser(t)
  pair()
  const store=new CharacterProfiles()
  store.setVoices(voices)
  const original=store.get(2)
  const draft=store.draft(['custom-a'])
  Object.assign(draft.profiles[0],tuning,{model:'pinned'})
  draft.assign(0,'alias-2')
  assert.ok(draft.save())
  const reloaded=new CharacterProfiles()
  reloaded.setVoices(voices)
  assert.deepEqual(reloaded.get('custom-a'),{...tuning,voice:'alias-2',model:'pinned'})
  assert.deepEqual(reloaded.get('custom-b'),{...original,voice:''})
  assert.deepEqual(reloaded.get(2),original)
})

test('a copy keeps the source settings when the original is edited and deleted',t=>{
  const {pair}=browser(t)
  pair()
  const store=new CharacterProfiles()
  store.setVoices(voices)
  const source={...tuning,voice:'alias-4',model:'pinned'}
  store.save('original',source)
  store.save('copy',store.get('original'))
  const edit=store.draft(['original'])
  edit.profiles[0].settings.speed=1.2
  edit.save()
  assert.deepEqual(store.get('copy'),source)
  store.forget('original')
  const reloaded=new CharacterProfiles()
  reloaded.setVoices(voices)
  assert.deepEqual(reloaded.get('copy'),source)
  assert.deepEqual(reloaded.get('original'),reloaded.get('unsaved'))
})

test('dialogue preserves exact word limits, selects speed presets and honors a pin',()=>{
  for(const [words,speed,length,model] of [[12,1,1,'deliberate'],[13,2,2,'balanced'],
      [21,3,2,'quick'],[22,3,3,'quick']]){
    assert.deepEqual(dialogue({...tuning,words,speed}),{
      talk:[length,speed,3].join(':'),profile:{words,tone:5,model}
    })
  }
  assert.deepEqual(dialogue({...tuning,model:'provider/pinned',voice:'alias-1'}),{
    talk:'3:1:3',profile:{words:37,tone:5,model:'provider/pinned'}
  })
})

test('model discovery requires pairing, retries failures and shares concurrent requests',async t=>{
  const {pair,fetch,responses,link}=browser(t)
  const store=new CharacterProfiles()
  await store.discover()
  assert.equal(fetch.mock.callCount(),0)
  pair()
  await store.discover()
  assert.equal(store.supported,false)
  const presets={quick:'fast',balanced:'fast',deliberate:'careful'}
  responses.push(Response.json({models:['fast','careful','fast','*','https://bad.invalid',null],presets}))
  await Promise.all([store.discover(),store.discover()])
  assert.equal(fetch.mock.callCount(),2)
  const [url,init]=fetch.mock.calls[1].arguments
  assert.equal(url,link.url+'/models')
  assert.equal(init.headers.Authorization,'Bearer '+link.code)
  assert.equal(init.body,'{}')
  assert.deepEqual(store.models,['careful','fast'])
  assert.deepEqual(store.presets,presets)
  assert.equal(store.supported,true)
})

test('a delayed model list cannot populate the next pairing',async t=>{
  const {pair,responses,link}=browser(t)
  pair()
  const store=new CharacterProfiles()
  const {promise,resolve}=Promise.withResolvers()
  responses.push(promise)
  const discovering=store.discover()
  pair({code:'replacement',until:link.until+1000})
  store.refresh()
  resolve(Response.json({models:['stale'],presets:{quick:'stale'}}))
  await discovering
  assert.deepEqual(store.models,[])
  assert.equal(store.supported,false)
  responses.push(Response.json({models:['active'],presets:{quick:'active'}}))
  await store.discover()
  assert.deepEqual(store.models,['active'])
})
