import {Room} from '../sherlock-hums/lab/room.js?v=3'
import {ask,configured} from './ai.js'
import {publicLine} from './interaction.js'
import {tones,aiTags,startScore,apply,conduct,stageCue,validFrame} from './semantic-scene.mjs'
import {Atmosphere,rosette} from './semantic-instruments.js'

const $=id=>document.getElementById(id)
const notice=msg=>$('notice').textContent=msg
const music=new Atmosphere()
const people=new Map()
let room,score,frame,recognition,connected=false,revision=0,mediaIssue=''

function emit(){
  const payload=stageCue(frame)
  $('monitor').textContent=[payload.mode,payload.tone,payload.intent,payload.story,payload.hex,payload.hz+' Hz'].join(' · ')
  if($('output').checked)window.dispatchEvent(new CustomEvent('playtest:cue',{detail:payload}))
}
function render(next){
  const previous=frame
  frame=next
  const tone=tones[frame.cue.tone]
  const root=document.body
  root.dataset.mode=frame.mode
  for (const [name,value] of [['ink',tone.ink],['wash',tone.hex],['line',tone.line]])root.style.setProperty('--'+name,value)
  for (const key of ['tone','intent','story'])$(key).textContent=frame.cue[key]
  $('mark').textContent=tone.mark
  $('mode').textContent=frame.mode+' · '+String(frame.seq).padStart(2,'0')
  for (const key of ['hold','blackout'])$(key).setAttribute('aria-pressed',frame.mode===key)
  if(frame.mode==='live'||frame.mode!==previous?.mode){
    for (const tile of people.values())draw(tile)
    music.play(frame)
    emit()
  }
}
$('output').onchange=()=>{
  $('monitor').hidden=!$('output').checked
  emit()
}
function showCaption(seat,words){
  $('speaker').textContent=seat?'Player '+seat+' · Last line':'Last line'
  $('quote').textContent=words||'Type a line or speak to change the light and sound.'
  $('quote').scrollTop=0
}
function publish(line){
  const view=validFrame(score)
  render(view)
  if(line)showCaption(line.seat,line.text)
  if(room.ids.length>1)room.emit('frame',line?{...view,line}:view)
}
function accept(who,action){
  if(!apply(score,who,action))return
  publish(action.kind==='line'?{seat:room.ids.indexOf(who)+1,text:action.text}:null)
}
function receive(type,data,from){
  if(room.host&&type==='action')accept(from,data)
  if(!room.host&&type==='frame'&&from===room.ids[0]){
    const next=validFrame(data)
    if(!next||next.seq<frame.seq)return
    render(next)
    const line=data.line
    if(Number.isInteger(line?.seat)&&line.seat>0&&line.seat<=room.ids.length&&
      typeof line.text==='string'&&line.text.length<=360)showCaption(line.seat,line.text)
  }
}
function send(action){
  if(room.host)accept(room.id,action)
  else if(connected)room.emit('action',action)
}
for (const key of ['hold','blackout'])$(key).onclick=()=>{
  if(!room.host)return
  conduct(score,score.mode===key?'live':key)
  publish()
}

function analysisStatus(message){
  $('analysis').textContent=message||($('ai').checked?'AI + local tags':'Local tags')
}
function settings(){
  const enabled=configured()
  if(!enabled)$('ai').checked=false
  $('ai').disabled=!enabled
  $('aiHelp').textContent=enabled?
    'Each line you send with Send + cue also goes to the configured AI gateway. Omit private details. If unavailable, local tags remain.':
    'Set up the AI gateway in Game Deck to enable model tags. Local tags work without a model.'
  analysisStatus()
}
$('ai').onchange=()=>{revision++;analysisStatus()}
$('settings').onclick=()=>{settings();$('options').showModal()}
$('mono').onchange=()=>$('people').classList.toggle('mono',$('mono').checked)
$('sound').onclick=async()=>{
  $('sound').disabled=true
  try{
    const on=await music.toggle()
    music.play(frame)
    $('sound').textContent='Tones '+(on?'on':'off')
    $('sound').setAttribute('aria-pressed',on)
  }catch{notice('Could not play tones here.')}
  finally{$('sound').disabled=false}
}

