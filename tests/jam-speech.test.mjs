import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import {jamServer} from '../server/jam-speech.mjs'

const origin = 'https://kggalvin.github.io'
const stock = {id:'george',label:'George',voice:'StockVoiceForTests',route:'direct'}
const config = {key:'fake-local-test-value',voices:[
  stock,{...stock,id:'alice',label:'Alice',route:'gateway'},
  {...stock,id:'other',label:'Other'}
]}
const frame = Buffer.concat([Buffer.from('ID3'),Buffer.alloc(128)])
const sample = {voice:'george',text:'Testing'}
const success = () => new Response(frame,{headers:{'X-Private':config.key}})
const sixHours = 21600000

async function setup(t) {
  const dir = mkdtempSync(join(tmpdir(),'jam-test-'))
  const file = join(dir,'budget.sqlite')
  const clock = {time:Date.now()}
  const calls = []
  let server
  const fixture = {file,clock,calls,replies:success}
  const send = async (url,options)=>{
    calls.push({url,options})
    return fixture.replies()
  }
  async function close() {
    if (!server?.listening) return
    server.close()
    await once(server,'close')
  }
  t.after(async()=>{await close();rmSync(dir,{recursive:true,force:true})})
  fixture.restart = async () => {
    await close()
    server = jamServer({config,file,now:()=>clock.time,send})
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    fixture.get = (path='/voices',opts={})=>fetch('http://127.0.0.1:'+server.address().port+path,
      {...opts,headers:{origin,...opts.headers}})
  }
  fixture.ledger = sql=>{
    const db = new DatabaseSync(file)
    try {
      if (sql) db.exec(sql)
      return db.prepare('SELECT started,spent FROM jam').get()
    } finally { db.close() }
  }
  fixture.post = (input=sample,headers={})=>fixture.get('/speech',{method:'POST',
    headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(input)})
  await fixture.restart()
  return fixture
}

test('jam only accepts the Game Deck origin and exposes only public stock labels',async t=>{
  const {get,post,calls,file,clock} = await setup(t)
  assert.equal(statSync(file).mode & 0o777,0o600)
  const list = await get()
  assert.equal(list.headers.get('access-control-allow-origin'),origin)
  assert.equal(list.headers.get('cache-control'),'no-store')
  assert.deepEqual(await list.json(),{
    voices:[{id:'george',label:'George',via:'ElevenLabs'}],advanced:true,until:clock.time+sixHours})
  const pre = await get('/speech',{method:'OPTIONS',headers:{'Access-Control-Request-Method':'POST'}})
  assert.equal(pre.status,204)
  assert.equal(pre.headers.get('access-control-allow-headers'),'Content-Type')
  for (const bad of ['null',origin+'.invalid','http://127.0.0.1']) {
    const result = await post(sample,{origin:bad})
    assert.equal(result.status,403)
    assert.equal(result.headers.get('access-control-allow-origin'),null)
  }
  for (const path of ['/pair','/respond','/models','/scribe','/effect','/voices?dbg=1'])
    assert.equal((await get(path)).status,404)
  assert.equal((await get('/speech')).status,405)
  assert.equal(calls.length,0)
})

test('jam rejects arbitrary routes, long lines, invalid options and unknown fields before billing',async t=>{
  const {post,calls,ledger} = await setup(t)
  for (const value of [null,{},[],{...sample,voice:'alice'},{...sample,voice:stock.voice},
    {...sample,text:' '},{...sample,text:'x\ny'},{...sample,text:'a'.repeat(221)},
    {...sample,url:'https://invalid.test'},{...sample,settings:null},{...sample,settings:{speed:1.21}},
    {...sample,settings:{style:2}},{...sample,settings:{use_speaker_boost:1}},
    {...sample,settings:{model_id:'bad'}},{...sample,text:'x'.repeat(2049)}])
    assert.equal((await post(value)).status,400)
  assert.equal((await post(sample,{'Content-Type':'text/plain'})).status,400)
  assert.equal(calls.length,0)
  assert.equal(ledger().spent,0)
})

test('jam forwards one fixed stock request, preserving only approved tuning, and returns audio',async t=>{
  const {post,calls,ledger} = await setup(t)
  const settings={speed:1.18,style:.2,similarity_boost:.5,stability:.5,use_speaker_boost:true}
  const response = await post({...sample,settings})
  assert.equal(response.status,200)
  assert.equal(response.headers.get('Content-Type'),'audio/mpeg')
  assert.equal(response.headers.get('X-Private'),null)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),frame)
  assert.equal(calls.length,1)
  const [{url,options}] = calls
  assert.equal(url,'https://api.elevenlabs.io/v1/text-to-speech/'+stock.voice+'?output_format=mp3_44100_128')
  assert.equal(options.redirect,'error')
  assert.equal(options.headers['xi-api-key'],config.key)
  assert.deepEqual(JSON.parse(options.body),{
    model_id:'eleven_flash_v2_5',text:sample.text,voice_settings:settings})
  assert.equal(ledger().spent,sample.text.length)
})

test('debit before sending, charge rejected provider calls, no secrets in errors or fresh budgets on restart',async t=>{
  const f = await setup(t)
  f.replies = ()=>{
    f.charged = f.ledger().spent
    return new Response(config.key,{status:429})
  }
  const result = await f.post({...sample,text:'🌘'})
  assert.equal(f.charged,4)
  assert.equal(result.status,503)
  assert.equal(await result.text(),'')
  assert.equal(f.calls.length,1)
  f.clock.time += sixHours-1
  await f.restart()
  assert.equal(f.ledger().spent,4)
  assert.equal((await f.get()).status,200)
  f.clock.time++
  assert.equal((await f.post()).status,410)
  await f.restart()
  assert.equal((await f.get()).status,410)
  assert.equal(f.calls.length,1)
})

test('concurrent requests cannot spend past 50,000 and an empty ledger fails closed',async t=>{
  const f = await setup(t)
  f.ledger('UPDATE jam SET spent=49993')
  const responses = await Promise.all([f.post(),f.post()])
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,410])
  assert.equal(f.ledger().spent,50000)
  await f.restart()
  assert.equal((await f.post()).status,410)
  assert.equal(f.calls.length,1)
  f.ledger('DELETE FROM jam')
  assert.equal((await f.post()).status,410)
  await assert.rejects(f.restart())
  writeFileSync(f.file,'')
  await assert.rejects(f.restart())
})

test('rate caps apply by client and expire independently of the character cap',async t=>{
  const f = await setup(t)
  for (let i=0;i<20;i++) assert.equal((await f.post()).status,200)
  assert.equal((await f.post()).status,429)
  assert.equal((await f.post(sample,{'CF-Connecting-IP':'192.0.2.17'})).status,200)
  f.clock.time += 60000
  assert.equal((await f.post()).status,200)
  assert.equal(f.calls.length,22)
})
