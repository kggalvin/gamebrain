const $=id=>document.getElementById(id)
const scenes=[
  ['Footsteps approach','A case falls','A whistle blows','Doors slide shut','Wheels on rails'],
  ['Three knocks','Keys jingle','A telephone rings','Glass shatters','A door slams'],
  ['Waves roll in','A bell swings','Thunder cracks','Running feet','A foghorn sounds']
]
const duration=6000
let scene=0,index=-1,playing=false,muted=false,start=0,elapsed=0
let ctx,bus,scope,noise,clip,clipName,fileVersion=0,section
const canvas=document.querySelector('canvas'),ink=canvas.getContext('2d')
const data=new Uint8Array(1024)
function unlock(){
  try{
    if(!ctx){
      ctx=new AudioContext()
      scope=ctx.createAnalyser()
      scope.fftSize=data.length
      bus=ctx.createGain()
      bus.gain.value=muted?0:.65
      scope.connect(bus).connect(ctx.destination)
      noise=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate)
      const channel=noise.getChannelData(0)
      for(let i=0;i<channel.length;i++)channel[i]=Math.random()*2-1
    }
    ctx.resume().catch(noAudio)
  }catch{noAudio()}
}
function noAudio(){$('note').textContent='Audio unavailable. Follow the written cues.'}
function cut(){
  if(!section)return
  const old=section
  section=null
  if(ctx.state==='suspended')return old.disconnect()
  old.gain.setTargetAtTime(0,ctx.currentTime,.006)
  setTimeout(()=>old.disconnect(),45)
}

// Each event layers filtered air and decaying resonances under one removable gain.
function effect(n){
  if(!ctx||!scope)return
  cut()
  const begin=ctx.currentTime+.02
  section=ctx.createGain()
  section.connect(scope)
  function play(source,output,offset,length,level,rise){
    const gain=ctx.createGain(),t=begin+offset
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(level,t+rise)
    gain.gain.exponentialRampToValueAtTime(.0001,t+length)
    output.connect(gain).connect(section)
    source.start(t)
    source.stop(t+length)
  }
  function tone(offset,hz,length,level,end=hz,rise=.005){
    const src=ctx.createOscillator()
    src.frequency.setValueAtTime(hz,begin+offset)
    src.frequency.exponentialRampToValueAtTime(end,begin+offset+length)
    play(src,src,offset,length,level,rise)
  }
  function air(offset,hz,length,level,rise=.006,q=.65){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    src.buffer=noise
    filter.type='bandpass'
    filter.frequency.value=hz
    filter.Q.value=q
    src.connect(filter)
    play(src,filter,offset,length,level,rise)
  }
  function thud(t,f,v){
    air(t,300,.23,v)
    tone(t,f,.21,v*.35,f*.65)
    air(t+.035,1700,.11,v*.16)
  }
  if(n===2&&clip){
    const source=ctx.createBufferSource(),length=Math.min(4,clip.duration)
    source.buffer=clip
    const trim=ctx.createGain()
    trim.gain.setValueAtTime(.8,begin+length*.96)
    trim.gain.linearRampToValueAtTime(0,begin+length)
    source.connect(trim).connect(section)
    source.start(begin,0,length)
    return
  }
  switch(scene*5+n){
    case 0:case 13:
      for(let i=0;i<7;i++){
        const t=i*(scene===2 ? .32 : .58)
        thud(t,i%2?117:103,.32+i*.105)
        air(t+.14,900,.22,.12,.04)
      }
      break
    case 1:case 9:
      thud(0,90,1.2);air(0,135,.95,1.4)
      thud(.22,166,.4)
      if(scene===0)thud(.48,230,.22)
      break
    case 2:
      for(const f of [680,696,1040])tone(.14,f,2.1,.072,f*.93,.68)
      air(0,1900,2.3,.095,.38)
      break
    case 3:
      air(0,680,2.2,.38,1)
      tone(0,233,1.6,.049,94,.48)
      thud(1.31,101,1.12);thud(1.4,310,.59)
      break
    case 4:
      air(0,128,5,1.27,2.7)
      for(let i=0;i<8;i++){
        const t=i*.8-i*i*.035
        thud(t,128,.78);thud(t+.13,222,.69)
      }
      break
    case 5:
      for(const t of [0,.26,.79]){thud(t,211,.8);tone(t,410,.24,.15,403)}
      break
    case 6:case 8:
      if(n===3)air(0,5200,.53,.7)
      for(let i=0;i<32;i++){
        const t=Math.random()**1.8*(n===3?1.6:2.4),f=900+Math.random()*4200
        tone(t,f,.16+Math.random()*.44,.04)
        tone(t,f*1.53,.16,.022)
        air(t,5000,.052,.085)
      }
      break
    case 7:
      for(const t of [0,2.25])for(let i=0;i<18;i++){
        tone(t+i*.052,i%2?1050:820,.23,.09)
        tone(t+i*.052,i%2?1582:2130,.18,.051)
      }
      break
    case 10:
      for(const t of [0,2.1]){
        air(t,490,3.5,.71,1.28)
        air(t+.41,2400,3.2,.17,.84)
      }
      break
    case 11:
      for(const t of [0,1.62])for(const [i,f] of [384,783,1021,1582,2224].entries()){
        tone(t,f,3.6-i*.54,.21/(i+1))
      }
      break
    case 12:
      air(0,1700,.34,.5);air(.04,92,4.8,2.3,.32)
      for(const t of [.09,.23,.71,1.52,2.21])air(t,150,1.94,.98,.056)
      break
    case 14:
      for(const f of [98,98.56,196,294])tone(0,f,4.8,.128,f*.97,1.35)
  }
}