let liveModel=false, lastRequest=-Infinity, dictated=false
async function speakLine(line,automatic=false){
  const text=line.trim().slice(0,360)
  if(!text||(!room.host&&!connected))return
  const token=++revision,turn=crypto.randomUUID()
  send({kind:'line',turn,text})
  if(!automatic&&!dictated)publicLine('semantic',text)
  if(automatic ? !liveModel || !configured() || performance.now()-lastRequest<3200 : !$('ai').checked){
    analysisStatus(automatic?'Live · Local tags':'')
    return
  }
  if(automatic)lastRequest=performance.now()
  analysisStatus('Local tags · Asking AI…')
  let cue
  try{cue=aiTags(await ask('semantic',{text}))}catch{}
  if(revision!==token || (automatic ? !liveModel : !$('ai').checked))return
  if(cue)send({kind:'refine',turn,cue})
  analysisStatus(cue?'AI tags':'Local tags · AI unavailable')
}
$('lines').onsubmit=e=>{
  e.preventDefault()
  if(!$('words').value.trim())return
  speakLine($('words').value)
  $('words').value=''
  dictated=false
}

const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
function stopSpeech(){
  if(!recognition)return
  liveModel=false
  const previous=recognition
  recognition=null
  try{previous.abort()}catch{}
  $('speak').textContent='Speak'
  $('speak').classList.remove('listening')
  analysisStatus()
}
function startSpeech(handsfree){
  $('speechDialog').close()
  stopSpeech()
  liveModel=handsfree && configured() && $('liveModel').checked
  $('liveModel').checked=false
  const speech=recognition=new Speech()
  speech.lang='en-US'
  speech.continuous=handsfree
  speech.interimResults=false
  speech.onresult=e=>{
    if(speech!==recognition)return
    for(let i=e.resultIndex;i<e.results.length;i++){
      const result=e.results[i]
      if(!result.isFinal)continue
      const text=result[0].transcript.trim()
      if(handsfree)speakLine(text,true)
      else{
        dictated=true
        $('words').value=[$('words').value,text].join(' ').trim().slice(0,360)
        $('words').focus()
      }
    }
  }
  speech.onend=()=>{if(speech===recognition)stopSpeech()}
  speech.onerror=()=>{
    if(speech!==recognition)return
    stopSpeech()
    notice('Speech unavailable. Check microphone permission or type your line.')
  }
  $('speak').textContent=liveModel?'Stop live AI':handsfree?'Stop live mic':'Stop dictation'
  $('speak').classList.add('listening')
  notice('')
  try{speech.start()}catch{stopSpeech();notice('Speech could not start. Use the text input.')}
}
$('speak').onclick=()=>{
  if(recognition)stopSpeech()
  else if(!Speech)notice('Speech recognition is unavailable here. Type a line instead.')
  else {
    $('liveOptIn').hidden=!configured()
    $('liveModel').checked=false
    $('speechDialog').showModal()
  }
}
$('once').onclick=()=>startSpeech(false)
$('live').onclick=()=>startSpeech(true)

