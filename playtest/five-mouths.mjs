import {VideoSource} from './mouth-video.mjs'
import {VideoField} from './mouth-print.mjs'

const $=id=>document.getElementById(id)
const canvas=$('field'),ctx=canvas.getContext('2d',{alpha:false})
const size=canvas.width, area=size*size
const image=ctx.createImageData(size,size)
const palette=['#15141c','#fb6034','#384ad7','#fee899','#c09cf6']
const colors=palette.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)))
const totals=new Uint32Array(5),bites=new Uint32Array(5),neighbors=new Uint8Array(5)
const biteX=new Uint32Array(5),secondPrey=new Uint32Array(5)
const resting=new Uint8Array(area)
const wrap=n=>(n+size)%size
let field=new Uint8Array(area),next=new Uint8Array(area)
let generation=0,brush=1,playing=false,preview=!matchMedia('(prefers-reduced-motion: reduce)').matches
let pointer=null,last=0,muted=false,audio
const cursor={x:size/2,y:size/2}
const print=new VideoField(size)
let source=null,effect='print',shift=0,pattern=0

function press(){
  if(!source?.frame)return
  print.press(source.frame,field,resting,effect,brush,shift)
}

function seed(){
  generation=0
  resting.fill(0)
  const phase=Math.random()*Math.PI*2
  const centers=Array.from({length:65},(_,i)=>({x:Math.random(),y:Math.random(),id:i%5}))
  for(let i=0;i<area;i++){
    const x=i%size/size,y=Math.floor(i/size)/size
    let angle
    if(pattern===0){
      const dx=x-.5,dy=y-.5,r=Math.hypot(dx,dy)
      angle=Math.atan2(dy,dx)+r*16+phase+Math.sin(5*dx+phase)*.35
    }else if(pattern===1){
      angle=16*x+Math.sin(10*y+phase)*3+Math.cos(6*x+4*y)*2+phase
    }else{
      let best=Infinity
      for(const c of centers){
        const d=(c.x-x)**2+(c.y-y)**2
        if(d<best){field[i]=c.id;best=d}
      }
      continue
    }
    field[i]=Math.floor(5*angle/(Math.PI*2)+50)%5
  }
  print.reset()
  press()
  draw()
}

// Simultaneous updates on a wrapping grid. A tie favors the nearer predator in the cycle.
function step(){
  const threshold=Number($('threshold').value)
  bites.fill(0)
  biteX.fill(0)
  secondPrey.fill(0)
  for(let y=0;y<size;y++){
    const above=wrap(y-1)*size,row=y*size,below=wrap(y+1)*size
    for(let x=0;x<size;x++){
      const l=wrap(x-1),r=wrap(x+1),i=row+x
      // Hold newly captured cells briefly so waves stay broad as they propagate.
      if(resting[i]){resting[i]--;next[i]=field[i];continue}
      neighbors.fill(0)
      neighbors[field[above+l]]++;neighbors[field[above+x]]++;neighbors[field[above+r]]++
      neighbors[field[row+l]]++;neighbors[field[row+r]]++
      neighbors[field[below+l]]++;neighbors[field[below+x]]++;neighbors[field[below+r]]++
      const current=field[i],a=(current+4)%5,b=(current+3)%5
      const winner=neighbors[a]>=neighbors[b]?a:b
      if(neighbors[winner]>=threshold){
        next[i]=winner
        resting[i]=6
        bites[winner]++
        biteX[winner]+=x
        if(winner===b)secondPrey[winner]++
      }else next[i]=current
    }
  }
  const old=field;field=next;next=old
  source?.update()
  press()
  generation++
  if(playing)score()
  draw()
}

function draw(){
  totals.fill(0)
  for(let i=0;i<area;i++){
    const c=field[i],rgb=colors[c]
    totals[c]++
    image.data[i*4]=rgb[0]
    image.data[i*4+1]=rgb[1]
    image.data[i*4+2]=rgb[2]
    image.data[i*4+3]=255
  }
  ctx.putImageData(image,0,0)
  if(canvas.matches(':focus-visible')){
    ctx.beginPath()
    ctx.arc(cursor.x,cursor.y,Number($('radius').value),0,Math.PI*2)
    ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.stroke()
    ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.stroke()
  }
  totals.forEach((n,i)=>{
    const percent=n*100/area
    const display=percent.toFixed(1)+'%'
    $('brushes').children[i].lastChild.textContent=display
    $('brushes').children[i].setAttribute('aria-label','Species '+(i+1)+', '+display)
    $('shares').children[i].style.width=percent+'%'
  })
  $('count').textContent='Generation '+generation
}

