import test from 'node:test'
import assert from 'node:assert/strict'
import {Conversation} from '../conversation.js'
import {characters} from '../characters.mjs'
import {agentNames} from '../agents.js'

function stage(t) {
  const conversation = new Conversation()
  const requests = [], prompts = []
  const session = {url:'https://adapter.invalid',code:'temporary',until:Date.now()+60000}
  const before = globalThis.fetch
  const adapter = {
    paired:true,
    reply:()=>'A minute is missing. Can you spare one?',
    conversation, requests, prompts
  }
  globalThis.sessionStorage = {getItem:()=>adapter.paired ? JSON.stringify(session) : null}
  globalThis.fetch = async (url,{body,signal})=>{
    requests.push(JSON.parse(body))
    const text = await adapter.reply(signal)
    return {ok:true,json:async()=>({text})}
  }
  conversation.model = {
    async createChatCompletion(messages) {
      prompts.push(messages)
      return 'Try the clock by the stairs.'
    },exit(){}
  }
  t.after(()=>{
    conversation.close()
    globalThis.fetch=before
    delete globalThis.sessionStorage
  })
  return adapter
}

test('each paired portrait gets a generated opening followed by its own short replies',async t=>{
  const {conversation,requests}=stage(t)
  assert.equal(characters.length,agentNames.length)
  assert.equal(new Set(characters).size,8)
  for (const seat of characters.keys()) {
    const opening=await conversation.ask(seat,'')
    assert.deepEqual(requests.at(-1),{
      task:'character',input:{seat:String(seat),moment:'opening',text:'',previous:''}
    })
    await conversation.ask(seat,'I only have thirty seconds.')
    assert.deepEqual(requests.at(-1).input,{
      seat:String(seat),moment:'reply',text:'I only have thirty seconds.',previous:opening
    })
  }
})

test('no previous player text, pairing code or other seat’s memory enters a request',async t=>{
  const adapter=stage(t)
  const {conversation,requests}=adapter
  adapter.reply=()=>'A'.repeat(260)
  await conversation.ask(1,'First private line.')
  await conversation.ask(1,'B'.repeat(1300))
  assert.equal(requests[1].input.text.length,1200)
  assert.ok(requests[1].input.previous.length<=192)
  assert.doesNotMatch(JSON.stringify(requests[1]),/First private|temporary/)
  await conversation.ask(2,'A different partner.')
  assert.equal(requests[2].input.previous,'')
  conversation.reset()
  await conversation.ask(2,'New connection.')
  assert.equal(requests[3].input.previous,'')
})

test('offline replies use the matching card without replaying human history or uploading local memory',async t=>{
  const adapter=stage(t)
  const {conversation,requests,prompts}=adapter
  adapter.paired=false
  assert.equal(await conversation.ask(5,''),'')
  await conversation.ask(5,'I am keeping the windows closed.')
  await conversation.ask(5,'Why?')
  assert.equal(requests.length,0)
  assert.equal(prompts.length,2)
  assert.ok(prompts[1][0].content.includes(characters[5]))
  assert.ok(prompts[1][0].content.includes('Try the clock by the stairs.'))
  assert.doesNotMatch(JSON.stringify(prompts[1]),/windows closed/)
  adapter.paired=true
  await conversation.ask(5,'Can the forest hear me?')
  assert.equal(requests[0].input.previous,'')
})

test('a failed paired opening falls back immediately, and replies still work locally',async t=>{
  const adapter=stage(t)
  adapter.reply=()=>{throw Error('Offline')}
  const {conversation,prompts}=adapter
  assert.equal(await conversation.ask(0,''),'')
  assert.equal(prompts.length,0)
  assert.equal(await conversation.ask(0,'Is it time for applause?'),'Try the clock by the stairs.')
  assert.equal(prompts.length,1)
})

test('switching away aborts the old request and discards a response already in flight',async t=>{
  const adapter=stage(t)
  const {conversation,requests}=adapter
  const started=Promise.withResolvers(), response=Promise.withResolvers()
  adapter.reply=signal=>{
    started.resolve(signal)
    return response.promise
  }
  const cancelled=conversation.ask(4,'Please turn left.')
  const signal=await started.promise
  conversation.reset()
  assert.ok(signal.aborted)
  response.resolve('This line is too late.')
  assert.equal(await cancelled,undefined)
  assert.equal(conversation.previous,null)
  adapter.reply=()=>'Stand perfectly still.'
  assert.equal(await conversation.ask(4,'Another take.'),'Stand perfectly still.')
  assert.equal(requests[1].input.previous,'')
})

test('an opening keeps the invitation after a short interjection',async t=>{
  const adapter=stage(t)
  const line='Listen! A cough. Will you clap before the machine starts?'
  adapter.reply=()=>line
  assert.equal(await adapter.conversation.ask(0,''),line)
})
