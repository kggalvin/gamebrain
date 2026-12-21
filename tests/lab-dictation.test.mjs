import test from 'node:test'
import assert from 'node:assert/strict'
import {installDictation} from '../playtest/lab-dictation.mjs'

function mock(t,key,value){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{configurable:true,value})
  t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
}

// Exercise the same single-utterance session as the browser without requesting a mic.
function setup(t,support='SpeechRecognition'){
  const controls={}
  for(const id of ['dictation','dictate','dictationProvider','dictationNotice','dictationMode','dictationState','dictationStats',
    'message','send','messageForm','portrait','version']){
    controls[id]=Object.assign(new EventTarget(),{value:'',textContent:'',focus(){this.focused=true}})
  }
  const {message,messageForm,dictate,dictationMode}=controls
  message.maxLength=240
  dictationMode.value='edit'
  const document=new EventTarget(),window=new EventTarget()
  mock(t,'document',document)
  mock(t,'window',window)
  document.getElementById=id=>controls[id]
  const requests=[],sessions=[],events=[]
  let now=1000
  mock(t,'performance',{now:()=>now})
  messageForm.requestSubmit=button=>{
    assert.equal(button,controls.send)
    messageForm.dispatchEvent(new Event('submit'))
    requests.push(message.value)
    message.value=''
  }
  window.addEventListener('lab-listening',()=>events.push('silence'))
  if(support)window[support]=class{
    start(){events.push('start');sessions.push(this);this.onstart()}
    abort(){this.cancelled=true;this.onend()}
    result(text,final=false,ms=100){
      now+=ms
      this.onresult({results:text?[Object.assign([{transcript:text}],{isFinal:final})]:[]})
    }
  }
  const api=installDictation()
  t.after(()=>api.stop())
  function press(){dictate.dispatchEvent(new Event('click'));return sessions.at(-1)}
  return {...controls,api,document,window,requests,sessions,events,press}
}

test('opt-in dictation shows changing partials, measures the first and final, and defaults to edit',t=>{
  const ui=setup(t)
  assert.match(ui.dictation.innerHTML,/send audio to its speech service/)
  assert.equal(ui.sessions.length,0)
  const rec=ui.press()
  assert.deepEqual(ui.events,['silence','start'])
  assert.equal(rec.continuous,false)
  assert.equal(rec.interimResults,true)
  rec.result('a kite')
  assert.equal(ui.dictationState.textContent,'a kite')
  rec.result('a light')
  assert.equal(ui.dictationState.textContent,'a light')
  assert.equal(ui.message.value,'')
  rec.result('A light!',true,50)
  assert.equal(ui.message.value,'A light!')
  assert.equal(ui.message.focused,true)
  assert.equal(ui.requests.length,0)
  assert.match(ui.dictationStats.textContent,/First partial 100 ms · Final 250 ms/)
  assert.ok(rec.cancelled)
})

test('one confirmed final is sent once, even with late events from an earlier turn',t=>{
  const ui=setup(t,'webkitSpeechRecognition')
  ui.dictationMode.value='send'
  const one=ui.press()
  one.result('wait')
  assert.deepEqual(ui.requests,[])
  one.result('go',true)
  const two=ui.press()
  one.result('go',true)
  one.onend()
  two.result('again',true,223)
  assert.deepEqual(ui.requests,['go','again'])
  assert.match(ui.dictationStats.textContent,/First partial — · Final 323 ms/)
})

test('typed drafts and clipped input stay editable even in auto-send mode',t=>{
  const ui=setup(t)
  ui.dictationMode.value='send'
  ui.message.value='Look'
  ui.press().result('over here',true)
  assert.equal(ui.message.value,'Look over here')
  ui.message.value=''
  ui.press().result('a'.repeat(239)+'🎻',true)
  assert.equal(ui.message.value,'a'.repeat(239))
  assert.match(ui.dictationState.textContent,/shortened/)
  ui.message.value=''
  const rec=ui.press()
  ui.send.disabled=true
  rec.result('reply pending',true)
  assert.equal(ui.message.value,'reply pending')
  assert.deepEqual(ui.requests,[])
})

test('cancel, role changes, manual input, submission, speech playback and page exit invalidate old speech',t=>{
  const ui=setup(t)
  ui.dictationMode.value='send'
  for(const cancel of [
    ()=>ui.press(),()=>ui.api.stop(),()=>ui.portrait.dispatchEvent(new Event('change')),
    ()=>ui.version.dispatchEvent(new Event('change')),()=>ui.message.dispatchEvent(new Event('input')),
    ()=>ui.messageForm.dispatchEvent(new Event('submit')),()=>ui.window.dispatchEvent(new Event('pagehide')),
    ()=>ui.document.dispatchEvent(Object.assign(new Event('keydown'),{key:'Escape'})),
    ()=>{ui.document.hidden=true;ui.document.dispatchEvent(new Event('visibilitychange'))}
  ]){
    const rec=ui.press()
    rec.result('pending')
    cancel()
    rec.result('late final',true)
    assert.ok(rec.cancelled)
    assert.equal(ui.message.value,'')
    assert.equal(ui.dictationState.textContent,'')
    assert.deepEqual(ui.requests,[])
  }
})

test('denial, service errors and missing finals never restart recognition or send interim text',t=>{
  const ui=setup(t)
  ui.dictationMode.value='send'
  const rec=ui.press()
  rec.onerror({error:'not-allowed'})
  assert.match(ui.dictationState.textContent,/permission denied/)
  ui.press().onerror({error:'network'})
  assert.match(ui.dictationState.textContent,/type a line/)
  const silent=ui.press()
  silent.result('draft')
  silent.onend()
  assert.match(ui.dictationState.textContent,/try again/i)
  assert.equal(ui.sessions.length,3)
  assert.deepEqual(ui.requests,[])
  assert.equal(ui.message.value,'')
})

test('unsupported browsers keep the text form available',t=>{
  const ui=setup(t,'')
  assert.match(ui.dictation.textContent,/unavailable.*Type/)
  assert.equal(ui.sessions.length,0)
  ui.api.stop()
})

test('paired voice users must choose live dictation after seeing the browser default',t=>{
  const pair={code:'session',url:'https://adapter.test',until:Date.now()+30000,chat:false}
  mock(t,'sessionStorage',{getItem:()=>JSON.stringify(pair)})
  const ui=setup(t)
  assert.equal(ui.dictationProvider.hidden,false)
  assert.match(ui.dictationNotice.textContent,/browser may send audio/)
  ui.dictationProvider.value='live'
  ui.dictationProvider.dispatchEvent(new Event('change'))
  assert.match(ui.dictationNotice.textContent,/microphone to ElevenLabs/)
  assert.equal(ui.sessions.length,0)
})
