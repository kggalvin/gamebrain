import {test} from 'node:test'
import assert from 'node:assert/strict'
import {installSpeech} from '../playtest/lab-speech.mjs'

const tick=()=>new Promise(resolve=>setImmediate(resolve))
const audio=()=>new Response('ID3 test',{headers:{'Content-Type':'audio/mpeg'}})
const catalog=()=>Response.json({voices:[
  {id:'a',label:'One',via:'ElevenLabs'},{id:'b',label:'Two',via:'Gateway'}
]})

function lab(t){
  const elements={},requests=[],spoken=[],players=[],events=[]
  const session={url:'https://paired.invalid/test/',code:'temporary',until:Date.now()+60000}
  const voices=[
    {name:'Online',lang:'en-US',localService:false,default:true},
    {name:'French',lang:'fr-FR',localService:true},
    {name:'Installed',lang:'en-GB',localService:true}
  ]
  class Control extends EventTarget{
    options=[]
    replaceChildren(){this.options=[];this.value=''}
    add(option){if(!this.options.length)this.value=option.value;this.options.push(option)}
    choose(value){this.value=value;this.dispatchEvent(new Event('change'))}
    click(){this.dispatchEvent(new Event('click'))}
  }
  const document=Object.assign(new EventTarget(),{
    getElementById(id){return elements[id]??=new Control()}
  })
  const speechSynthesis=Object.assign(new EventTarget(),{
    getVoices(){events.push('list');return voices},
    speak(item){events.push('speak');this.speaking=true;spoken.push(item);item.onstart()},
    cancel(){events.push('cancel');this.speaking=false}
  })
  const window=Object.assign(new EventTarget(),{
    speechSynthesis,SpeechSynthesisUtterance:class{constructor(text){this.text=text}}
  })
  const globals={
    window,document,Option:class{constructor(text,value){Object.assign(this,{text,value})}},
    sessionStorage:{getItem(){events.push('auth');return JSON.stringify(session)}},
    Audio:class{
      constructor(){players.push(this)}
      async play(){events.push('play');this.onplaying()}
      pause(){this.paused=true}
      removeAttribute(){}
      load(){}
    }
  }
  for(const [key,value] of Object.entries(globals)){
    const original=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{configurable:true,value})
    t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key]})
  }
  const responses=[]
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    requests.push({url,...init})
    return responses.shift()??(url.endsWith('/voices')?catalog():audio())
  })
  const api=installSpeech({beforeSpeak:()=>events.push('mic off')})
  const {speechMode:mode,speechVoice:voice,speechPreview:preview,speechStatus:status,speechStop:stop}=elements
  return {api,requests,events,spoken,players,mode,voice,preview,status,stop,responses,session,voices}
}

test('Off until activated, prefers installed English, cancels previous line and yields to listening',t=>{
  const {api,mode,events,voice,preview,status,spoken,stop,requests}=lab(t)
  api.speak('No playback')
  assert.equal(mode.value,'off')
  assert.deepEqual(events,[])
  mode.choose('browser')
  assert.equal(events[0],'mic off')
  assert.equal(voice.value,'Installed')
  preview.click()
  assert.equal(spoken[0].voice.name,'Installed')
  assert.deepEqual(events.slice(-2),['mic off','speak'])
  assert.match(status.textContent,/started in \d+ ms/)
  api.speak('Next')
  assert.deepEqual(events.slice(-3),['cancel','mic off','speak'])
  assert.equal(spoken[0].onstart,null)
  window.dispatchEvent(new Event('lab-listening'))
  assert.equal(events.at(-1),'cancel')
  assert.ok(stop.disabled)
  voice.choose('Online')
  api.speak('Chosen voice')
  assert.equal(spoken.at(-1).voice.name,'Online')
  window.dispatchEvent(new Event('pagehide'))
  assert.equal(mode.value,'off')
  api.speak('Ignored')
  assert.equal(spoken.length,3)
  assert.deepEqual(requests,[])
  assert.ok(!events.includes('auth'))
})

test('Paired requires selection and posts only a voice and a line with the current pairing',async t=>{
  const {mode,voice,api,events,players,requests,status,stop}=lab(t)
  mode.choose('paired')
  await tick()
  await api.speak('Not authorized yet')
  assert.equal(requests.length,1)
  assert.equal(requests[0].body,'{}')
  assert.deepEqual(voice.options.map(o=>o.text),['Choose a voice','ElevenLabs · One','Gateway · Two'])
  voice.choose('b')
  await api.speak('Test line')
  assert.deepEqual(events.slice(-2),['mic off','play'])
  for(const [i,r] of requests.entries()){
    assert.equal(r.url,'https://paired.invalid/test/'+['voices','speech'][i])
    assert.equal(r.method,'POST')
    assert.equal(r.headers.Authorization,'Bearer temporary')
    assert.equal(r.credentials,'omit')
    assert.equal(r.redirect,'error')
    assert.equal(r.referrerPolicy,'no-referrer')
    assert.equal(r.cache,'no-store')
  }
  assert.deepEqual(JSON.parse(requests[1].body),{voice:'b',text:'Test line'})
  assert.match(status.textContent,/started in \d+ ms/)
  assert.match(players[0].src,/^blob:/)
  stop.click()
  assert.ok(players[0].paused)
  assert.equal(players[0].onplaying,null)
})

test('Late audio cannot overtake a newer line, dictation, or opting out',async t=>{
  const {mode,voice,api,responses,players,spoken,requests}=lab(t)
  mode.choose('paired')
  await tick()
  voice.choose('a')
  for(const cancel of [()=>api.speak('New'),()=>window.dispatchEvent(new Event('lab-listening')),()=>mode.choose('off')]){
    let finish
    responses.push(new Promise(resolve=>{finish=resolve}))
    const reading=api.speak('Old')
    const request=requests.at(-1)
    await cancel()
    assert.ok(request.signal.aborted)
    finish(audio())
    await reading
  }
  assert.equal(players.length,1)
  assert.ok(players[0].paused)
  assert.deepEqual(spoken,[])
})

test('Unavailable provider uses an installed voice only, never sends lines to a changed session',async t=>{
  const {mode,voice,api,responses,session,status,players,requests,spoken,voices}=lab(t)
  mode.choose('paired')
  await tick()
  voice.choose('a')
  responses.push(new Response(null,{status:503}),new Response('Not audio'))
  for(const text of ['Unavailable','Wrong media']){
    await api.speak(text)
    assert.equal(spoken.at(-1).voice.name,'Installed')
    assert.match(status.textContent,/unavailable.*installed voice.*started in/)
  }
  session.code='replacement'
  await api.speak('Do not transfer')
  assert.equal(spoken.length,3)
  voices.splice(1)
  await api.speak('No local voice left')
  assert.match(status.textContent,/No installed voice/)
  assert.equal(requests.length,3)
  assert.equal(players.length,0)
  assert.equal(spoken.length,3)
})

test('Unpaired and no installed voice leaves playback disabled',async t=>{
  const {mode,api,voices,session,requests,spoken,status,preview}=lab(t)
  session.until=0
  voices.splice(1)
  mode.choose('paired')
  await tick()
  assert.ok(preview.disabled)
  assert.match(status.textContent,/pairing/)
  await api.speak('Blocked')
  assert.deepEqual(requests,[])
  assert.deepEqual(spoken,[])
})
