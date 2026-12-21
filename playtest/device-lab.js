import {captureInput,getInput,setInput,inputError} from '../graphogram/inputs.js'
import {Cutouts} from '../graphogram/cutout.js'
import {maskDefaults,readMask,saveMask} from './device-lab-mask.mjs'

const $=id=>document.getElementById(id)
const text=(id,value)=>{$(id).textContent=value}
const media=navigator.mediaDevices
const AudioEngine=window.AudioContext||window.webkitAudioContext
const sink=typeof HTMLMediaElement.prototype.setSinkId==='function'
const camera={select:$('primary'),kind:'video',state:'primaryState',video:$('camera')}
const second={select:$('secondary'),kind:'video',state:'secondaryState',video:$('second')}
const mic={select:$('microphone'),kind:'audio',state:'micState'}
let testing=false,listing=0,tone,engine,cameraRequest=0
const release=stream=>stream?.getTracks().forEach(track=>track.stop())

function populate(select,devices,kind,id,first){
  const options=[new Option(first,'')]
  for(const d of devices){
    if(d.kind!==kind||!d.deviceId||d.deviceId==='default'&&id!=='default')continue
    options.push(new Option(d.label||'Device '+options.length,d.deviceId))
  }
  if(id&&!options.some(o=>o.value===id))options.push(new Option('Unavailable · check permissions or connection',id))
  select.replaceChildren(...options)
  select.value=id
}
function list(devices,initial=false){
  for(const input of [camera,second,mic]){
    const id=initial&&input!==second?getInput(input.kind):input.select.value
    populate(input.select,devices,input.kind+'input',id,input===second?'Off':'Browser default')
  }
  populate($('speakers'),sink?devices:[],'audiooutput',$('speakers').value,'System output')
}
async function refresh(){
  const request=++listing
  try{
    const devices=await media.enumerateDevices()
    if(request===listing)list(devices)
  }catch{text('help','Could not list devices. Check site permissions and refresh.')}
}
function maskSettings(){
  return {mode:$('mode').value,threshold:+$('threshold').value,softness:+$('softness').value,despill:$('despill').checked}
}
function clearPreview(){
  engine?.close()
  engine=null
  for(const id of ['cutout','detail']){
    $(id).hidden=true
    $(id).getContext('2d').clearRect(0,0,320,320)
  }
  text('maskState','')
}
function preview(){
  clearPreview()
  const {mode}=maskSettings(),video=camera.video,target=$('cutout')
  $('saveMask').disabled=mode==='raw'
  $('keying').hidden=mode!=='green'
  $('backdrop').hidden=mode==='raw'
  if(!camera.stream||video.readyState<2)return
  video.hidden=mode!=='raw'
  if(mode==='raw')return
  target.hidden=$('detail').hidden=false
  function copy(){
    if(!$('detail').closest('details').open)return
    const ctx=$('detail').getContext('2d')
    ctx.clearRect(0,0,320,320)
    ctx.drawImage(target,0,0)
  }
  const messages={
    active:mode==='person'?'Person cutout active.':'Green screen active.',
    loading:'Preparing mask…',fallback:'Fixed crop. Parts of the background may show.'
  }
  engine=new Cutouts((id,state)=>text('maskState',messages[state]||''),copy)
  // Preview unsaved adjustments through the same pipeline used by games.
  engine.mask=maskSettings()
  engine.bind('test',video,target)
}
function loadSettings(saved){
  const settings=saved??maskDefaults
  $('mode').value=saved?settings.mode:'raw'
  for(const k of ['threshold','softness']){
    $(k).value=$(k+'Value').value=settings[k]
    $(k).oninput=()=>{
      $(k+'Value').value=$(k).value
      adjust()
    }
  }
  $('despill').checked=settings.despill
  preview()
}
function adjust(){
  if(engine)engine.mask=maskSettings()
  text('maskSaved','Preview only. Save to use these settings in portrait games.')
}
$('despill').onchange=adjust
$('mode').onchange=()=>{
  preview()
  text('maskSaved','Preview only. Save a mask to use it in portrait games.')
}
$('color').oninput=()=>document.documentElement.style.setProperty('--back',$('color').value)
$('saveMask').onclick=()=>{
  text('maskSaved',saveMask(maskSettings())?'Saved for the next compatible portrait camera.':'Could not save. Check site storage.')
}
$('clearMask').onclick=()=>{
  if(!saveMask(null))return text('maskSaved','Could not reset. Check site storage.')
  loadSettings(null)
  text('maskSaved','Mask preference removed. Games use their own defaults.')
}

