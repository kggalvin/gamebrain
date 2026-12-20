import {test} from 'node:test'
import assert from 'node:assert/strict'
import {beginAI,listenForTurns,publicLine,validAIMetadata} from '../playtest/interaction.js'
import {startCapture} from '../graphogram/games/capture.js'
import {ask,connection,pair} from '../playtest/ai.js'
import {Conversation} from '../graphogram/conversation.js'

const alias='studio/private-model'
const stream=(events,text)=>listenForTurns({emit:e=>events.push(e),text})

test('no event history before opt-in, across sessions, after cleanup or on late model replies',()=>{
  const events=[]
  const before=beginAI('trivia')
  publicLine('improv','Never report this line')
  const stop=stream(events,false)
  before('ok',alias,'Stale')
  publicLine('improv','No text permission')
  beginAI('agent')('ok',alias,'Private conversation')
  const pending=beginAI('trivia')
  stop()
  const done=stream(events,true)
  pending('ok',alias,'Late')
  const turn=beginAI('trivia')
  turn('ok',alias,'See you on Neptune.')
  turn('error',alias)
  done()
  publicLine('semantic','Do not send')
  assert.equal(events.length,2)
  assert.ok(validAIMetadata(events[0].detail))
  assert.equal(validAIMetadata(events[1].detail),false)
  assert.match(events[1].detail,/ · ok · \d+ ms · See you on Neptune\.$/)
})

test('only public committed lines and model outputs may contain text',()=>{
  const events=[],stop=stream(events,true)
  for(const line of ['My name is Linda','https://example.test/','ABC','labapi_a1b2c3','room code abc',
    'invite me','someone@example.org','API key=1234','sk-mykey','JOE','Bearer 12345','9'.repeat(32)])publicLine('semantic',line)
  for(const kind of ['chat','role','private','constructor'])publicLine(kind,'Hidden')
  publicLine('semantic','The moon glows')
  publicLine('improv','  This is   my offer ')
  publicLine('charades','Electric eel')
  for(const task of ['agent','design','cue'])beginAI(task)('ok','https://secret.test/private','Hidden')
  beginAI('private')('ok',alias,'Hidden')
  stop()
  assert.deepEqual(events.slice(0,3).map(e=>e.detail),['Line · The moon glows','Offer · This is my offer','Guess · Electric eel'])
  assert.equal(events.length,6)
  for(const e of events.slice(3))assert.ok(validAIMetadata(e.detail))
  assert.ok(!JSON.stringify(events).match(/Hidden|secret/))
  assert.ok(!validAIMetadata('trivia · my private model · ok · 34 ms'))
  assert.ok(!validAIMetadata('agent · browser · error · 34 ms · reply'))
})

test('pairing and older browser sessions keep only the adapter, token and expiry',async()=>{
  const prior=globalThis.fetch
  const url='https://adapter.test',link={url,code:'paired',until:Date.now()+60000}
  let saved=JSON.stringify({...link,models:[alias]})
  globalThis.sessionStorage={getItem:()=>saved,setItem:(k,v)=>{saved=v}}
  try{
    assert.deepEqual(connection(),link)
    assert.deepEqual(JSON.parse(saved),link)
    for(const info of [{modelCount:1},{models:[alias]},{models:[]},{modelCount:0}]){
      globalThis.fetch=async()=>({ok:true,json:async()=>({session:'session',seconds:60,...info})})
      if(!(info.modelCount||info.models?.length)){
        await assert.rejects(pair(url,'code'),/No available models/)
        continue
      }
      await pair(url,'code')
      assert.deepEqual(Object.keys(JSON.parse(saved)).sort(),['code','until','url'])
      assert.equal(connection().code,'session')
    }
  }finally{
    globalThis.fetch=prior
    delete globalThis.sessionStorage
  }
})

test('gateway logs status while keeping routing, requests, pairing, errors and assistant details private',async()=>{
  const events=[],stop=stream(events,true),prior=globalThis.fetch
  const link={url:'https://private.test',until:Date.now()+10000,code:'paired-private'}
  globalThis.sessionStorage={getItem:()=>JSON.stringify(link)}
  try{
    globalThis.fetch=async()=>({ok:true,json:async()=>({text:'Show answer',model:alias})})
    assert.equal(await ask('trivia',{answer:'not public here'}),'Show answer')
    assert.equal(await ask('agent',{text:'do not record'}),'Show answer')
    globalThis.fetch=async()=>{throw Error('private error')}
    assert.equal(await ask('improv',{line:'not public here'}),null)
    globalThis.fetch=async()=>({ok:true,json:async()=>{link.code='changed';return {text:'late reply'}}})
    assert.equal(await ask('agent',{}),null)
  }finally{
    globalThis.fetch=prior
    delete globalThis.sessionStorage
    stop()
  }
  assert.equal(events.length,4)
  assert.ok(events[0].detail.includes(' · gateway · ')&&events[0].detail.endsWith('Show answer'))
  for(const e of events.slice(1))assert.ok(validAIMetadata(e.detail))
  assert.match(events[2].detail,/ · error · /)
  assert.match(events[3].detail,/ · cancelled · /)
  assert.ok(!/private|do not record|not public|late reply/.test(JSON.stringify(events)))
})

test('on-device Graphogram logs latency but never a person’s prompt or reply',async()=>{
  const events=[],stop=stream(events,true),conversation=new Conversation()
  conversation.model={createChatCompletion:async()=> 'Private response.',exit(){}}
  try{
    assert.equal(await conversation.ask(1,'Private question',()=>{}),'Private response.')
    assert.equal(events.length,1)
    assert.match(events[0].detail,/^agent · smollm2-135m-q4 · ok · \d+ ms$/)
  }finally{stop();conversation.close()}
})

test('control capture uses safe actions without DOM captions, field contents or private selections',()=>{
  const hooks={},events=[]
  globalThis.document={addEventListener:(k,f)=>hooks[k]=f,removeEventListener:k=>delete hooks[k]}
  const fire=(id,action,skip=false)=>{
    const control={
      id,dataset:{do:action,val:'private role',id:'person'},
      get textContent(){throw Error('Caption read')},
      get value(){throw Error('Input read')},
      matches:()=>false,closest:()=>null
    }
    hooks.click({type:'click',isTrusted:true,target:{closest:selector=>selector.includes('#deck-guest')?skip:control}})
  }
  const start=()=>startCapture({game:'film',text:false,emit:e=>events.push(e.detail)})
  try{
    const stop=start()
    fire('cam')
    fire('private name','filmMove')
    fire('unknown','secret')
    fire('cam','',true)
    const next=start()
    stop()
    fire('mic')
    next()
    assert.deepEqual(events,['cam','filmMove','Button','mic'])
    assert.deepEqual(hooks,{})
  }finally{delete globalThis.document}
})
