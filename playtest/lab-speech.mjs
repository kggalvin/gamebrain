import {connection} from './ai.js'

const sample='The clock has stopped. How much time have we got?'
const warning='Paired voice unavailable. Using an installed voice. '

function browserVoices(){
  const rank=v=>(v.localService?4:0)+(/^en([-_]|$)/i.test(v.lang)?2:0)+(v.default?1:0)
  try{return [...window.speechSynthesis.getVoices()].sort((a,b)=>rank(b)-rank(a))}
  catch{return []}
}

async function post(link,path,data,signal){
  const response=await fetch(link.url.replace(/\/+$/,'')+path,{
    method:'POST',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json','Authorization':'Bearer '+link.code},
    body:JSON.stringify(data),signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])
  })
  if(!response.ok)throw Error('Speech unavailable')
  return response
}

export function installSpeech({beforeSpeak=()=>{},onSelection}={}){
  const $=id=>document.getElementById(id)
  $('speech').innerHTML=[
    '<div class="speechBar"><label for="speechMode">Read aloud</label>',
    '<select id="speechMode" autocomplete="off" aria-describedby="speechNotice">',
    '<option value="off">Off</option><option value="browser">Browser</option>',
    '<option value="paired">Paired</option></select>',
    '<select id="speechVoice" hidden aria-label="Playback voice" aria-describedby="speechNotice" autocomplete="off"></select>',
    '<button type="button" id="speechPreview" hidden>Preview</button>',
    '<button type="button" id="speechStop" hidden disabled>Stop</button></div>',
    '<p id="speechNotice">Browser voices may send lines to a speech service. Paired voices send lines to the chosen provider and may use credits.</p>',
    '<p id="speechStatus" role="status" aria-atomic="true"></p>'
  ].join('')
  const mode=$('speechMode'),voice=$('speechVoice'),preview=$('speechPreview')
  const halt=$('speechStop'),status=$('speechStatus')
  let listing,catalog,link,selected,current,settings,choices=[],selection=0
  mode.value='off'

  function stop(){
    if(!current)return
    const old=current
    current=null
    old.controller.abort()
    old.release?.()
    halt.disabled=true
    status.textContent='Stopped.'
  }
  function finish(turn,message){
    if(current!==turn)return
    stop()
    status.textContent=message
  }
  function started(turn){
    if(turn!==current||turn.timing)return
    turn.timing='Playback started in '+Math.round(performance.now()-turn.start)+' ms.'
    status.textContent=turn.note+turn.timing
  }
  function read(turn,text,installedOnly){
    if(turn!==current)return
    if(installedOnly){
      turn.note=warning
      status.textContent=warning
    }
    try{
      const local=installedOnly?browserVoices().find(v=>v.localService):null
      if(installedOnly&&!local)return finish(turn,'Paired voice unavailable. No installed voice found.')
      const line=new window.SpeechSynthesisUtterance(text)
      if(local||selected.browser)line.voice=local||selected.browser
      line.onstart=()=>started(turn)
      line.onend=()=>{turn.release=null;finish(turn,turn.note+(turn.timing||'Finished.'))}
      line.onerror=()=>{turn.release=null;finish(turn,turn.note+'Could not play audio. Try another voice.')}
      turn.release=()=>{
        line.onstart=line.onend=line.onerror=null
        window.speechSynthesis.cancel()
      }
      beforeSpeak()
      if(turn===current)window.speechSynthesis.speak(line)
    }catch{finish(turn,turn.note+'Browser speech unavailable.')}
  }
  function sameSession(){
    const now=connection()
    return now&&link&&link.code===now.code&&link.url===now.url
  }
  async function paired(turn,text){
    let failed=false
    const fallback=()=>{
      if(failed||turn!==current)return
      failed=true
      if(turn.timing)return finish(turn,'Playback interrupted. '+turn.timing)
      turn.release?.()
      turn.release=null
      read(turn,text,true)
    }
    try{
      if(!sameSession())return fallback()
      const request={voice:selected.id,text}
      if(selected.via==='ElevenLabs'&&settings)request.settings=settings
      const res=await post(link,'/speech',request,turn.controller.signal)
      const data=await res.blob()
      if(turn!==current)return
      if(!sameSession()||!data.size||data.size>1800000||data.type.split(';')[0]!=='audio/mpeg')return fallback()
      const player=new Audio()
      const url=URL.createObjectURL(data)
      turn.release=()=>{
        player.onplaying=player.onended=player.onerror=null
        player.pause()
        player.removeAttribute('src')
        player.load()
        URL.revokeObjectURL(url)
      }
      player.onplaying=()=>started(turn)
      player.onended=()=>finish(turn,turn.timing||'Finished.')
      player.onerror=fallback
      player.src=url
      beforeSpeak()
      if(turn===current)await player.play()
    }catch{fallback()}
  }
  function speak(text){
    if(!selected||document.hidden||typeof text!=='string'||!text.trim())return
    stop()
    const turn=current={controller:new AbortController(),start:performance.now(),note:''}
    status.textContent='Preparing audio…'
    halt.disabled=false
    if(selected.id)return paired(turn,text)
    read(turn,text,selected.fallback)
  }

  function options(list,placeholder){
    choices=list
    voice.replaceChildren()
    if(placeholder)voice.add(new Option(placeholder,''))
    for(const v of list)voice.add(new Option(v.label,v.value))
    voice.disabled=!list.length
    selected=placeholder?null:list[0]
    preview.disabled=!selected
  }
  function loadBrowser(){
    if(mode.value!=='browser')return
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){
      options([],'No browser voices')
      status.textContent='Browser speech unavailable.'
      return
    }
    const previous=selected?.browser
    const list=browserVoices().map(v=>({
      browser:v,value:v.voiceURI||v.name,label:v.name+' · '+v.lang+(v.localService?' · installed':' · online')
    }))
    if(!list.length)list.push({label:'Browser default',value:'default'})
    const keep=previous&&list.find(v=>v.value===selected.value&&v.browser?.localService===previous.localService)
    options(list,previous&&!keep?'Choose a voice':'')
    if(keep){selected=keep;voice.value=keep.value}
  }
  async function loadPaired(){
    const token=listing=new AbortController()
    options([],'Loading voices…')
    link=connection()
    try{
      if(!link)throw Error('No pairing')
      const res=await post(link,'/voices',{},token.signal)
      const {voices}=await res.json()
      if(token.signal.aborted)return
      const list=voices.filter(v=>/^[a-zA-Z0-9_.-]{1,64}$/.test(v?.id)&&typeof v.id==='string'&&
        typeof v.label==='string'&&v.label.trim()&&['ElevenLabs','Gateway'].includes(v.via))
        .map(v=>({id:v.id,via:v.via,value:v.id,label:v.via+' · '+v.label}))
      if(!list.length||!sameSession())throw Error('No voices')
      options(list,'Choose a voice')
      status.textContent='Choose a voice to send previews and new lines. An installed voice takes over if it fails.'
    }catch{
      if(token.signal.aborted)return
      link=null
      if(browserVoices().some(v=>v.localService)){
        options([{label:'Installed voice',value:'fallback',fallback:true}])
        status.textContent=warning
      }else{
        options([],'No paired voices')
        status.textContent='No paired or installed voices. Check pairing in Game Deck or choose Browser.'
      }
    }
  }
  function activate(){
    selection++
    stop()
    listing?.abort()
    catalog=null
    link=null
    selected=null
    settings=undefined
    status.textContent=''
    window.speechSynthesis?.removeEventListener('voiceschanged',loadBrowser)
    const off=mode.value==='off'
    voice.hidden=preview.hidden=halt.hidden=off
    if(off)return options([])
    beforeSpeak()
    if(mode.value==='paired')return catalog=loadPaired()
    window.speechSynthesis?.addEventListener('voiceschanged',loadBrowser)
    loadBrowser()
  }
  function setSettings(next){
    settings=next&&Object.keys(next).length?{...next}:undefined
  }
  function choose(choice){
    selected=choice
    voice.value=choice?.value??''
    preview.disabled=!selected
    status.textContent=selected?.id?'Paired voice on. An installed voice takes over if it fails.':''
  }
  // A character may change while the catalog loads. Only the latest explicit
  // selection can enable speech, and it is bound to this pairing.
  async function setCharacter(id,next){
    if(mode.value!=='paired')return false
    const revision=++selection
    stop()
    setSettings(next)
    if(!choices.length)await catalog
    if(revision!==selection)return false
    const choice=id&&sameSession()?choices.find(v=>v.id===id):null
    choose(choice)
    if(!choice&&id)status.textContent='Voice unavailable. Check pairing or choose another voice.'
    return !!choice
  }
  async function useVoice(id,next){
    if(mode.value!=='paired'||!sameSession()){
      mode.value='paired'
      activate()
    }
    return setCharacter(id,next)
  }
  mode.addEventListener('change',activate)
  voice.addEventListener('change',()=>{
    selection++
    stop()
    choose(choices.find(v=>v.value===voice.value))
    if(mode.value==='paired')setSettings(onSelection?.(selected?.id??''))
    if(selected)beforeSpeak()
  })
  preview.addEventListener('click',()=>speak(sample))
  halt.addEventListener('click',stop)
  window.addEventListener('lab-listening',stop)
  window.addEventListener('pagehide',()=>{mode.value='off';activate()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  document.addEventListener('keydown',event=>{if(event.key==='Escape')stop()})
  return {stop,speak,useVoice,setCharacter,setSettings}
}