function silence(){
  if(!audio)return
  const {context,bus}=audio
  audio=null
  const now=context.currentTime
  bus.gain.setTargetAtTime(0,now,.005)
  setTimeout(()=>context.close().catch(()=>{}),40)
}

function enableAudio(){
  if(muted)return
  const unavailable=()=>{$('note').textContent='Sound unavailable. The grid still runs.'}
  try{
    if(!audio){
      const context=new AudioContext(),bus=context.createGain()
      bus.gain.value=Number($('volume').value)/100
      bus.connect(context.destination)
      audio={context,bus}
    }
    audio.context.resume().catch(unavailable)
  }catch{unavailable()}
}

// Each mouth has its own register. Give the busiest mouth a bass hit on the downbeat.
function score(){
  if(!audio||audio.context.state!=='running')return
  const {context,bus}=audio,now=context.currentTime
  const downbeat=generation%6===0
  const id=downbeat?bites.indexOf(Math.max(...bites)):generation%6-1
  if(!bites[id])return
  const osc=context.createOscillator(),envelope=context.createGain()
  const hz=[146.83,220,261.63,329.63,440][id]*(downbeat ? .5 : 1)
  osc.type=id%2?'triangle':'sine'
  osc.frequency.setValueAtTime(hz*(1.15+secondPrey[id]/bites[id]),now)
  osc.frequency.exponentialRampToValueAtTime(hz,now+.033)
  envelope.gain.setValueAtTime(0,now)
  envelope.gain.linearRampToValueAtTime(Math.min(.22,Math.sqrt(bites[id]/area)*.78),now+.014)
  envelope.gain.exponentialRampToValueAtTime(.0001,now+.52)
  osc.connect(envelope)
  if(context.createStereoPanner){
    const pan=context.createStereoPanner()
    pan.pan.value=2*biteX[id]/(bites[id]*(size-1))-1
    envelope.connect(pan).connect(bus)
  }else envelope.connect(bus)
  osc.start(now)
  osc.stop(now+.54)
}

function transport(run){
  playing=run
  preview=false
  if(run)source?.resume()
  else source?.pause()
  if(run)enableAudio()
  else silence()
  $('play').textContent=run?'Ⅱ Pause':'▶ Play'
  $('state').textContent=run?'Playing':'Paused'
  last=performance.now()
}
$('play').onclick=()=>transport(!playing)
$('sound').onclick=()=>{
  muted=!muted
  $('sound').setAttribute('aria-pressed',String(!muted))
  $('sound').textContent=muted?'Sound off':'Sound on'
  if(muted)silence()
  else if(playing)enableAudio()
}
for(const button of $('presets').children){
  button.onclick=()=>{
    const presets=[...$('presets').children]
    presets.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    pattern=presets.indexOf(button)
    seed()
    transport(true)
  }
}
const effects={
  print:'Light and shadow keep feeding the five colors.',
  echo:'Move to leave a trail. Pick a color to change it.',
  feast:'The grid eats one frame. Reprint to catch another.'
}
function videoControls(){
  const kind=source?.kind
  for(const id of ['demo','camera','clip'])$(id).setAttribute('aria-pressed',String(kind===id))
  $('live').hidden=!source
  $('cut').hidden=kind==='demo'
  $('isolate').checked=!!source?.masked
  $('again').hidden=effect!=='feast'
  $('privacy').hidden=!!source
  for(const b of $('styles').children)b.setAttribute('aria-pressed',String(b.dataset.effect===effect))
  $('explain').textContent=effects[effect]
  const style=$('styles').querySelector('[aria-pressed=true]').textContent
  $('source').textContent=kind?kind[0].toUpperCase()+kind.slice(1)+' · '+style:''
}
function notice(message){
  if($('notice').textContent!==message)$('notice').textContent=message
}
function clearSource(){
  if(!source)return
  source.stop()
  source=null
  // Leave no imprint of a camera or a file in the field.
  seed()
  notice('')
  videoControls()
}
async function choose(kind,file){
  const toggle=kind!=='clip'&&source?.kind===kind
  clearSource()
  if(toggle)return
  const video=new VideoSource(kind,size,message=>{
    if(source!==video)return
    clearSource()
    notice(message)
  },notice)
  source=video
  print.reset()
  videoControls()
  notice({camera:'Waiting for camera…',clip:'Opening clip…',demo:'Loading demo…'}[kind])
  if(!playing&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    preview=true
    $('state').textContent='Preview'
  }
  if(!await video.start(file)||video!==source)return
  if(!playing&&!preview)video.pause()
  press()
  draw()
}
function reprint(){
  print.reset()
  press()
  draw()
  videoControls()
}
$('camera').onclick=()=>choose('camera')
$('demo').onclick=()=>choose('demo')
$('clip').onclick=()=>$('file').click()
$('file').onchange=event=>{
  const file=event.target.files[0]
  if(file)choose('clip',file)
  event.target.value=''
}
$('stopVideo').onclick=clearSource
$('isolate').onchange=async()=>{
  const video=source
  const update=video.setMask($('isolate').checked)
  seed()
  await update
  if(source===video&&print.fresh){press();draw()}
}
$('again').onclick=reprint
$('shift').onclick=()=>{shift=(shift+1)%5;reprint()}
for(const button of $('styles').children)button.onclick=()=>{
  effect=button.dataset.effect
  reprint()
}
for(const input of document.querySelectorAll('details input')){
  input.oninput=()=>{
    input.nextElementSibling.value=input.value+({speed:'/s',volume:'%'}[input.id]||'')
    if(input.id==='volume'&&audio)audio.bus.gain.setTargetAtTime(Number(input.value)/100,audio.context.currentTime,.02)
  }
}

