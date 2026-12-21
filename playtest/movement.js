import {Room} from '../sherlock-hums/lab/room.js?v=3'
import {Arena,acceptFrame,capacity,variants} from './movement-rules.mjs'

const $=id=>document.getElementById(id)
const text=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value}
const notice=value=>text('notice',value)
const params=new URLSearchParams(location.search)
const initial=params.get('variant')==='alt'?'alt':'original'
const colors=['#2dd4a7','#f59e0b','#60a5fa','#f472b6','#a3e635','#e879f9','#fb923c','#34d399']
const steps={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'}
const board=$('board'),ctx=board.getContext('2d')
const arrows=Array.from($('pad').querySelectorAll('button'))
let room,arena,frame,connecting,connected,sequence=0

function draw(state){
  // Both versions share a runtime. The two grid inks make a switch visible.
  // Reserve a whole cell for position 10, including at the far corner.
  const cell=board.width/(state.bounds.width+1)
  ctx.clearRect(0,0,board.width,board.height)
  ctx.strokeStyle=frame.gameId===variants.alt?'#374061':'#27323e'
  ctx.lineWidth=2
  ctx.beginPath()
  for(let i=0;i<=11;i++){
    ctx.moveTo(i*cell,0);ctx.lineTo(i*cell,board.height)
    ctx.moveTo(0,i*cell);ctx.lineTo(board.width,i*cell)
  }
  ctx.stroke()
  const groups=new Map()
  room.ids.forEach((id,i)=>{
    const {x,y}=state.players[id]
    const key=x+','+y
    if(!groups.has(key))groups.set(key,{x,y,seats:[]})
    groups.get(key).seats.push(i)
  })
  for(const {x,y,seats} of groups.values()){
    const n=seats.length,arc=Math.PI*2/n
    const px=(x+.5)*cell,py=(y+.5)*cell
    // A split disc shows everyone occupying the same square.
    seats.forEach((seat,j)=>{
      ctx.beginPath()
      if(n>1)ctx.moveTo(px,py)
      ctx.arc(px,py,cell/3,arc*j-Math.PI/2,arc*(j+1)-Math.PI/2)
      ctx.fillStyle=colors[seat]
      ctx.fill()
    })
    if(n===1){
      ctx.font='bold 34px sans-serif'
      ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.fillStyle='#101418'
      ctx.fillText(String(seats[0]+1),px,py+2)
    }
    if(seats.includes(room.ids.indexOf(room.id))){
      ctx.beginPath()
      ctx.arc(px,py,cell*.41,0,Math.PI*2)
      ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke()
    }
  }
}

function show(next){
  if(frame?.gameInstanceId!==next.gameInstanceId){
    sequence=0
    const alt=next.gameId===variants.alt
    document.body.classList.toggle('alt',alt)
    $('original').setAttribute('aria-pressed',!alt)
    $('alt').setAttribute('aria-pressed',alt)
    const url=new URL(location.href)
    url.searchParams.delete('join')
    if(alt)url.searchParams.set('variant','alt')
    else url.searchParams.delete('variant')
    if(url.href!==location.href)history.replaceState(null,'',url.href)
  }
  frame=next
  draw(next.state)
  const coords=p=>Number(p.x.toFixed(2))+' , '+Number(p.y.toFixed(2))
  const me=room.ids.indexOf(room.id)
  text('position','You · '+(me+1)+'     '+coords(next.state.players[room.id]))
  $('position').style.setProperty('--you',colors[me])
  $('players').replaceChildren(...room.ids.flatMap((id,i)=>{
    if(id===room.id)return []
    const li=document.createElement('li')
    li.style.setProperty('--you',colors[i])
    li.textContent='Player '+(i+1)+'     '+coords(next.state.players[id])
    return [li]
  }))
  text('count',room.ids.length===1&&!connected?'Solo':room.ids.length+' / '+capacity)
  controls()
}

function publish(){
  const snapshot=arena.frame()
  if(room.ids.length>1)room.emit('frame',snapshot)
  show(snapshot)
}

function controls(){
  $('host').hidden=$('join').hidden=connecting||connected
  $('leave').hidden=!connecting&&!connected
  $('copy').hidden=!connected
  if(connected)text('copy',room.code+' · Copy link')
  $('original').disabled=$('alt').disabled=connecting||!room.host
  text('switchHint',room.host?'Same rules. Switching resets all positions.':'The host can switch boards and reset all positions.')
  for(const button of arrows)button.disabled=connecting||!frame
}

// A room lasts across instance changes. The original and alternate boards
// share one channel. Guests send deltas, never their own positions.
function solo(variant){
  connecting=connected=false
  frame=null
  room=new Room({
    status:notice,
    admit:()=>confirm('Let this player join Movement?'),
    allowInput:()=>false,
    ready(){
      connecting=false
      connected=true
      if(room.host)show(frame)
      else controls()
      notice('')
    },
    roster(ids){
      if(room.host&&arena.roster(ids))publish()
    },
    receive(type,data,from){
      if(room.host&&type==='action'&&arena.move(from,data))publish()
      if(!room.host&&type==='frame'&&from===room.ids[0]&&acceptFrame(data,room.ids,frame))show(data)
    },
    end(reason){
      solo(frame?.gameId===variants.alt?'alt':'original')
      notice(reason)
    }
  },'gamebrain-movement-v1',{capacity,receiveLimit:420})
  arena=new Arena(room.id,variant)
  publish()
}

function open(code){
  if(connecting||connected)return
  if(code)frame=null
  connecting=true
  room.open(code)
  controls()
}
function move(direction){
  if(connecting||!frame||document.querySelector('dialog[open]'))return
  const [dx,dy]=steps[direction]
  const action={gameInstanceId:frame.gameInstanceId,actionId:String(++sequence),type:'move',payload:{dx,dy}}
  if(!room.host)room.emit('action',action)
  else if(arena.move(room.id,action))publish()
}

for(const button of arrows)button.onclick=()=>move(button.dataset.step)
for(const variant of Object.keys(variants))$(variant).onclick=()=>{
  if(!connecting&&room.host&&arena.switchBoard(room.id,variant))publish()
}
window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.target.isContentEditable||
     e.target.closest('input,select,textarea,dialog')||document.querySelector('dialog[open]'))return
  const key=e.key.length===1?e.key.toLowerCase():e.key
  if(!Object.hasOwn(keys,key))return
  e.preventDefault()
  move(keys[key])
})
let swipe
board.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  swipe={id:e.pointerId,x:e.clientX,y:e.clientY}
  board.setPointerCapture(e.pointerId)
}
board.onpointermove=e=>{
  if(swipe?.id!==e.pointerId)return
  const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y
  const distance=Math.max(Math.abs(dx),Math.abs(dy))
  if(distance<Math.min(board.clientWidth/11,34))return
  move(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up')
  swipe.x=e.clientX;swipe.y=e.clientY
}
board.onlostpointercapture=()=>{swipe=null}

$('host').onclick=()=>open()
$('join').onclick=()=>$('door').showModal()
$('cancel').onclick=()=>$('door').close()
$('enter').onsubmit=e=>{
  e.preventDefault()
  const code=$('code').value.toUpperCase()
  if(!/^[A-Z]{3}$/.test(code))return
  $('door').close()
  open(code)
}
$('copy').onclick=async()=>{
  const url=new URL(location.pathname,location.origin)
  url.searchParams.set('join',room.code)
  if(frame?.gameId===variants.alt)url.searchParams.set('variant','alt')
  try{await navigator.clipboard.writeText(url.href);notice('Link copied.')}
  catch{notice('Share code '+room.code)}
}
$('leave').onclick=()=>room.close('Left the room.')
solo(initial)
const invite=params.get('join')?.toUpperCase()
if(/^[A-Z]{3}$/.test(invite||'')){
  $('code').value=invite
  $('door').showModal()
}
window.addEventListener('pagehide',()=>room.close())
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