function draw(tile){
  if(tile&&!tile.el.classList.contains('live')&&frame)rosette(tile.canvas,tile.index,frame.cue)
}
const resize=new ResizeObserver(list=>{
  for(const entry of list)draw(people.get(entry.target.dataset.id))
})
function person(id){
  if(people.has(id))return people.get(id)
  const el=document.createElement('figure'),video=document.createElement('video')
  const canvas=document.createElement('canvas'),caption=document.createElement('figcaption')
  video.autoplay=video.playsInline=true
  video.muted=id===room.id
  el.classList.toggle('self',video.muted)
  el.dataset.id=id
  el.append(canvas,video,caption)
  const tile={el,video,canvas,caption,index:0}
  people.set(id,tile)
  resize.observe(el)
  return tile
}
function stream(id,source){
  const tile=person(id)
  tile.video.srcObject=source
  tile.el.classList.toggle('live',!!source?.getVideoTracks().length)
  draw(tile)
  if(source)tile.video.play().catch(()=>{if(tile.video.srcObject)$('listen').hidden=false})
}
function roster(ids){
  for(const [id,tile] of people){
    if(ids.includes(id))continue
    resize.unobserve(tile.el)
    tile.video.srcObject=null
    tile.el.remove()
    people.delete(id)
  }
  ids.forEach((id,i)=>{
    const tile=person(id)
    tile.index=i
    tile.caption.textContent=(i+1)+(id===room.id?' · You':'')
    $('people').append(tile.el)
    draw(tile)
  })
  $('people').dataset.count=ids.length
  $('network').textContent=room.code?ids.length+' / 5':'Solo · 1–5'
  if(room.host&&ids.length>1)room.emit('frame',validFrame(score))
}
$('cam').onclick=()=>room.mesh.toggleCam()
$('mic').onclick=()=>room.mesh.toggleMic()
$('listen').onclick=()=>{
  $('listen').hidden=true
  for(const {video} of people.values())if(video.srcObject)video.play().catch(()=>{$('listen').hidden=false})
}
function roomControls(busy=false){
  $('copy').hidden=!connected
  $('leave').hidden=!connected&&!busy
  $('invite').hidden=$('join').hidden=connected||busy
  $('guest').hidden=room.host
  $('hold').hidden=$('blackout').hidden=!room.host
  $('words').disabled=$('send').disabled=$('speak').disabled=busy
}
function setup(){
  connected=false
  score=startScore()
  revision++
  room=new Room({
    roster,stream,receive,status:notice,
    media({mic,cam,busy,error}){
      for(const [id,active,label] of [['cam',cam,'Camera'],['mic',mic,'Mic']]){
        $(id).textContent=label+(active?' on':' off')
        $(id).setAttribute('aria-pressed',active)
        $(id).disabled=busy
      }
      if(error||mediaIssue)notice(error)
      mediaIssue=error
    },
    admit:()=>confirm('Admit a player? They will see new lines and any active cameras or microphones.'),
    ready(code){
      connected=true
      roomControls()
      $('copy').textContent=code+' · Copy'
      notice('')
    },
    end(reason){
      stopSpeech()
      $('listen').hidden=true
      $('words').value=''
      $('ai').checked=false
      settings()
      setup()
      notice(reason)
    }
  },'gamebrain-semantic-v1')
  roster(room.ids)
  render(validFrame(score))
  showCaption()
  roomControls()
}
function openRoom(code){
  stopSpeech()
  if(code)room.close('Joining…')
  else{ score=startScore();render(validFrame(score));showCaption();revision++ }
  room.open(code)
  roomControls(true)
}
for(const button of document.querySelectorAll('[data-close]'))button.onclick=()=>button.closest('dialog').close()
$('invite').onclick=()=>openRoom()
$('leave').onclick=()=>room.close('Left room. Devices off.')
$('join').onclick=()=>$('door').showModal()
$('door').querySelector('form').onsubmit=e=>{
  e.preventDefault()
  $('door').close()
  openRoom($('code').value.toUpperCase())
}
$('copy').onclick=async()=>{
  const url=new URL(location.pathname,location.origin)
  url.searchParams.set('join',room.code)
  try{await navigator.clipboard.writeText(url.href);notice('Invite copied.')}
  catch{notice('Share code '+room.code)}
}
setup()
settings()
const code=new URLSearchParams(location.search).get('join')
if(/^[A-Z]{3}$/.test(code||'')){
  $('code').value=code
  $('door').showModal()
  history.replaceState(null,'',location.pathname)
}
window.onpagehide=()=>{stopSpeech();revision++;room.close();resize.disconnect();music.close()}
window.onpageshow=e=>{if(e.persisted)location.reload()}