function meter(context,stream){
  const analyser=context.createAnalyser()
  context.createMediaStreamSource(stream).connect(analyser)
  const samples=new Float32Array(1024)
  let clip=0,last=-Infinity
  function draw(now){
    mic.frame=requestAnimationFrame(draw)
    if(now-last<70)return
    last=now
    analyser.getFloatTimeDomainData(samples)
    let total=0
    for(const x of samples){
      if(Math.abs(x)>.99)clip=now+850
      total+=x*x
    }
    const db=Math.max(-60,Math.min(0,10*Math.log10(total/samples.length)))
    $('meter').value=db
    $('bar').style.clipPath='inset(0 '+(-db/60*100)+'% 0 0)'
    text('db',(db<=-60?'≤ −60':Math.round(db))+' dB')
    text('levelHint',now<clip?'Too loud. Move back.':db< -48?'Quiet. Try speaking closer.':'Signal detected.')
  }
  mic.frame=requestAnimationFrame(draw)
}
function stop(input,reason=''){
  input.run=null
  if(input===camera)clearPreview()
  if(input===mic){
    cancelAnimationFrame(mic.frame)
    mic.context?.close().catch(()=>{})
    mic.context=null
    $('bar').style.clipPath=''
    $('meter').value=-60
    text('levelHint','Speak to move the meter.')
    text('db','— dB')
  }else{
    input.video.srcObject=null
    input.video.hidden=true
  }
  release(input.stream)
  input.stream=null
  text(input.state,reason)
}
async function open(input){
  stop(input)
  if(!testing)return
  const id=input.select.value
  if(input===second){
    if(!id||camera.run&&!camera.stream)return
    const primary=camera.stream?.getVideoTracks()[0]?.getSettings().deviceId
    if(id===primary||id===camera.select.value)return text(input.state,'Choose a different camera.')
  }
  const run=input.run={}
  const current=()=>input.run===run
  text(input.state,'Waiting for access…')
  try{
    if(input===mic){
      mic.context=new AudioEngine()
      mic.context.resume().catch(()=>{})
    }
    const defaults=input===mic?{echoCancellation:true,noiseSuppression:true}:
      {width:{ideal:640},height:{ideal:360},frameRate:{ideal:20}}
    const stream=await captureInput(input.kind,defaults,id)
    if(!current())return release(stream)
    input.stream=stream
    const [track]=stream.getTracks()
    track.onended=()=>{if(current())stop(input,'Disconnected. Choose another device.')}
    refresh()
    if(input===mic)meter(mic.context,stream)
    else {
      input.video.srcObject=stream
      await input.video.play()
      if(!current())return
      input.video.hidden=false
      if(input===camera)preview()
    }
    const {width,height,frameRate,sampleRate}=track.getSettings()
    const stats=width?width+' × '+height+(frameRate?' · '+Math.round(frameRate)+' fps':''):sampleRate?sampleRate/1000+' kHz':''
    text(input.state,[track.label||'Connected',stats].filter(Boolean).join(' · '))
  }catch(error){
    if(current())stop(input,inputError(input===mic?'Microphone':'Camera',error))
  }
}
function stopTone(){
  if(!tone)return
  const {context,output,stream,timer}=tone
  tone=null
  clearTimeout(timer)
  output.pause()
  output.srcObject=null
  release(stream)
  context.close().catch(()=>{})
  $('tone').disabled=false
  text('toneState','Play again to recheck.')
}
$('tone').onclick=async()=>{
  stopTone()
  const id=$('speakers').value
  let test
  try{
    const context=new AudioEngine(),output=new Audio()
    test=tone={context,output}
    $('tone').disabled=true
    text('toneState','Preparing tone…')
    test.timer=setTimeout(stopTone,4000)
    await context.resume()
    if(tone!==test)return
    let destination=context.destination
    if(id){
      await output.setSinkId(id)
      if(tone!==test)return
      destination=context.createMediaStreamDestination()
      test.stream=output.srcObject=destination.stream
      await output.play()
      if(tone!==test)return
    }
    const oscillator=context.createOscillator(),gain=context.createGain(),now=context.currentTime
    oscillator.connect(gain).connect(destination)
    oscillator.frequency.setValueAtTime(440,now)
    oscillator.frequency.setValueAtTime(660,now+.32)
    gain.gain.setValueAtTime(0,now)
    gain.gain.linearRampToValueAtTime(.0018*$('volume').value,now+.04)
    gain.gain.linearRampToValueAtTime(0,now+.79)
    oscillator.onended=()=>{if(tone===test)stopTone()}
    oscillator.start(now)
    oscillator.stop(now+.9)
    text('toneState','Playing two notes…')
  }catch{
    if(test&&test!==tone)return
    stopTone()
    text('toneState','Output unavailable. Check your sound settings.')
  }
}
$('speakers').onchange=stopTone
$('outputPicker').hidden=!sink||!media?.selectAudioOutput
$('outputPicker').onclick=async()=>{
  try{
    const output=await media.selectAudioOutput()
    stopTone()
    await refresh()
    $('speakers').value=output.deviceId
    if(!$('speakers').value)throw Error()
  }catch{text('toneState','Could not choose output. Check sound settings.')}
}
$('speakers').disabled=!sink

async function cameras(){
  const request=++cameraRequest
  stop(second)
  await open(camera)
  if(testing&&request===cameraRequest&&!second.run)open(second)
}
function toggle(on){
  testing=on
  text('start',on?'Stop test':'Start test')
  text('live',on?'Testing':'Test off')
  $('live').toggleAttribute('data-on',on)
  if(on){open(mic);cameras()}
  else{
    for(const input of [camera,second,mic])stop(input)
    stopTone()
  }
}
$('start').onclick=()=>toggle(!testing)
$('save').onclick=()=>{
  const audio=setInput('audio',mic.select.value)
  const video=setInput('video',camera.select.value)
  text('saved',audio&&video?'Saved for your next game in this browser.':
    (audio?'Only the mic saved. ':video?'Only the camera saved. ':'Could not save. ')+'Check site storage.')
}
for(const input of [camera,second,mic]){
  input.select.onchange=()=>{
    if(input!==second)text('saved','Save to use these inputs in games.')
    if(!testing)return
    if(input===camera)cameras()
    else open(input)
  }
}
$('refresh').onclick=refresh
media?.addEventListener?.('devicechange',refresh)
window.addEventListener('pagehide',()=>toggle(false))
list([],true)
loadSettings(readMask())
if(media?.enumerateDevices)refresh()
else $('refresh').disabled=true
if(!media?.getUserMedia){
  $('start').disabled=true
  text('help','Use HTTPS or localhost in a browser with camera and microphone support.')
}