function select(i){
  brush=i
  Array.from($('brushes').children).forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
  $('diet').textContent=(i+1)+' eats '+((i+1)%5+1)+' and '+((i+2)%5+1)+' · Eaten by '+((i+3)%5+1)+' and '+((i+4)%5+1)
}
palette.forEach((color,i)=>{
  const button=document.createElement('button')
  button.style.setProperty('--paint',color)
  button.style.setProperty('--text',i===0||i===2?'white':'black')
  button.innerHTML='<b>'+(i+1)+'</b><span></span>'
  button.onclick=()=>select(i)
  $('brushes').append(button)
  const bar=document.createElement('span')
  bar.style.background=color
  $('shares').append(bar)
})

function paint(x,y){
  const radius=Number($('radius').value)
  for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
    if(dx*dx+dy*dy<=radius*radius){
      const cell=wrap(y+dy)*size+wrap(x+dx)
      field[cell]=brush
      resting[cell]=6
      if(source)print.paint[cell]=12
    }
  }
}
function drag(e){
  if(pointer!==e.pointerId)return
  const rect=canvas.getBoundingClientRect()
  const cell=v=>Math.min(size-1,Math.max(0,Math.floor(v*size)))
  const x=cell((e.clientX-rect.left)/rect.width),y=cell((e.clientY-rect.top)/rect.height)
  const steps=e.type==='pointerdown'?1:Math.max(1,Math.ceil(Math.hypot(x-cursor.x,y-cursor.y)))
  for(let i=1;i<=steps;i++)paint(Math.round(cursor.x+(x-cursor.x)*i/steps),Math.round(cursor.y+(y-cursor.y)*i/steps))
  Object.assign(cursor,{x,y})
  draw()
}
canvas.onpointerdown=e=>{
  if(pointer!==null)return
  pointer=e.pointerId
  canvas.setPointerCapture(pointer)
  if(!playing)transport(true)
  drag(e)
}
canvas.onpointermove=drag
canvas.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=null}
canvas.onfocus=canvas.onblur=()=>requestAnimationFrame(draw)
canvas.onkeydown=e=>{
  const delta={ArrowUp:[0,-2],ArrowDown:[0,2],ArrowLeft:[-2,0],ArrowRight:[2,0]}[e.key]
  if(delta){cursor.x=wrap(cursor.x+delta[0]);cursor.y=wrap(cursor.y+delta[1])}
  else if(e.key===' '){if(!playing)transport(true);paint(cursor.x,cursor.y)}
  else return
  e.preventDefault()
  draw()
}
document.addEventListener('keydown',e=>{
  if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&/^[1-5]$/.test(e.key))select(Number(e.key)-1)
})
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return
  if(playing||source&&preview)transport(false)
  if(source?.kind==='camera')clearSource()
})
window.addEventListener('pagehide',()=>{transport(false);clearSource()})
function frame(now){
  if(playing||preview){
    const interval=playing||source?1000/Number($('speed').value):420
    if(now-last>=interval){
      last=now-(now-last)%interval
      step()
    }
  }
  requestAnimationFrame(frame)
}
select(1)
seed()
if(new URLSearchParams(location.search).get('video')==='demo')choose('demo')
requestAnimationFrame(frame)