function draw(){
  if(scope&&playing)scope.getByteTimeDomainData(data)
  ink.clearRect(0,0,960,100)
  ink.fillStyle='#f5efe2'
  for(let i=0;i<240;i++){
    const x=i/240
    const sample=playing&&scope?(data[i*4]-128)/128:
      Math.sin(i*7)*Math.sin(i*1.37)*(.65+.35*Math.cos(17*x))**3
    const h=Math.min(48,Math.abs(sample)*(playing?106:46))
    ink.fillRect(i*4,49-h,2,2+2*h)
  }
}
function cue(n){
  index=n
  $('actor').textContent=n===5?'—':n%2?'B':'A'
  $('cue').textContent=n===5?'Hold that pose.':n===2&&clip?clipName:scenes[scene][n]
  $('count').textContent=n===5?'End scene':'Cue '+(n+1)+' / 5'
  if(n<5)effect(n)
}
function update(){
  if(!playing)return
  elapsed=performance.now()-start
  $('progress').style.transform='scaleX('+Math.min(1,elapsed/(5*duration))+')'
  if(elapsed>=5*duration){
    playing=false
    cut()
    ctx?.suspend().catch(noAudio)
    cue(5)
    $('clock').textContent='30 seconds'
    $('play').textContent='▶ Replay'
    draw()
    return
  }
  const n=Math.floor(elapsed/duration)
  if(n!==index)cue(n)
  $('clock').textContent=Math.ceil((duration-elapsed%duration)/1000)+' s'
  draw()
  frame=requestAnimationFrame(update)
}
let frame
function play(reset=false){
  cancelAnimationFrame(frame)
  if(reset){cut();elapsed=0;index=-1}
  unlock()
  playing=true
  start=performance.now()-elapsed
  $('play').textContent='Ⅱ Pause'
  update()
}
function pause(){
  if(!playing)return
  elapsed=performance.now()-start
  playing=false
  cancelAnimationFrame(frame)
  ctx?.suspend().catch(noAudio)
  $('play').textContent='▶ Resume'
}
$('play').onclick=()=>playing?pause():play(index===5)
$('restart').onclick=()=>play(true)
$('sound').onclick=()=>{
  muted=!muted
  $('sound').textContent=muted?'Sound off':'Sound on'
  $('sound').setAttribute('aria-pressed',String(!muted))
  if(bus)bus.gain.setTargetAtTime(muted?0:.65,ctx.currentTime,.008)
}
const buttons=[...$('scores').children]
buttons.forEach((b,i)=>b.onclick=()=>{
  scene=i
  buttons.forEach(k=>k.setAttribute('aria-pressed',String(k===b)))
  play(true)
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('pagehide',pause)

function clearClip(message=''){
  fileVersion++
  clip=null
  $('clip').value=''
  $('clear').hidden=true
  $('fileState').textContent=message
}
$('clear').onclick=()=>clearClip()
$('clip').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  if(file.size>10000000)return clearClip('Choose a smaller file.')
  const version=++fileVersion
  clip=null
  $('clear').hidden=false
  $('fileState').textContent='Reading clip…'
  try{
    const buffer=await new OfflineAudioContext(1,1,44100).decodeAudioData(await file.arrayBuffer())
    if(version!==fileVersion)return
    clip=buffer
    clipName=file.name.replace(/\.[^.]*$/,'').slice(0,36)||'Your sound'
    $('fileState').textContent='Ready. Restart to hear it in cue 3.'
  }catch{if(version===fileVersion)clearClip('Unable to read audio. Try a WAV or MP3.')}
}
draw()
